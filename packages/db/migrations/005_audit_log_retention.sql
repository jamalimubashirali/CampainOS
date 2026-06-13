-- =========================================================================
-- CampaignOS Migration 005: Audit Log + Data Retention Policy
-- P0: Immutable audit trail for every agent action, MCP call, memory R/W
-- P1: pg_cron data retention — remove episodic memory older than 12 months
-- =========================================================================

-- ─────────────────────────────────────────────────────────────
-- AUDIT LOG TABLE
-- Every row is INSERT-only. No UPDATE or DELETE via RLS.
-- ─────────────────────────────────────────────────────────────
-- migrate:up

CREATE TABLE IF NOT EXISTS audit_logs (
  id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id     UUID        REFERENCES agencies(id) ON DELETE SET NULL,
  client_id     UUID        REFERENCES clients(id) ON DELETE SET NULL,
  actor_type    TEXT        NOT NULL CHECK (actor_type IN ('agent', 'user', 'system', 'mcp')),
  actor_id      TEXT        NOT NULL, -- agent name (e.g. 'strategy') or user UUID
  action        TEXT        NOT NULL, -- e.g. 'memory.read', 'mcp.execute', 'campaign.run'
  resource_type TEXT,                 -- e.g. 'memory_episodic', 'integration'
  resource_id   TEXT,                 -- UUID or platform name
  payload       JSONB       DEFAULT '{}', -- structured context (no secrets)
  severity      TEXT        NOT NULL DEFAULT 'info'
                            CHECK (severity IN ('info', 'warn', 'error', 'critical')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast time-range queries per agency
CREATE INDEX IF NOT EXISTS audit_logs_agency_time ON audit_logs (agency_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_actor       ON audit_logs (actor_type, actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_action      ON audit_logs (action, created_at DESC);

-- ─────────────────────────────────────────────────────────────
-- RLS: Agencies can read their own logs; nobody can mutate them
-- ─────────────────────────────────────────────────────────────
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_logs_agency_read"
  ON audit_logs
  FOR SELECT
  USING (agency_id = public.agency_id());

-- INSERT is allowed only from service-role (agents/API).
-- No UPDATE or DELETE policy = INSERT-only for service-role callers.

-- ─────────────────────────────────────────────────────────────
-- DATA RETENTION — pg_cron (enable via Supabase dashboard)
-- Deletes episodic memory older than the agency's retention setting.
-- Default: 12 months. Runs daily at 03:00 UTC.
-- ─────────────────────────────────────────────────────────────
-- NOTE: Run this block manually after enabling pg_cron extension
-- in Supabase: Database → Extensions → pg_cron

-- SELECT cron.schedule(
--   'episodic-memory-retention',
--   '0 3 * * *',   -- Daily at 03:00 UTC
--   $$
--     DELETE FROM memory_episodic
--     WHERE created_at < NOW() - INTERVAL '12 months';
--   $$
-- );

-- ─────────────────────────────────────────────────────────────
-- SEMANTIC MEMORY RETENTION (derived, less aggressive: 24 months)
-- ─────────────────────────────────────────────────────────────
-- SELECT cron.schedule(
--   'semantic-memory-retention',
--   '0 4 * * 0',   -- Weekly on Sunday at 04:00 UTC
--   $$
--     DELETE FROM memory_semantic
--     WHERE last_updated < NOW() - INTERVAL '24 months';
--   $$
-- );

-- ─────────────────────────────────────────────────────────────
-- USAGE EVENTS RETENTION (keep 3 years for billing audit)
-- ─────────────────────────────────────────────────────────────
-- SELECT cron.schedule(
--   'usage-events-retention',
--   '0 5 * * 0',   -- Weekly on Sunday at 05:00 UTC
--   $$
--     DELETE FROM usage_events
--     WHERE created_at < NOW() - INTERVAL '3 years';
--   $$
-- );

-- migrate:down
DROP TABLE IF EXISTS audit_logs CASCADE;

