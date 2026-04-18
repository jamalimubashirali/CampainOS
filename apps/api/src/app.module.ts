import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { CampaignsModule } from "./campaigns/campaigns.module";
import { HealthModule } from "./health/health.module";
import { BillingModule } from "./billing/billing.module";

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

    // ── Feature modules ──────────────────────────────────────────────
    HealthModule,
    CampaignsModule,
    BillingModule,
  ],
})
export class AppModule {}
