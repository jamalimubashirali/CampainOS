-- =========================================
-- CampaignOS Initial Database Schema
-- Run in Supabase SQL Editor
-- =========================================

-- migrate:up

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ──────────────────────────────────────────
-- AGENCIES (top-level tenant)
-- ──────────────────────────────────────────
CREATE TABLE agencies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  plan_tier TEXT NOT NULL DEFAULT 'starter'
    CHECK (plan_tier IN ('starter', 'agency', 'agency_pro', 'white_label')),
  white_label_config JSONB DEFAULT '{}',
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ──────────────────────────────────────────
-- CLIENTS (belong to agency)
-- ──────────────────────────────────────────
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id UUID REFERENCES agencies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  brand_config JSONB DEFAULT '{}',
  onboarded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ──────────────────────────────────────────
-- CAMPAIGNS
-- ──────────────────────────────────────────
CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'briefing', 'running', 'review',
                      'publishing', 'live', 'paused', 'completed', 'failed')),
  brief JSONB NOT NULL DEFAULT '{}',
  strategy_snapshot JSONB,
  total_tokens_used INTEGER DEFAULT 0,
  total_cost_usd NUMERIC(10,6) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ──────────────────────────────────────────
-- CAMPAIGN TASKS (one row per agent execution)
-- ──────────────────────────────────────────
CREATE TABLE campaign_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
  agent_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'running', 'completed', 'failed', 'retrying')),
  input JSONB,
  output JSONB,
  confidence_score NUMERIC(3,2),
  tokens_used INTEGER DEFAULT 0,
  model_used TEXT,
  latency_ms INTEGER,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ──────────────────────────────────────────
-- EPISODIC MEMORY (per-client event log)
-- ──────────────────────────────────────────
CREATE TABLE memory_episodic (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  content TEXT NOT NULL,
  embedding vector(1536),
  outcome_score NUMERIC(3,2),
  agent_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON memory_episodic USING hnsw (embedding vector_cosine_ops);
CREATE INDEX ON memory_episodic (client_id, created_at DESC);

-- ──────────────────────────────────────────
-- SEMANTIC MEMORY (distilled knowledge)
-- ──────────────────────────────────────────
CREATE TABLE memory_semantic (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding vector(1536),
  source_episodic_ids UUID[],
  last_updated TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON memory_semantic USING hnsw (embedding vector_cosine_ops);

-- ──────────────────────────────────────────
-- PROCEDURAL MEMORY (playbooks, skills)
-- ──────────────────────────────────────────
CREATE TABLE memory_procedural (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  scope TEXT NOT NULL CHECK (scope IN ('client', 'agency', 'platform')),
  scope_id UUID,
  content TEXT NOT NULL,
  embedding vector(1536),
  usage_count INTEGER DEFAULT 0,
  success_rate NUMERIC(3,2) DEFAULT 0,
  last_updated TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON memory_procedural USING hnsw (embedding vector_cosine_ops);

-- ──────────────────────────────────────────
-- ASSETS (generated + uploaded)
-- ──────────────────────────────────────────
CREATE TABLE assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  type TEXT NOT NULL
    CHECK (type IN ('copy', 'image', 'video_script', 'report', 'email', 'ad_creative')),
  content_url TEXT,
  content_text TEXT,
  embedding vector(1536),
  performance_score NUMERIC(3,2),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON assets USING hnsw (embedding vector_cosine_ops);

-- ──────────────────────────────────────────
-- INTEGRATIONS (per-client platform OAuth)
-- ──────────────────────────────────────────
CREATE TABLE integrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  access_token_encrypted TEXT,
  refresh_token_encrypted TEXT,
  scopes TEXT[],
  expires_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(client_id, platform)
);

-- ──────────────────────────────────────────
-- KNOWLEDGE VAULT (platform-wide)
-- ──────────────────────────────────────────
CREATE TABLE knowledge_vault (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content TEXT NOT NULL,
  embedding vector(1536),
  source_url TEXT,
  content_type TEXT,
  vertical TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON knowledge_vault USING hnsw (embedding vector_cosine_ops);

-- ──────────────────────────────────────────
-- USAGE EVENTS (feeds Stripe metering)
-- ──────────────────────────────────────────
CREATE TABLE usage_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id UUID REFERENCES agencies(id),
  client_id UUID REFERENCES clients(id),
  campaign_id UUID REFERENCES campaigns(id),
  event_type TEXT NOT NULL,
  tokens_used INTEGER DEFAULT 0,
  model TEXT,
  cost_usd NUMERIC(10,6),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON usage_events (agency_id, created_at DESC);

-- ──────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ──────────────────────────────────────────
ALTER TABLE agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_episodic ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_semantic ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;

-- Agency isolation policy
CREATE POLICY "agencies_isolation" ON agencies
  USING (id = (coalesce((auth.jwt() -> 'user_metadata' ->> 'agency_id')::uuid, '00000000-0000-0000-0000-000000000000'::uuid)));


-- migrate:down
DROP TABLE IF EXISTS usage_events CASCADE;
DROP TABLE IF EXISTS knowledge_vault CASCADE;
DROP TABLE IF EXISTS integrations CASCADE;
DROP TABLE IF EXISTS assets CASCADE;
DROP TABLE IF EXISTS memory_procedural CASCADE;
DROP TABLE IF EXISTS memory_semantic CASCADE;
DROP TABLE IF EXISTS memory_episodic CASCADE;
DROP TABLE IF EXISTS campaign_tasks CASCADE;
DROP TABLE IF EXISTS campaigns CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS agencies CASCADE;

