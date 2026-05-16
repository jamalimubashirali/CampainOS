import { Module, Global } from "@nestjs/common";
import { AuditService } from "./audit.service";

/**
 * Global module — AuditService is available everywhere
 * without explicit imports. Every module can inject it
 * to record audit events.
 */
@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
