import { Injectable, OnModuleInit, Logger } from "@nestjs/common";
import { createServerClient, type TypedSupabaseClient } from "@campaignos/db";

/**
 * SupabaseService — global singleton that provides a typed Supabase
 * server-side client (service role — bypasses RLS) for use inside NestJS.
 *
 * Reads credentials directly from process.env (already loaded by
 * ConfigModule.forRoot with envFilePath pointing at the root .env).
 */
@Injectable()
export class SupabaseService implements OnModuleInit {
  private readonly logger = new Logger(SupabaseService.name);
  private _client: TypedSupabaseClient | null = null;

  onModuleInit() {
    // ConfigModule.forRoot loads these into process.env before any module inits
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      this.logger.warn(
        "Supabase credentials missing — CampaignsService will use in-memory fallback.",
      );
      return;
    }

    try {
      this._client = createServerClient();
      this.logger.log(`Supabase server client initialised ✅ (${url})`);
    } catch (err) {
      this.logger.error("Failed to initialise Supabase client", err);
    }
  }

  /** Returns the typed Supabase client, or null if not configured */
  get client(): TypedSupabaseClient | null {
    return this._client;
  }
}
