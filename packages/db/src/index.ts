/**
 * @campaignos/db
 * Supabase typed client for CampaignOS.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export type { Database } from "./types";
export * from "./types";
export type { SupabaseClient } from "@supabase/supabase-js";

// ── Server-side client (service role — bypasses RLS) ─────────────────
// Use this inside NestJS agents and API routes that need to read/write
// across tenant boundaries (e.g. MemoryAgent consolidating cross-client data).
export function createServerClient(): SupabaseClient<Database> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ── Browser client (anon key — enforces RLS) ─────────────────────────
// Use this in Next.js App Router server components and client components.
// All queries automatically scoped to the authenticated user's agency.
export function createBrowserClient(): SupabaseClient<Database> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY",
    );
  }

  return createClient<Database>(url, key);
}

export type TypedSupabaseClient = SupabaseClient<Database>;
export * from "./crypto";
