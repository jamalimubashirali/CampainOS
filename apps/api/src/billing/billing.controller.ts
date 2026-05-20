/**
 * Billing Controller — handles Stripe webhooks and billing API.
 * The webhook endpoint must bypass the global validation pipe
 * because Stripe sends a raw body that we need for signature verification.
 */

import {
  Controller,
  Post,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  Logger,
  Get,
  UseGuards,
  RawBodyRequest,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiExcludeEndpoint } from "@nestjs/swagger";
import { ConfigService } from "@nestjs/config";
import { SkipThrottle } from "@nestjs/throttler";
import { Request, Response } from "express";
import Stripe from "stripe";

import { BillingService, PLAN_LIMITS, type PlanTier } from "./billing.service";
import { AuditService } from "../audit/audit.service";
import { SupabaseAuthGuard, getAuthUser } from "../auth";
import type { AuthenticatedUser } from "../auth";

@ApiTags("billing")
@Controller("billing")
export class BillingController {
  private readonly logger = new Logger(BillingController.name);
  private stripe: InstanceType<typeof Stripe> | null = null;
  private webhookSecret: string | null = null;

  constructor(
    private readonly billingService: BillingService,
    private readonly configService: ConfigService,
    private readonly audit: AuditService,
  ) {
    const secretKey = this.configService?.get<string>("STRIPE_SECRET_KEY");
    this.webhookSecret =
      this.configService?.get<string>("STRIPE_WEBHOOK_SECRET") ?? null;

    if (secretKey) {
      this.stripe = new Stripe(secretKey);
      this.logger.log("Stripe client initialized");
    } else {
      this.logger.warn(
        "STRIPE_SECRET_KEY not set — billing webhooks will be rejected",
      );
    }
  }

