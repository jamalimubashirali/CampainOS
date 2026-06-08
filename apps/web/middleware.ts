import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * CampaignOS Middleware
 * - Refreshes Supabase auth tokens via @supabase/ssr
 * - Protects /dashboard routes (requires authenticated session)
 * - Forwards access token to downstream API calls
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ── Public routes — no auth required ───────────────────────────────
  const publicPaths = ["/", "/login", "/signup", "/api/health"];
  if (
    publicPaths.some(
      (p) => pathname === p || pathname.startsWith("/api/webhooks"),
    )
  ) {
    return NextResponse.next();
  }

  // ── Supabase SSR token refresh ─────────────────────────────────────
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Dev mode — no Supabase configured, allow all
  if (!url || !key) {
    const response = NextResponse.next({ request });
    response.headers.set("x-dev-mode", "true");
    return response;
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh session — this updates cookies if token was refreshed
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // ── Protected routes — redirect to login if not authenticated ──────
  if (!user && pathname.startsWith("/dashboard")) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    
    // IMPORTANT: Even on redirect, we must preserve cookies that might have been cleared/updated
    const redirectResponse = NextResponse.redirect(loginUrl);
    // Copy any cookies set by Supabase during getUser() into the redirect response
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value);
    });
    return redirectResponse;
  }

  // ── Legacy cookie support for API client ───────────────────────────
  // The API client reads `sb-access-token` from document.cookie/cookies()
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    supabaseResponse.headers.set("x-access-token", session.access_token);
    
    // Sync the cookie to both response (for browser) and request (for SSR rendering in the same request)
    supabaseResponse.cookies.set("sb-access-token", session.access_token, {
      path: "/",
      maxAge: session.expires_in,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
    });
    request.cookies.set("sb-access-token", session.access_token);
  } else {
    supabaseResponse.cookies.delete("sb-access-token");
    request.cookies.delete("sb-access-token");
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - public files
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
