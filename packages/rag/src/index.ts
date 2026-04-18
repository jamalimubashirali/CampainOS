/**
 * @campaignos/rag
 * RAG Pipeline for CampaignOS.
 * Handles document ingestion (chunking + embedding) and retrieval
 * using pgvector in Supabase, with embeddings from LiteLLM proxy.
 */

import { logger } from "@campaignos/shared";
import { createServerClient, type SupabaseClient } from "@campaignos/db";
import { generateEmbedding as llmEmbed } from "@campaignos/llm-router";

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
}

export interface RetrievalResult {
  chunks: Array<DocumentChunk & { score: number }>;
  totalFound: number;
  searchTimeMs: number;
}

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

// ── Chunking Strategy ─────────────────────────────────────────────────
const DEFAULT_CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 100;

export function chunkDocument(
  content: string,
  options: { chunkSize?: number; overlap?: number } = {},
): string[] {
  const size = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const overlap = options.overlap ?? CHUNK_OVERLAP;
  const chunks: string[] = [];

  // Prefer splitting on paragraph boundaries
  const paragraphs = content.split(/\n\n+/);
  let currentChunk = "";

  for (const paragraph of paragraphs) {
    if (
      currentChunk.length + paragraph.length > size &&
      currentChunk.length > 0
    ) {
      chunks.push(currentChunk.trim());
      const overlapText = currentChunk.slice(-overlap);
      currentChunk = overlapText + "\n\n" + paragraph;
    } else {
      currentChunk += (currentChunk ? "\n\n" : "") + paragraph;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  // Fallback: if no paragraph boundaries, split by character
  if (chunks.length === 0 && content.length > 0) {
    for (let i = 0; i < content.length; i += size - overlap) {
      chunks.push(content.slice(i, i + size).trim());
    }
  }

  return chunks;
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
    "Document ingestion started",
  );

  // 1. Chunk the document
  const textChunks = chunkDocument(content);

  // 2. Generate embeddings for each chunk
  let embeddingsGenerated = 0;
  const chunks: DocumentChunk[] = [];

  for (let i = 0; i < textChunks.length; i++) {
    try {
      const embedding = await generateEmbedding(textChunks[i]);
      chunks.push({
        id: `${documentId}_${i}`,
        content: textChunks[i],
        embedding,
        metadata: {
          source,
          sourceType,
          clientId,
          chunkIndex: i,
          totalChunks: textChunks.length,
          charCount: textChunks[i].length,
        },
      });
      embeddingsGenerated++;
    } catch (error) {
      errors.push(
        `Chunk ${i}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  // 3. Store in Supabase knowledge_vault table
  let chunksStored = 0;
  const db = getSupabase();

  if (db && chunks.length > 0) {
    const rows = chunks.map((chunk) => ({
      id: chunk.id,
      client_id: clientId ?? null,
      source_url: source,
      source_type: sourceType,
      content: chunk.content,
      embedding: chunk.embedding,
      metadata: chunk.metadata,
      created_at: new Date().toISOString(),
    }));

    // Batch insert (Supabase supports up to 1000 rows)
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
      totalChunks: textChunks.length,
      embeddingsGenerated,
      chunksStored,
      errors: errors.length,
      durationMs,
    },
    "Document ingestion completed",
  );

  return {
    documentId,
    totalChunks: textChunks.length,
    embeddingsGenerated,
    chunksStored,
    errors,
    durationMs,
  };
}

// ── Retrieval ─────────────────────────────────────────────────────────
export async function searchDocuments(
  options: RetrievalOptions,
): Promise<RetrievalResult> {
  const start = Date.now();
  const topK = options.topK ?? 5;

  logger.info(
    {
      queryLength: options.query.length,
      clientId: options.clientId,
      topK,
    },
    "RAG search started",
  );

  // 1. Generate query embedding
  const queryEmbedding =
    options.embedding ?? (await generateEmbedding(options.query));

  // 2. Vector similarity search via Supabase RPC
  const db = getSupabase();

  if (!db) {
    return {
      chunks: [],
      totalFound: 0,
      searchTimeMs: Date.now() - start,
    };
  }

  const { data, error } = await db.rpc("match_knowledge_vault", {
    query_embedding: queryEmbedding,
    match_count: topK,
    filter_client_id: options.clientId ?? null,
  });

  if (error) {
    logger.warn(
      { error: error.message },
      "RAG vector search failed — trying text fallback",
    );

    // Fallback: text search
    const { data: textData } = await db
      .from("knowledge_vault")
      .select("id, content, metadata, created_at")
      .or(
        options.clientId
          ? `client_id.eq.${options.clientId},client_id.is.null`
          : "client_id.is.null",
      )
      .order("created_at", { ascending: false })
      .limit(topK);

    const chunks = (textData ?? []).map((row: Record<string, unknown>) => ({
      id: row.id as string,
      content: row.content as string,
      metadata: row.metadata as ChunkMetadata,
      score: 0.5,
    }));

    return {
      chunks,
      totalFound: chunks.length,
      searchTimeMs: Date.now() - start,
    };
  }

  const chunks = (data ?? []).map((row: Record<string, unknown>) => ({
    id: row.id as string,
    content: row.content as string,
    metadata: row.metadata as ChunkMetadata,
    score: (row.similarity as number) ?? 0,
  }));

  logger.info(
    { totalFound: chunks.length, searchTimeMs: Date.now() - start },
    "RAG search completed",
  );

  return {
    chunks,
    totalFound: chunks.length,
    searchTimeMs: Date.now() - start,
  };
}

export type { DocumentChunk as RagChunk };
