import { Module } from "@nestjs/common";
import { CampaignsController } from "./campaigns.controller";
import { CampaignsService } from "./campaigns.service";
import { AgentOrchestratorService } from "./agent-orchestrator.service";
import { MemoryCronService } from "./memory-cron.service";

@Module({
  controllers: [CampaignsController],
  providers: [CampaignsService, AgentOrchestratorService, MemoryCronService],
  exports: [CampaignsService, AgentOrchestratorService, MemoryCronService],
})
export class CampaignsModule {}
