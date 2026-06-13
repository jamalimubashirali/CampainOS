import { Injectable, Logger } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";

@Injectable()
export class MemoryService {
  private readonly logger = new Logger(MemoryService.name);

  constructor(private readonly supabase: SupabaseService) {}

  private get db() {
    const client = this.supabase.client;
    if (!client) {
      throw new Error("Supabase database client is not initialized");
    }
    return client;
  }

  async getStats(agencyId: string) {
    // Fetch client IDs for this agency
    const { data: clients, error: clientsErr } = await (this.db as any)
      .from("clients")
      .select("id")
      .eq("agency_id", agencyId);

    if (clientsErr) {
      this.logger.error("Failed to fetch clients for memory stats", clientsErr);
      throw clientsErr;
    }

    const clientIds = (clients || []).map((c: any) => c.id);

    if (clientIds.length === 0) {
      return {
        episodic: 0,
        semantic: 0,
        procedural: 0,
        knowledgeVault: 0,
      };
    }

    // 1. Episodic count
    const { count: episodic, error: epErr } = await (this.db as any)
      .from("memory_episodic")
      .select("*", { count: "exact", head: true })
      .in("client_id", clientIds);

    if (epErr) this.logger.error("Failed to fetch episodic count", epErr);

    // 2. Semantic count
    const { count: semantic, error: semErr } = await (this.db as any)
      .from("memory_semantic")
      .select("*", { count: "exact", head: true })
      .in("client_id", clientIds);

    if (semErr) this.logger.error("Failed to fetch semantic count", semErr);

    // 3. Procedural count (scoped to agency clients or agency id)
    const { count: procedural, error: procErr } = await (this.db as any)
      .from("memory_procedural")
      .select("*", { count: "exact", head: true })
      .or(`scope_id.in.(${clientIds.join(",")}),scope_id.eq.${agencyId}`);

    if (procErr) this.logger.error("Failed to fetch procedural count", procErr);

    // 4. Knowledge Vault count (platform-wide)
    const { count: knowledgeVault, error: kvErr } = await (this.db as any)
      .from("knowledge_vault")
      .select("*", { count: "exact", head: true });

    if (kvErr) this.logger.error("Failed to fetch knowledge vault count", kvErr);

    return {
      episodic: episodic || 0,
      semantic: semantic || 0,
      procedural: procedural || 0,
      knowledgeVault: knowledgeVault || 0,
    };
  }

  async getRecentLogs(agencyId: string) {
    const { data: clients, error: clientsErr } = await (this.db as any)
      .from("clients")
      .select("id, name")
      .eq("agency_id", agencyId);

    if (clientsErr) {
      this.logger.error("Failed to fetch clients for memory logs", clientsErr);
      throw clientsErr;
    }

    const clientMap = new Map((clients || []).map((c: any) => [c.id, c.name] as [string, string]));
    const clientIds = Array.from(clientMap.keys());

    if (clientIds.length === 0) {
      return [];
    }

    const { data: logs, error: logsErr } = await (this.db as any)
      .from("memory_episodic")
      .select("id, client_id, campaign_id, event_type, content, agent_id, created_at")
      .in("client_id", clientIds)
      .order("created_at", { ascending: false })
      .limit(20);

    if (logsErr) {
      this.logger.error("Failed to fetch episodic memory logs", logsErr);
      throw logsErr;
    }

    return (logs || []).map((row: any) => ({
      id: row.id,
      clientName: clientMap.get(row.client_id) || "Unknown Client",
      campaignId: row.campaign_id,
      eventType: row.event_type,
      content: row.content,
      agentId: row.agent_id,
      createdAt: row.created_at,
    }));
  }
}
