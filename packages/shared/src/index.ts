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
