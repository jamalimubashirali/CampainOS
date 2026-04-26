import { Module, Global } from "@nestjs/common";
import { SupabaseService } from "./supabase.service";

/**
 * Global Supabase module — makes SupabaseService available
 * to every other module without needing explicit imports.
 */
@Global()
@Module({
  providers: [SupabaseService],
  exports: [SupabaseService],
})
export class SupabaseModule {}
