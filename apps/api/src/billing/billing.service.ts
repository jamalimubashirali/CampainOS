/**
 * Billing Service — Stripe integration for metered billing.
 * Handles subscription lifecycle, usage metering (tokens, campaigns),
 * and webhook event processing.
 */

import { Injectable, Logger } from "@nestjs/common";

// ── Types ─────────────────────────────────────────────────────────────
interface SubscriptionInfo {
  subscriptionId: string;
  customerId: string;
  plan: "starter" | "agency" | "agency_pro" | "white_label";
  status: "active" | "past_due" | "cancelled" | "trialing";
  currentPeriodEnd: string;
  usage: {
    campaignsUsed: number;
    campaignsLimit: number;
    tokensUsed: number;
    tokensLimit: number;
  };
}

interface UsageMeterEvent {
  agencyId: string;
  eventType: "campaign_run" | "tokens_consumed" | "agent_execution";
  quantity: number;
  metadata?: Record<string, unknown>;
}

// ── Plan Limits ───────────────────────────────────────────────────────
const PLAN_LIMITS = {
  starter: { campaigns: 5, tokens: 100_000, agents: 4, clients: 3 },
  agency: { campaigns: 25, tokens: 500_000, agents: 8, clients: 15 },
  agency_pro: { campaigns: 100, tokens: 2_000_000, agents: 12, clients: 50 },
  white_label: { campaigns: -1, tokens: -1, agents: 12, clients: -1 }, // unlimited
} as const;

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  /**
   * Get subscription info for an agency.
   */
  async getSubscription(agencyId: string): Promise<SubscriptionInfo | null> {
    // TODO: Query Supabase for Stripe customer ID, then Stripe API
    this.logger.log(`Getting subscription for agency: ${agencyId}`);
    return null;
  }

  /**
   * Check if an agency can perform an action based on plan limits.
   */
  async checkUsageLimit(
    agencyId: string,
    action: "campaign_run" | "tokens_consumed",
    quantity: number = 1,
  ): Promise<{ allowed: boolean; remaining: number; limit: number }> {
    const subscription = await this.getSubscription(agencyId);

    if (!subscription) {
      return { allowed: false, remaining: 0, limit: 0 };
    }

    const limits = PLAN_LIMITS[subscription.plan];

    if (action === "campaign_run") {
      const limit = limits.campaigns;
      if (limit === -1) return { allowed: true, remaining: -1, limit: -1 };

      const remaining = limit - subscription.usage.campaignsUsed;
      return { allowed: remaining >= quantity, remaining, limit };
    }

    if (action === "tokens_consumed") {
      const limit = limits.tokens;
      if (limit === -1) return { allowed: true, remaining: -1, limit: -1 };

      const remaining = limit - subscription.usage.tokensUsed;
      return { allowed: remaining >= quantity, remaining, limit };
    }

    return { allowed: true, remaining: -1, limit: -1 };
  }

  /**
   * Record usage for metered billing.
   */
  async recordUsage(event: UsageMeterEvent): Promise<void> {
    this.logger.log(
      {
        agencyId: event.agencyId,
        eventType: event.eventType,
        quantity: event.quantity,
      },
      "Usage metered",
    );

    // TODO: Report usage to Stripe via stripe.subscriptionItems.createUsageRecord()
  }

  /**
   * Handle Stripe webhook events.
   */
  async handleWebhook(event: {
    type: string;
    data: { object: Record<string, unknown> };
  }): Promise<void> {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
        this.logger.log(`Subscription updated: ${event.type}`);
        // TODO: Sync subscription state to Supabase agencies table
        break;

      case "customer.subscription.deleted":
        this.logger.warn("Subscription cancelled");
        // TODO: Downgrade agency to starter
        break;

      case "invoice.payment_failed":
        this.logger.warn("Payment failed — entering grace period");
        // TODO: Send notification, set past_due status
        break;

      default:
        this.logger.debug(`Unhandled webhook event: ${event.type}`);
    }
  }
}
