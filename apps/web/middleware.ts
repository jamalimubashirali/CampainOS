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
    const response = NextResponse.next();
    // Set a dev-mode header so API calls work without real auth
    response.headers.set("x-dev-mode", "true");
    return response;
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        // Update request cookies for the current request
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        // Create a new response with updated cookies
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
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
    return NextResponse.redirect(loginUrl);
  }

  // ── Legacy cookie support for API client ───────────────────────────
  // The API client reads `sb-access-token` from document.cookie
  const session = (await supabase.auth.getSession()).data.session;
  if (session?.access_token) {
    response.headers.set("x-access-token", session.access_token);
  }

  return response;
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
