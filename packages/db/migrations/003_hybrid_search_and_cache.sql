-- =========================================
-- CampaignOS Migration 003
-- Hybrid Search (BM25 + Vector + RRF) & Semantic Cache
-- Run after 002_vector_search_rpcs.sql
-- =========================================

-- migrate:up

-- ──────────────────────────────────────────
-- SEMANTIC CACHE (eliminates retrieval for repeated/similar queries)
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS semantic_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_text TEXT NOT NULL,
  query_embedding vector(1536) NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  result_payload JSONB NOT NULL,
  hit_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '24 hours'
);

CREATE INDEX ON semantic_cache USING hnsw (query_embedding vector_cosine_ops);
CREATE INDEX ON semantic_cache (client_id, created_at DESC);
CREATE INDEX ON semantic_cache (expires_at);

-- ──────────────────────────────────────────
-- Add tsvector column to knowledge_vault for BM25 text search
-- ──────────────────────────────────────────
ALTER TABLE knowledge_vault ADD COLUMN IF NOT EXISTS tsv tsvector;
ALTER TABLE knowledge_vault ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES clients(id) ON DELETE SET NULL;
ALTER TABLE knowledge_vault ADD COLUMN IF NOT EXISTS source_type TEXT;
ALTER TABLE knowledge_vault ADD COLUMN IF NOT EXISTS parent_content TEXT;
ALTER TABLE knowledge_vault ADD COLUMN IF NOT EXISTS chunk_type TEXT DEFAULT 'child' CHECK (chunk_type IN ('child', 'parent'));
ALTER TABLE knowledge_vault ADD COLUMN IF NOT EXISTS parent_chunk_id UUID;
ALTER TABLE knowledge_vault ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- Auto-populate tsvector on insert/update
CREATE OR REPLACE FUNCTION knowledge_vault_tsv_trigger() RETURNS trigger AS $$
BEGIN
  NEW.tsv := to_tsvector('english', COALESCE(NEW.content, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tsv_update ON knowledge_vault;
CREATE TRIGGER tsv_update BEFORE INSERT OR UPDATE ON knowledge_vault
  FOR EACH ROW EXECUTE FUNCTION knowledge_vault_tsv_trigger();

-- Back-fill existing rows
UPDATE knowledge_vault SET tsv = to_tsvector('english', COALESCE(content, '')) WHERE tsv IS NULL;

CREATE INDEX IF NOT EXISTS idx_kv_tsv ON knowledge_vault USING gin (tsv);

-- ──────────────────────────────────────────
-- Hybrid Search RPC: BM25 + Vector + RRF
-- Returns ranked results combining text relevance and vector similarity
-- ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION match_hybrid_knowledge_vault(
  query_text TEXT,
  query_embedding vector(1536),
  match_count INT DEFAULT 20,
  filter_client_id UUID DEFAULT NULL,
  filter_source_type TEXT DEFAULT NULL,
  rrf_k INT DEFAULT 60
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  parent_content TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ,
  vector_score FLOAT,
  text_score FLOAT,
  rrf_score FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH vector_results AS (
    SELECT
      kv.id,
      kv.content,
      kv.parent_content,
      kv.metadata,
      kv.created_at,
      (1 - (kv.embedding <=> query_embedding)) AS v_score,
      ROW_NUMBER() OVER (ORDER BY kv.embedding <=> query_embedding) AS v_rank
    FROM knowledge_vault kv
    WHERE kv.embedding IS NOT NULL
      AND (filter_client_id IS NULL OR kv.client_id = filter_client_id OR kv.client_id IS NULL)
      AND (filter_source_type IS NULL OR kv.source_type = filter_source_type)
    ORDER BY kv.embedding <=> query_embedding
    LIMIT match_count * 2
  ),
  text_results AS (
    SELECT
      kv.id,
      kv.content,
      kv.parent_content,
      kv.metadata,
      kv.created_at,
      ts_rank_cd(kv.tsv, websearch_to_tsquery('english', query_text)) AS t_score,
      ROW_NUMBER() OVER (ORDER BY ts_rank_cd(kv.tsv, websearch_to_tsquery('english', query_text)) DESC) AS t_rank
    FROM knowledge_vault kv
    WHERE kv.tsv @@ websearch_to_tsquery('english', query_text)
      AND (filter_client_id IS NULL OR kv.client_id = filter_client_id OR kv.client_id IS NULL)
      AND (filter_source_type IS NULL OR kv.source_type = filter_source_type)
    ORDER BY t_score DESC
    LIMIT match_count * 2
  ),
  combined AS (
    SELECT
      COALESCE(vr.id, tr.id) AS id,
      COALESCE(vr.content, tr.content) AS content,
      COALESCE(vr.parent_content, tr.parent_content) AS parent_content,
      COALESCE(vr.metadata, tr.metadata) AS metadata,
      COALESCE(vr.created_at, tr.created_at) AS created_at,
      COALESCE(vr.v_score, 0) AS vector_score,
      COALESCE(tr.t_score, 0) AS text_score,
      -- RRF: 1/(k + rank_vector) + 1/(k + rank_text)
      COALESCE(1.0 / (rrf_k + vr.v_rank), 0) + COALESCE(1.0 / (rrf_k + tr.t_rank), 0) AS rrf_score
    FROM vector_results vr
    FULL OUTER JOIN text_results tr ON vr.id = tr.id
  )
  SELECT
    combined.id,
    combined.content,
    combined.parent_content,
    combined.metadata,
    combined.created_at,
    combined.vector_score,
    combined.text_score,
    combined.rrf_score
  FROM combined
  ORDER BY combined.rrf_score DESC
  LIMIT match_count;
END;
$$;

-- ──────────────────────────────────────────
-- Semantic Cache Lookup RPC
-- Returns cached result if cosine similarity > threshold
-- ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION match_semantic_cache(
  query_embedding vector(1536),
  filter_client_id UUID DEFAULT NULL,
  similarity_threshold FLOAT DEFAULT 0.92
)
RETURNS TABLE (
  id UUID,
  result_payload JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sc.id,
    sc.result_payload,
    (1 - (sc.query_embedding <=> query_embedding)) AS similarity
  FROM semantic_cache sc
  WHERE (1 - (sc.query_embedding <=> query_embedding)) >= similarity_threshold
    AND (filter_client_id IS NULL OR sc.client_id = filter_client_id)
    AND sc.expires_at > NOW()
  ORDER BY sc.query_embedding <=> query_embedding
  LIMIT 1;
END;
$$;

-- migrate:down
DROP TABLE IF EXISTS semantic_cache CASCADE;
DROP FUNCTION IF EXISTS match_semantic_cache(vector, uuid, float) CASCADE;
DROP FUNCTION IF EXISTS match_hybrid_knowledge_vault(text, vector, int, uuid, text, int) CASCADE;
DROP FUNCTION IF EXISTS knowledge_vault_tsv_trigger() CASCADE;
ALTER TABLE knowledge_vault 
  DROP COLUMN IF EXISTS tsv,
  DROP COLUMN IF EXISTS client_id,
  DROP COLUMN IF EXISTS source_type,
  DROP COLUMN IF EXISTS parent_content,
  DROP COLUMN IF EXISTS chunk_type,
  DROP COLUMN IF EXISTS parent_chunk_id,
  DROP COLUMN IF EXISTS metadata;

