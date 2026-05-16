import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import type { Client as DbClient } from "@campaignos/db";
import { SupabaseService } from "../supabase/supabase.service";
import { CreateClientDto, UpdateClientDto } from "./dto/client.dto";

/** Shape of a client record as returned by the API */
export interface ClientRecord {
  id: string;
  name: string;
  agencyId: string;
  industry?: string;
  website?: string;
  contactEmail?: string;
  campaigns: number;
  status: "active" | "inactive";
  createdAt: string;
}

function dbRowToRecord(row: DbClient, campaignCount = 0): ClientRecord {
  const brandConfig = (row.brand_config ?? {}) as Record<string, unknown>;
  return {
    id: row.id,
    name: row.name,
    agencyId: row.agency_id,
    industry: brandConfig.industry as string | undefined,
    website: brandConfig.website as string | undefined,
    contactEmail: brandConfig.contactEmail as string | undefined,
    campaigns: campaignCount,
    status: "active",
    createdAt: row.onboarded_at,
  };
}

/**
 * Clients service — CRUD operations for client accounts.
 * All queries scoped to agencyId for tenant isolation.
 * Falls back to in-memory when Supabase is unavailable.
 */
@Injectable()
export class ClientsService {
  private readonly logger = new Logger(ClientsService.name);
  private readonly inMemory = new Map<string, ClientRecord>();

  constructor(private readonly supabase: SupabaseService) {}

  private get db() {
    return this.supabase.client;
  }

  // ─── Create ──────────────────────────────────────────────────────────

  async create(dto: CreateClientDto, agencyId: string): Promise<ClientRecord> {
    const brandConfig = {
      industry: dto.industry,
      website: dto.website,
      contactEmail: dto.contactEmail,
    };

    if (this.db) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (this.db as any)
        .from("clients")
        .insert({
          agency_id: agencyId,
          name: dto.name,
          brand_config: brandConfig,
        })
        .select()
        .single();

      if (error) {
        this.logger.error("Supabase client insert failed, using in-memory", error);
      } else if (data) {
        const record = dbRowToRecord(data);
        this.logger.log(`Client created in Supabase: ${record.id}`);
        return record;
      }
    }

    // Fallback
    const id = crypto.randomUUID();
    const record: ClientRecord = {
      id,
      name: dto.name,
      agencyId,
      industry: dto.industry,
      website: dto.website,
      contactEmail: dto.contactEmail,
      campaigns: 0,
      status: "active",
      createdAt: new Date().toISOString(),
    };
    this.inMemory.set(id, record);
    this.logger.log(`Client created in-memory: ${id}`);
    return record;
  }

  // ─── List ────────────────────────────────────────────────────────────

  async findAll(agencyId: string): Promise<ClientRecord[]> {
    if (this.db) {
      const { data, error } = await this.db
        .from("clients")
        .select("*")
        .eq("agency_id", agencyId)
        .order("onboarded_at", { ascending: false });

      if (!error && data) {
        // TODO: Join campaigns table for accurate count per client
        return data.map((row) => dbRowToRecord(row));
      }
      this.logger.error("Supabase client select failed, falling back", error);
    }

    return Array.from(this.inMemory.values()).filter(
      (c) => c.agencyId === agencyId,
    );
  }

  // ─── Get One ─────────────────────────────────────────────────────────

  async findOne(id: string, agencyId: string): Promise<ClientRecord> {
    if (this.db) {
      const { data, error } = await this.db
        .from("clients")
        .select("*")
        .eq("id", id)
        .eq("agency_id", agencyId)
        .single();

      if (!error && data) {
        return dbRowToRecord(data);
      }
    }

    const client = this.inMemory.get(id);
    if (!client || client.agencyId !== agencyId) {
      throw new NotFoundException(`Client ${id} not found`);
    }
    return client;
  }

  // ─── Update ──────────────────────────────────────────────────────────

  async update(
    id: string,
    dto: UpdateClientDto,
    agencyId: string,
  ): Promise<ClientRecord> {
    // Verify ownership first
    const existing = await this.findOne(id, agencyId);

    if (this.db) {
      const updatePayload: Record<string, unknown> = {};
      if (dto.name) updatePayload.name = dto.name;

      // Merge into existing brand_config
      const brandConfig: Record<string, unknown> = {};
      if (dto.industry !== undefined) brandConfig.industry = dto.industry;
      if (dto.website !== undefined) brandConfig.website = dto.website;
      if (dto.contactEmail !== undefined) brandConfig.contactEmail = dto.contactEmail;

      if (Object.keys(brandConfig).length > 0) {
        updatePayload.brand_config = {
          industry: existing.industry,
          website: existing.website,
          contactEmail: existing.contactEmail,
          ...brandConfig,
        };
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (this.db as any)
        .from("clients")
        .update(updatePayload)
        .eq("id", id)
        .eq("agency_id", agencyId)
        .select()
        .single();

      if (!error && data) {
        this.logger.log(`Client updated in Supabase: ${id}`);
        return dbRowToRecord(data);
      }
    }

    // In-memory update
    if (dto.name) existing.name = dto.name;
    if (dto.industry !== undefined) existing.industry = dto.industry;
    if (dto.website !== undefined) existing.website = dto.website;
    if (dto.contactEmail !== undefined) existing.contactEmail = dto.contactEmail;
    this.inMemory.set(id, existing);
    this.logger.log(`Client updated in-memory: ${id}`);
    return existing;
  }

  // ─── Delete ──────────────────────────────────────────────────────────

  async remove(id: string, agencyId: string): Promise<void> {
    // Verify ownership
    await this.findOne(id, agencyId);

    if (this.db) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.db as any)
        .from("clients")
        .delete()
        .eq("id", id)
        .eq("agency_id", agencyId);

      if (!error) {
        this.logger.log(`Client deleted from Supabase: ${id}`);
        return;
      }
      this.logger.error("Supabase client delete failed", error);
    }

    this.inMemory.delete(id);
    this.logger.log(`Client deleted from in-memory: ${id}`);
  }
}
