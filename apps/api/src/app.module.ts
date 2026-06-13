import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { CampaignsModule } from "./campaigns/campaigns.module";
import { ClientsModule } from "./clients/clients.module";
import { AuditModule } from "./audit/audit.module";
import { HealthModule } from "./health/health.module";
import { BillingModule } from "./billing/billing.module";
import { SupabaseModule } from "./supabase/supabase.module";
import { AgenciesModule } from "./agencies/agencies.module";
import { MemoryModule } from "./memory/memory.module";
import { IntegrationsModule } from "./integrations/integrations.module";
import { SupabaseAuthGuard } from "./auth";

@Module({
  imports: [
    // ── Config — load .env globally ──────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env", "../../.env"],
    }),

    // ── Pino structured logging ──────────────────────────────────────
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? "info",
        transport:
          process.env.NODE_ENV !== "production"
            ? { target: "pino-pretty", options: { colorize: true } }
            : undefined,
        redact: ["req.headers.authorization"],
      },
    }),

    // ── Rate Limiting — Upstash-compatible sliding window ────────────
    // Default limits. Use @Throttle() decorator on specific routes to override.
    // Tiers: starter=60/min, agency=120/min, agency_pro=300/min
    ThrottlerModule.forRoot([
      {
        name: "global",
        ttl: 60_000, // 1 minute window (ms)
        limit: 100, // 100 requests per window (override per route/plan)
      },
      {
        name: "agent_run",
        ttl: 60_000,
        limit: 10, // Max 10 campaign runs per minute per user
      },
    ]),

    // ── Feature modules ──────────────────────────────────────────────
    SupabaseModule,
    AuditModule,
    HealthModule,
    CampaignsModule,
    ClientsModule,
    BillingModule,
    AgenciesModule,
    MemoryModule,
    IntegrationsModule,
  ],
  providers: [
    SupabaseAuthGuard,
    // Apply ThrottlerGuard globally — routes can override with @SkipThrottle()
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
