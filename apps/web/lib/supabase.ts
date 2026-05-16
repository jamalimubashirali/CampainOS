/**
 * Supabase SSR client utilities.
 * Creates properly configured clients for server components,
 * server actions, and middleware using @supabase/ssr.
 */

import { createBrowserClient as createSSRBrowserClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

// ── Browser Client (Client Components) ──────────────────────────────
export function createBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    // Dev mode — return null to skip auth
    return null;
  }

  return createSSRBrowserClient(url, key);
}

// ── Server Client (Server Components, Route Handlers) ───────────────
export function createServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

// ── Service Role Client (API routes only — bypasses RLS) ────────────
export function createServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
