-- Supabase RPC functions for vector similarity search
-- Run after 001_initial.sql

-- migrate:up

-- ── Match memory_episodic ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION match_memory_episodic(
  query_embedding vector(1536),
  match_count int DEFAULT 5,
  filter_client_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  content text,
  metadata jsonb,
  created_at timestamptz,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    me.id,
    me.content,
    me.metadata,
    me.created_at,
    1 - (me.embedding <=> query_embedding) AS similarity
  FROM memory_episodic me
  WHERE (filter_client_id IS NULL OR me.client_id = filter_client_id)
    AND me.embedding IS NOT NULL
  ORDER BY me.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- ── Match memory_semantic ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION match_memory_semantic(
  query_embedding vector(1536),
  match_count int DEFAULT 5,
  filter_client_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  content text,
  metadata jsonb,
  created_at timestamptz,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    ms.id,
    ms.content,
    ms.metadata,
    ms.created_at,
    1 - (ms.embedding <=> query_embedding) AS similarity
  FROM memory_semantic ms
  WHERE (filter_client_id IS NULL OR ms.client_id = filter_client_id)
    AND ms.embedding IS NOT NULL
  ORDER BY ms.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- ── Match memory_procedural ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION match_memory_procedural(
  query_embedding vector(1536),
  match_count int DEFAULT 5,
  filter_client_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  content text,
  metadata jsonb,
  created_at timestamptz,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    mp.id,
    mp.content,
    mp.metadata,
    mp.created_at,
    1 - (mp.embedding <=> query_embedding) AS similarity
  FROM memory_procedural mp
  WHERE (filter_client_id IS NULL OR mp.client_id = filter_client_id)
    AND mp.embedding IS NOT NULL
  ORDER BY mp.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- ── Match knowledge_vault ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION match_knowledge_vault(
  query_embedding vector(1536),
  match_count int DEFAULT 5,
  filter_client_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  content text,
  metadata jsonb,
  created_at timestamptz,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    kv.id,
    kv.content,
    kv.metadata,
    kv.created_at,
    1 - (kv.embedding <=> query_embedding) AS similarity
  FROM knowledge_vault kv
  WHERE (filter_client_id IS NULL OR kv.client_id = filter_client_id)
    AND kv.embedding IS NOT NULL
  ORDER BY kv.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- migrate:down
DROP FUNCTION IF EXISTS match_knowledge_vault(vector, int, uuid);
DROP FUNCTION IF EXISTS match_memory_procedural(vector, int, uuid);
DROP FUNCTION IF EXISTS match_memory_semantic(vector, int, uuid);
DROP FUNCTION IF EXISTS match_memory_episodic(vector, int, uuid);

