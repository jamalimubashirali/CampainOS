/**
 * Supabase JWT Auth Guard for NestJS.
 * Validates access tokens from Supabase Auth and extracts user context.
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  private readonly logger = new Logger(SupabaseAuthGuard.name);
  private supabase: SupabaseClient | null = null;

  constructor(private readonly configService: ConfigService) {}

  private getSupabase(): SupabaseClient {
    if (!this.supabase) {
      const url = this.configService.get<string>("NEXT_PUBLIC_SUPABASE_URL");
      const key = this.configService.get<string>("SUPABASE_SERVICE_ROLE_KEY");

      if (!url || !key) {
        throw new Error("Missing Supabase configuration");
      }

      this.supabase = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }
    return this.supabase;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Extract token from Authorization header or cookie
    const token =
      request.headers.authorization?.replace("Bearer ", "") ??
      request.cookies?.["sb-access-token"] ??
      request.headers["x-access-token"];

    if (!token) {
      throw new UnauthorizedException("No access token provided");
    }

    try {
      const supabase = this.getSupabase();
      const { data, error } = await supabase.auth.getUser(token);

      if (error || !data.user) {
        this.logger.warn({ error: error?.message }, "Invalid access token");
        throw new UnauthorizedException("Invalid access token");
      }

      // Attach user to request for downstream use
      request.user = {
        id: data.user.id,
        email: data.user.email,
        role: data.user.app_metadata?.role ?? "campaign_manager",
        // agencyId from app_metadata, or fall back to the user's own ID
        // (new users are their own "agency" until assigned)
        agencyId: data.user.app_metadata?.agency_id ?? data.user.id,
      };

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      this.logger.error({ error }, "Auth guard error");
      throw new UnauthorizedException("Authentication failed");
    }
  }
}