  // ── Stripe Webhook ────────────────────────────────────────────────────
  @Post("webhooks/stripe")
  @HttpCode(HttpStatus.OK)
  @SkipThrottle()
  @ApiExcludeEndpoint()
  async handleStripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ): Promise<void> {
    if (!this.stripe || !this.webhookSecret) {
      this.logger.warn("Stripe webhook received but Stripe is not configured");
      res.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        error: "Billing not configured",
      });
      return;
    }

    const signature = req.headers["stripe-signature"];
    if (!signature) {
      this.logger.warn("Webhook rejected — missing stripe-signature header");
      res.status(HttpStatus.BAD_REQUEST).json({
        error: "Missing stripe-signature header",
      });
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let event: any;

    try {
      // NestJS rawBody:true makes req.rawBody available automatically
      const rawBody = req.rawBody;
      if (!rawBody) {
        this.logger.error("Raw body not available — configure rawBody middleware");
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
          error: "Raw body not available",
        });
        return;
      }

      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature as string,
        this.webhookSecret,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      this.logger.warn(`Webhook signature verification failed: ${message}`);
      res.status(HttpStatus.BAD_REQUEST).json({
        error: `Webhook signature verification failed: ${message}`,
      });
      return;
    }

    this.logger.log(`Stripe webhook received: ${event.type} [${event.id}]`);

    try {
      await this.billingService.handleWebhook({
        type: event.type,
        data: { object: event.data.object as unknown as Record<string, unknown> },
      });
      res.status(HttpStatus.OK).json({ received: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      this.logger.error(`Webhook handler error: ${message}`);
      // Still return 200 to Stripe so it doesn't retry indefinitely
      res.status(HttpStatus.OK).json({ received: true, error: message });
    }
  }

  // ── Plan Info ──────────────────────────────────────────────────────────
  @Get("plans")
  @ApiOperation({ summary: "Get available pricing plans" })
  getPlans() {
    return Object.entries(PLAN_LIMITS).map(([tier, limits]) => ({
      tier,
      ...limits,
      monthlyPriceUsd: (limits.monthlyPriceCents / 100).toFixed(2),
    }));
  }

  // ── Current Subscription ──────────────────────────────────────────────
  @Get("subscription")
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "Get current agency subscription" })
  async getSubscription(
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    const subscription = await this.billingService.getSubscription(
      user.agencyId,
    );

    if (!subscription) {
      // Return default starter plan info for agencies without a subscription
      return {
        plan: "starter" as PlanTier,
        status: "trialing",
        limits: PLAN_LIMITS.starter,
      };
    }

    return {
      plan: subscription.plan,
      status: subscription.status,
      currentPeriodEnd: subscription.currentPeriodEnd,
      limits: PLAN_LIMITS[subscription.plan],
    };
  }

  // ── Checkout Session ──────────────────────────────────────────────────
  @Post("checkout")
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "Create a Stripe checkout session for plan upgrade" })
  async createCheckout(
    @Req() req: Request & { user: AuthenticatedUser; body: { plan: PlanTier } },
  ) {
    const user = getAuthUser(req);
    const plan = req.body.plan as PlanTier;

    if (!this.stripe) {
      return { error: "Billing not configured — set STRIPE_SECRET_KEY" };
    }

    // Map plan tier to Stripe price ID from env vars
    const priceMap: Record<PlanTier, string | undefined> = {
      starter: this.configService.get<string>("STRIPE_PRICE_STARTER"),
      agency: this.configService.get<string>("STRIPE_PRICE_AGENCY"),
      agency_pro: this.configService.get<string>("STRIPE_PRICE_AGENCY_PRO"),
      white_label: this.configService.get<string>("STRIPE_PRICE_WHITE_LABEL"),
    };

    const priceId = priceMap[plan];
    if (!priceId) {
      this.logger.warn(`No Stripe price ID configured for plan: ${plan}`);
      return {
        error: `No Stripe price ID configured for plan "${plan}". Set STRIPE_PRICE_${plan.toUpperCase()} in your environment.`,
      };
    }

    const appUrl =
      this.configService.get<string>("NEXT_PUBLIC_APP_URL") ??
      "http://localhost:3000";

    try {
      const session = await this.stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${appUrl}/dashboard/settings?checkout=success&plan=${plan}`,
        cancel_url: `${appUrl}/dashboard/settings?checkout=cancelled`,
        client_reference_id: user.agencyId,
        metadata: {
          agencyId: user.agencyId,
          plan,
        },
      });

      this.logger.log(
        `Checkout session created for agency ${user.agencyId}, plan: ${plan}`,
      );

      this.audit.log({
        agencyId: user.agencyId,
        userId: user.id,
        action: "billing.checkout",
        resourceType: "billing",
        resourceId: session.id,
        metadata: { plan, priceId },
      });

      return {
        url: session.url,
        sessionId: session.id,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      this.logger.error(`Checkout session creation failed: ${message}`);
      return { error: `Failed to create checkout session: ${message}` };
    }
  }

  // ── Audit Log Query ────────────────────────────────────────────────────
  @Get("audit")
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "Get recent audit log entries" })
  async getAuditLog(
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    return this.audit.query(user.agencyId, { limit: 50 });
  }

  // ── Customer Portal ──────────────────────────────────────────────────
  @Post("portal")
  @UseGuards(SupabaseAuthGuard)
  @ApiOperation({ summary: "Create a Stripe customer portal session" })
  async createPortalSession(
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);

    if (!this.stripe) {
      return { error: "Billing not configured" };
    }

    const appUrl =
      this.configService.get<string>("NEXT_PUBLIC_APP_URL") ??
      "http://localhost:3000";

    // TODO: Retrieve Stripe customer ID from Supabase agencies table
    // For now, return a helpful message
    this.logger.log(`Portal session requested for agency ${user.agencyId}`);
    return {
      message: "Customer portal session — requires stripe_customer_id in agencies table",
      returnUrl: `${appUrl}/dashboard/settings`,
    };
  }
}
