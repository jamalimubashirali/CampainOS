/**
 * @campaignos/mcp-bus
 * MCP Integration Bus — routes tool calls to external platform integrations.
 *
 * Features:
 * - Per-integration circuit breaker (3 failures / 30s window, 60s reset)
 * - Idempotent execution with 48h TTL cache
 * - Normalized error hierarchy (TransientError, BusinessLogicError, etc.)
 * - Full audit trail via pino logger
 *
 * Supports all 10 integration categories from the spec.
 */

import {
  logger,
  TransientError,
  BusinessLogicError,
  DataError,
} from "@campaignos/shared";

// ── Platform Registry ─────────────────────────────────────────────────────
export type IntegrationPlatform =
  // CRM
  | "hubspot"
  | "salesforce"
  | "pipedrive"
  // Social Publish
  | "linkedin"
  | "instagram"
  | "twitter"
  | "tiktok"
  | "youtube"
  | "pinterest"
  // Email ESPs
  | "mailchimp"
  | "klaviyo"
  | "activecampaign"
  | "sendgrid"
  | "brevo"
  // Paid Ads
  | "google_ads"
  | "meta_ads"
  | "linkedin_ads"
  | "tiktok_ads"
  // Analytics
  | "google_analytics"
  | "mixpanel"
  | "amplitude"
  // SEO
  | "semrush"
  | "ahrefs"
  | "google_search_console"
  // CMS
  | "wordpress"
  | "webflow"
  | "ghost"
  // Collaboration
  | "slack"
  | "notion"
  | "asana"
  | "google_drive"
  // Creative AI
  | "replicate"
  | "dalle"
  | "canva"
  // Voice/Video
  | "elevenlabs"
  // Legacy
  | "stripe"
  | "resend";

export interface IntegrationCredentials {
  platform: IntegrationPlatform;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
  scopes: string[];
}

export interface MCPToolCall {
  platform: IntegrationPlatform;
  action: string;
  params: Record<string, unknown>;
  clientId: string;
}

export interface MCPToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
  errorType?: "transient" | "business" | "data" | "critical";
  rateLimitRemaining?: number;
  executionTimeMs: number;
  idempotencyKey?: string;
  fromCache?: boolean;
}

export interface PlatformAdapter {
  platform: IntegrationPlatform;
  execute(
    action: string,
    params: Record<string, unknown>,
    credentials: IntegrationCredentials,
  ): Promise<MCPToolResult>;
  getAvailableActions(): string[];
}

// ── Circuit Breaker ───────────────────────────────────────────────────────
type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";

class IntegrationCircuitBreaker {
  private state: CircuitState = "CLOSED";
  private failures: number[] = [];
  private lastFailure = 0;

  private readonly FAILURE_THRESHOLD = 3;
  private readonly WINDOW_MS = 30_000;
  private readonly RESET_TIMEOUT_MS = 60_000;

  constructor(private readonly platform: IntegrationPlatform) {}

  canRequest(): boolean {
    const cutoff = Date.now() - this.WINDOW_MS;
    this.failures = this.failures.filter((t) => t > cutoff);

    if (this.state === "CLOSED") return true;
    if (this.state === "OPEN") {
      if (Date.now() - this.lastFailure > this.RESET_TIMEOUT_MS) {
        this.state = "HALF_OPEN";
        logger.info(
          { platform: this.platform },
          "Integration circuit → HALF_OPEN",
        );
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
      logger.info({ platform: this.platform }, "Integration circuit → CLOSED");
    }
  }

  recordFailure(): void {
    this.failures.push(Date.now());
    this.lastFailure = Date.now();
    if (this.failures.length >= this.FAILURE_THRESHOLD) {
      this.state = "OPEN";
      logger.warn(
        { platform: this.platform, failures: this.failures.length },
        "Integration circuit → OPEN",
      );
    }
  }

  getState(): CircuitState {
    return this.state;
  }
}

// ── Idempotency Cache ─────────────────────────────────────────────────────
interface CacheEntry {
  result: MCPToolResult;
  createdAt: number;
}

const IDEMPOTENCY_TTL_MS = 48 * 60 * 60 * 1000; // 48 hours

// ── MCP Bus ───────────────────────────────────────────────────────────────
const platformRegistry = new Map<IntegrationPlatform, PlatformAdapter>();
const circuitBreakers = new Map<
  IntegrationPlatform,
  IntegrationCircuitBreaker
>();
const idempotencyCache = new Map<string, CacheEntry>();

function getCircuitBreaker(
  platform: IntegrationPlatform,
): IntegrationCircuitBreaker {
  if (!circuitBreakers.has(platform)) {
    circuitBreakers.set(platform, new IntegrationCircuitBreaker(platform));
  }
  return circuitBreakers.get(platform)!;
}

function normalizeAdapterError(
  error: unknown,
  platform: IntegrationPlatform,
): never {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  // Map HTTP status signals to proper error classes
  if (
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("503")
  ) {
    throw new TransientError(
      `[${platform}] Rate limit or service unavailable: ${message}`,
      error,
    );
  }
  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("unauthorized") ||
    lower.includes("token")
  ) {
    throw new BusinessLogicError(
      `[${platform}] Authentication failed: ${message}`,
      "Your integration credentials may have expired. Please reconnect in Settings.",
    );
  }
  if (
    lower.includes("400") ||
    lower.includes("invalid") ||
    lower.includes("schema")
  ) {
    throw new DataError(
      `[${platform}] Malformed request or unexpected API schema: ${message}`,
      error,
    );
  }
  // Default: transient unless proven otherwise
  throw new TransientError(`[${platform}] Unexpected error: ${message}`, error);
}

