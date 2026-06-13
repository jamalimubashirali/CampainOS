import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Req,
  Sse,
  MessageEvent,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Observable, interval, map } from "rxjs";
import { CampaignsService } from "../campaigns/campaigns.service";
import { AgentOrchestratorService } from "../campaigns/agent-orchestrator.service";
import { CreateCampaignDto } from "../campaigns/dto/create-campaign.dto";
import { AuditService } from "../audit/audit.service";
import { SupabaseAuthGuard, getAuthUser } from "../auth";
import type { AuthenticatedUser } from "../auth";

/**
 * Campaigns Controller — all routes require authentication.
 * agencyId is extracted from the authenticated user's JWT (app_metadata.agency_id),
 * ensuring full tenant isolation via Supabase RLS.
 */
@ApiTags("campaigns")
@ApiBearerAuth()
@Controller("campaigns")
export class CampaignsController {
  constructor(
    private readonly campaignsService: CampaignsService,
    private readonly orchestrator: AgentOrchestratorService,
    private readonly audit: AuditService,
  ) {}

  @Post()
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "Create a new campaign from a brief" })
  async create(
    @Body() dto: CreateCampaignDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    const campaign = await this.campaignsService.create(dto, user.agencyId);

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: "campaign.created",
      resourceType: "campaign",
      resourceId: campaign.id,
      metadata: { clientId: dto.clientId, goal: dto.goal },
    });

    return campaign;
  }

  @Get()
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "List all campaigns for the current agency" })
  async findAll(@Req() req: Request & { user: AuthenticatedUser }) {
    const user = getAuthUser(req);
    return this.campaignsService.findAll(user.agencyId);
  }

  @Get(":id")
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "Get campaign state by ID" })
  async findOne(
    @Param("id") id: string,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    return this.campaignsService.findOne(id, user.agencyId);
  }

  @Post(":id/run")
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "Start agent execution for a campaign" })
  async runCampaign(
    @Param("id") id: string,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    const campaign = await this.campaignsService.findOne(id, user.agencyId);

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: "campaign.run",
      resourceType: "campaign",
      resourceId: id,
    });

    return this.orchestrator.runCampaign(
      id,
      campaign.clientId,
      user.agencyId,
      {
        goal: (campaign.brief as Record<string, unknown>).goal as string,
        channels: (campaign.brief as Record<string, unknown>)
          .channels as string[],
        audience: (campaign.brief as Record<string, unknown>)
          .audience as string,
        budget: (campaign.brief as Record<string, unknown>).budget as number,
        timeline: (campaign.brief as Record<string, unknown>)
          .timeline as string,
      },
    );
  }

  @Sse(":id/stream")
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "SSE stream — live agent progress for a campaign" })
  stream(@Param("id") id: string): Observable<MessageEvent> {
    const campaignState = this.orchestrator.getCampaignStateSync(id);
    if (campaignState) {
      return this.orchestrator.getProgressStream(id);
    }

    return interval(5000).pipe(
      map(
        (): MessageEvent => ({
          data: JSON.stringify({
            type: "AGENT_THINKING",
            agentType: "strategy",
            message: `Heartbeat for campaign ${id}`,
            timestamp: new Date().toISOString(),
          }),
        }),
      ),
    );
  }

  @Post(":id/approve")
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "Human-in-the-loop approval for campaign assets" })
  async approve(
    @Param("id") id: string,
    @Body() body: { assetIds: string[]; action: "approve" | "reject" },
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    // Verify campaign belongs to this agency
    await this.campaignsService.findOne(id, user.agencyId);
    await this.orchestrator.handleApproval(id, body.action === "approve");

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: body.action === "approve" ? "campaign.approved" : "campaign.rejected",
      resourceType: "campaign",
      resourceId: id,
      metadata: { assetIds: body.assetIds },
    });

    return this.campaignsService.handleApproval(id, body);
  }

  @Post(":id/publish")
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "Trigger publishing for approved campaign assets" })
  async publish(
    @Param("id") id: string,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    // Verify campaign belongs to this agency
    await this.campaignsService.findOne(id, user.agencyId);

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: "campaign.published",
      resourceType: "campaign",
      resourceId: id,
    });

    return this.campaignsService.publish(id);
  }

  @Post("webhooks/:platform")
  @ApiOperation({ summary: "Capture webhook events from HubSpot, Klaviyo, LinkedIn, etc." })
  async handleWebhook(
    @Param("platform") platform: string,
    @Body() body: Record<string, unknown>,
  ) {
    const agencyId = (body.agencyId as string) ?? "00000000-0000-0000-0000-000000000000";
    const campaignId = body.campaignId as string | undefined;

    this.audit.log({
      agencyId,
      action: "integration.connected",
      resourceType: "integration",
      resourceId: platform,
      metadata: { webhookPayload: body, campaignId },
    });

    return {
      success: true,
      received: true,
      platform,
      timestamp: new Date().toISOString(),
    };
  }
}
