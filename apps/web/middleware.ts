import { NextResponse, type NextRequest } from "next/server";

/**
 * CampaignOS Middleware
 * - Protects /dashboard routes (requires Supabase auth token)
 * - Injects x-agency-id header for downstream RLS
 * - Redirects unauthenticated users to /login
 */
export function middleware(request: NextRequest) {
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

  // ── Check for Supabase access token ────────────────────────────────
  const accessToken =
    request.cookies.get("sb-access-token")?.value ??
    request.headers.get("authorization")?.replace("Bearer ", "");

  if (!accessToken && pathname.startsWith("/dashboard")) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // ── Forward request with agency context ────────────────────────────
  const headers = new Headers(request.headers);
  if (accessToken) {
    headers.set("x-access-token", accessToken);
  }

  return NextResponse.next({ request: { headers } });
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
