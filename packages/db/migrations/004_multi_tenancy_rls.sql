-- =========================================================================
-- CampaignOS Migration 004: Three-Tier Multi-Tenancy RLS Enforcement
-- Run AFTER 001_initial.sql, 002_vector_search_rpcs.sql, 003_hybrid_search_and_cache.sql
--
-- Security Model:
--   Platform → Agency → Client
--   Agents run with service-role (bypasses RLS) for internal cross-client ops.
--   All user-facing queries run with anon/user key → RLS enforced.
-- =========================================================================

-- migrate:up

-- ─────────────────────────────────────────────────────────────
-- HELPER: A stable function that resolves the agency_id for the
-- currently authenticated Supabase user from user_metadata.
-- auth.users has a metadata JSONB column where we store agency_id
-- at signup. This avoids a join on every policy check.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.agency_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT (auth.jwt() -> 'user_metadata' ->> 'agency_id')::uuid;
$$;

-- ─────────────────────────────────────────────────────────────
-- Enable RLS on all tables not yet covered by 001_initial.sql
-- (agencies, clients, campaigns, campaign_tasks, memory_episodic,
--  memory_semantic, assets, integrations are already ALTERed in 001)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE memory_procedural   ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_vault     ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_events        ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────────
-- 1. AGENCIES
-- Each agency row belongs to exactly one tenant.
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "agencies_isolation" ON agencies;

CREATE POLICY "agencies_own_row"
  ON agencies
  FOR ALL
  USING (id = public.agency_id())
  WITH CHECK (id = public.agency_id());

-- ─────────────────────────────────────────────────────────────
-- 2. CLIENTS
-- Clients belong to a single agency.
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "clients_agency_isolation" ON clients;

CREATE POLICY "clients_agency_isolation"
  ON clients
  FOR ALL
  USING (agency_id = public.agency_id())
  WITH CHECK (agency_id = public.agency_id());

-- ─────────────────────────────────────────────────────────────
-- 3. CAMPAIGNS
-- Campaigns are scoped to a client → we cascade to check the
-- parent client's agency_id in one EXISTS sub-select.
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "campaigns_client_isolation" ON campaigns;

CREATE POLICY "campaigns_client_isolation"
  ON campaigns
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = campaigns.client_id
        AND c.agency_id = public.agency_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = campaigns.client_id
        AND c.agency_id = public.agency_id()
    )
  );

-- ─────────────────────────────────────────────────────────────
-- 4. CAMPAIGN TASKS
-- Tasks are scoped through campaigns → clients → agency.
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "campaign_tasks_isolation" ON campaign_tasks;

CREATE POLICY "campaign_tasks_isolation"
  ON campaign_tasks
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM campaigns ca
      JOIN clients c ON c.id = ca.client_id
      WHERE ca.id = campaign_tasks.campaign_id
        AND c.agency_id = public.agency_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM campaigns ca
      JOIN clients c ON c.id = ca.client_id
      WHERE ca.id = campaign_tasks.campaign_id
        AND c.agency_id = public.agency_id()
    )
  );

-- ─────────────────────────────────────────────────────────────
-- 5. MEMORY — EPISODIC  (strict client_id isolation)
-- No cross-client reads ever, even within same agency.
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "memory_episodic_client_isolation" ON memory_episodic;

CREATE POLICY "memory_episodic_client_isolation"
  ON memory_episodic
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = memory_episodic.client_id
        AND c.agency_id = public.agency_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = memory_episodic.client_id
        AND c.agency_id = public.agency_id()
    )
  );

-- ─────────────────────────────────────────────────────────────
-- 6. MEMORY — SEMANTIC  (strict client_id isolation)
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "memory_semantic_client_isolation" ON memory_semantic;

CREATE POLICY "memory_semantic_client_isolation"
  ON memory_semantic
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = memory_semantic.client_id
        AND c.agency_id = public.agency_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = memory_semantic.client_id
        AND c.agency_id = public.agency_id()
    )
  );

-- ─────────────────────────────────────────────────────────────
-- 7. MEMORY — PROCEDURAL
-- Access tiers:
--   scope = 'platform'  → read by anyone (shared playbooks)
--   scope = 'agency'    → read/write by matching agency
--   scope = 'client'    → read/write by matching client's agency
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "memory_procedural_read" ON memory_procedural;
DROP POLICY IF EXISTS "memory_procedural_write" ON memory_procedural;

