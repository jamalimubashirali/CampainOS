"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Rocket,
  Play,
  CheckCircle2,
  XCircle,
  Loader2,
  Zap,
  Brain,
  Eye,
  Send,
  Clock,
  Target,
  Users,
  DollarSign,
  Calendar,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import {
  campaignApi,
  type Campaign,
  type AgentProgressEvent,
} from "@/lib/api-client";

// ── Agent Type Metadata ─────────────────────────────────────────────────
const AGENT_META: Record<string, { label: string; icon: string; color: string }> = {
  strategy:          { label: "Strategy",          icon: "🧠", color: "text-voltage" },
  research:          { label: "Research",          icon: "🔍", color: "text-lavender" },
  copywriter:        { label: "Copywriter",        icon: "✍️", color: "text-gold" },
  creative_director: { label: "Creative Director", icon: "🎨", color: "text-amber" },
  seo:               { label: "SEO",               icon: "📊", color: "text-signal" },
  email:             { label: "Email",             icon: "📧", color: "text-voltage" },
  paid_ads:          { label: "Paid Ads",          icon: "💰", color: "text-gold" },
  analytics:         { label: "Analytics",         icon: "📈", color: "text-signal" },
  publisher:         { label: "Publisher",         icon: "🚀", color: "text-voltage" },
  memory:            { label: "Memory",            icon: "💾", color: "text-lavender" },
  reporting:         { label: "Reporting",         icon: "📋", color: "text-muted-text" },
  quality_judge:     { label: "Quality Judge",     icon: "⚖️", color: "text-gold" },
  localization:      { label: "Localization",      icon: "🌐", color: "text-signal" },
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  draft:      { label: "Draft",      color: "text-muted-text", bg: "bg-muted/20" },
  briefing:   { label: "Briefing",   color: "text-lavender",   bg: "bg-voltage/10" },
  running:    { label: "Running",    color: "text-voltage",    bg: "bg-voltage/15" },
  review:     { label: "In Review",  color: "text-amber",      bg: "bg-amber/15" },
  publishing: { label: "Publishing", color: "text-voltage",    bg: "bg-voltage/15" },
  live:       { label: "Live",       color: "text-signal",     bg: "bg-signal/15" },
  paused:     { label: "Paused",     color: "text-amber",      bg: "bg-amber/15" },
  completed:  { label: "Completed",  color: "text-signal",     bg: "bg-signal/15" },
  failed:     { label: "Failed",     color: "text-alert",      bg: "bg-alert/15" },
};

