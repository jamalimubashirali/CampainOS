/**
 * @campaignos/llm-router
 * Multi-model LLM router with circuit breaker, failover tiers,
 * and real LiteLLM proxy integration.
 *
 * Routes requests through a local LiteLLM proxy (default: http://localhost:4000)
 * which handles provider auth, caching, and load balancing.
 * Falls back to direct API calls if no proxy is available.
 */

import { logger } from "@campaignos/shared";

// ── Model Tiers ───────────────────────────────────────────────────────
export const MODEL_TIERS = {
  premium: {
    primary: "google/gemini-2.0-flash-exp:free",
    fallback: "meta-llama/llama-3.3-70b-instruct:free",
  },
  standard: {
    primary: "google/gemini-2.0-flash-exp:free",
    fallback: "meta-llama/llama-3.3-70b-instruct:free",
  },
  fast: {
    primary: "meta-llama/llama-3.3-70b-instruct:free",
    fallback: "mistralai/mistral-small-3.1-24b-instruct:free",
  },
  fallback1: {
    primary: "mistralai/mistral-small-3.1-24b-instruct:free",
    fallback: "qwen/qwen3-14b:free",
  },
  fallback2: {
    primary: "qwen/qwen3-14b:free",
    fallback: "qwen/qwen3-14b:free",
  },
  degraded: {
    primary: "qwen/qwen3-14b:free",
    fallback: "qwen/qwen3-14b:free",
  },
} as const;

export type ModelTier = keyof typeof MODEL_TIERS;

export class AllProvidersDownError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AllProvidersDownError";
  }
}

export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RateLimitError";
  }
}

export class TTFTTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TTFTTimeoutError";
  }
}

// ── Config ────────────────────────────────────────────────────────────
const LITELLM_BASE_URL =
  process.env.LITELLM_BASE_URL ?? "https://openrouter.ai/api";
const LITELLM_API_KEY =
  process.env.OPENROUTER_API_KEY ??
  process.env.LITELLM_API_KEY ??
  process.env.LITELLM_MASTER_KEY ??
  "";

// Jina AI free embedding endpoint
const JINA_API_KEY = process.env.JINA_API_KEY ?? "";
const JINA_BASE_URL = "https://api.jina.ai";

// ── Circuit Breaker ───────────────────────────────────────────────────
export type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";

interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeoutMs: number;
  windowMs: number;
}

export class CircuitBreaker {
  private state: CircuitState = "CLOSED";
  private failures: number[] = [];
  private lastFailure = 0;

  constructor(
    private readonly model: string,
    private readonly config: CircuitBreakerConfig = {
      failureThreshold: 3,
      resetTimeoutMs: 60_000,
      windowMs: 30_000,
    },
  ) {}

  canRequest(): boolean {
    const cutoff = Date.now() - this.config.windowMs;
    this.failures = this.failures.filter((t) => t > cutoff);

    if (this.state === "CLOSED") return true;
    if (this.state === "OPEN") {
      if (Date.now() - this.lastFailure > this.config.resetTimeoutMs) {
        this.state = "HALF_OPEN";
        logger.info({ model: this.model }, "Circuit breaker → HALF_OPEN");
        return true;
      }
      return false;
    }
    return true; // HALF_OPEN — allow probe
  }

  recordSuccess(): void {
    if (this.state === "HALF_OPEN") {
      this.state = "CLOSED";
      this.failures = [];
      logger.info({ model: this.model }, "Circuit breaker → CLOSED");
    }
  }

  recordFailure(): void {
    this.failures.push(Date.now());
    this.lastFailure = Date.now();

    if (this.failures.length >= this.config.failureThreshold) {
      this.state = "OPEN";
      logger.warn(
        { model: this.model, failures: this.failures.length },
        "Circuit breaker → OPEN",
      );
    }
  }

  getState(): CircuitState {
    return this.state;
  }
}

// ── Types ─────────────────────────────────────────────────────────────
export interface LLMCallOptions {
  model?: string;
  tier?: ModelTier;
  messages: Array<{ role: string; content: string }>;
  system?: string;
  temperature?: number;
  maxTokens?: number;
  thinkingBudget?: number;
}

