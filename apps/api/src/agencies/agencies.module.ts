import { Module } from "@nestjs/common";
import { AgenciesService } from "./agencies.service";
import { AgenciesController } from "./agencies.controller";
import { SupabaseModule } from "../supabase/supabase.module";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [SupabaseModule, AuditModule],
  controllers: [AgenciesController],
  providers: [AgenciesService],
  exports: [AgenciesService],
})
export class AgenciesModule {}
