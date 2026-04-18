/**
 * @campaignos/memory
 * 6-layer memory system with parallel retrieval orchestrator.
 * Wired to Supabase pgvector for persistent memory layers.
 *
 * Layers:
 * 1. Episodic — per-client event logs (memory_episodic table)
 * 2. Semantic — distilled knowledge (memory_semantic table)
 * 3. Procedural — successful playbooks (memory_procedural table)
 * 4. Brand — client brand assets (via RAG/knowledge_vault)
 * 5. Knowledge Vault — platform-wide intelligence (knowledge_vault table)
 * 6. Working Memory — current session context (in-memory)
 */

import { logger } from "@campaignos/shared";
import { createServerClient, type SupabaseClient } from "@campaignos/db";
import { routeLLMCall } from "@campaignos/llm-router";

// ── Memory Types ──────────────────────────────────────────────────────
export interface MemoryEntry {
  id: string;
  content: string;
  embedding?: number[];
  score: number;
  source: MemoryLayer;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export type MemoryLayer =
  | "episodic"
  | "semantic"
  | "procedural"
  | "brand"
  | "knowledge_vault"
  | "working";

export interface MemoryQueryOptions {
  clientId: string;
  query: string;
  embedding?: number[];
  layers?: MemoryLayer[];
  topK?: number;
  minScore?: number;
}

export interface MemoryWriteOptions {
  clientId: string;
  campaignId?: string;
  layer: MemoryLayer;
  content: string;
  embedding?: number[];
  metadata?: Record<string, unknown>;
}

export interface RetrievedMemoryResult {
  episodic: MemoryEntry[];
  semantic: MemoryEntry[];
  procedural: MemoryEntry[];
  brand: MemoryEntry[];
  knowledge_vault: MemoryEntry[];
  working: MemoryEntry[];
  totalRetrieved: number;
  retrievalTimeMs: number;
}

// ── Layer → Table mapping ─────────────────────────────────────────────
const LAYER_TABLES: Record<
  Exclude<MemoryLayer, "working" | "brand">,
  string
> = {
  episodic: "memory_episodic",
  semantic: "memory_semantic",
  procedural: "memory_procedural",
  knowledge_vault: "knowledge_vault",
};

// ── Working Memory Store (in-memory per session) ──────────────────────
const workingMemoryStore = new Map<string, MemoryEntry[]>();

// ── Memory Orchestrator ───────────────────────────────────────────────
export class MemoryOrchestrator {
  private supabase: SupabaseClient | null = null;

  private getSupabase(): SupabaseClient {
    if (!this.supabase) {
      try {
        this.supabase = createServerClient();
      } catch {
        logger.warn(
          "Supabase not configured — memory queries will return empty",
        );
      }
    }
    return this.supabase!;
  }

  /**
   * Parallel retrieval across all requested memory layers.
   * Each layer is queried concurrently for maximum throughput.
   */
  async retrieve(options: MemoryQueryOptions): Promise<RetrievedMemoryResult> {
    const start = Date.now();
    const layers = options.layers ?? [
      "episodic",
      "semantic",
      "procedural",
      "brand",
      "knowledge_vault",
      "working",
    ];
    const topK = options.topK ?? 5;
    const minScore = options.minScore ?? 0.3;

    logger.info(
      {
        clientId: options.clientId,
        layers,
        topK,
        queryLength: options.query.length,
      },
      "Memory retrieval started",
    );

    // Fire all layer queries in parallel
    const layerPromises = layers.map(async (layer) => {
      try {
        const entries = await this.queryLayer(layer, options, topK, minScore);
        return { layer, entries };
      } catch (error) {
        logger.error(
          { layer, error: error instanceof Error ? error.message : error },
          "Memory layer query failed — returning empty",
        );
        return { layer, entries: [] };
      }
    });

    const results = await Promise.all(layerPromises);

    // Assemble result
    const result: RetrievedMemoryResult = {
      episodic: [],
      semantic: [],
      procedural: [],
      brand: [],
      knowledge_vault: [],
      working: [],
      totalRetrieved: 0,
      retrievalTimeMs: Date.now() - start,
    };

    for (const { layer, entries } of results) {
      result[layer] = entries;
      result.totalRetrieved += entries.length;
    }

    logger.info(
      {
        clientId: options.clientId,
        totalRetrieved: result.totalRetrieved,
        retrievalTimeMs: result.retrievalTimeMs,
        perLayer: Object.fromEntries(
          Object.entries(result)
            .filter(([k]) => !["totalRetrieved", "retrievalTimeMs"].includes(k))
            .map(([k, v]) => [k, (v as MemoryEntry[]).length]),
        ),
      },
      "Memory retrieval completed",
    );

    return result;
  }

  /**
   * Write a new entry to the specified memory layer.
   */
  async write(options: MemoryWriteOptions): Promise<string> {
    const entryId = crypto.randomUUID();

    if (options.layer === "working") {
      const key = options.clientId;
      const entries = workingMemoryStore.get(key) ?? [];
      entries.push({
        id: entryId,
        content: options.content,
        embedding: options.embedding,
        score: 1.0,
        source: "working",
        metadata: options.metadata,
        createdAt: new Date().toISOString(),
      });
      workingMemoryStore.set(key, entries);
      return entryId;
    }

    // Write to Supabase
    const db = this.getSupabase();
    if (!db) {
      logger.warn("Supabase not available for memory write");
      return entryId;
    }

    const table = LAYER_TABLES[options.layer as keyof typeof LAYER_TABLES];
    if (!table) {
      logger.warn({ layer: options.layer }, "No table mapping for layer");
      return entryId;
    }

    const { error } = await db.from(table).insert({
      id: entryId,
      client_id: options.clientId,
      campaign_id: options.campaignId ?? null,
      content: options.content,
      embedding: options.embedding ?? null,
      metadata: options.metadata ?? {},
      created_at: new Date().toISOString(),
    });

    if (error) {
      logger.error({ table, error: error.message }, "Memory write failed");
    } else {
      logger.info(
        { layer: options.layer, clientId: options.clientId },
        "Memory entry written",
      );
    }

    return entryId;
  }