export interface LLMResponse {
  content: string;
  model: string;
  tokensUsed: number;
  latencyMs: number;
}

// ── Circuit Breaker Registry ──────────────────────────────────────────
const circuitBreakers = new Map<string, CircuitBreaker>();

function getCircuitBreaker(model: string): CircuitBreaker {
  if (!circuitBreakers.has(model)) {
    circuitBreakers.set(model, new CircuitBreaker(model));
  }
  return circuitBreakers.get(model)!;
}

// ── LLM Call via LiteLLM Proxy (OpenAI-compatible) ────────────────────
async function callLiteLLM(
  model: string,
  options: LLMCallOptions,
): Promise<LLMResponse> {
  const messages: Array<{ role: string; content: string }> = [];

  if (options.system) {
    messages.push({ role: "system", content: options.system });
  }
  messages.push(...options.messages);

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens ?? 4096,
    stream: true, // Force streaming to monitor TTFT
  };

  // Extended thinking (only for models that support it)
  // OpenRouter free models do not support extended thinking — skip
  // if (options.thinkingBudget && model.startsWith("anthropic/")) {
  //   body.thinking = { type: "enabled", budget_tokens: options.thinkingBudget };
  // }

  const start = Date.now();
  const abortController = new AbortController();

  // TTFT Timeout - Abort request if no token received in 5s
  const ttftTimeout = setTimeout(() => {
    abortController.abort(
      new TTFTTimeoutError(`TTFT Timeout > 5s on ${model}`),
    );
  }, 5000);

  let response: Response;
  try {
    response = await fetch(`${LITELLM_BASE_URL}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(LITELLM_API_KEY
          ? { Authorization: `Bearer ${LITELLM_API_KEY}` }
          : {}),
      },
      body: JSON.stringify(body),
      signal: abortController.signal,
    });
  } catch (error) {
    clearTimeout(ttftTimeout);
    if (error instanceof Error && error.name === "AbortError") {
      throw abortController.signal.reason; // Throws the TTFTTimeoutError
    }
    throw error;
  }

  // Handle explicit errors before TTFT stream starts
  if (!response.ok) {
    clearTimeout(ttftTimeout);
    const errorText = await response.text().catch(() => "Unknown error");

    if (response.status === 429) {
      throw new RateLimitError(
        `LiteLLM 429 Rate Limit: ${errorText.slice(0, 100)}`,
      );
    }
    if (response.status >= 500) {
      throw new Error(
        `LiteLLM ${response.status} Outage: ${errorText.slice(0, 100)}`,
      );
    }
    if (
      response.status === 400 &&
      errorText.toLowerCase().includes("context_length_exceeded")
    ) {
      const error = new Error(`Context length exceeded on ${model}`);
      error.name = "ContextLengthError";
      throw error;
    }
    throw new Error(`LiteLLM ${response.status}: ${errorText.slice(0, 200)}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    clearTimeout(ttftTimeout);
    throw new Error("No response stream available");
  }

  const decoder = new TextDecoder("utf-8");
  let content = "";
  let ttftCleared = false;
  let tokensUsed = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (!ttftCleared) {
        clearTimeout(ttftTimeout);
        ttftCleared = true;
      }

      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split("\\n").filter((line) => line.trim() !== "");

      for (const line of lines) {
        if (line.startsWith("data: ") && line !== "data: [DONE]") {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.choices?.[0]?.delta?.content) {
              content += data.choices[0].delta.content;
            }
            if (data.usage?.total_tokens) {
              tokensUsed = data.usage.total_tokens;
            }
          } catch (e) {
            // Ignore incomplete chunks, continue decoding
          }
        }
      }
    }
  } catch (error) {
    if (!ttftCleared) clearTimeout(ttftTimeout);
    throw error; // Will propagate TTFTTimeoutError if aborted during read
  }

  const latencyMs = Date.now() - start;

  return {
    content,
    model,
    tokensUsed,
    latencyMs,
  };
}

