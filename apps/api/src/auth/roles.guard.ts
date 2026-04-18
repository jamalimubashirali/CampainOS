/**
 * RBAC Roles Guard — ensures user has the required role.
 * Usage: @UseGuards(SupabaseAuthGuard, new RolesGuard('agency_owner'))
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Role } from "@campaignos/shared";

export const ROLES_KEY = "roles";
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true; // No roles required
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user?.role) {
      throw new ForbiddenException("No role assigned");
    }

    // Role hierarchy: agency_owner > campaign_manager > client_viewer
    const roleHierarchy: Record<Role, number> = {
      agency_owner: 3,
      campaign_manager: 2,
      client_viewer: 1,
    };

    const userLevel = roleHierarchy[user.role as Role] ?? 0;
    const requiredLevel = Math.min(
      ...requiredRoles.map((r) => roleHierarchy[r] ?? 0),
    );

    if (userLevel < requiredLevel) {
      throw new ForbiddenException(
        `Requires role: ${requiredRoles.join(" or ")}`,
      );
    }

    return true;
  }
}
