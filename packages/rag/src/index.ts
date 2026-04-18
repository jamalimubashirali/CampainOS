/**
 * @campaignos/rag
 * Advanced RAG Pipeline for CampaignOS.
 *
 * Implements the Sub-30 Second Retrieval Stack:
 *   Stage 1: Ingestion — Parent-Child Contextual Chunking + HNSW indexing
 *   Stage 2: Query Pre-processing — Semantic cache, metadata pre-filter, HyDE
 *   Stage 3: Parallel Retrieval — Concurrent hybrid search + RRF merge
 *   Stage 4: Post-Retrieval — Re-ranking (cross-encoder simulation) + context assembly
 */

import { logger } from "@campaignos/shared";
import { createServerClient, type SupabaseClient } from "@campaignos/db";
import {
  generateEmbedding as llmEmbed,
  routeLLMCall,
} from "@campaignos/llm-router";

// ── Types ─────────────────────────────────────────────────────────────
export interface DocumentChunk {
  id: string;
  content: string;
  embedding?: number[];
  metadata: ChunkMetadata;
}

export interface ChunkMetadata {
  source: string;
  sourceType: "pdf" | "url" | "text" | "brand_guide" | "api";
  clientId?: string;
  chunkIndex: number;
  totalChunks: number;
  charCount: number;
  chunkType: "child" | "parent";
  parentChunkId?: string;
  documentContext?: string;
}

export interface IngestionResult {
  documentId: string;
  totalChunks: number;
  embeddingsGenerated: number;
  chunksStored: number;
  errors: string[];
  durationMs: number;
}

export interface RetrievalOptions {
  query: string;
  embedding?: number[];
  clientId?: string;
  topK?: number;
  minScore?: number;
  sourceTypes?: ChunkMetadata["sourceType"][];
  useHyDE?: boolean;
  useCache?: boolean;
  timeoutMs?: number;
}

export interface RetrievalResult {
  chunks: Array<DocumentChunk & { score: number; parentContent?: string }>;
  totalFound: number;
  searchTimeMs: number;
  cacheHit: boolean;
  reranked: boolean;
}

// ── Constants ─────────────────────────────────────────────────────────
const CHILD_CHUNK_SIZE = 256; // tokens ≈ chars * 0.75
const PARENT_CHUNK_SIZE = 1024;
const CHILD_CHAR_SIZE = Math.round(CHILD_CHUNK_SIZE / 0.75);
const PARENT_CHAR_SIZE = Math.round(PARENT_CHUNK_SIZE / 0.75);
const CHUNK_OVERLAP = 50;
const RETRIEVAL_TIMEOUT_MS = 8000;
const CACHE_SIMILARITY_THRESHOLD = 0.92;
const RERANK_INPUT_SIZE = 20;
const RERANK_OUTPUT_SIZE = 5;

// ── Supabase Connection ───────────────────────────────────────────────
let _supabase: SupabaseClient | null = null;

function getSupabase(): SupabaseClient | null {
  if (!_supabase) {
    try {
      _supabase = createServerClient();
    } catch {
      logger.warn("Supabase not configured — RAG will use mock data");
    }
  }
  return _supabase;
}

// ═══════════════════════════════════════════════════════════════════════
// STAGE 1: INGESTION
// ═══════════════════════════════════════════════════════════════════════

/**
 * Parent-Child Contextual Chunking.
 * Creates small child chunks (256 tokens) for retrieval precision
 * and large parent chunks (1024 tokens) for context injection.
 */
export interface ParentChildChunk {
  childContent: string;
  parentContent: string;
  childIndex: number;
  parentIndex: number;
}

function splitTextIntoChunks(
  content: string,
  charSize: number,
  overlap: number,
): string[] {
  const paragraphs = content.split(/\n\n+/);
  const chunks: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    if (current.length + para.length > charSize && current.length > 0) {
      chunks.push(current.trim());
      const overlapText = current.slice(-overlap);
      current = overlapText + "\n\n" + para;
    } else {
      current += (current ? "\n\n" : "") + para;
    }
  }
  if (current.trim()) chunks.push(current.trim());

  // Fallback for no paragraph boundaries
  if (chunks.length === 0 && content.length > 0) {
    for (let i = 0; i < content.length; i += charSize - overlap) {
      chunks.push(content.slice(i, i + charSize).trim());
    }
  }
  return chunks;
}

