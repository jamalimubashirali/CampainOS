import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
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

  // ── CORS — allow web app origin ────────────────────────────────────
  app.enableCors({
    origin: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    credentials: true,
  });

  // ── API prefix ─────────────────────────────────────────────────────
  app.setGlobalPrefix("api/v1");

  // ── Swagger / OpenAPI ──────────────────────────────────────────────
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

  // ── Start ──────────────────────────────────────────────────────────
  const port = process.env.API_PORT ?? 4000;
  await app.listen(port);

  const logger = app.get(Logger);
  logger.log(
    `🚀 CampaignOS API running on http://localhost:${port}`,
    "Bootstrap",
  );
  logger.log(`📚 Swagger docs at http://localhost:${port}/docs`, "Bootstrap");
}

void bootstrap();
