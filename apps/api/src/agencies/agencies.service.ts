import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";
import { UpdateAgencyDto } from "./dto/agency.dto";

export interface AgencyRecord {
  id: string;
  name: string;
  planTier: string;
  whiteLabelConfig: Record<string, unknown>;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  createdAt: string;
}

@Injectable()
export class AgenciesService {
  private readonly logger = new Logger(AgenciesService.name);

  constructor(private readonly supabase: SupabaseService) {}

  private get db() {
    const client = this.supabase.client;
    if (!client) {
      throw new Error("Supabase client is not initialized");
    }
    return client;
  }

  async findOne(id: string): Promise<AgencyRecord> {
    const { data, error } = await (this.db as any)
      .from("agencies")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !data) {
      this.logger.error(`Failed to fetch agency ${id}: ${error?.message || "Not found"}`);
      throw new NotFoundException(`Agency ${id} not found`);
    }

    return {
      id: data.id,
      name: data.name,
      planTier: data.plan_tier,
      whiteLabelConfig: (data.white_label_config ?? {}) as Record<string, unknown>,
      stripeCustomerId: data.stripe_customer_id,
      stripeSubscriptionId: data.stripe_subscription_id,
      createdAt: data.created_at || new Date().toISOString(),
    };
  }

  async update(id: string, dto: UpdateAgencyDto): Promise<AgencyRecord> {
    const updatePayload: Record<string, any> = {};
    if (dto.name !== undefined) updatePayload.name = dto.name;
    if (dto.whiteLabelConfig !== undefined) {
      updatePayload.white_label_config = dto.whiteLabelConfig;
    }

    const { data, error } = await (this.db as any)
      .from("agencies")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error || !data) {
      this.logger.error(`Failed to update agency ${id}: ${error?.message || "Not found"}`);
      throw new NotFoundException(`Agency ${id} not found`);
    }

    return {
      id: data.id,
      name: data.name,
      planTier: data.plan_tier,
      whiteLabelConfig: (data.white_label_config ?? {}) as Record<string, unknown>,
      stripeCustomerId: data.stripe_customer_id,
      stripeSubscriptionId: data.stripe_subscription_id,
      createdAt: data.created_at || new Date().toISOString(),
    };
  }
}
