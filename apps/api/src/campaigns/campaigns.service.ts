import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import type { CampaignStatus } from "@campaignos/shared";
import { SupabaseService } from "../supabase/supabase.service";
import { CreateCampaignDto } from "./dto/create-campaign.dto";

/** Shape of a campaign record as returned by the API */
export interface CampaignRecord {
  id: string;
  clientId: string;
  agencyId: string;
  status: CampaignStatus;
  brief: Record<string, unknown>;
  createdAt: string;
  assets?: any[];
}

function dbRowToRecord(row: any): CampaignRecord {
  return {
    id: row.id,
    clientId: row.client_id,
    agencyId: row.agency_id || row.clients?.agency_id || row.client?.agency_id || "",
    status: row.status as CampaignStatus,
    brief: row.brief,
    createdAt: row.created_at,
  };
}

/**
 * Campaign service — manages campaign lifecycle.
 * All queries are scoped to `agencyId` for tenant isolation.
 * Persists directly to Supabase with no in-memory fallbacks.
 */
@Injectable()
export class CampaignsService {
  private readonly logger = new Logger(CampaignsService.name);

  constructor(private readonly supabase: SupabaseService) {}

  private get db() {
    const client = this.supabase.client;
    if (!client) {
      throw new Error("Supabase database client is not initialized");
    }
    return client;
  }

  // ─── Create ──────────────────────────────────────────────────────────

  async create(dto: CreateCampaignDto, agencyId: string): Promise<CampaignRecord> {
    // Verify client belongs to this agency
    const { data: client, error: clientError } = await (this.db as any)
      .from("clients")
      .select("id")
      .eq("id", dto.clientId)
      .eq("agency_id", agencyId)
      .single();

    if (clientError || !client) {
      this.logger.error(`Client ${dto.clientId} not found or does not belong to agency ${agencyId}`);
      throw new NotFoundException(`Client ${dto.clientId} not found or unauthorized`);
    }

    const brief = {
      goal: dto.goal,
      audience: dto.audience,
      budget: dto.budget,
      channels: dto.channels,
      timeline: dto.timeline,
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.db as any)
      .from("campaigns")
      .insert({
        client_id: dto.clientId,
        status: "draft",
        brief,
        strategy_snapshot: null,
        total_tokens_used: 0,
        total_cost_usd: 0,
        completed_at: null,
      })
      .select("*, clients(agency_id)")
      .single();

    if (error) {
      this.logger.error("Supabase insert failed", error);
      throw error;
    }

    const record = dbRowToRecord(data);
    this.logger.log(`Campaign created in Supabase: ${record.id}`);
    return record;
  }

  // ─── List ────────────────────────────────────────────────────────────

  async findAll(agencyId: string): Promise<CampaignRecord[]> {
    const { data, error } = await (this.db as any)
      .from("campaigns")
      .select("*, clients!inner(agency_id)")
      .eq("clients.agency_id", agencyId)
      .order("created_at", { ascending: false });

    if (error) {
      this.logger.error("Supabase select failed", error);
      throw error;
    }

    return (data ?? []).map(dbRowToRecord);
  }

  // ─── Get One ─────────────────────────────────────────────────────────

  async findOne(id: string, agencyId: string): Promise<CampaignRecord> {
    const { data, error } = await (this.db as any)
      .from("campaigns")
      .select("*, clients!inner(agency_id)")
      .eq("id", id)
      .eq("clients.agency_id", agencyId)
      .single();

    if (error || !data) {
      this.logger.error(`Campaign ${id} not found: ${error?.message}`);
      throw new NotFoundException(`Campaign ${id} not found`);
    }

    const { data: assets } = await (this.db as any)
      .from("assets")
      .select("*")
      .eq("campaign_id", id);

    const record = dbRowToRecord(data);
    record.assets = assets || [];
    return record;
  }

  // ─── Get One Public (without agency isolation guard) ─────────────────

  async findOnePublic(id: string): Promise<CampaignRecord> {
    const { data, error } = await (this.db as any)
      .from("campaigns")
      .select("*, clients(agency_id)")
      .eq("id", id)
      .single();

    if (error || !data) {
      this.logger.error(`Campaign ${id} not found: ${error?.message}`);
      throw new NotFoundException(`Campaign ${id} not found`);
    }

    const { data: assets } = await (this.db as any)
      .from("assets")
      .select("*")
      .eq("campaign_id", id);

    const record = dbRowToRecord(data);
    record.assets = assets || [];
    return record;
  }

  // ─── Update status helper ─────────────────────────────────────────────

  async updateStatus(
    id: string,
    status: CampaignStatus,
  ): Promise<CampaignRecord> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.db as any)
      .from("campaigns")
      .update({ status })
      .eq("id", id)
      .select("*, clients(agency_id)")
      .single();

    if (error || !data) {
      this.logger.error(`Failed to update campaign status ${id}`, error);
      throw new NotFoundException(`Campaign ${id} not found`);
    }

    return dbRowToRecord(data);
  }

  // ─── Approve ─────────────────────────────────────────────────────────

  async handleApproval(
    id: string,
    body: { assetIds: string[]; action: "approve" | "reject" },
  ) {
    const status = body.action === "approve" ? "publishing" : "failed";
    this.logger.log(
      `${body.action} ${body.assetIds.length} assets for campaign ${id}`,
    );
    await this.updateStatus(id, status);
    return {
      campaignId: id,
      action: body.action,
      assetIds: body.assetIds,
      status,
    };
  }

  // ─── Publish ─────────────────────────────────────────────────────────

  async publish(id: string) {
    const campaign = await this.updateStatus(id, "publishing");
    this.logger.log(`Publishing campaign ${id}`);
    return { campaignId: campaign.id, status: campaign.status };
  }
}