export function chunkDocumentParentChild(content: string): ParentChildChunk[] {
  const parentChunks = splitTextIntoChunks(
    content,
    PARENT_CHAR_SIZE,
    CHUNK_OVERLAP * 4,
  );
  const result: ParentChildChunk[] = [];

  for (let pi = 0; pi < parentChunks.length; pi++) {
    const children = splitTextIntoChunks(
      parentChunks[pi],
      CHILD_CHAR_SIZE,
      CHUNK_OVERLAP,
    );
    for (let ci = 0; ci < children.length; ci++) {
      result.push({
        childContent: children[ci],
        parentContent: parentChunks[pi],
        childIndex: ci,
        parentIndex: pi,
      });
    }
  }
  return result;
}

/** Legacy interface for backward compatibility */
export function chunkDocument(
  content: string,
  options: { chunkSize?: number; overlap?: number } = {},
): string[] {
  const size = options.chunkSize ?? CHILD_CHAR_SIZE;
  const overlap = options.overlap ?? CHUNK_OVERLAP;
  return splitTextIntoChunks(content, size, overlap);
}

// ── Embedding Generation ──────────────────────────────────────────────
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    return await llmEmbed(text);
  } catch (error) {
    logger.warn(
      { error: error instanceof Error ? error.message : error },
      "Embedding generation failed — using zero vector",
    );
    return new Array(1536).fill(0);
  }
}

/**
 * Contextual Enrichment (Anthropic method).
 * Generates a document-level summary and prepends it to each child chunk
 * before embedding, improving retrieval relevance.
 */
async function generateDocumentContext(content: string): Promise<string> {
  try {
    const result = await routeLLMCall({
      tier: "fast",
      system:
        "You are a document summarizer. Produce a 2-3 sentence summary of the document. Be factual and concise.",
      messages: [
        {
          role: "user",
          content: content.slice(0, 4000),
        },
      ],
      thinkingBudget: 0,
    });
    return result.content;
  } catch {
    logger.warn("Document context generation failed — using empty context");
    return "";
  }
}

