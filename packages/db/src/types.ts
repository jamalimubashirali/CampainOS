/**
 * @campaignos/db — Database type definitions
 * Generated from the 001_initial.sql + 004_multi_tenancy_rls.sql schema.
 * Use these types with the Supabase client for full type safety.
 */

// ─────────────────────────────────────────────────────────────
// Enum aliases matching DB CHECK constraints
// ─────────────────────────────────────────────────────────────
export type PlanTier = "starter" | "agency" | "agency_pro" | "white_label";
export type CampaignStatus =
  | "draft"
  | "briefing"
  | "running"
  | "review"
  | "publishing"
  | "live"
  | "paused"
  | "completed"
  | "failed";
export type TaskStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "retrying";
export type MemoryScope = "client" | "agency" | "platform";
export type AssetType =
  | "copy"
  | "image"
  | "video_script"
  | "report"
  | "email"
  | "ad_creative";

// ─────────────────────────────────────────────────────────────
// Table Row Types
// ─────────────────────────────────────────────────────────────
export interface Agency {
  id: string; // UUID
  name: string;
  plan_tier: PlanTier;
  white_label_config: Record<string, unknown>;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  created_at: string; // ISO 8601
}

export interface Client {
  id: string;
  agency_id: string;
  name: string;
  brand_config: Record<string, unknown>;
  onboarded_at: string;
}

export interface Campaign {
  id: string;
  client_id: string;
  agency_id: string;
  status: CampaignStatus;
  brief: Record<string, unknown>;
  strategy_snapshot: Record<string, unknown> | null;
  total_tokens_used: number;
  total_cost_usd: number;
  created_at: string;
  completed_at: string | null;
}

export interface CampaignTask {
  id: string;
  campaign_id: string;
  agent_type: string;
  status: TaskStatus;
  input: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  confidence_score: number | null;
  tokens_used: number;
  model_used: string | null;
  latency_ms: number | null;
  error_message: string | null;
  retry_count: number;
  created_at: string;
  completed_at: string | null;
}

export interface MemoryEpisodic {
  id: string;
  client_id: string;
  campaign_id: string | null;
  event_type: string;
  content: string;
  embedding: number[] | null; // vector(1536)
  outcome_score: number | null;
  agent_id: string | null;
  created_at: string;
}

export interface MemorySemantic {
  id: string;
  client_id: string;
  content: string;
  embedding: number[] | null;
  source_episodic_ids: string[] | null;
  last_updated: string;
}

export interface MemoryProcedural {
  id: string;
  scope: MemoryScope;
  scope_id: string | null; // client or agency UUID
  content: string;
  embedding: number[] | null;
  usage_count: number;
  success_rate: number;
  last_updated: string;
}

export interface Asset {
  id: string;
  client_id: string;
  campaign_id: string | null;
  type: AssetType;
  content_url: string | null;
  content_text: string | null;
  embedding: number[] | null;
  performance_score: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Integration {
  id: string;
  client_id: string;
  platform: string;
  access_token_encrypted: string | null;
  refresh_token_encrypted: string | null;
  scopes: string[] | null;
  expires_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface KnowledgeVault {
  id: string;
  content: string;
  embedding: number[] | null;
  source_url: string | null;
  content_type: string | null;
  vertical: string | null;
  created_at: string;
  updated_at: string;
}

export interface UsageEvent {
  id: string;
  agency_id: string;
  client_id: string | null;
  campaign_id: string | null;
  event_type: string;
  tokens_used: number;
  model: string | null;
  cost_usd: number | null;
  created_at: string;
}

// ─────────────────────────────────────────────────────────────
// Supabase Database generic type for createClient<Database>()
// ─────────────────────────────────────────────────────────────
export interface Database {
  public: {
    Tables: {
      agencies: {
        Row: Agency;
        Insert: Omit<Agency, "id" | "created_at">;
        Update: Partial<Agency>;
      };
      clients: {
        Row: Client;
        Insert: Omit<Client, "id" | "onboarded_at">;
        Update: Partial<Client>;
      };
      campaigns: {
        Row: Campaign;
        Insert: Omit<Campaign, "id" | "created_at">;
        Update: Partial<Campaign>;
      };
      campaign_tasks: {
        Row: CampaignTask;
        Insert: Omit<CampaignTask, "id" | "created_at">;
        Update: Partial<CampaignTask>;
      };
      memory_episodic: {
        Row: MemoryEpisodic;
        Insert: Omit<MemoryEpisodic, "id" | "created_at">;
        Update: Partial<MemoryEpisodic>;
      };
      memory_semantic: {
        Row: MemorySemantic;
        Insert: Omit<MemorySemantic, "id" | "last_updated">;
        Update: Partial<MemorySemantic>;
      };
      memory_procedural: {
        Row: MemoryProcedural;
        Insert: Omit<MemoryProcedural, "id" | "last_updated">;
        Update: Partial<MemoryProcedural>;
      };
      assets: {
        Row: Asset;
        Insert: Omit<Asset, "id" | "created_at">;
        Update: Partial<Asset>;
      };
      integrations: {
        Row: Integration;
        Insert: Omit<Integration, "id" | "created_at">;
        Update: Partial<Integration>;
      };
      knowledge_vault: {
        Row: KnowledgeVault;
        Insert: Omit<KnowledgeVault, "id" | "created_at" | "updated_at">;
        Update: Partial<KnowledgeVault>;
      };
      usage_events: {
        Row: UsageEvent;
        Insert: Omit<UsageEvent, "id" | "created_at">;
        Update: Partial<UsageEvent>;
      };
    };
  };
}
