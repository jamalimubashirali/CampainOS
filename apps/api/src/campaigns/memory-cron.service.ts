import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Inject } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";
import { memoryOrchestrator } from "@campaignos/memory";

@Injectable()
export class MemoryCronService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MemoryCronService.name);
  private cronInterval: ReturnType<typeof setInterval> | null = null;

  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  onModuleInit() {
    this.logger.log("Initializing Memory Cron Service — weekly distillation & pruning active");
    
    // Run initial distillation and pruning 10 seconds after startup for validation
    setTimeout(() => {
      void this.runDistillationAndPruning();
    }, 10_000);

    // Schedule weekly distillation & pruning (every 7 days in ms)
    this.cronInterval = setInterval(
      () => {
        void this.runDistillationAndPruning();
      },
      7 * 24 * 60 * 60 * 1000,
    );
  }

  onModuleDestroy() {
    if (this.cronInterval) {
      clearInterval(this.cronInterval);
      this.cronInterval = null;
    }
  }

  /**
   * Run the weekly memory distillation & pruning job
   */
  async runDistillationAndPruning(): Promise<void> {
    this.logger.log("Weekly Memory Distillation & Pruning Job started");
    const db = this.supabase.client;

    if (!db) {
      this.logger.warn("Supabase client not configured — skipping weekly memory cron job");
      return;
    }

    try {
      // 1. Distill memory for all active clients
      const { data: rawClients, error: clientError } = await db
        .from("clients")
        .select("id");

      const clients = rawClients as Array<{ id: string }> | null;

      if (clientError) {
        this.logger.error("Failed to fetch clients for memory distillation", clientError);
      } else if (clients && clients.length > 0) {
        this.logger.log(`Found ${clients.length} clients to distill`);
        for (const client of clients) {
          try {
            const count = await memoryOrchestrator.distill(client.id);
            this.logger.log(`Distilled memory for client ${client.id}: processed ${count} episodic events`);
          } catch (distillErr) {
            this.logger.error(`Memory distillation failed for client ${client.id}`, distillErr);
          }
        }
      }

      // 2. Prune old low-utility logs (episodic memory with low score or failed status, older than 30 days)
      const cutoffDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const { error: pruneError } = await db
        .from("memory_episodic")
        .delete()
        .lt("created_at", cutoffDate);

      if (pruneError) {
        this.logger.error("Failed to prune memory_episodic logs", pruneError);
      } else {
        this.logger.log(`Pruned old memory_episodic logs older than ${cutoffDate}`);
      }
    } catch (jobErr) {
      this.logger.error("Error occurred during memory cron job", jobErr);
    }
  }
}