export default function CampaignDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<AgentProgressEvent[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const eventsEndRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  // ── Fetch campaign data ───────────────────────────────────────────
  const fetchCampaign = useCallback(async () => {
    try {
      const data = await campaignApi.get(id);
      setCampaign(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load campaign");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCampaign();
  }, [fetchCampaign]);

  // ── Auto-scroll agent events ──────────────────────────────────────
  useEffect(() => {
    eventsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [events]);

  // ── Cleanup SSE on unmount ────────────────────────────────────────
  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  // ── Actions ───────────────────────────────────────────────────────
  const handleRun = async () => {
    setActionLoading("run");
    try {
      await campaignApi.run(id);
      setCampaign((prev) => (prev ? { ...prev, status: "running" } : prev));

      // Start SSE stream
      setIsStreaming(true);
      setEvents([]);
      cleanupRef.current = campaignApi.subscribeToProgress(
        id,
        (event) => {
          setEvents((prev) => [...prev, event]);
          if (event.type === "CAMPAIGN_COMPLETE") {
            setIsStreaming(false);
            fetchCampaign(); // Refresh campaign state
          }
        },
        () => setIsStreaming(false),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start campaign");
    } finally {
      setActionLoading(null);
    }
  };

  const handleApprove = async () => {
    setActionLoading("approve");
    try {
      await campaignApi.approve(id, "approve", []);
      await fetchCampaign();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setActionLoading(null);
    }
  };

  const handlePublish = async () => {
    setActionLoading("publish");
    try {
      await campaignApi.publish(id);
      await fetchCampaign();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed");
    } finally {
      setActionLoading(null);
    }
  };

  // ── Loading State ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="h-8 w-8 animate-spin text-voltage" />
      </div>
    );
  }

  // ── Error State ───────────────────────────────────────────────────
  if (error && !campaign) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/campaigns"
          className="inline-flex items-center gap-2 text-sm text-muted-text hover:text-platinum transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Campaigns
        </Link>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <AlertCircle className="h-10 w-10 text-alert mb-3" />
          <p className="text-sm font-medium">{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              setError(null);
              fetchCampaign();
            }}
            className="mt-4 text-xs text-voltage hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!campaign) return null;

  const status = STATUS_CONFIG[campaign.status] ?? STATUS_CONFIG.draft;
  const isRunning = campaign.status === "running";
  const isReview = campaign.status === "review";
  const isDraft = campaign.status === "draft";
  const isPublishable =
    campaign.status === "review" || campaign.status === "completed";

  return (
    <div className="space-y-6">
      {/* ── Breadcrumb ────────────────────────────────────────────── */}
      <Link
        href="/dashboard/campaigns"
        className="inline-flex items-center gap-2 text-sm text-muted-text hover:text-platinum transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Campaigns
      </Link>

      {/* ── Header ────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-voltage/10">
              <Rocket className="h-5 w-5 text-voltage" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                {campaign.brief.goal ?? "Untitled Campaign"}
              </h1>
              <div className="flex items-center gap-3 mt-0.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.bg} ${status.color}`}
                >
                  {isRunning && (
                    <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                  )}
                  {status.label}
                </span>
                <span className="text-xs text-muted-text">
                  ID: {campaign.id.slice(0, 8)}…
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Actions ──────────────────────────────────────────────── */}
        <div className="flex items-center gap-2">
          {isDraft && (
            <button
              onClick={handleRun}
              disabled={actionLoading === "run"}
              className="flex items-center gap-2 rounded-lg bg-voltage px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {actionLoading === "run" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Run Campaign
            </button>
          )}
          {isReview && (
            <>
              <button
                onClick={handleApprove}
                disabled={!!actionLoading}
                className="flex items-center gap-2 rounded-lg bg-signal/15 px-4 py-2.5 text-sm font-medium text-signal transition-all hover:bg-signal/25 disabled:opacity-50"
              >
                {actionLoading === "approve" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Approve
              </button>
              <button
                onClick={() => campaignApi.approve(id, "reject", [])}
                disabled={!!actionLoading}
                className="flex items-center gap-2 rounded-lg bg-alert/15 px-4 py-2.5 text-sm font-medium text-alert transition-all hover:bg-alert/25 disabled:opacity-50"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>
            </>
          )}
          {isPublishable && (
            <button
              onClick={handlePublish}
              disabled={!!actionLoading}
              className="flex items-center gap-2 rounded-lg bg-voltage px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20 disabled:opacity-50"
            >
              {actionLoading === "publish" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Publish
            </button>
          )}
        </div>
      </div>

      {/* ── Error Banner ──────────────────────────────────────────── */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-alert/30 bg-alert/10 px-4 py-3 text-sm text-alert">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-auto text-xs hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── Content Grid ──────────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* ── Left: Brief Details ──────────────────────────────────── */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <Eye className="h-4 w-4 text-voltage" />
              Campaign Brief
            </h2>
            <div className="space-y-3">
              {campaign.brief.goal && (
                <BriefField icon={Target} label="Goal" value={campaign.brief.goal} />
              )}
              {campaign.brief.audience && (
                <BriefField icon={Users} label="Audience" value={campaign.brief.audience} />
              )}
              {campaign.brief.budget !== undefined && (
                <BriefField
                  icon={DollarSign}
                  label="Budget"
                  value={`$${campaign.brief.budget.toLocaleString()}`}
                />
              )}
              {campaign.brief.timeline && (
                <BriefField icon={Calendar} label="Timeline" value={campaign.brief.timeline} />
              )}
            </div>

            {/* Channels */}
            {campaign.brief.channels && campaign.brief.channels.length > 0 && (
              <div className="mt-4 pt-4 border-t border-voltage/8">
                <p className="text-xs font-medium text-muted-text mb-2">Channels</p>
                <div className="flex flex-wrap gap-1.5">
                  {campaign.brief.channels.map((ch) => (
                    <span
                      key={ch}
                      className="rounded-md bg-ink-deep px-2.5 py-1 text-[11px] font-medium text-muted-text capitalize"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Meta */}
          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Clock className="h-4 w-4 text-voltage" />
              Details
            </h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted-text">Client</dt>
                <dd className="font-mono text-platinum">{campaign.clientId.slice(0, 12)}…</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-text">Created</dt>
                <dd>{new Date(campaign.createdAt).toLocaleString()}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-text">Status</dt>
                <dd className={`font-medium capitalize ${status.color}`}>
                  {status.label}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* ── Right: Agent Activity Feed ───────────────────────────── */}
        <div className="lg:col-span-2">
          <div className="card-surface overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-voltage/8 px-5 py-4">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Brain className="h-4 w-4 text-voltage" />
                Agent Activity
                {isStreaming && (
                  <span className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-voltage/15 px-2.5 py-0.5 text-[10px] font-medium text-voltage">
                    <span className="h-1.5 w-1.5 rounded-full bg-voltage animate-pulse" />
                    LIVE
                  </span>
                )}
              </h2>
              <span className="text-xs text-muted-text tabular-nums">
                {events.length} event{events.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Events List */}
            <div className="max-h-[500px] overflow-y-auto p-5">
              {events.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Zap className="h-8 w-8 text-muted-text/30 mb-3" />
                  <p className="text-sm text-muted-text">
                    {isDraft
                      ? 'Click "Run Campaign" to start the agent pipeline'
                      : isRunning
                        ? "Waiting for agent events..."
                        : "No agent activity recorded"}
                  </p>
                </div>
              ) : (
                <div className="space-y-0">
                  {events.map((event, i) => (
                    <AgentEventRow key={i} event={event} />
                  ))}
                  <div ref={eventsEndRef} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Generated Assets Section ──────────────────────────────── */}
      {campaign.assets && campaign.assets.length > 0 && (
        <div className="card-surface p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-voltage/8 pb-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-voltage animate-pulse" />
              Generated Brand Assets
            </h2>
            <span className="text-xs text-muted-text">
              {campaign.assets.length} asset{campaign.assets.length !== 1 ? "s" : ""} generated
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {campaign.assets.map((asset) => (
              <div 
                key={asset.id} 
                className="rounded-xl border border-voltage/10 bg-ink-surface/50 overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-ink-deep/30 border-b border-voltage/5 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-text">
                    {asset.type} asset
                  </span>
                  <span className="text-[10px] text-muted-text">
                    {new Date(asset.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="p-5 text-sm leading-relaxed">
                  {asset.type === "copy" && (
                    <div className="space-y-2">
                      {asset.metadata?.category === "headlines" ? (
                        <ul className="list-disc pl-4 space-y-1 text-platinum/90">
                          {asset.contentText?.split("\n").map((headline, i) => (
                            <li key={i}>{headline}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-platinum/95 whitespace-pre-line">{asset.contentText}</p>
                      )}
                    </div>
                  )}

                  {asset.type === "image" && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-text">Prompt ({asset.metadata?.channel}):</p>
                      <p className="italic text-platinum/90">"{asset.contentText}"</p>
                    </div>
                  )}

                  {asset.type === "email" && (
                    <div className="space-y-1">
                      <p className="font-semibold text-platinum/90">{asset.metadata?.subject}</p>
                      <p className="text-xs text-muted-text">Day {asset.metadata?.day}</p>
                      <p className="mt-2 text-platinum/85">{asset.metadata?.purpose}</p>
                    </div>
                  )}

                  {asset.type === "ad_creative" && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-text">Ad Copy ({asset.metadata?.groupName}):</p>
                      <p className="text-platinum/95 whitespace-pre-line">{asset.contentText}</p>
                    </div>
                  )}

                  {asset.type === "report" && (
                    <p className="text-platinum/95 whitespace-pre-line">{asset.contentText}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────

function BriefField({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-ink-deep">
        <Icon className="h-3.5 w-3.5 text-muted-text" />
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-wider text-muted-text">{label}</p>
        <p className="text-sm text-platinum">{value}</p>
      </div>
    </div>
  );
}

function AgentEventRow({ event }: { event: AgentProgressEvent }) {
  const meta = AGENT_META[event.agentType] ?? {
    label: event.agentType,
    icon: "🤖",
    color: "text-muted-text",
  };

  const eventTypeStyles: Record<string, string> = {
    AGENT_STARTED: "border-l-voltage",
    AGENT_THINKING: "border-l-lavender",
    AGENT_TOOL_CALL: "border-l-gold",
    AGENT_COMPLETED: "border-l-signal",
    AGENT_FAILED: "border-l-alert",
    AGENT_CONSULTATION: "border-l-voltage",
    AGENT_ESCALATION: "border-l-amber",
    CAMPAIGN_COMPLETE: "border-l-signal",
  };

  const borderColor = eventTypeStyles[event.type] ?? "border-l-muted";

  return (
    <div
      className={`group relative border-l-2 ${borderColor} pl-4 py-3 transition-colors hover:bg-ink-surface/30`}
    >
      {/* Timeline dot */}
      <div className="absolute -left-[5px] top-4 h-2 w-2 rounded-full bg-ink-deep ring-2 ring-current opacity-60" />

      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-sm">{meta.icon}</span>
            <span className={`text-xs font-semibold ${meta.color}`}>{meta.label}</span>
            <span className="rounded bg-ink-deep px-1.5 py-0.5 text-[9px] font-mono text-muted-text uppercase">
              {event.type.replace("AGENT_", "").replace("CAMPAIGN_", "").replace(/_/g, " ")}
            </span>
          </div>
          <p className="text-sm text-platinum/80 leading-relaxed">{event.message}</p>
        </div>
        <span className="shrink-0 text-[10px] text-muted-text tabular-nums whitespace-nowrap">
          {new Date(event.timestamp).toLocaleTimeString()}
        </span>
      </div>
    </div>
  );
}
