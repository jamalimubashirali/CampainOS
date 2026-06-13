"use client";

import { useState, useEffect } from "react";
import {
  CreditCard,
  Shield,
  Building2,
  Crown,
  Check,
  ArrowUpRight,
  Loader2,
  Zap,
  Star,
  Sparkles,
  ChevronRight,
  Rocket,
  UserPlus,
  Activity,
  Clock,
} from "lucide-react";
import { billingApi, auditApi, agenciesApi } from "@/lib/api";
import type { PlanInfo, SubscriptionInfo, AuditEntry, Agency } from "@/lib/api";

type Tab = "profile" | "billing" | "security" | "whitelabel";

const PLAN_FEATURES: Record<string, string[]> = {
  starter: [
    "5 campaigns",
    "3 clients",
    "5 integrations",
    "4 agents",
    "Standard LLM",
  ],
  agency: [
    "Unlimited campaigns",
    "20 clients",
    "All integrations",
    "12 agents",
    "White-label reports",
  ],
  agency_pro: [
    "Unlimited everything",
    "Priority LLM (Claude Opus)",
    "Custom RAG pipeline",
    "12 agents",
    "White-label + API access",
  ],
  white_label: [
    "Unlimited everything",
    "Custom domain",
    "Priority LLM",
    "Custom RAG",
    "Full brand removal",
  ],
};

const PLAN_ICONS: Record<string, typeof Zap> = {
  starter: Zap,
  agency: Star,
  agency_pro: Sparkles,
  white_label: Crown,
};

