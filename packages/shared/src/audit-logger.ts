/**
 * @campaignos/shared — AuditLogger
 * Writes immutable audit log entries to the `audit_logs` table.
 * Called from BaseAgent and MCPBus on every significant action.
 * Uses the service-role client to bypass RLS (logs are written server-side).
 */

// Minimal structural type — avoids coupling packages/shared to @supabase/supabase-js
interface SupabaseInsertable {
  from: (table: string) => {
    insert: (
      row: Record<string, unknown>,
    ) => Promise<{ error: { message: string } | null }>;
  };
}

export type AuditActorType = "agent" | "user" | "system" | "mcp";
export type AuditSeverity = "info" | "warn" | "error" | "critical";

export interface AuditLogEntry {
  agency_id?: string;
  client_id?: string;
  actor_type: AuditActorType;
  actor_id: string;
  action: string;
  resource_type?: string;
  resource_id?: string;
  payload?: Record<string, unknown>;
  severity?: AuditSeverity;
}

export class AuditLogger {
  constructor(
    // Accept a pre-built Supabase service-role client
    private readonly db: SupabaseInsertable,
  ) {}

  async log(entry: AuditLogEntry): Promise<void> {
    const { error } = await this.db.from("audit_logs").insert({
      agency_id: entry.agency_id ?? null,
      client_id: entry.client_id ?? null,
      actor_type: entry.actor_type,
      actor_id: entry.actor_id,
      action: entry.action,
      resource_type: entry.resource_type ?? null,
      resource_id: entry.resource_id ?? null,
      payload: entry.payload ?? {},
      severity: entry.severity ?? "info",
    });

    if (error) {
      // Don't throw — audit logging must never crash the main workflow
      console.error("[AuditLogger] Failed to write audit log:", error.message);
    }
  }

  /** Convenience helpers */
  async agentAction(
    actorId: string,
    action: string,
    agencyId: string,
    clientId: string,
    payload?: Record<string, unknown>,
  ) {
    return this.log({
      actor_type: "agent",
      actor_id: actorId,
      action,
      agency_id: agencyId,
      client_id: clientId,
      resource_type: "agent",
      resource_id: actorId,
      payload,
    });
  }

  async mcpAction(
    platform: string,
    tool: string,
    clientId: string,
    agencyId: string,
    result: "success" | "error",
    payload?: Record<string, unknown>,
  ) {
    return this.log({
      actor_type: "mcp",
      actor_id: platform,
      action: `mcp.${tool}`,
      resource_type: "integration",
      resource_id: platform,
      client_id: clientId,
      agency_id: agencyId,
      severity: result === "error" ? "error" : "info",
      payload,
    });
  }

  async memoryAccess(
    agentId: string,
    operation: "read" | "write",
    layer: string,
    clientId: string,
    agencyId: string,
  ) {
    return this.log({
      actor_type: "agent",
      actor_id: agentId,
      action: `memory.${operation}`,
      resource_type: `memory_${layer}`,
      client_id: clientId,
      agency_id: agencyId,
    });
  }
}