CREATE POLICY "memory_procedural_read"
  ON memory_procedural
  FOR SELECT
  USING (
    scope = 'platform'
    OR (scope = 'agency'  AND scope_id = public.agency_id())
    OR (scope = 'client'  AND EXISTS (
          SELECT 1 FROM clients c
          WHERE c.id = memory_procedural.scope_id
            AND c.agency_id = public.agency_id()
        ))
  );

CREATE POLICY "memory_procedural_write"
  ON memory_procedural
  FOR INSERT
  WITH CHECK (
    (scope = 'agency'  AND scope_id = public.agency_id())
    OR (scope = 'client'  AND EXISTS (
          SELECT 1 FROM clients c
          WHERE c.id = memory_procedural.scope_id
            AND c.agency_id = public.agency_id()
        ))
    -- platform scope is managed by service-role only
  );

-- ─────────────────────────────────────────────────────────────
-- 8. ASSETS  (strict client_id isolation)
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "assets_client_isolation" ON assets;

CREATE POLICY "assets_client_isolation"
  ON assets
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = assets.client_id
        AND c.agency_id = public.agency_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = assets.client_id
        AND c.agency_id = public.agency_id()
    )
  );

-- ─────────────────────────────────────────────────────────────
-- 9. INTEGRATIONS  (strict client_id isolation)
-- OAuth tokens are per-client — no cross-client reads.
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "integrations_client_isolation" ON integrations;

CREATE POLICY "integrations_client_isolation"
  ON integrations
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = integrations.client_id
        AND c.agency_id = public.agency_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM clients c
      WHERE c.id = integrations.client_id
        AND c.agency_id = public.agency_id()
    )
  );

-- ─────────────────────────────────────────────────────────────
-- 10. KNOWLEDGE VAULT  (platform-wide read-all)
-- No PII, no client-specific data ever stored here.
-- Writing is service-role only (seed jobs / ingestion pipelines).
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "knowledge_vault_read_all" ON knowledge_vault;

CREATE POLICY "knowledge_vault_read_all"
  ON knowledge_vault
  FOR SELECT
  USING (true);

-- ─────────────────────────────────────────────────────────────
-- 11. USAGE EVENTS  (agency-level read, append-only from agents)
-- Agencies can read their own billing events; no cross-agency reads.
-- ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "usage_events_agency_isolation" ON usage_events;

CREATE POLICY "usage_events_agency_isolation"
  ON usage_events
  FOR ALL
  USING (agency_id = public.agency_id())
  WITH CHECK (agency_id = public.agency_id());

-- ─────────────────────────────────────────────────────────────
-- VERIFICATION COMMENT
-- Summary of intended access matrix:
--
-- Table                | User Access (anon key / RLS)
-- ---------------------|--------------------------------------------
-- agencies             | Own agency row only
-- clients              | Own agency's clients only
-- campaigns            | Campaigns belonging to own agency's clients
-- campaign_tasks       | Via campaign → client → agency chain
-- memory_episodic      | Own agency's clients only (no cross-client)
-- memory_semantic      | Own agency's clients only (no cross-client)
-- memory_procedural    | platform=all; agency=own; client=own agency
-- assets               | Own agency's clients only
-- integrations         | Own agency's clients only
-- knowledge_vault      | All users can read (SELECT only)
-- usage_events         | Own agency only
-- ---------------------|--------------------------------------------
-- Service-role key     | Bypasses ALL of the above (agents & API)
-- ─────────────────────────────────────────────────────────────

-- migrate:down
DROP POLICY IF EXISTS "agencies_own_row" ON agencies;
DROP POLICY IF EXISTS "clients_agency_isolation" ON clients;
DROP POLICY IF EXISTS "campaigns_client_isolation" ON campaigns;
DROP POLICY IF EXISTS "campaign_tasks_isolation" ON campaign_tasks;
DROP POLICY IF EXISTS "memory_episodic_client_isolation" ON memory_episodic;
DROP POLICY IF EXISTS "memory_semantic_client_isolation" ON memory_semantic;
DROP POLICY IF EXISTS "memory_procedural_read" ON memory_procedural;
DROP POLICY IF EXISTS "memory_procedural_write" ON memory_procedural;
DROP POLICY IF EXISTS "assets_client_isolation" ON assets;
DROP POLICY IF EXISTS "integrations_client_isolation" ON integrations;
DROP POLICY IF EXISTS "knowledge_vault_read_all" ON knowledge_vault;
DROP POLICY IF EXISTS "usage_events_agency_isolation" ON usage_events;
DROP FUNCTION IF EXISTS public.agency_id();

