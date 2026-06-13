import { Module } from "@nestjs/common";
import { ClientsController } from "./clients.controller";
import { ClientsPublicController } from "./clients-public.controller";
import { ClientsService } from "./clients.service";
import { CampaignsModule } from "../campaigns/campaigns.module";

@Module({
  imports: [CampaignsModule],
  controllers: [ClientsController, ClientsPublicController],
  providers: [ClientsService],
  exports: [ClientsService],
})
export class ClientsModule {}