const PLAN_LABELS: Record<string, string> = {
  starter: "Starter",
  agency: "Agency",
  agency_pro: "Agency Pro",
  white_label: "White Label",
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("billing");
  const [plans, setPlans] = useState<PlanInfo[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(
    null,
  );
  const [agency, setAgency] = useState<Agency | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);

  // Profile Form States
  const [profileName, setProfileName] = useState("");
  const [profileWebsite, setProfileWebsite] = useState("");
  const [profileEmail, setProfileEmail] = useState("");

  // White-Label Form States
  const [customDomain, setCustomDomain] = useState("");
  const [accentColor, setAccentColor] = useState("#6B4EFF");
  const [senderName, setSenderName] = useState("");
  const [useAgencyLogo, setUseAgencyLogo] = useState(true);
  const [hideBranding, setHideBranding] = useState(true);
  const [allowClientApproval, setAllowClientApproval] = useState(true);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingWhiteLabel, setSavingWhiteLabel] = useState(false);

  useEffect(() => {
    async function loadBillingAndAgency() {
      try {
        const [plansData, subData, agencyData] = await Promise.allSettled([
          billingApi.plans(),
          billingApi.subscription(),
          agenciesApi.getMe(),
        ]);
        if (plansData.status === "fulfilled") setPlans(plansData.value);
        if (subData.status === "fulfilled") setSubscription(subData.value);
        if (agencyData.status === "fulfilled") {
          const ag = agencyData.value;
          setAgency(ag);
          setProfileName(ag.name || "");
          const conf = ag.whiteLabelConfig || {};
          setProfileWebsite((conf.website as string) || "");
          setProfileEmail((conf.contactEmail as string) || "");
          setCustomDomain((conf.customDomain as string) || "");
          setAccentColor((conf.accentColor as string) || "#6B4EFF");
          setSenderName((conf.senderName as string) || "");
          
          const flags = (conf.flags as Record<string, boolean>) || {};
          setUseAgencyLogo(flags.useAgencyLogo ?? true);
          setHideBranding(flags.hideBranding ?? true);
          setAllowClientApproval(flags.allowClientApproval ?? true);
        }
      } catch {
        // API may not be available — use fallback data
      } finally {
        setLoading(false);
      }
    }
    loadBillingAndAgency();
  }, []);

  const handleUpgrade = async (plan: string) => {
    setUpgrading(plan);
    try {
      const result = await billingApi.checkout(plan);
      if (result.url) {
        window.location.href = result.url;
      }
    } catch {
      // Checkout failed
    } finally {
      setUpgrading(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await agenciesApi.updateMe({
        name: profileName,
        whiteLabelConfig: {
          ...(agency?.whiteLabelConfig || {}),
          website: profileWebsite,
          contactEmail: profileEmail,
        },
      });
      setAgency(updated);
      alert("Agency profile updated successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to update agency profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveWhiteLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWhiteLabel(true);
    try {
      const updated = await agenciesApi.updateMe({
        whiteLabelConfig: {
          ...(agency?.whiteLabelConfig || {}),
          customDomain,
          accentColor,
          senderName,
          flags: {
            useAgencyLogo,
            hideBranding,
            allowClientApproval,
          },
        },
      });
      setAgency(updated);
      alert("White-label configurations saved successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to save white-label configurations.");
    } finally {
      setSavingWhiteLabel(false);
    }
  };

  const tabs: { id: Tab; label: string; icon: typeof CreditCard }[] = [
    { id: "billing", label: "Plans & Billing", icon: CreditCard },
    { id: "profile", label: "Agency Profile", icon: Building2 },
    { id: "security", label: "Security", icon: Shield },
    { id: "whitelabel", label: "White Label", icon: Crown },
  ];

  const currentPlan = subscription?.plan ?? "starter";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-text">
          Agency configuration, billing, and security
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 rounded-lg bg-ink-surface/50 p-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition-all ${
              activeTab === id
                ? "bg-voltage/15 text-voltage shadow-sm"
                : "text-muted-text hover:text-platinum"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* ── BILLING TAB ──────────────────────────────────────────── */}
      {activeTab === "billing" && (
        <div className="space-y-8">
          {/* Current Plan Banner */}
          <div className="card-surface p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-voltage/15">
                  {(() => {
                    const PlanIcon = PLAN_ICONS[currentPlan] ?? Zap;
                    return <PlanIcon className="h-6 w-6 text-voltage" />;
                  })()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold">
                      {PLAN_LABELS[currentPlan] ?? "Starter"} Plan
                    </h3>
                    <span className="inline-flex items-center rounded-full bg-signal/15 px-2.5 py-0.5 text-[10px] font-medium text-signal uppercase tracking-wider">
                      {subscription?.status ?? "Active"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-text">
                    {subscription?.currentPeriodEnd
                      ? `Renews ${new Date(subscription.currentPeriodEnd).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`
                      : "Free tier — upgrade to unlock all features"}
                  </p>
                </div>
              </div>
              <button
                onClick={async () => {
                  const result = await billingApi.portal();
                  if (result.url) window.location.href = result.url;
                }}
                className="flex items-center gap-2 rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-xs font-medium text-muted-text transition-colors hover:text-platinum"
              >
                Manage Subscription
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Plan Comparison Grid */}
          <div>
            <h3 className="mb-4 text-sm font-medium text-muted-text uppercase tracking-wider">
              Choose Your Plan
            </h3>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-voltage" />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {(
                  plans.length > 0
                    ? plans
                    : [
                        {
                          tier: "starter",
                          monthlyPriceUsd: "49.00",
                          monthlyPriceCents: 4900,
                        } as PlanInfo,
                        {
                          tier: "agency",
                          monthlyPriceUsd: "149.00",
                          monthlyPriceCents: 14900,
                        } as PlanInfo,
                        {
                          tier: "agency_pro",
                          monthlyPriceUsd: "349.00",
                          monthlyPriceCents: 34900,
                        } as PlanInfo,
                        {
                          tier: "white_label",
                          monthlyPriceUsd: "499.00",
                          monthlyPriceCents: 49900,
                        } as PlanInfo,
                      ]
                ).map((plan) => {
                  const isCurrentPlan = plan.tier === currentPlan;
                  const PlanIcon = PLAN_ICONS[plan.tier] ?? Zap;
                  const features = PLAN_FEATURES[plan.tier] ?? [];

                  return (
                    <div
                      key={plan.tier}
                      className={`relative rounded-xl border p-6 transition-all ${
                        isCurrentPlan
                          ? "border-voltage/40 bg-voltage/5 glow-voltage"
                          : plan.tier === "agency_pro"
                            ? "border-gold/20 bg-gold/5"
                            : "border-voltage/8 bg-ink-surface/50 hover:border-voltage/20"
                      }`}
                    >
                      {/* Popular badge */}
                      {plan.tier === "agency_pro" && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-[10px] font-bold text-ink-deep uppercase tracking-wider">
                            <Sparkles className="h-3 w-3" /> Most Popular
                          </span>
                        </div>
                      )}

                      {/* Plan header */}
                      <div className="mb-4 flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                            isCurrentPlan
                              ? "bg-voltage/20"
                              : plan.tier === "agency_pro"
                                ? "bg-gold/15"
                                : "bg-ink-deep"
                          }`}
                        >
                          <PlanIcon
                            className={`h-5 w-5 ${
                              plan.tier === "agency_pro"
                                ? "text-gold"
                                : "text-voltage"
                            }`}
                          />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold">
                            {PLAN_LABELS[plan.tier] ?? plan.tier}
                          </h4>
                        </div>
                      </div>

                      {/* Price */}
                      <div className="mb-6">
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-bold tabular-nums">
                            ${plan.monthlyPriceUsd?.split(".")[0] ?? "0"}
                          </span>
                          <span className="text-sm text-muted-text">/mo</span>
                        </div>
                        <p className="mt-1 text-[10px] text-muted-text">
                          + usage-based token overages
                        </p>
                      </div>

                      {/* Features */}
                      <ul className="mb-6 space-y-2.5">
                        {features.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-center gap-2 text-xs"
                          >
                            <Check
                              className={`h-3.5 w-3.5 shrink-0 ${
                                plan.tier === "agency_pro"
                                  ? "text-gold"
                                  : "text-signal"
                              }`}
                            />
                            <span className="text-muted-text">{feature}</span>
                          </li>
                        ))}
                      </ul>

                      {/* CTA */}
                      {isCurrentPlan ? (
                        <div className="flex items-center justify-center rounded-lg bg-voltage/10 py-2.5 text-xs font-medium text-voltage">
                          Current Plan
                        </div>
                      ) : (
                        <button
                          onClick={() => handleUpgrade(plan.tier)}
                          disabled={upgrading === plan.tier}
                          className={`flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-medium transition-all ${
                            plan.tier === "agency_pro"
                              ? "bg-gold text-ink-deep hover:bg-gold/90 hover:shadow-lg hover:shadow-gold/20"
                              : "bg-voltage text-white hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20"
                          } disabled:opacity-50`}
                        >
                          {upgrading === plan.tier ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <>
                              Upgrade
                              <ChevronRight className="h-3 w-3" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Usage Summary */}
          <div className="card-surface p-6">
            <h3 className="mb-4 text-sm font-semibold">Usage This Period</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Campaigns",
                  used: 3,
                  limit:
                    subscription?.limits?.campaigns === -1
                      ? "∞"
                      : (subscription?.limits?.campaigns ?? 5),
                },
                {
                  label: "Clients",
                  used: 5,
                  limit:
                    subscription?.limits?.clients === -1
                      ? "∞"
                      : (subscription?.limits?.clients ?? 3),
                },
                {
                  label: "Token Overages",
                  used: 0,
                  limit: "Metered",
                },
              ].map((metric) => (
                <div key={metric.label} className="rounded-lg bg-ink-deep p-4">
                  <p className="text-[10px] font-medium text-muted-text uppercase tracking-wider">
                    {metric.label}
                  </p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {metric.used}
                    <span className="text-sm text-muted-text">
                      {" "}
                      / {metric.limit}
                    </span>
                  </p>
                  {typeof metric.limit === "number" && (
                    <div className="mt-2 h-1.5 rounded-full bg-ink-surface">
                      <div
                        className="h-full rounded-full bg-voltage transition-all"
                        style={{
                          width: `${Math.min(100, (metric.used / metric.limit) * 100)}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── PROFILE TAB ─────────────────────────────────────────── */}
      {activeTab === "profile" && (
        <form onSubmit={handleSaveProfile} className="card-surface p-6 max-w-xl">
          <div className="flex items-center gap-3 mb-6">
            <Building2 className="h-5 w-5 text-voltage" />
            <h3 className="text-base font-semibold">Agency Profile</h3>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-text">
                Agency Name
              </label>
              <input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                required
                className="mt-1 flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-text">
                Website
              </label>
              <input
                value={profileWebsite}
                onChange={(e) => setProfileWebsite(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-text">
                Contact Email
              </label>
              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                className="mt-1 flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
              />
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-voltage px-5 py-2 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20 disabled:opacity-50 flex items-center gap-2"
              >
                {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ── SECURITY TAB ────────────────────────────────────────── */}
      {activeTab === "security" && <SecurityTab />}

      {/* ── WHITE LABEL TAB ─────────────────────────────────────── */}
      {activeTab === "whitelabel" && (
        <form onSubmit={handleSaveWhiteLabel} className="card-surface p-6 border-voltage/20 bg-voltage/5">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-voltage/20">
              <Crown className="h-4 w-4 text-voltage" />
            </div>
            <div>
              <h3 className="text-base font-semibold">
                White-Label Configuration
              </h3>
              <p className="text-xs text-muted-text">
                Customize the client portal and reporting experience
              </p>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-text">
                  Custom Domain (CNAME)
                </label>
                <div className="mt-1 flex items-center">
                  <span className="inline-flex h-10 items-center rounded-l-lg border border-r-0 border-voltage/15 bg-ink-deep px-3 text-sm text-muted-text">
                    https://
                  </span>
                  <input
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                    placeholder="client.agency.com"
                    className="flex h-10 w-full rounded-r-lg border border-voltage/15 bg-ink-surface px-3 text-sm text-platinum focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-text">
                  Primary Accent Color
                </label>
                <div className="mt-1 flex items-center gap-3">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-10 w-10 cursor-pointer rounded border border-voltage/15 bg-transparent p-0.5"
                  />
                  <input
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-3 text-sm text-platinum uppercase focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-text">
                  Sender Name (Email Auth)
                </label>
                <input
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="mt-1 flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-3 text-sm text-platinum focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-medium">Feature Flags</h4>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useAgencyLogo}
                  onChange={(e) => setUseAgencyLogo(e.target.checked)}
                  className="h-4 w-4 rounded border-voltage/15 bg-ink-surface text-voltage focus:ring-voltage"
                />
                <span className="text-sm">Client-facing reports use Agency logo</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideBranding}
                  onChange={(e) => setHideBranding(e.target.checked)}
                  className="h-4 w-4 rounded border-voltage/15 bg-ink-surface text-voltage focus:ring-voltage"
                />
                <span className="text-sm">Hide all CampaignOS branding</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowClientApproval}
                  onChange={(e) => setAllowClientApproval(e.target.checked)}
                  className="h-4 w-4 rounded border-voltage/15 bg-ink-surface text-voltage focus:ring-voltage"
                />
                <span className="text-sm">Allow clients to approve Strategy</span>
              </label>
              
              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={savingWhiteLabel}
                  className="rounded-lg bg-voltage px-5 py-2 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20 disabled:opacity-50 flex items-center gap-2"
                >
                  {savingWhiteLabel && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Configurations
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

/* ── Security Tab Component ────────────────────────────────────────── */
function getAuditIcon(action: string) {
  if (action.startsWith("campaign.")) return <Rocket className="h-3.5 w-3.5 text-voltage" />;
  if (action.startsWith("client.")) return <UserPlus className="h-3.5 w-3.5 text-signal" />;
  if (action.startsWith("billing.")) return <CreditCard className="h-3.5 w-3.5 text-gold" />;
  if (action.startsWith("auth.")) return <Shield className="h-3.5 w-3.5 text-platinum" />;
  return <Activity className="h-3.5 w-3.5 text-muted-text" />;
}

function formatAuditAction(action: string): string {
  return action
    .replace(/\./g, " → ")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function SecurityTab() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    auditApi
      .list()
      .then(setEntries)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {/* Security Actions */}
      <div className="card-surface p-6 max-w-xl">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="h-5 w-5 text-signal" />
          <h3 className="text-base font-semibold">Security</h3>
        </div>
        <div className="space-y-3">
          <button className="flex w-full items-center justify-between rounded-lg border border-voltage/15 bg-ink-surface px-4 py-3 text-sm text-muted-text transition-colors hover:text-platinum hover:border-voltage/25 group">
            <span>Change Password</span>
            <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
          <button className="flex w-full items-center justify-between rounded-lg border border-voltage/15 bg-ink-surface px-4 py-3 text-sm text-muted-text transition-colors hover:text-platinum hover:border-voltage/25 group">
            <span>Manage API Keys</span>
            <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
          <button className="flex w-full items-center justify-between rounded-lg border border-voltage/15 bg-ink-surface px-4 py-3 text-sm text-muted-text transition-colors hover:text-platinum hover:border-voltage/25 group">
            <span>Two-Factor Authentication</span>
            <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>
      </div>

      {/* Audit Log */}
      <div className="card-surface p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-voltage/10">
              <Clock className="h-4 w-4 text-voltage" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Audit Log</h3>
              <p className="text-xs text-muted-text">
                Immutable record of all system actions
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-muted-text/60 bg-ink-surface px-2.5 py-1 rounded-full">
            {entries.length} entries
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-muted-text">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Loading audit trail…
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Shield className="h-8 w-8 text-muted-text/25 mb-2" />
            <p className="text-sm text-muted-text">No audit entries yet</p>
            <p className="text-xs text-muted-text/50 mt-1">
              Actions will appear here as you use CampaignOS
            </p>
          </div>
        ) : (
          <div className="max-h-[420px] overflow-y-auto space-y-1 pr-1 scrollbar-thin">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-ink-surface/40 group"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-surface">
                  {getAuditIcon(entry.action)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-platinum">
                    {formatAuditAction(entry.action)}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] font-mono text-voltage/70">
                      {entry.resourceType}
                    </span>
                    {entry.resourceId && (
                      <span className="text-[11px] font-mono text-muted-text/50 truncate max-w-[140px]">
                        {entry.resourceId.slice(0, 8)}…
                      </span>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-muted-text/50 tabular-nums">
                  {timeAgo(entry.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
