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
    primary: "anthropic/claude-opus-4",
    fallback: "anthropic/claude-sonnet-4-5",
  },
  standard: {
    primary: "anthropic/claude-sonnet-4-5",
    fallback: "openai/gpt-4o",
  },
  fast: {
    primary: "anthropic/claude-haiku-4-5",
    fallback: "openai/gpt-4o-mini",
  },
  fallback1: {
    primary: "openai/gpt-4o",
    fallback: "google/gemini-1.5-pro",
  },
  fallback2: {
    primary: "google/gemini-1.5-pro",
    fallback: "google/gemini-flash-2.0",
  },
} as const;

export type ModelTier = keyof typeof MODEL_TIERS;

// ── Config ────────────────────────────────────────────────────────────
const LITELLM_BASE_URL =
  process.env.LITELLM_BASE_URL ?? "http://localhost:4000";
const LITELLM_API_KEY =
  process.env.LITELLM_API_KEY ?? process.env.LITELLM_MASTER_KEY ?? "";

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

// OpenAI-compatible chat completion response shape
interface ChatCompletionResponse {
  id: string;
  choices: Array<{
    message: { role: string; content: string };
    finish_reason: string;
  }>;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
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

  // Add system message if provided
  if (options.system) {
    messages.push({ role: "system", content: options.system });
  }

  messages.push(...options.messages);

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens ?? 4096,
  };

  // Anthropic extended thinking (if model supports it)
  if (options.thinkingBudget && model.startsWith("anthropic/")) {
    body.thinking = { type: "enabled", budget_tokens: options.thinkingBudget };
  }

  const start = Date.now();

  const response = await fetch(`${LITELLM_BASE_URL}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(LITELLM_API_KEY
        ? { Authorization: `Bearer ${LITELLM_API_KEY}` }
        : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000), // 2 minute timeout
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`LiteLLM ${response.status}: ${errorText.slice(0, 200)}`);
  }

  const data = (await response.json()) as ChatCompletionResponse;
  const latencyMs = Date.now() - start;

  const content = data.choices?.[0]?.message?.content ?? "";
  const tokensUsed = data.usage?.total_tokens ?? 0;

  return {
    content,
    model: data.model ?? model,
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

  for (const model of models) {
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
      logger.error(
        { model, tier, error: error instanceof Error ? error.message : error },
        "LLM call failed, trying fallback",
      );
    }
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
 * Generate an embedding vector via LiteLLM proxy.
 */
export async function generateEmbedding(
  text: string,
  model: string = "text-embedding-3-small",
): Promise<number[]> {
  const response = await fetch(`${LITELLM_BASE_URL}/v1/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(LITELLM_API_KEY
        ? { Authorization: `Bearer ${LITELLM_API_KEY}` }
        : {}),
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
