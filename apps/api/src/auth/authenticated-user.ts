/**
 * Typed interface for the authenticated user attached to request by SupabaseAuthGuard.
 * Use with @Req() req: Request & { user: AuthenticatedUser }
 */

import type { Role } from "@campaignos/shared";

export interface AuthenticatedUser {
  /** Supabase user ID (UUID) */
  id: string;
  /** User email */
  email: string;
  /** RBAC role from app_metadata */
  role: Role;
  /** Agency ID from app_metadata — tenant isolation key */
  agencyId: string;
}

/**
 * Helper to extract authenticated user from request.
 * Throws if user is not attached (guard not applied).
 */
export function getAuthUser(req: { user?: AuthenticatedUser }): AuthenticatedUser {
  if (!req.user) {
    throw new Error("AuthenticatedUser not found on request — is SupabaseAuthGuard applied?");
  }
  return req.user;
}
