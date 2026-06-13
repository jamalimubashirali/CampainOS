import { Injectable, Logger, NotFoundException } from "@nestjs/common";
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

function dbRowToRecord(row: any, campaignCount = 0): ClientRecord {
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
 * Connects directly to Supabase with no in-memory fallbacks.
 */
@Injectable()
export class ClientsService {
  private readonly logger = new Logger(ClientsService.name);

  constructor(private readonly supabase: SupabaseService) {}

  private get db() {
    const client = this.supabase.client;
    if (!client) {
      throw new Error("Supabase database client is not initialized");
    }
    return client;
  }

  // ─── Create ──────────────────────────────────────────────────────────

  async create(dto: CreateClientDto, agencyId: string): Promise<ClientRecord> {
    const brandConfig = {
      industry: dto.industry,
      website: dto.website,
      contactEmail: dto.contactEmail,
    };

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
      this.logger.error("Supabase client insert failed", error);
      throw error;
    }

    const record = dbRowToRecord(data);
    this.logger.log(`Client created in Supabase: ${record.id}`);
    return record;
  }

  // ─── List ────────────────────────────────────────────────────────────

  async findAll(agencyId: string): Promise<ClientRecord[]> {
    const { data, error } = await (this.db as any)
      .from("clients")
      .select("*")
      .eq("agency_id", agencyId)
      .order("onboarded_at", { ascending: false });

    if (error) {
      this.logger.error("Supabase client select failed", error);
      throw error;
    }

    // Fetch campaign counts for each client
    const clientRecords: ClientRecord[] = [];
    for (const row of data) {
      const { count } = await (this.db as any)
        .from("campaigns")
        .select("*", { count: "exact", head: true })
        .eq("client_id", row.id);
      
      clientRecords.push(dbRowToRecord(row, count || 0));
    }

    return clientRecords;
  }

  // ─── Get One ─────────────────────────────────────────────────────────

  async findOne(id: string, agencyId: string): Promise<ClientRecord> {
    const { data, error } = await (this.db as any)
      .from("clients")
      .select("*")
      .eq("id", id)
      .eq("agency_id", agencyId)
      .single();

    if (error || !data) {
      this.logger.error(`Client ${id} not found: ${error?.message}`);
      throw new NotFoundException(`Client ${id} not found`);
    }

    const { count } = await (this.db as any)
      .from("campaigns")
      .select("*", { count: "exact", head: true })
      .eq("client_id", data.id);

    return dbRowToRecord(data, count || 0);
  }

  // ─── Update ──────────────────────────────────────────────────────────

  async update(
    id: string,
    dto: UpdateClientDto,
    agencyId: string,
  ): Promise<ClientRecord> {
    // Verify ownership first
    const existing = await this.findOne(id, agencyId);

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

    const { data, error } = await (this.db as any)
      .from("clients")
      .update(updatePayload)
      .eq("id", id)
      .eq("agency_id", agencyId)
      .select()
      .single();

    if (error || !data) {
      this.logger.error(`Failed to update client ${id}`, error);
      throw error;
    }

    const { count } = await (this.db as any)
      .from("campaigns")
      .select("*", { count: "exact", head: true })
      .eq("client_id", data.id);

    this.logger.log(`Client updated in Supabase: ${id}`);
    return dbRowToRecord(data, count || 0);
  }

  // ─── Delete ──────────────────────────────────────────────────────────

  async remove(id: string, agencyId: string): Promise<void> {
    // Verify ownership
    await this.findOne(id, agencyId);

    const { error } = await (this.db as any)
      .from("clients")
      .delete()
      .eq("id", id)
      .eq("agency_id", agencyId);

    if (error) {
      this.logger.error("Supabase client delete failed", error);
      throw error;
    }

    this.logger.log(`Client deleted from Supabase: ${id}`);
  }

  // ─── Find By Domain (Public Portal) ──────────────────────────────────

  async findByDomain(domain: string) {
    // Standardise domain input (remove http://, https://, www. and trailing slash)
    const cleanDomain = domain
      .replace(/^https?:\/\//i, "")
      .replace(/^www\./i, "")
      .replace(/\/$/, "");

    // Query clients
    const { data: clients, error } = await (this.db as any)
      .from("clients")
      .select("*");

    if (error) {
      this.logger.error(`Failed to fetch clients for domain check: ${error.message}`);
      throw error;
    }

    // Filter in JS to support domain matching variations
    const client = clients.find((c: any) => {
      const site = ((c.brand_config as any)?.website || "")
        .replace(/^https?:\/\//i, "")
        .replace(/^www\./i, "")
        .replace(/\/$/, "");
      return site === cleanDomain;
    });

    if (!client) {
      throw new NotFoundException(`No client found with domain matching ${domain}`);
    }

    // Fetch agency info
    const { data: agency, error: agencyError } = await (this.db as any)
      .from("agencies")
      .select("*")
      .eq("id", client.agency_id)
      .single();

    if (agencyError) {
      this.logger.error(`Failed to fetch agency ${client.agency_id} for client: ${agencyError.message}`);
      throw agencyError;
    }

    // Fetch campaigns
    const { data: campaigns, error: campaignsError } = await (this.db as any)
      .from("campaigns")
      .select("*")
      .eq("client_id", client.id)
      .order("created_at", { ascending: false });

    if (campaignsError) {
      this.logger.error(`Failed to fetch campaigns for client ${client.id}: ${campaignsError.message}`);
      throw campaignsError;
    }

    // Fetch assets
    const { data: assets, error: assetsError } = await (this.db as any)
      .from("assets")
      .select("*")
      .eq("client_id", client.id)
      .order("created_at", { ascending: false });

    if (assetsError) {
      this.logger.error(`Failed to fetch assets for client ${client.id}: ${assetsError.message}`);
      throw assetsError;
    }

    return {
      client: dbRowToRecord(client),
      agency: {
        id: agency.id,
        name: agency.name,
        whiteLabelConfig: agency.white_label_config,
      },
      campaigns: campaigns || [],
      assets: (assets || []).map((row: any) => ({
        id: row.id,
        campaignId: row.campaign_id,
        type: row.type,
        contentUrl: row.content_url,
        contentText: row.content_text,
        performanceScore: row.performance_score,
        metadata: row.metadata,
        createdAt: row.created_at,
      })),
    };
  }
}
