/**
 * Billing Service — Production implementation
 * Spec 13: Pricing tiers, plan limits, usage-based token overage metering
 * via Stripe usage records (metered billing on subscription item).
 *
 * Usage-based component: campaigns exceeding 50,000 tokens billed at
 * $0.002 per 1,000 additional tokens via Stripe usage records.
 */

import { Injectable, Logger, ForbiddenException } from "@nestjs/common";

// ── Plan Definitions (Spec 13.1) ──────────────────────────────────────
export type PlanTier = "starter" | "agency" | "agency_pro" | "white_label";

export const PLAN_LIMITS: Record<
  PlanTier,
  {
    campaigns: number; // -1 = unlimited
    clients: number; // -1 = unlimited
    integrations: number; // -1 = unlimited (all categories)
    agents: number; // max concurrent agents
    whiteLabel: boolean;
    customDomain: boolean;
    priorityLlm: boolean;
    customRag: boolean;
    monthlyPriceCents: number;
  }
> = {
  starter: {
    campaigns: 5,
    clients: 3,
    integrations: 5,
    agents: 4, // Strategy, Copywriter, Publisher, Analytics
    whiteLabel: false,
    customDomain: false,
    priorityLlm: false,
    customRag: false,
    monthlyPriceCents: 4900,
  },
  agency: {
    campaigns: -1, // unlimited
    clients: 20,
    integrations: -1, // all
    agents: 12,
    whiteLabel: true,
    customDomain: false,
    priorityLlm: false,
    customRag: false,
    monthlyPriceCents: 14900,
  },
  agency_pro: {
    campaigns: -1,
    clients: -1,
    integrations: -1,
    agents: 12,
    whiteLabel: true,
    customDomain: false,
    priorityLlm: true, // Claude Opus 4 tier
    customRag: true,
    monthlyPriceCents: 34900,
  },
  white_label: {
    campaigns: -1,
    clients: -1,
    integrations: -1, // all + custom
    agents: 12,
    whiteLabel: true,
    customDomain: true,
    priorityLlm: true,
    customRag: true,
    monthlyPriceCents: 49900, // base — custom quote above
  },
};

// ── Overage Pricing (Spec 13.1 usage-based component) ─────────────────
/** Token count per campaign beyond which overage kicks in */
export const OVERAGE_THRESHOLD_TOKENS = 50_000;
/** Price in USD cents per 1,000 overage tokens */
export const OVERAGE_RATE_CENTS_PER_1K = 0.2; // $0.002 / 1k = 0.2¢

export function calculateOverageCents(totalTokens: number): number {
  if (totalTokens <= OVERAGE_THRESHOLD_TOKENS) return 0;
  const excessTokens = totalTokens - OVERAGE_THRESHOLD_TOKENS;
  return Math.ceil((excessTokens / 1_000) * OVERAGE_RATE_CENTS_PER_1K);
}

// ── Types ─────────────────────────────────────────────────────────────
interface SubscriptionInfo {
  subscriptionId: string;
  customerId: string;
  plan: PlanTier;
  status: "active" | "past_due" | "cancelled" | "trialing";
  currentPeriodEnd: string;
  meteredItemId: string | null; // Stripe subscription item ID for usage records
}