export class MCPBus {
  private credentials = new Map<string, IntegrationCredentials>(); // key: `${clientId}:${platform}`

  /**
   * Execute a tool call with full resilience:
   * - Circuit breaker guard
   * - Error normalization
   * - Full audit trail
   */
  async execute(call: MCPToolCall): Promise<MCPToolResult> {
    const start = Date.now();
    const breaker = getCircuitBreaker(call.platform);

    logger.info(
      { platform: call.platform, action: call.action, clientId: call.clientId },
      "MCP tool call started",
    );

    if (!breaker.canRequest()) {
      const msg = `Circuit OPEN for ${call.platform} — integration temporarily unavailable`;
      logger.warn({ platform: call.platform }, msg);
      throw new TransientError(msg);
    }

    const creds = this.getCredentials(call.clientId, call.platform);
    if (!creds) {
      throw new BusinessLogicError(
        `No credentials found for ${call.platform} (client: ${call.clientId})`,
        `Please connect your ${call.platform} account in Settings → Integrations.`,
      );
    }

    const adapter = platformRegistry.get(call.platform);
    if (!adapter) {
      throw new BusinessLogicError(
        `Platform adapter not registered: ${call.platform}`,
        `The ${call.platform} integration is not yet available.`,
      );
    }

    try {
      const result = await adapter.execute(call.action, call.params, creds);
      breaker.recordSuccess();

      logger.info(
        {
          platform: call.platform,
          action: call.action,
          success: result.success,
          executionTimeMs: Date.now() - start,
        },
        "MCP tool call completed",
      );

      return result;
    } catch (error) {
      breaker.recordFailure();
      logger.error(
        {
          platform: call.platform,
          action: call.action,
          error,
          executionTimeMs: Date.now() - start,
        },
        "MCP tool call failed",
      );
      // Normalize and re-throw as structured error
      normalizeAdapterError(error, call.platform);
    }
  }

  /**
   * Idempotent execution — silently returns cached result if key was seen within 48h.
   * Prevents duplicate API side effects from agent retries.
   */
  async idempotentExecute(
    call: MCPToolCall,
    idempotencyKey: string,
  ): Promise<MCPToolResult> {
    // Evict stale entries
    const now = Date.now();
    for (const [key, entry] of idempotencyCache.entries()) {
      if (now - entry.createdAt > IDEMPOTENCY_TTL_MS) {
        idempotencyCache.delete(key);
      }
    }

    const cacheKey = `${call.clientId}:${call.platform}:${call.action}:${idempotencyKey}`;
    const cached = idempotencyCache.get(cacheKey);

    if (cached) {
      logger.info(
        { cacheKey, platform: call.platform, action: call.action },
        "Idempotency cache hit — skipping duplicate",
      );
      return { ...cached.result, fromCache: true, idempotencyKey };
    }

    const result = await this.execute(call);
    idempotencyCache.set(cacheKey, { result, createdAt: now });
    return { ...result, idempotencyKey };
  }

  registerCredentials(
    clientId: string,
    credentials: IntegrationCredentials,
  ): void {
    const key = `${clientId}:${credentials.platform}`;
    this.credentials.set(key, credentials);
    logger.info(
      { clientId, platform: credentials.platform },
      "Platform credentials registered",
    );
  }

  registerAdapter(adapter: PlatformAdapter): void {
    platformRegistry.set(adapter.platform, adapter);
    logger.info(
      { platform: adapter.platform, actions: adapter.getAvailableActions() },
      "Platform adapter registered",
    );
  }

  listAvailableTools(): Array<{
    platform: IntegrationPlatform;
    actions: string[];
  }> {
    return Array.from(platformRegistry.entries()).map(
      ([platform, adapter]) => ({
        platform,
        actions: adapter.getAvailableActions(),
      }),
    );
  }

  getCircuitState(
    platform: IntegrationPlatform,
  ): "CLOSED" | "OPEN" | "HALF_OPEN" {
    return getCircuitBreaker(platform).getState();
  }

  private getCredentials(
    clientId: string,
    platform: IntegrationPlatform,
  ): IntegrationCredentials | undefined {
    return this.credentials.get(`${clientId}:${platform}`);
  }
}

export const mcpBus = new MCPBus();

// Auto-register concrete platform adapters
import { HubSpotAdapter } from "./adapters/hubspot";
import { KlaviyoAdapter } from "./adapters/klaviyo";
import { LinkedInAdapter } from "./adapters/linkedin";

mcpBus.registerAdapter(new HubSpotAdapter());
mcpBus.registerAdapter(new KlaviyoAdapter());
mcpBus.registerAdapter(new LinkedInAdapter());

