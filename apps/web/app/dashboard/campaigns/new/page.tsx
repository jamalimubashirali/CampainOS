"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Sparkles,
  Cpu,
  CheckCircle,
  Send,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Upload,
  AlertCircle,
} from "lucide-react";
import { campaignsApi } from "@/lib/api";
import { clientsApi, type Client } from "@/lib/api-client";

const STEPS = [
  { id: 1, label: "Brief", icon: FileText },
  { id: 2, label: "Strategy", icon: Sparkles },
  { id: 3, label: "Agents", icon: Cpu },
  { id: 4, label: "Review", icon: CheckCircle },
  { id: 5, label: "Publish", icon: Send },
];

const CHANNELS = [
  "LinkedIn",
  "Email",
  "Instagram",
  "Facebook",
  "Google Ads",
  "SEO",
  "Twitter/X",
  "TikTok",
];

export default function NewCampaignPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [brief, setBrief] = useState({
    goal: "",
    audience: "",
    budget: "",
    timeline: "",
    channels: [] as string[],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch clients on mount
  useEffect(() => {
    clientsApi.list().then((list) => {
      setClients(list);
      if (list.length > 0) {
        setSelectedClientId(list[0].id);
      }
    }).catch(() => {
      // Clients fetch failed — user will see the error at submit time
    });
  }, []);

  const toggleChannel = (ch: string) => {
    setBrief((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((c) => c !== ch)
        : [...prev.channels, ch],
    }));
  };

  const handleSubmitBrief = async () => {
    if (!selectedClientId) {
      setError("No client found. Please create a client first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const campaign = await campaignsApi.create({
        clientId: selectedClientId,
        goal: brief.goal,
        audience: brief.audience,
        budget: parseFloat(brief.budget) || 0,
        channels: brief.channels.map((c) => c.toLowerCase()),
        timeline: brief.timeline,
      });
      setCampaignId(campaign.id);
      setStep(2);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to create campaign",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRunAgents = async () => {
    if (!campaignId) return;
    setLoading(true);
    setError(null);
    try {
      await campaignsApi.run(campaignId);
      // Navigate to the campaign detail page where SSE feed is live
      router.push(`/dashboard/campaigns/${campaignId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to start agents");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Launch Campaign
        </h1>
        <p className="mt-1 text-sm text-muted-text">
          Brief → Strategy → Agents → Review → Publish
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center gap-2">
            <button
              onClick={() => s.id <= step && setStep(s.id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-all ${
                s.id === step
                  ? "bg-voltage text-white glow-voltage"
                  : s.id < step
                    ? "bg-voltage/15 text-voltage"
                    : "bg-ink-surface text-muted-text"
              }`}
            >
              <s.icon className="h-3.5 w-3.5" />
              {s.label}
            </button>
            {i < STEPS.length - 1 && (
              <div
                className={`h-px w-8 ${s.id < step ? "bg-voltage/40" : "bg-voltage/10"}`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-alert/30 bg-alert/10 px-4 py-3 text-sm text-alert">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Step Content */}
      <div className="card-surface p-8">
        {/* ── STEP 1: Brief ────────────────────────────────────── */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Campaign Brief</h2>
              <p className="mt-1 text-sm text-muted-text">
                Tell us about your campaign. The more context, the better the AI
                strategy.
              </p>
            </div>

            {/* Client Selector */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-text">
                Client *
              </label>
              {clients.length === 0 ? (
                <p className="text-xs text-muted-text">Loading clients…</p>
              ) : (
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Goal */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-text">
                Campaign Goal *
              </label>
              <textarea
                value={brief.goal}
                onChange={(e) =>
                  setBrief((p) => ({ ...p, goal: e.target.value }))
                }
                placeholder="e.g. Drive 500 qualified leads for our new enterprise SaaS product launch..."
                rows={4}
                className="w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 py-3 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all resize-none"
              />
            </div>

            {/* Audience & Budget row */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-text">
                  Target Audience
                </label>
                <input
                  value={brief.audience}
                  onChange={(e) =>
                    setBrief((p) => ({ ...p, audience: e.target.value }))
                  }
                  placeholder="e.g. B2B SaaS decision-makers, 30–50, US/UK"
                  className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-text">
                  Budget (USD)
                </label>
                <input
                  type="number"
                  value={brief.budget}
                  onChange={(e) =>
                    setBrief((p) => ({ ...p, budget: e.target.value }))
                  }
                  placeholder="5000"
                  className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                />
              </div>
            </div>

            {/* Timeline */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-text">
                Timeline
              </label>
              <input
                value={brief.timeline}
                onChange={(e) =>
                  setBrief((p) => ({ ...p, timeline: e.target.value }))
                }
                placeholder="e.g. 4 weeks starting May 1"
                className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
              />
            </div>

            {/* Channels */}
            <div>
              <label className="mb-2 block text-xs font-medium text-muted-text">
                Channels
              </label>
              <div className="flex flex-wrap gap-2">
                {CHANNELS.map((ch) => (
                  <button
                    key={ch}
                    onClick={() => toggleChannel(ch)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                      brief.channels.includes(ch)
                        ? "border-voltage/40 bg-voltage/15 text-voltage"
                        : "border-voltage/10 bg-ink-surface text-muted-text hover:border-voltage/25"
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>

            {/* Brand Assets Upload */}
            <div>
              <label className="mb-2 block text-xs font-medium text-muted-text">
                Brand Assets (optional)
              </label>
              <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-voltage/15 bg-ink-surface/50 p-8 text-center transition-colors hover:border-voltage/25">
                <div>
                  <Upload className="mx-auto mb-2 h-6 w-6 text-muted-text" />
                  <p className="text-xs text-muted-text">
                    Drop PDF guidelines, logos, or example content
                  </p>
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end pt-2">
              <button
                onClick={handleSubmitBrief}
                disabled={!brief.goal || loading}
                className="flex items-center gap-2 rounded-lg bg-voltage px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Generate Strategy
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: Strategy Preview ─────────────────────────── */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Strategy Preview</h2>
              <p className="mt-1 text-sm text-muted-text">
                AI-generated strategy based on your brief. Edit anything before
                proceeding.
              </p>
            </div>

            {/* Strategy output cards (placeholder) */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-ink-deep p-5">
                <h4 className="mb-2 text-xs font-medium text-voltage">
                  Channel Mix
                </h4>
                <div className="space-y-2">
                  {["LinkedIn — 40%", "Email — 35%", "Google Ads — 25%"].map(
                    (item) => (
                      <div
                        key={item}
                        className="flex items-center justify-between text-sm"
                      >
                        <span>{item.split("—")[0]}</span>
                        <span className="text-muted-text tabular-nums">
                          {item.split("—")[1]}
                        </span>
                      </div>
                    ),
                  )}
                </div>
              </div>

              <div className="rounded-lg bg-ink-deep p-5">
                <h4 className="mb-2 text-xs font-medium text-gold">
                  Budget Allocation
                </h4>
                <p className="text-2xl font-semibold tabular-nums">
                  ${brief.budget || "5,000"}
                </p>
                <p className="mt-1 text-xs text-muted-text">
                  Optimized across {brief.channels.length || 3} channels
                </p>
              </div>

              <div className="rounded-lg bg-ink-deep p-5">
                <h4 className="mb-2 text-xs font-medium text-signal">
                  Audience Segments
                </h4>
                <ul className="space-y-1 text-sm text-muted-text">
                  <li>• Decision-makers (C-suite)</li>
                  <li>• Technical evaluators</li>
                  <li>• Champions / users</li>
                </ul>
              </div>

              <div className="rounded-lg bg-ink-deep p-5">
                <h4 className="mb-2 text-xs font-medium text-voltage">KPIs</h4>
                <ul className="space-y-1 text-sm text-muted-text">
                  <li>• 500 qualified leads</li>
                  <li>• 3.5% click-through rate</li>
                  <li>• $25 cost-per-lead</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button
                onClick={() => setStep(1)}
                className="flex items-center gap-2 rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2.5 text-sm font-medium text-muted-text transition-colors hover:text-platinum"
              >
                <ArrowLeft className="h-4 w-4" />
                Edit Brief
              </button>
              <button
                onClick={handleRunAgents}
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-voltage px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Confirm &amp; Run Agents
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: Agent Execution (War Room) ───────────────── */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Agent War Room</h2>
              <p className="mt-1 text-sm text-muted-text">
                12 agents executing your campaign strategy in real-time
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { name: "Strategy", status: "completed", tokens: 7840 },
                { name: "Research", status: "completed", tokens: 3920 },
                { name: "Copywriter", status: "running", tokens: 2100 },
                { name: "Creative Director", status: "running", tokens: 980 },
                { name: "SEO", status: "pending", tokens: 0 },
                { name: "Email", status: "pending", tokens: 0 },
                { name: "Paid Ads", status: "pending", tokens: 0 },
                { name: "Analytics", status: "pending", tokens: 0 },
                { name: "Quality Judge", status: "pending", tokens: 0 },
              ].map((agent) => (
                <div
                  key={agent.name}
                  className={`rounded-lg border p-4 transition-all ${
                    agent.status === "running"
                      ? "border-voltage/30 bg-voltage/5"
                      : agent.status === "completed"
                        ? "border-signal/20 bg-signal/5"
                        : "border-voltage/8 bg-ink-deep"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{agent.name}</span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-medium capitalize ${
                        agent.status === "running"
                          ? "text-voltage"
                          : agent.status === "completed"
                            ? "text-signal"
                            : "text-muted-text"
                      }`}
                    >
                      {agent.status === "running" && (
                        <span className="h-1.5 w-1.5 rounded-full bg-voltage animate-pulse" />
                      )}
                      {agent.status === "completed" && "✓ "}
                      {agent.status}
                    </span>
                  </div>
                  {agent.tokens > 0 && (
                    <p className="mt-2 text-[10px] tabular-nums text-muted-text">
                      {agent.tokens.toLocaleString()} tokens
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setStep(4)}
                className="flex items-center gap-2 rounded-lg bg-voltage px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover"
              >
                Go to Review
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 4: Review Gate ──────────────────────────────── */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Review Gate</h2>
              <p className="mt-1 text-sm text-muted-text">
                Approve, edit, or regenerate each asset before publishing
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  type: "LinkedIn Post",
                  quality: 0.92,
                  brandScore: 0.88,
                  preview: "Excited to announce our new enterprise solution...",
                },
                {
                  type: "Email Subject",
                  quality: 0.85,
                  brandScore: 0.91,
                  preview: "Your team deserves better tools — here's proof",
                },
                {
                  type: "Ad Headline",
                  quality: 0.78,
                  brandScore: 0.82,
                  preview: "Scale Your Business Without Scaling Your Team",
                },
                {
                  type: "Blog Intro",
                  quality: 0.94,
                  brandScore: 0.96,
                  preview:
                    "In 2026, the companies that win aren't the ones with the biggest teams...",
                },
              ].map((asset) => (
                <div
                  key={asset.type}
                  className="flex items-center gap-4 rounded-lg border border-voltage/8 bg-ink-deep p-4"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h4 className="text-sm font-medium">{asset.type}</h4>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          asset.quality >= 0.85
                            ? "bg-signal/15 text-signal"
                            : "bg-amber/15 text-amber"
                        }`}
                      >
                        {Math.round(asset.quality * 100)}% quality
                      </span>
                      <span className="inline-flex rounded-full bg-voltage/10 px-2 py-0.5 text-[10px] font-medium text-voltage">
                        {Math.round(asset.brandScore * 100)}% brand
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-text line-clamp-1">
                      {asset.preview}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button className="rounded-md bg-signal/15 px-3 py-1.5 text-xs font-medium text-signal transition-colors hover:bg-signal/25">
                      ✓ Approve
                    </button>
                    <button className="rounded-md bg-ink-surface px-3 py-1.5 text-xs font-medium text-muted-text transition-colors hover:text-platinum">
                      ✎ Edit
                    </button>
                    <button className="rounded-md bg-ink-surface px-3 py-1.5 text-xs font-medium text-muted-text transition-colors hover:text-voltage">
                      ↺ Regen
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between pt-2">
              <button
                onClick={() => setStep(3)}
                className="flex items-center gap-2 rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2.5 text-sm font-medium text-muted-text transition-colors hover:text-platinum"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Agents
              </button>
              <button
                onClick={() => setStep(5)}
                className="flex items-center gap-2 rounded-lg bg-signal px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-signal/90 hover:shadow-lg hover:shadow-signal/20"
              >
                Publish All Approved
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 5: Publish & Monitor ────────────────────────── */}
        {step === 5 && (
          <div className="space-y-6 text-center py-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-signal/15">
              <CheckCircle className="h-8 w-8 text-signal" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Campaign Published</h2>
              <p className="mt-2 text-sm text-muted-text">
                Your campaign is now live. Publisher agents are deploying assets
                across all approved channels.
              </p>
            </div>

            <div className="mx-auto max-w-sm space-y-2">
              {["LinkedIn Post", "Email Sequence", "Blog Post"].map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between rounded-lg bg-ink-deep px-4 py-3"
                >
                  <span className="text-sm">{item}</span>
                  <span className="flex items-center gap-1.5 text-xs text-signal">
                    <span className="h-1.5 w-1.5 rounded-full bg-signal animate-pulse" />
                    Published
                  </span>
                </div>
              ))}
            </div>

            <a
              href="/dashboard/campaigns"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-voltage px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover"
            >
              Back to Campaigns
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
