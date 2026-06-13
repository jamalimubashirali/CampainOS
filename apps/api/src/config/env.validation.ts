/**
 * Environment validation — fail-fast on missing critical variables.
 * Called before NestJS bootstraps to prevent silent runtime failures.
 */

import { z } from "zod";

const envSchema = z.object({
  // ── Required: Supabase ──
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(10, "NEXT_PUBLIC_SUPABASE_ANON_KEY is required"),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(10, "SUPABASE_SERVICE_ROLE_KEY is required"),

  // ── Required: LLM Provider ──
  OPENROUTER_API_KEY: z
    .string()
    .min(5, "OPENROUTER_API_KEY is required for LLM routing"),

  // ── Optional: App Config ──
  API_PORT: z.string().default("4000"),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
  NEXT_PUBLIC_API_URL: z.string().default("http://localhost:4000/api/v1"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  LOG_LEVEL: z
    .enum(["debug", "info", "warn", "error", "fatal"])
    .default("info"),
  ENCRYPTION_KEY: z
    .string()
    .length(64, "ENCRYPTION_KEY must be a 64-character hex string"),

  // ── Optional: Feature Integrations ──
  JINA_API_KEY: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRICE_STARTER: z.string().optional(),
  STRIPE_PRICE_AGENCY: z.string().optional(),
  STRIPE_PRICE_AGENCY_PRO: z.string().optional(),
  STRIPE_PRICE_WHITE_LABEL: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
  LANGSMITH_API_KEY: z.string().optional(),
  TAVILY_API_KEY: z.string().optional(),
  REPLICATE_API_TOKEN: z.string().optional(),
});

export type ValidatedEnv = z.infer<typeof envSchema>;

/**
 * Validate environment variables and return typed config.
 * Throws with clear error messages on missing required vars.
 */
export function validateEnv(): ValidatedEnv {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const errors = result.error.issues
      .map((issue) => `  ❌ ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    console.error(
      `\n${"═".repeat(60)}\n` +
        `🚨 CampaignOS API — Environment Validation Failed\n` +
        `${"═".repeat(60)}\n\n` +
        `The following environment variables are missing or invalid:\n\n` +
        `${errors}\n\n` +
        `Copy .env.example to .env and fill in the required values.\n` +
        `${"═".repeat(60)}\n`,
    );

    process.exit(1);
  }

  return result.data;
}