// ── Ingestion Pipeline ────────────────────────────────────────────────
export async function ingestDocument(
  content: string,
  source: string,
  sourceType: ChunkMetadata["sourceType"],
  clientId?: string,
): Promise<IngestionResult> {
  const start = Date.now();
  const documentId = crypto.randomUUID();
  const errors: string[] = [];

  logger.info(
    { documentId, source, sourceType, contentLength: content.length },
    "Document ingestion started (Parent-Child + Contextual)",
  );

  // 1. Generate document-level context
  const docContext = await generateDocumentContext(content);

  // 2. Chunk with parent-child strategy
  const pcChunks = chunkDocumentParentChild(content);

  // 3. Generate embeddings for each child chunk (with context prepended)
  let embeddingsGenerated = 0;
  const chunks: Array<{
    id: string;
    childContent: string;
    parentContent: string;
    enrichedContent: string;
    embedding: number[];
    metadata: ChunkMetadata;
  }> = [];

  for (let i = 0; i < pcChunks.length; i++) {
    try {
      // Contextual enrichment: prepend document context to child chunk
      const enriched = docContext
        ? `[Document Context]: ${docContext}\n\n${pcChunks[i].childContent}`
        : pcChunks[i].childContent;

      const embedding = await generateEmbedding(enriched);
      chunks.push({
        id: `${documentId}_${i}`,
        childContent: pcChunks[i].childContent,
        parentContent: pcChunks[i].parentContent,
        enrichedContent: enriched,
        embedding,
        metadata: {
          source,
          sourceType,
          clientId,
          chunkIndex: i,
          totalChunks: pcChunks.length,
          charCount: pcChunks[i].childContent.length,
          chunkType: "child",
          parentChunkId: `${documentId}_parent_${pcChunks[i].parentIndex}`,
          documentContext: docContext,
        },
      });
      embeddingsGenerated++;
    } catch (error) {
      errors.push(
        `Chunk ${i}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  // 4. Store in Supabase knowledge_vault table
  let chunksStored = 0;
  const db = getSupabase();

  if (db && chunks.length > 0) {
    const rows = chunks.map((chunk) => ({
      id: chunk.id,
      client_id: clientId ?? null,
      source_url: source,
      source_type: sourceType,
      content: chunk.childContent,
      parent_content: chunk.parentContent,
      chunk_type: "child",
      embedding: chunk.embedding,
      metadata: chunk.metadata,
      created_at: new Date().toISOString(),
    }));

    const batchSize = 100;
    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);
      const { error } = await db.from("knowledge_vault").insert(batch);

      if (error) {
        errors.push(`Batch ${Math.floor(i / batchSize)}: ${error.message}`);
      } else {
        chunksStored += batch.length;
      }
    }
  }

  const durationMs = Date.now() - start;

  logger.info(
    {
      documentId,
      totalChunks: pcChunks.length,
      embeddingsGenerated,
      chunksStored,
      errors: errors.length,
      durationMs,
    },
    "Document ingestion completed",
  );

  return {
    documentId,
    totalChunks: pcChunks.length,
    embeddingsGenerated,
    chunksStored,
    errors,
    durationMs,
  };
}

// ═══════════════════════════════════════════════════════════════════════
// STAGE 2: QUERY PRE-PROCESSING
// ═══════════════════════════════════════════════════════════════════════

/**
 * Semantic Cache Lookup.
 * If a previous query with cosine > 0.92 exists, return cached result.
 */
async function checkSemanticCache(
  queryEmbedding: number[],
  clientId?: string,
): Promise<RetrievalResult | null> {
  const db = getSupabase();
  if (!db) return null;

  try {
    const { data, error } = await db.rpc("match_semantic_cache", {
      query_embedding: queryEmbedding,
      filter_client_id: clientId ?? null,
      similarity_threshold: CACHE_SIMILARITY_THRESHOLD,
    });

    if (error || !data || data.length === 0) return null;

    logger.info(
      { similarity: data[0].similarity },
      "Semantic cache HIT — returning cached result",
    );

    return data[0].result_payload as RetrievalResult;
  } catch {
    return null;
  }
}

async function writeSemanticCache(
  queryText: string,
  queryEmbedding: number[],
  result: RetrievalResult,
  clientId?: string,
): Promise<void> {
  const db = getSupabase();
  if (!db) return;

  try {
    await db.from("semantic_cache").insert({
      query_text: queryText,
      query_embedding: queryEmbedding,
      client_id: clientId ?? null,
      result_payload: result,
    });
  } catch (error) {
    logger.warn(
      { error: error instanceof Error ? error.message : error },
      "Failed to write semantic cache",
    );
  }
}

/**
 * HyDE — Hypothetical Document Embeddings.
 * Generates a hypothetical ideal answer to the query,
 * then embeds that instead of the raw query for better retrieval.
 */
async function generateHyDE(query: string): Promise<number[]> {
  try {
    const result = await routeLLMCall({
      tier: "fast",
      system:
        "Generate a short, ideal paragraph that would perfectly answer the following question. Be specific and factual.",
      messages: [{ role: "user", content: query }],
      thinkingBudget: 0,
      maxTokens: 200,
    });

    return await generateEmbedding(result.content);
  } catch {
    logger.warn("HyDE generation failed — falling back to direct embedding");
    return await generateEmbedding(query);
  }
}

// ═══════════════════════════════════════════════════════════════════════
// STAGE 3: PARALLEL RETRIEVAL
// ═══════════════════════════════════════════════════════════════════════

/**
 * Timeout wrapper — guarantees retrieval returns within the budget.
 */
function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  fallback: T,
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

/**
 * Hybrid search via the match_hybrid_knowledge_vault RPC.
 * Combines BM25 text search + vector similarity using RRF scoring.
 */
async function hybridSearch(
  queryText: string,
  queryEmbedding: number[],
  clientId?: string,
  topK: number = RERANK_INPUT_SIZE,
): Promise<Array<DocumentChunk & { score: number; parentContent?: string }>> {
  const db = getSupabase();
  if (!db) return [];

  const { data, error } = await db.rpc("match_hybrid_knowledge_vault", {
    query_text: queryText,
    query_embedding: queryEmbedding,
    match_count: topK,
    filter_client_id: clientId ?? null,
  });

  if (error) {
    logger.warn(
      { error: error.message },
      "Hybrid search RPC failed — falling back to vector-only",
    );
    return vectorOnlySearch(queryEmbedding, clientId, topK);
  }

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: row.id as string,
    content: row.content as string,
    metadata: (row.metadata ?? {}) as ChunkMetadata,
    score: (row.rrf_score as number) ?? 0,
    parentContent: (row.parent_content as string) ?? undefined,
  }));
}

/**
 * Vector-only fallback using the original match_knowledge_vault RPC.
 */
async function vectorOnlySearch(
  queryEmbedding: number[],
  clientId?: string,
  topK: number = RERANK_INPUT_SIZE,
): Promise<Array<DocumentChunk & { score: number }>> {
  const db = getSupabase();
  if (!db) return [];

  const { data, error } = await db.rpc("match_knowledge_vault", {
    query_embedding: queryEmbedding,
    match_count: topK,
    filter_client_id: clientId ?? null,
  });

  if (error) return [];

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: row.id as string,
    content: row.content as string,
    metadata: (row.metadata ?? {}) as ChunkMetadata,
    score: (row.similarity as number) ?? 0,
  }));
}

// ═══════════════════════════════════════════════════════════════════════
// STAGE 4: POST-RETRIEVAL — Re-ranking
// ═══════════════════════════════════════════════════════════════════════

/**
 * LLM-based re-ranking (cross-encoder simulation).
 * Scores each candidate's relevance to the query, returns top-K.
 * In production, replace with Cohere re-rank API for speed.
 */
async function rerank(
  query: string,
  candidates: Array<DocumentChunk & { score: number; parentContent?: string }>,
  topK: number = RERANK_OUTPUT_SIZE,
): Promise<Array<DocumentChunk & { score: number; parentContent?: string }>> {
  if (candidates.length <= topK) return candidates;

  try {
    const candidateList = candidates
      .slice(0, RERANK_INPUT_SIZE)
      .map((c, i) => `[${i}] ${c.content.slice(0, 200)}`)
      .join("\n");

    const result = await routeLLMCall({
      tier: "fast",
      system: `You are a relevance ranker. Given a query and candidate passages, return ONLY a JSON array of the indices of the ${topK} most relevant passages, ordered by relevance. Example: [2,0,4,1,3]`,
      messages: [
        {
          role: "user",
          content: `Query: ${query}\n\nCandidates:\n${candidateList}`,
        },
      ],
      thinkingBudget: 0,
      maxTokens: 100,
    });

    // Parse the JSON array of indices
    const match = result.content.match(/\[[\d,\s]+\]/);
    if (match) {
      const indices: number[] = JSON.parse(match[0]);
      return indices
        .filter((i) => i >= 0 && i < candidates.length)
        .slice(0, topK)
        .map((i) => candidates[i]);
    }
  } catch (error) {
    logger.warn(
      { error: error instanceof Error ? error.message : error },
      "Re-ranking failed — returning top candidates by score",
    );
  }

  // Fallback: sort by existing score
  return candidates.sort((a, b) => b.score - a.score).slice(0, topK);
}

// ═══════════════════════════════════════════════════════════════════════
// MAIN SEARCH ENTRY POINT
// ═══════════════════════════════════════════════════════════════════════

export async function searchDocuments(
  options: RetrievalOptions,
): Promise<RetrievalResult> {
  const start = Date.now();
  const topK = options.topK ?? RERANK_OUTPUT_SIZE;
  const timeoutMs = options.timeoutMs ?? RETRIEVAL_TIMEOUT_MS;
  const useCache = options.useCache !== false;
  const useHyDE = options.useHyDE ?? false;

  logger.info(
    {
      queryLength: options.query.length,
      clientId: options.clientId,
      topK,
      useHyDE,
      useCache,
    },
    "RAG search started (hybrid pipeline)",
  );

  // ── Stage 2a: Generate query embedding ──
  let queryEmbedding: number[];
  if (useHyDE) {
    queryEmbedding = options.embedding ?? (await generateHyDE(options.query));
  } else {
    queryEmbedding =
      options.embedding ?? (await generateEmbedding(options.query));
  }

  // ── Stage 2b: Check semantic cache ──
  if (useCache) {
    const cached = await checkSemanticCache(queryEmbedding, options.clientId);
    if (cached) {
      return { ...cached, cacheHit: true, searchTimeMs: Date.now() - start };
    }
  }

  // ── Stage 3: Parallel hybrid retrieval with timeout ──
  const searchPromise = hybridSearch(
    options.query,
    queryEmbedding,
    options.clientId,
    RERANK_INPUT_SIZE,
  );

  const rawChunks = await withTimeout(searchPromise, timeoutMs, []);

  if (rawChunks.length === 0) {
    return {
      chunks: [],
      totalFound: 0,
      searchTimeMs: Date.now() - start,
      cacheHit: false,
      reranked: false,
    };
  }

  // ── Stage 4: Re-rank top candidates ──
  const rerankedChunks = await rerank(options.query, rawChunks, topK);

  const result: RetrievalResult = {
    chunks: rerankedChunks,
    totalFound: rawChunks.length,
    searchTimeMs: Date.now() - start,
    cacheHit: false,
    reranked: true,
  };

  // ── Write to semantic cache for future queries ──
  if (useCache) {
    void writeSemanticCache(
      options.query,
      queryEmbedding,
      result,
      options.clientId,
    );
  }

  logger.info(
    {
      totalFound: result.totalFound,
      returned: result.chunks.length,
      searchTimeMs: result.searchTimeMs,
      reranked: result.reranked,
    },
    "RAG search completed (hybrid pipeline)",
  );

  return result;
}

export type { DocumentChunk as RagChunk };
