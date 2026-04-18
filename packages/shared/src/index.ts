/**
 * @campaignos/shared
 * Shared types, schemas, utilities, and logger for CampaignOS.
 */

// ── Logger ────────────────────────────────────────────────────────────────
import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  serializers: { error: pino.stdSerializers.err },
  base: { service: "campaignos" },
  transport:
    process.env.NODE_ENV !== "production"
      ? { target: "pino-pretty", options: { colorize: true } }
      : undefined,
});

// ── Campaign Status ───────────────────────────────────────────────────────
export const CAMPAIGN_STATUSES = [
  "draft",
  "briefing",
  "running",
  "review",
  "publishing",
  "live",
  "paused",
  "completed",
  "failed",
] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

// ── Agent Types ───────────────────────────────────────────────────────────
export const AGENT_TYPES = [
  "strategy",
  "research",
  "copywriter",
  "creative_director",
  "seo",
  "email",
  "paid_ads",
  "analytics",
  "publisher",
  "memory",
  "reporting",
  "quality_judge",
  "localization",
] as const;
export type AgentType = (typeof AGENT_TYPES)[number];

// ── Task Status ───────────────────────────────────────────────────────────
export const TASK_STATUSES = [
  "pending",
  "running",
  "completed",
  "failed",
  "retrying",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

// ── Plan Tiers ────────────────────────────────────────────────────────────
export const PLAN_TIERS = [
  "starter",
  "agency",
  "agency_pro",
  "white_label",
] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

// ── Asset Types ───────────────────────────────────────────────────────────
export const ASSET_TYPES = [
  "copy",
  "image",
  "video_script",
  "report",
  "email",
  "ad_creative",
] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

// ── Progress Events (SSE) ─────────────────────────────────────────────────
export const PROGRESS_EVENT_TYPES = [
  "AGENT_STARTED",
  "AGENT_THINKING",
  "AGENT_TOOL_CALL",
  "AGENT_COMPLETED",
  "AGENT_FAILED",
  "AGENT_CONSULTATION",
  "AGENT_ESCALATION",
  "CAMPAIGN_COMPLETE",
] as const;
export type ProgressEventType = (typeof PROGRESS_EVENT_TYPES)[number];

export interface ProgressEvent {
  type: ProgressEventType;
  agentType: AgentType;
  message: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

// ── RBAC ──────────────────────────────────────────────────────────────────
export const ROLES = [
  "agency_owner",
  "campaign_manager",
  "client_viewer",
] as const;
export type Role = (typeof ROLES)[number];

// ── Memory Scopes ─────────────────────────────────────────────────────────
export const MEMORY_SCOPES = ["client", "agency", "platform"] as const;
export type MemoryScope = (typeof MEMORY_SCOPES)[number];

// ── Error Hierarchy ───────────────────────────────────────────────────────
/**
 * Transient errors — network timeouts, rate limits, 503s.
 * ALWAYS retry with exponential backoff (max 3 attempts).
 */
export class TransientError extends Error {
  readonly retryable = true;
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "TransientError";
  }
}

/**
 * Business logic errors — invalid campaign brief, missing required brand asset.
 * Action: Pause campaign and notify the user. Do NOT retry automatically.
 */
export class BusinessLogicError extends Error {
  readonly retryable = false;
  constructor(
    message: string,
    public readonly userMessage?: string,
  ) {
    super(message);
    this.name = "BusinessLogicError";
  }
}

/**
 * Data errors — malformed webhook payload, unexpected API schema change.
 * Action: Log fully, skip the offending item, alert engineering.
 */
export class DataError extends Error {
  readonly retryable = false;
  constructor(
    message: string,
    public readonly rawPayload?: unknown,
  ) {
    super(message);
    this.name = "DataError";
  }
}

/**
 * Critical errors — auth token revoked, database unreachable, all LLMs down.
 * Action: Halt the campaign entirely and queue for manual recovery.
 */
export class CriticalError extends Error {
  readonly retryable = false;
  constructor(
    message: string,
    public readonly recoveryHint?: string,
  ) {
    super(message);
    this.name = "CriticalError";
  }
}

// ── Security & Observability Utilities ────────────────────────────────────
export { AuditLogger } from "./audit-logger";
export type {
  AuditLogEntry,
  AuditActorType,
  AuditSeverity,
} from "./audit-logger";
export { sanitizeUserInput, assertPromptIsolation } from "./prompt-guard";

// ── Cost-per-token lookup (P2 — feeds usage_events.cost_usd) ─────────────
// Source: approximate list prices per million tokens (as of 2025)
export const MODEL_COST_PER_TOKEN: Record<string, number> = {
  "claude-opus-4": 15.0 / 1_000_000,
  "claude-sonnet-4-5": 3.0 / 1_000_000,
  "claude-haiku-4-5": 0.25 / 1_000_000,
  "gpt-4o": 5.0 / 1_000_000,
  "gpt-4o-mini": 0.15 / 1_000_000,
  "google/gemini-1.5-pro": 3.5 / 1_000_000,
  "google/gemini-flash-2.0": 0.1 / 1_000_000,
};

export function estimateCostUsd(model: string, tokensUsed: number): number {
  const rate = MODEL_COST_PER_TOKEN[model] ?? 0;
  return parseFloat((rate * tokensUsed).toFixed(8));
}

// ── Latency SLO thresholds (spec 11.1) ───────────────────────────────────
export const LATENCY_SLO = {
  rag_retrieval: { p50: 8_000, p95: 12_000, alert: 15_000 },
  agent_turn: { p50: 15_000, p95: 25_000, alert: 40_000 },
  campaign_full: { p50: 90_000, p95: 150_000, alert: 300_000 },
  publish: { p50: 5_000, p95: 10_000, alert: 20_000 },
  dashboard_load: { p50: 1_500, p95: 3_000, alert: 5_000 },
  analytics_query: { p50: 2_000, p95: 4_000, alert: 8_000 },
} as const;

export function checkSloViolation(
  operation: keyof typeof LATENCY_SLO,
  latencyMs: number,
): "ok" | "degraded" | "alert" {
  const slo = LATENCY_SLO[operation];
  if (latencyMs > slo.alert) return "alert";
  if (latencyMs > slo.p95) return "degraded";
  return "ok";
}
