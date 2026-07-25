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
// Uses OpenRouter's auto-routing (`openrouter/auto`) as the ultimate
// fallback — it picks the best available free model automatically.
export const MODEL_TIERS = {
  premium: {
    models: [
      "qwen/qwen3-235b-a22b:free",
      "qwen/qwen3-30b-a3b:free",
      "openrouter/auto",
    ],
  },
  standard: {
    models: [
      "qwen/qwen3-30b-a3b:free",
      "qwen/qwen3-14b:free",
      "openrouter/auto",
    ],
  },
  fast: {
    models: [
      "qwen/qwen3-14b:free",
      "qwen/qwen3-4b:free",
      "openrouter/auto",
    ],
  },
  degraded: {
    models: [
      "openrouter/auto",
    ],
  },
} as const;

// Tier cascade order: if a tier is fully exhausted, try the next one
const TIER_CASCADE: Record<string, ModelTier | null> = {
  premium: "standard",
  standard: "fast",
  fast: "degraded",
  degraded: null, // terminal
};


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
      resetTimeoutMs: 15_000,  // Recover quickly (15s instead of 60s)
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
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (!ttftCleared) {
        clearTimeout(ttftTimeout);
        ttftCleared = true;
      }

      if (done) {
        const remaining = buffer.trim();
        if (remaining && remaining.startsWith("data: ") && remaining !== "data: [DONE]") {
          try {
            const data = JSON.parse(remaining.slice(6));
            if (data.choices?.[0]?.delta?.content) {
              content += data.choices[0].delta.content;
            }
            if (data.usage?.total_tokens) {
              tokensUsed = data.usage.total_tokens;
            }
          } catch (e) {
            // Ignore incomplete chunks
          }
        }
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        if (trimmed.startsWith("data: ") && trimmed !== "data: [DONE]") {
          try {
            const data = JSON.parse(trimmed.slice(6));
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
  const models = [...tierConfig.models];

  // De-duplicate models (e.g. openrouter/auto may appear across tiers)
  const seen = new Set<string>();
  const uniqueModels = models.filter((m) => {
    if (seen.has(m)) return false;
    seen.add(m);
    return true;
  });

  for (const model of uniqueModels) {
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
      breaker.recordFailure();
      const errMsg = error instanceof Error ? error.message : String(error);
      logger.error(
        { model, tier, error: errMsg },
        "LLM call failed, trying next model",
      );
    }
  }

  // All models in this tier exhausted — cascade to the next tier
  const nextTier = TIER_CASCADE[tier];
  if (nextTier) {
    logger.warn(
      { exhaustedTier: tier, cascadeTo: nextTier },
      "Tier exhausted, cascading to next tier",
    );
    return routeLLMCall({ ...options, tier: nextTier });
  }

  // Terminal tier — all providers are down
  throw new AllProvidersDownError(
    `All models exhausted across all tiers (started at "${options.tier ?? "standard"}"). ` +
    `Circuit breakers: ${uniqueModels.map((m) => `${m}=${getCircuitBreaker(m).getState()}`).join(", ")}`,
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
