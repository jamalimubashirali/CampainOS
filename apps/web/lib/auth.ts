/**
 * Supabase Auth helpers for the frontend.
 * Provides login, signup, logout, and session management.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let _supabase: SupabaseClient | null = null;

function getSupabase(): SupabaseClient | null {
  if (_supabase) return _supabase;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null; // Supabase not configured — dev mode
  }

  _supabase = createClient(url, key);
  return _supabase;
}

export interface AuthResult {
  success: boolean;
  error?: string;
  redirectTo?: string;
}

/**
 * Sign in with email and password.
 */
export async function signIn(
  email: string,
  password: string,
): Promise<AuthResult> {
  const supabase = getSupabase();
  if (!supabase) {
    // Dev mode — bypass auth
    document.cookie = `sb-access-token=dev-mode-token; path=/; max-age=86400; SameSite=Lax; Secure`;
    return { success: true, redirectTo: "/dashboard" };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  if (data.session) {
    document.cookie = `sb-access-token=${data.session.access_token}; path=/; max-age=${data.session.expires_in}; SameSite=Lax; Secure`;
  }

  return { success: true, redirectTo: "/dashboard" };
}

/**
 * Sign up with email, password, and agency name.
 */
export async function signUp(
  email: string,
  password: string,
  agencyName: string,
): Promise<AuthResult> {
  const supabase = getSupabase();
  if (!supabase) {
    return { success: true, redirectTo: "/dashboard" };
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        agency_name: agencyName,
        role: "agency_owner",
      },
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return {
    success: true,
    redirectTo: "/login?message=Check your email to confirm your account",
  };
}

/**
 * Sign out and redirect to login.
 */
export async function signOut(): Promise<void> {
  const supabase = getSupabase();
  if (supabase) {
    await supabase.auth.signOut();
  }
  document.cookie =
    "sb-access-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  window.location.href = "/login";
}

/**
 * Get the current session (if any).
 */
export async function getSession() {
  const supabase = getSupabase();
  if (!supabase) return null;

  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session;
}
