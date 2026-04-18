import { Module } from "@nestjs/common";
import { CampaignsController } from "./campaigns.controller";
import { CampaignsService } from "./campaigns.service";
import { AgentOrchestratorService } from "./agent-orchestrator.service";

@Module({
  controllers: [CampaignsController],
  providers: [CampaignsService, AgentOrchestratorService],
  exports: [CampaignsService, AgentOrchestratorService],
})
export class CampaignsModule {}