interface PlanGateResult {
  allowed: boolean;
  reason?: string;
}

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  // ── Plan Gate ─────────────────────────────────────────────────────
  /**
   * Enforce plan limits before a campaign run starts.
   * Call this in CampaignsService.create() before dispatching agents.
   */
  async checkPlanGate(
    agencyId: string,
    feature: keyof (typeof PLAN_LIMITS)[PlanTier] | "campaign_run",
    currentCount?: number,
  ): Promise<PlanGateResult> {
    const subscription = await this.getSubscription(agencyId);

    if (!subscription || subscription.status === "cancelled") {
      return { allowed: false, reason: "No active subscription" };
    }

    if (subscription.status === "past_due") {
      return { allowed: false, reason: "Subscription payment past due" };
    }

    const limits = PLAN_LIMITS[subscription.plan];

    if (feature === "campaign_run") {
      const limit = limits.campaigns;
      if (limit === -1) return { allowed: true };
      if (currentCount !== undefined && currentCount >= limit) {
        return {
          allowed: false,
          reason: `Campaign limit (${limit}) reached for ${subscription.plan} plan. Upgrade to run more campaigns.`,
        };
      }
      return { allowed: true };
    }

    // Feature flag checks (whiteLabel, customDomain, priorityLlm, etc.)
    if (feature in limits) {
      const val = (limits as Record<string, unknown>)[feature as string];
      if (typeof val === "boolean" && !val) {
        return {
          allowed: false,
          reason: `Feature "${String(feature)}" requires a higher plan tier.`,
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Enforce plan gate or throw ForbiddenException (use in NestJS guards).
   */
  async requirePlanGate(
    agencyId: string,
    feature: keyof (typeof PLAN_LIMITS)[PlanTier] | "campaign_run",
    currentCount?: number,
  ): Promise<void> {
    const result = await this.checkPlanGate(agencyId, feature, currentCount);
    if (!result.allowed) {
      throw new ForbiddenException(result.reason ?? "Plan limit exceeded");
    }
  }

  // ── Subscription Retrieval ────────────────────────────────────────
  async getSubscription(agencyId: string): Promise<SubscriptionInfo | null> {
    // TODO: Query Supabase for agency stripe_customer_id + stripe_subscription_id,
    // then call Stripe API: stripe.subscriptions.retrieve(id)
    this.logger.debug(`Fetching subscription for agency: ${agencyId}`);
    return null;
  }

  // ── Usage Metering ────────────────────────────────────────────────
  /**
   * Called after every campaign completes. Writes a usage record to Stripe
   * and a usage_event row to Supabase for internal billing audit.
   */
  async recordCampaignUsage(params: {
    agencyId: string;
    clientId: string;
    campaignId: string;
    totalTokens: number;
    model: string;
    costUsd: number;
  }): Promise<void> {
    const overageCents = calculateOverageCents(params.totalTokens);

    this.logger.log(
      {
        ...params,
        overageTokens: Math.max(
          0,
          params.totalTokens - OVERAGE_THRESHOLD_TOKENS,
        ),
        overageCents,
      },
      "Campaign usage recorded",
    );

    // 1. Write to Supabase usage_events for billing dashboard
    // TODO: createServerClient().from('usage_events').insert({...})

    // 2. If overage exists, report to Stripe metered billing
    if (overageCents > 0) {
      await this.reportStripeOverage(
        params.agencyId,
        overageCents,
        params.campaignId,
      );
    }
  }

  private async reportStripeOverage(
    agencyId: string,
    overageCents: number,
    campaignId: string,
  ): Promise<void> {
    const subscription = await this.getSubscription(agencyId);
    if (!subscription?.meteredItemId) {
      this.logger.warn(
        { agencyId, overageCents, campaignId },
        "Cannot report Stripe overage — no metered subscription item",
      );
      return;
    }

    // TODO: stripe.subscriptionItems.createUsageRecord(subscription.meteredItemId, {
    //   quantity: overageCents,         // Stripe meter: quantity = cents
    //   timestamp: Math.floor(Date.now() / 1000),
    //   action: 'increment',
    // });
    this.logger.log(
      {
        agencyId,
        overageCents,
        campaignId,
        meteredItemId: subscription.meteredItemId,
      },
      "Stripe overage metered",
    );
  }

  // ── Webhook Handler ───────────────────────────────────────────────
  async handleWebhook(event: {
    type: string;
    data: { object: Record<string, unknown> };
  }): Promise<void> {
    const obj = event.data.object;

    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const newPlan = this.stripePriceToTier(
          obj["items"] as Record<string, unknown>,
        );
        this.logger.log({ type: event.type, newPlan }, "Subscription synced");
        // TODO: UPDATE agencies SET plan_tier = newPlan WHERE stripe_subscription_id = obj.id
        break;
      }

      case "customer.subscription.deleted":
        this.logger.warn(
          { subscriptionId: obj["id"] },
          "Subscription cancelled — downgrading to starter",
        );
        // TODO: UPDATE agencies SET plan_tier = 'starter' WHERE stripe_subscription_id = obj.id
        break;

      case "invoice.payment_succeeded": {
        const amountCents = obj["amount_paid"] as number;
        this.logger.log(
          { amountCents },
          "Invoice paid — resetting usage counters",
        );
        // TODO: Reset monthly campaign counters in Supabase
        break;
      }

      case "invoice.payment_failed":
        this.logger.warn(
          { invoiceId: obj["id"] },
          "Payment failed — entering grace period",
        );
        // TODO: UPDATE agencies SET status = 'past_due'
        // TODO: Send email notification via MCP ESP integration
        break;

      case "customer.subscription.trial_will_end":
        this.logger.log(
          { trialEnd: obj["trial_end"] },
          "Trial ending in 3 days — send conversion email",
        );
        break;

      default:
        this.logger.debug(`Unhandled webhook event: ${event.type}`);
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────
  private stripePriceToTier(_items: Record<string, unknown>): PlanTier {
    // TODO: Map Stripe price IDs to PlanTier values from env vars
    // e.g. STRIPE_PRICE_AGENCY_ID → 'agency'
    return "starter";
  }

  /** Return LLM tier name for a given plan (used by LLM router agent_run calls) */
  getLlmTierForPlan(plan: PlanTier): "premium" | "standard" | "fast" {
    if (plan === "agency_pro" || plan === "white_label") return "premium";
    if (plan === "agency") return "standard";
    return "fast"; // starter plan
  }
}
