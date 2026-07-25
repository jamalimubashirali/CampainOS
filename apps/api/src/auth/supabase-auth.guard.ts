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

    this.logger.warn(`Received token prefix: "${token.substring(0, 30)}..." (length: ${token.length})`);

    try {
      const supabase = this.getSupabase();
      const { data, error } = await supabase.auth.getUser(token);

      if (error || !data.user) {
        this.logger.warn({ error: error?.message }, "Invalid access token");
        throw new UnauthorizedException("Invalid access token");
      }

      // Ensure the agency row exists in the 'agencies' table to prevent foreign key violations downstream
      const agencyId = data.user.app_metadata?.agency_id ?? data.user.id;
      try {
        const { data: agencyExists, error: agencyError } = await supabase
          .from("agencies")
          .select("id")
          .eq("id", agencyId)
          .maybeSingle();

        if (!agencyExists && !agencyError) {
          const agencyName = data.user.user_metadata?.agency_name ?? `${data.user.email?.split("@")[0]}'s Agency`;
          await supabase.from("agencies").insert({
            id: agencyId,
            name: agencyName,
            plan_tier: "starter",
          });
          this.logger.log(`Created missing agency record for ID ${agencyId}`);
        }

        // Ensure the agency has at least one client (for campaign creation)
        const { data: existingClients } = await supabase
          .from("clients")
          .select("id")
          .eq("agency_id", agencyId)
          .limit(1);

        if (!existingClients || existingClients.length === 0) {
          const { data: newClient, error: clientError } = await supabase.from("clients").insert({
            agency_id: agencyId,
            name: "Default Client",
          }).select("id").single();
          if (clientError) {
            this.logger.warn(`Failed to create default client: ${clientError.message}`);
          } else {
            this.logger.log(`Created default client ${newClient.id} for agency ${agencyId}`);
          }
        }
      } catch (agencyDbError) {
        this.logger.error("Failed to verify/create agency record", agencyDbError);
      }

      // Attach user to request for downstream use
      request.user = {
        id: data.user.id,
        email: data.user.email,
        role: data.user.app_metadata?.role ?? "campaign_manager",
        // agencyId from app_metadata, or fall back to the user's own ID
        // (new users are their own "agency" until assigned)
        agencyId,
      };

      return true;
    } catch (error: any) {
      if (error instanceof UnauthorizedException) throw error;
      this.logger.error("Auth guard error occurred: " + (error?.message || error));
      if (error?.stack) {
        this.logger.error(error.stack);
      }
      throw new UnauthorizedException("Authentication failed");
    }
  }
}
