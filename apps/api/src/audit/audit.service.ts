import { Injectable, Logger } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";

/**
 * Structured audit log entry — append-only, immutable.
 * All entries are scoped to an agency for multi-tenant isolation.
 */
export interface AuditEntry {
  id?: string;
  agencyId: string;
  userId?: string;
  action: AuditAction;
  resourceType: AuditResourceType;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  timestamp: string;
}

export type AuditAction =
  | "campaign.created"
  | "campaign.run"
  | "campaign.published"
  | "campaign.approved"
  | "campaign.rejected"
  | "campaign.deleted"
  | "client.created"
  | "client.updated"
  | "client.deleted"
  | "billing.checkout"
  | "billing.plan_changed"
  | "billing.payment_succeeded"
  | "billing.payment_failed"
  | "auth.login"
  | "auth.logout"
  | "auth.password_changed"
  | "settings.updated"
  | "integration.connected"
  | "integration.disconnected";

export type AuditResourceType =
  | "campaign"
  | "client"
  | "billing"
  | "auth"
  | "settings"
  | "integration";

/**
 * AuditService — immutable, append-only audit trail.
 *
 * Design principles:
 * - All entries are INSERT-only (no updates or deletes)
 * - Entries are structured for querying and compliance (SOC 2, GDPR)
 * - Falls back to structured logging when Supabase is unavailable
 * - Batching support for high-throughput scenarios
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private readonly buffer: AuditEntry[] = [];
  private flushTimer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly supabase: SupabaseService) {
    // Auto-flush buffer every 5 seconds
    this.flushTimer = setInterval(() => this.flush(), 5000);
  }

  private get db() {
    return this.supabase.client;
  }

  /**
   * Record an audit event. Non-blocking — buffers entries
   * and flushes in batches for performance.
   */
  log(entry: Omit<AuditEntry, "id" | "timestamp">): void {
    const fullEntry: AuditEntry = {
      ...entry,
      timestamp: new Date().toISOString(),
    };

    this.buffer.push(fullEntry);
    this.logger.log(
      `[AUDIT] ${entry.action} | agency=${entry.agencyId} resource=${entry.resourceType}:${entry.resourceId ?? "n/a"}`,
    );

    // Flush immediately if buffer gets large
    if (this.buffer.length >= 50) {
      void this.flush();
    }
  }

  /**
   * Flush buffered audit entries to the database.
   */
  async flush(): Promise<void> {
    if (this.buffer.length === 0) return;

    const entries = this.buffer.splice(0, this.buffer.length);

    if (this.db) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await (this.db as any)
          .from("audit_log")
          .insert(
            entries.map((e) => ({
              agency_id: e.agencyId,
              user_id: e.userId ?? null,
              action: e.action,
              resource_type: e.resourceType,
              resource_id: e.resourceId ?? null,
              metadata: e.metadata ?? {},
              ip_address: e.ip ?? null,
              created_at: e.timestamp,
            })),
          );

        if (error) {
          this.logger.warn(
            `Audit flush to Supabase failed (${entries.length} entries): ${error.message}`,
          );
          // Entries are already logged to stdout via structured logging
        } else {
          this.logger.debug(`Flushed ${entries.length} audit entries to DB`);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown";
        this.logger.warn(`Audit flush exception: ${message}`);
      }
    }
    // Entries are always logged to structured logger regardless of DB
  }

  /**
   * Query audit log entries for an agency.
   * Supports pagination and filtering by action/resource.
   */
  async query(
    agencyId: string,
    options: {
      action?: AuditAction;
      resourceType?: AuditResourceType;
      limit?: number;
      offset?: number;
    } = {},
  ): Promise<AuditEntry[]> {
    const { action, resourceType, limit = 50, offset = 0 } = options;

    if (this.db) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let query = (this.db as any)
        .from("audit_log")
        .select("*")
        .eq("agency_id", agencyId)
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);

      if (action) query = query.eq("action", action);
      if (resourceType) query = query.eq("resource_type", resourceType);

      const { data, error } = await query;

      if (!error && data) {
        return data.map(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (row: any): AuditEntry => ({
            id: row.id,
            agencyId: row.agency_id,
            userId: row.user_id,
            action: row.action,
            resourceType: row.resource_type,
            resourceId: row.resource_id,
            metadata: row.metadata,
            ip: row.ip_address,
            timestamp: row.created_at,
          }),
        );
      }
    }

    // Fallback: return from buffer (limited utility)
    return this.buffer
      .filter((e) => e.agencyId === agencyId)
      .slice(offset, offset + limit);
  }

  /**
   * Cleanup on module destroy — flush remaining entries.
   */
  async onModuleDestroy(): Promise<void> {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    await this.flush();
  }
}
