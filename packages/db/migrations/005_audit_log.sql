-- ============================================================
-- 005_audit_log.sql — Immutable audit trail for CampaignOS
-- All entries are INSERT-only (no updates, no deletes).
-- ============================================================

-- migrate:up

CREATE TABLE IF NOT EXISTS audit_log (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  agency_id     UUID NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  user_id       UUID,
  action        TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id   TEXT,
  metadata      JSONB DEFAULT '{}'::JSONB,
  ip_address    INET,
  created_at    TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Index for agency-scoped queries (most common pattern)
CREATE INDEX IF NOT EXISTS idx_audit_log_agency_created
  ON audit_log (agency_id, created_at DESC);

-- Index for filtering by action type
CREATE INDEX IF NOT EXISTS idx_audit_log_action
  ON audit_log (action);

-- Index for filtering by resource
CREATE INDEX IF NOT EXISTS idx_audit_log_resource
  ON audit_log (resource_type, resource_id);

-- RLS: agencies can only see their own audit logs
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_log_agency_isolation ON audit_log
  FOR ALL
  USING (agency_id = (current_setting('request.jwt.claims', true)::jsonb ->> 'agency_id')::UUID);

-- Prevent updates and deletes (immutable log)
CREATE POLICY audit_log_insert_only ON audit_log
  FOR UPDATE
  USING (false);

CREATE POLICY audit_log_no_delete ON audit_log
  FOR DELETE
  USING (false);

COMMENT ON TABLE audit_log IS 'Immutable, append-only audit trail for all system actions';

-- migrate:down
DROP TABLE IF EXISTS audit_log CASCADE;