// ── Main Router ───────────────────────────────────────────────────────
/**
 * Routes an LLM call through the correct model tier with failover.
 * Implements circuit breaker pattern for automatic failover.
 *
 * Call chain: tier → primary model → fallback model
 * Each model is guarded by its own circuit breaker.
 */
export async function routeLLMCall(
  options: LLMCallOptions,
): Promise<LLMResponse> {
  // If a specific model is requested, use it directly
  if (options.model) {
    return callLiteLLM(options.model, options);
  }

  const tier = options.tier ?? "standard";
  const tierConfig = MODEL_TIERS[tier];
  const models = [tierConfig.primary, tierConfig.fallback];

  let explicitFailoverError: RateLimitError | TTFTTimeoutError | Error | null =
    null;
  let forceFallback1 = false;

  for (const model of models) {
    // If a previous model had a 429/timeout, we instantly jump to fallback1 bypassing the current tier if we haven't already.
    if (forceFallback1) {
      logger.warn(
        { originalTier: tier, fallbackTo: "fallback1" },
        "Bypassing standard circuit logic due to 429/TTFT — routing to fallback1",
      );
      return routeLLMCall({ ...options, tier: "fallback1" });
    }

    const breaker = getCircuitBreaker(model);

    if (!breaker.canRequest()) {
      logger.info({ model }, "Circuit open, skipping model");
      continue;
    }

    try {
      const response = await callLiteLLM(model, options);
      breaker.recordSuccess();

      logger.info(
        {
          model,
          tier,
          latencyMs: response.latencyMs,
          tokensUsed: response.tokensUsed,
        },
        "LLM call succeeded",
      );

      return response;
    } catch (error) {
      if (
        error instanceof RateLimitError ||
        error instanceof TTFTTimeoutError ||
        (error instanceof Error && error.message.includes("503"))
      ) {
        // Immediate priority routing flag
        forceFallback1 = true;
        explicitFailoverError = error as Error;
        breaker.recordFailure(); // Technically we record it, but we immediately jump ship
        continue;
      }

      // Standard failure handling
      breaker.recordFailure();
      logger.error(
        { model, tier, error: error instanceof Error ? error.message : error },
        "LLM call failed, trying fallback",
      );
    }
  }

  if (
    forceFallback1 &&
    tier !== "fallback1" &&
    tier !== "fallback2" &&
    tier !== "degraded"
  ) {
    // Escaped the loop via forceFallback1 but somehow models exhausted
    return routeLLMCall({ ...options, tier: "fallback1" });
  }

  // If we exhaust fallback2 or degraded, we are totally downed.
  if (tier === "fallback2" || tier === "degraded") {
    throw new AllProvidersDownError(
      `All LLM providers completely exhausted. Last error: ${explicitFailoverError?.message || "Circuit breaks"}`,
    );
  }

  throw new Error(
    `All models exhausted for tier "${tier}". Circuit breakers: ${models.map((m) => `${m}=${getCircuitBreaker(m).getState()}`).join(", ")}`,
  );
}

// ── Embedding Call ────────────────────────────────────────────────────
interface EmbeddingResponse {
  data: Array<{ embedding: number[] }>;
  model: string;
  usage?: { prompt_tokens: number; total_tokens: number };
}

/**
 * Generate an embedding vector.
 * Uses Jina AI free embedding API (OpenRouter does not support /v1/embeddings).
 * Falls back to LiteLLM proxy if JINA_API_KEY is not set but LITELLM_BASE_URL
 * points to a local proxy that supports embeddings.
 */
export async function generateEmbedding(
  text: string,
  model: string = "jina-embeddings-v2-base-en",
): Promise<number[]> {
  // Determine which endpoint to use
  const useJina = JINA_API_KEY || LITELLM_BASE_URL.includes("openrouter.ai");
  const baseUrl = useJina ? JINA_BASE_URL : LITELLM_BASE_URL;
  const apiKey = useJina ? JINA_API_KEY : LITELLM_API_KEY;

  const response = await fetch(`${baseUrl}/v1/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({ model, input: text }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Embedding ${response.status}: ${await response.text()}`);
  }

  const data = (await response.json()) as EmbeddingResponse;
  return data.data[0].embedding;
}

export { MODEL_TIERS as modelTiers };
