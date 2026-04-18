import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import type { CampaignStatus } from "@campaignos/shared";
import { CreateCampaignDto } from "./dto/create-campaign.dto";

/**
 * Campaign service — manages campaign lifecycle.
 * In Phase 1 this uses in-memory storage; later replaced by Supabase.
 */
@Injectable()
export class CampaignsService {
  private readonly logger = new Logger(CampaignsService.name);

  // Temporary in-memory store — replaced by Supabase in Step 3
  private readonly campaigns = new Map<
    string,
    {
      id: string;
      clientId: string;
      status: CampaignStatus;
      brief: Record<string, unknown>;
      createdAt: string;
    }
  >();

  create(dto: CreateCampaignDto) {
    const id = crypto.randomUUID();
    const campaign = {
      id,
      clientId: dto.clientId,
      status: "draft" as CampaignStatus,
      brief: {
        goal: dto.goal,
        audience: dto.audience,
        budget: dto.budget,
        channels: dto.channels,
        timeline: dto.timeline,
      },
      createdAt: new Date().toISOString(),
    };

    this.campaigns.set(id, campaign);
    this.logger.log(`Campaign created: ${id}`);
    return campaign;
  }

  findAll() {
    return Array.from(this.campaigns.values());
  }

  findOne(id: string) {
    const campaign = this.campaigns.get(id);
    if (!campaign) {
      throw new NotFoundException(`Campaign ${id} not found`);
    }
    return campaign;
  }

  handleApproval(
    id: string,
    body: { assetIds: string[]; action: "approve" | "reject" },
  ) {
    const campaign = this.findOne(id);
    this.logger.log(
      `${body.action} ${body.assetIds.length} assets for campaign ${id}`,
    );
    return {
      campaignId: campaign.id,
      action: body.action,
      assetIds: body.assetIds,
      status: "processed",
    };
  }

  publish(id: string) {
    const campaign = this.findOne(id);
    campaign.status = "publishing";
    this.logger.log(`Publishing campaign ${id}`);
    return { campaignId: campaign.id, status: campaign.status };
  }
}
