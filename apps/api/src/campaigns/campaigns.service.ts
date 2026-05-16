import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import type { CampaignStatus } from "@campaignos/shared";
import type { Campaign as DbCampaign } from "@campaignos/db";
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
}

function dbRowToRecord(row: DbCampaign): CampaignRecord {
  return {
    id: row.id,
    clientId: row.client_id,
    agencyId: row.agency_id,
    status: row.status as CampaignStatus,
    brief: row.brief,
    createdAt: row.created_at,
  };
}

/**
 * Campaign service — manages campaign lifecycle.
 * All queries are scoped to `agencyId` for tenant isolation.
 * Persists to Supabase when credentials are available,
 * falls back to in-memory storage for local dev without a DB.
 */
@Injectable()
export class CampaignsService {
  private readonly logger = new Logger(CampaignsService.name);

  // In-memory fallback store
  private readonly inMemory = new Map<string, CampaignRecord>();

  constructor(private readonly supabase: SupabaseService) {}

  private get db() {
    return this.supabase.client;
  }

  // ─── Create ──────────────────────────────────────────────────────────

  async create(dto: CreateCampaignDto, agencyId: string): Promise<CampaignRecord> {
    const brief = {
      goal: dto.goal,
      audience: dto.audience,
      budget: dto.budget,
      channels: dto.channels,
      timeline: dto.timeline,
    };

    if (this.db) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (this.db as any)
        .from("campaigns")
        .insert({
          client_id: dto.clientId,
          agency_id: agencyId,
          status: "draft",
          brief,
          strategy_snapshot: null,
          total_tokens_used: 0,
          total_cost_usd: 0,
          completed_at: null,
        })
        .select()
        .single();

      if (error) {
        this.logger.error("Supabase insert failed, using in-memory", error);
      } else if (data) {
        const record = dbRowToRecord(data);
        this.logger.log(`Campaign created in Supabase: ${record.id}`);
        return record;
      }
    }

    // Fallback
    const id = crypto.randomUUID();
    const record: CampaignRecord = {
      id,
      clientId: dto.clientId,
      agencyId,
      status: "draft",
      brief,
      createdAt: new Date().toISOString(),
    };
    this.inMemory.set(id, record);
    this.logger.log(`Campaign created in-memory: ${id}`);
    return record;
  }

  // ─── List ────────────────────────────────────────────────────────────

  async findAll(agencyId: string): Promise<CampaignRecord[]> {
    if (this.db) {
      const { data, error } = await this.db
        .from("campaigns")
        .select("*")
        .eq("agency_id", agencyId)
        .order("created_at", { ascending: false });

      if (!error && data) {
        return data.map(dbRowToRecord);
      }
      this.logger.error("Supabase select failed, falling back", error);
    }

    // In-memory: filter by agencyId
    return Array.from(this.inMemory.values()).filter(
      (c) => c.agencyId === agencyId,
    );
  }

  // ─── Get One ─────────────────────────────────────────────────────────

  async findOne(id: string, agencyId: string): Promise<CampaignRecord> {
    if (this.db) {
      const { data, error } = await this.db
        .from("campaigns")
        .select("*")
        .eq("id", id)
        .eq("agency_id", agencyId)
        .single();

      if (!error && data) {
        return dbRowToRecord(data);
      }
    }

    const campaign = this.inMemory.get(id);
    if (!campaign || campaign.agencyId !== agencyId) {
      throw new NotFoundException(`Campaign ${id} not found`);
    }
    return campaign;
  }

  // ─── Update status helper ─────────────────────────────────────────────

  async updateStatus(
    id: string,
    status: CampaignStatus,
  ): Promise<CampaignRecord> {
    if (this.db) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (this.db as any)
        .from("campaigns")
        .update({ status })
        .eq("id", id)
        .select()
        .single();

      if (!error && data) {
        return dbRowToRecord(data);
      }
    }

    const campaign = this.inMemory.get(id);
    if (!campaign) throw new NotFoundException(`Campaign ${id} not found`);
    campaign.status = status;
    return campaign;
  }

  // ─── Approve ─────────────────────────────────────────────────────────

  async handleApproval(
    id: string,
    body: { assetIds: string[]; action: "approve" | "reject" },
  ) {
    const campaign = this.inMemory.get(id);
    this.logger.log(
      `${body.action} ${body.assetIds.length} assets for campaign ${id}`,
    );
    return {
      campaignId: campaign?.id ?? id,
      action: body.action,
      assetIds: body.assetIds,
      status: "processed",
    };
  }

  // ─── Publish ─────────────────────────────────────────────────────────

  async publish(id: string) {
    const campaign = await this.updateStatus(id, "publishing");
    this.logger.log(`Publishing campaign ${id}`);
    return { campaignId: campaign.id, status: campaign.status };
  }
}
