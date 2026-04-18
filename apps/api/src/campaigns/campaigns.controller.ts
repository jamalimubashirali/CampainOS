import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Sse,
  MessageEvent,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Observable, interval, map } from "rxjs";
import { CampaignsService } from "../campaigns/campaigns.service";
import { AgentOrchestratorService } from "../campaigns/agent-orchestrator.service";
import { CreateCampaignDto } from "../campaigns/dto/create-campaign.dto";

@ApiTags("campaigns")
@ApiBearerAuth()
@Controller("campaigns")
export class CampaignsController {
  constructor(
    private readonly campaignsService: CampaignsService,
    private readonly orchestrator: AgentOrchestratorService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Create a new campaign from a brief" })
  create(@Body() dto: CreateCampaignDto) {
    return this.campaignsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "List all campaigns for the current agency" })
  findAll() {
    return this.campaignsService.findAll();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get campaign state by ID" })
  findOne(@Param("id") id: string) {
    return this.campaignsService.findOne(id);
  }

  @Post(":id/run")
  @ApiOperation({ summary: "Start agent execution for a campaign" })
  async runCampaign(@Param("id") id: string) {
    const campaign = this.campaignsService.findOne(id);
    return this.orchestrator.runCampaign(
      id,
      campaign.clientId,
      "default-agency", // TODO: extract from auth context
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
  @ApiOperation({ summary: "SSE stream — live agent progress for a campaign" })
  stream(@Param("id") id: string): Observable<MessageEvent> {
    // Try to get real orchestrator stream first
    const campaignState = this.orchestrator.getCampaignState(id);
    if (campaignState) {
      return this.orchestrator.getProgressStream(id);
    }

    // Fallback: heartbeat every 5s until campaign is running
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
  @ApiOperation({ summary: "Human-in-the-loop approval for campaign assets" })
  async approve(
    @Param("id") id: string,
    @Body() body: { assetIds: string[]; action: "approve" | "reject" },
  ) {
    // Notify orchestrator of approval
    await this.orchestrator.handleApproval(id, body.action === "approve");
    return this.campaignsService.handleApproval(id, body);
  }

  @Post(":id/publish")
  @ApiOperation({ summary: "Trigger publishing for approved campaign assets" })
  publish(@Param("id") id: string) {
    return this.campaignsService.publish(id);
  }
}