  /**
   * Distill episodic memories into semantic knowledge.
   */
  async distill(clientId: string): Promise<number> {
    logger.info({ clientId }, "Memory distillation started");

    const db = this.getSupabase();
    if (!db) return 0;

    const { data: episodicData, error } = await db
      .from("memory_episodic")
      .select("content, metadata, created_at")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error || !episodicData || episodicData.length === 0) {
      logger.info("No episodic memory entries to distill");
      return 0;
    }

    const textToDistill = episodicData
      .map(
        (row: { created_at: string; content: string }) =>
          `Date: ${row.created_at}\nContent: ${row.content}\n`,
      )
      .join("\n\n");

    try {
      // routeLLMCall imported from llm-router
      const llmResult = await routeLLMCall({
        tier: "premium",
        system: `You are the CampaignOS Memory Distillation Agent.
Analyze the provided episodic marketing execution histories and extract generalized, semantic insights.
Look for recurring patterns, performance trends, and audience learnings.
Return 2-3 concise, high-level strategic takeaways.`,
        messages: [{ role: "user", content: textToDistill }],
        thinkingBudget: 0,
      });

      await this.write({
        clientId,
        layer: "semantic",
        content: llmResult.content,
        metadata: {
          source: "distillation_job",
          rawEventsProcessed: episodicData.length,
        },
      });

      logger.info(
        { clientId, eventsProcessed: episodicData.length },
        "Memory distillation completed successfully",
      );
      return episodicData.length;
    } catch (llmError) {
      logger.error(
        { error: String(llmError) },
        "Memory distillation logic failed during LLM call",
      );
      return 0;
    }
  }

  /**
   * Clear working memory for a session.
   */
  clearWorkingMemory(clientId: string): void {
    workingMemoryStore.delete(clientId);
  }

  // ── Private Layer Queries ───────────────────────────────────────────

  private async queryLayer(
    layer: MemoryLayer,
    options: MemoryQueryOptions,
    topK: number,
    minScore: number,
  ): Promise<MemoryEntry[]> {
    if (layer === "working") {
      return this.queryWorkingMemory(options.clientId, topK);
    }

    if (layer === "brand") {
      // Brand memory comes from knowledge_vault filtered by client
      return this.queryVectorTable("knowledge_vault", options, topK, minScore);
    }

    const table = LAYER_TABLES[layer as keyof typeof LAYER_TABLES];
    if (!table) return [];

    // If we have an embedding, do vector similarity search
    if (options.embedding && options.embedding.length > 0) {
      return this.queryVectorTable(table, options, topK, minScore);
    }

    // Fallback: text search
    return this.queryTextSearch(table, options, topK);
  }

  private async queryVectorTable(
    table: string,
    options: MemoryQueryOptions,
    topK: number,
    _minScore: number,
  ): Promise<MemoryEntry[]> {
    const db = this.getSupabase();
    if (!db) return [];

    // Use Supabase RPC for vector similarity search
    // This requires a stored function in PostgreSQL:
    // match_${table}(query_embedding, match_count, filter_client_id)
    const rpcName = `match_${table}`;

    const { data, error } = await db.rpc(rpcName, {
      query_embedding: options.embedding,
      match_count: topK,
      filter_client_id: options.clientId,
    });

    if (error) {
      logger.debug(
        { table, rpc: rpcName, error: error.message },
        "Vector search RPC failed — falling back to text search",
      );
      return this.queryTextSearch(table, options, topK);
    }

    return (data ?? []).map(
      (row: Record<string, unknown>): MemoryEntry => ({
        id: row.id as string,
        content: row.content as string,
        score: (row.similarity as number) ?? 0,
        source: table.replace("memory_", "") as MemoryLayer,
        metadata: row.metadata as Record<string, unknown>,
        createdAt: row.created_at as string,
      }),
    );
  }

  private async queryTextSearch(
    table: string,
    options: MemoryQueryOptions,
    topK: number,
  ): Promise<MemoryEntry[]> {
    const db = this.getSupabase();
    if (!db) return [];

    const { data, error } = await db
      .from(table)
      .select("id, content, metadata, created_at")
      .eq("client_id", options.clientId)
      .order("created_at", { ascending: false })
      .limit(topK);

    if (error) {
      logger.debug({ table, error: error.message }, "Text search failed");
      return [];
    }

    return (data ?? []).map(
      (row: Record<string, unknown>): MemoryEntry => ({
        id: row.id as string,
        content: row.content as string,
        score: 0.5, // No similarity score for text fallback
        source: table.replace("memory_", "") as MemoryLayer,
        metadata: row.metadata as Record<string, unknown>,
        createdAt: row.created_at as string,
      }),
    );
  }

  private queryWorkingMemory(clientId: string, topK: number): MemoryEntry[] {
    const entries = workingMemoryStore.get(clientId) ?? [];
    return entries.slice(-topK);
  }
}

// Export singleton instance
export const memoryOrchestrator = new MemoryOrchestrator();
