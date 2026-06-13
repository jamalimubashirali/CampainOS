import { Controller, Get, Post, Param, Body } from "@nestjs/common";
import { ApiTags, ApiOperation } from "@nestjs/swagger";
import { ClientsService } from "./clients.service";
import { CampaignsService } from "../campaigns/campaigns.service";
import { AgentOrchestratorService } from "../campaigns/agent-orchestrator.service";

@ApiTags("clients-public")
@Controller("clients/public")
export class ClientsPublicController {
  constructor(
    private readonly clientsService: ClientsService,
    private readonly campaignsService: CampaignsService,
    private readonly orchestrator: AgentOrchestratorService,
  ) {}

  @Get("by-domain/:domain")
  @ApiOperation({ summary: "Get public client details and campaigns by domain" })
  async findByDomain(@Param("domain") domain: string) {
    return this.clientsService.findByDomain(domain);
  }

  @Post("campaigns/:id/approve")
  @ApiOperation({ summary: "Public human-in-the-loop approval for campaign assets" })
  async publicApprove(
    @Param("id") id: string,
    @Body() body: { action: "approve" | "reject"; feedback?: string; assetIds: string[] },
  ) {
    // Validate campaign exists publicly
    await this.campaignsService.findOnePublic(id);

    // Update state and resume agent loop
    await this.orchestrator.handleApproval(id, body.action === "approve", body.feedback);

    // Save final status update
    return this.campaignsService.handleApproval(id, body);
  }
}
