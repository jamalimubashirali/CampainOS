import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module";
import { validateEnv } from "./config/env.validation";

async function bootstrap(): Promise<void> {
  // ── Fail-fast env validation (before NestJS bootstraps) ──────────
  const env = validateEnv();

  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    // Preserve raw request body — required for Stripe webhook signature verification
    rawBody: true,
  });

  // ── Pino structured logging ────────────────────────────────────────
  app.useLogger(app.get(Logger));

  // ── Global validation pipe (Zod-compatible DTOs via class-validator) ─
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ── CORS — production-safe configuration ───────────────────────────
  const allowedOrigins = [
    env.NEXT_PUBLIC_APP_URL,
    // Allow common local dev ports
    "http://localhost:3000",
    "http://localhost:3001",
  ].filter(Boolean);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, origin?: boolean | string) => void,
    ) => {
      // Allow requests with no origin (mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Access-Token",
      "X-Requested-With",
    ],
    maxAge: 86400, // 24h preflight cache
  });

  // ── API prefix ─────────────────────────────────────────────────────
  app.setGlobalPrefix("api/v1");

  // ── Swagger / OpenAPI (disabled in production for security) ────────
  if (env.NODE_ENV !== "production") {
    const swaggerConfig = new DocumentBuilder()
      .setTitle("CampaignOS API")
      .setDescription(
        "Intelligence-Led Campaign Operations — Agentic AI Marketing Platform",
      )
      .setVersion("0.1.0")
      .addBearerAuth()
      .addTag("campaigns", "Campaign lifecycle management")
      .addTag("agents", "Agent orchestration and execution")
      .addTag("memory", "Memory system operations")
      .addTag("integrations", "Platform integrations (OAuth)")
      .addTag("billing", "Stripe subscription and usage")
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup("docs", app, document);
  }

  // ── Graceful shutdown ──────────────────────────────────────────────
  app.enableShutdownHooks();

  // ── Start ──────────────────────────────────────────────────────────
  const port = env.API_PORT;
  await app.listen(port);

  const logger = app.get(Logger);
  logger.log(
    `🚀 CampaignOS API running on http://localhost:${port} [${env.NODE_ENV}]`,
    "Bootstrap",
  );
  if (env.NODE_ENV !== "production") {
    logger.log(
      `📚 Swagger docs at http://localhost:${port}/docs`,
      "Bootstrap",
    );
  }
}

void bootstrap();
