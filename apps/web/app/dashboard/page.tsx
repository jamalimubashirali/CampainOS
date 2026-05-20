"use client";

import { useEffect, useState } from "react";
import {
  Rocket,
  Users,
  TrendingUp,
  Activity,
  ArrowUpRight,
  Zap,
  Brain,
  Loader2,
  Clock,
  Shield,
  CreditCard,
  UserPlus,
} from "lucide-react";
import { campaignsApi, clientsApi, auditApi, type Campaign, type Client, type AuditEntry } from "@/lib/api";

const statusColors: Record<string, string> = {
  draft: "bg-muted/20 text-muted-text",
  running: "bg-voltage/15 text-voltage",
  review: "bg-amber/15 text-amber",
  live: "bg-signal/15 text-signal",
  completed: "bg-signal/15 text-signal",
  publishing: "bg-voltage/15 text-voltage",
  failed: "bg-alert/15 text-alert",
};

/* ── Audit icon map ──────────────────────────────────────────────────── */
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

export default function DashboardPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      campaignsApi.list().then(setCampaigns).catch(() => setCampaigns([])),
      clientsApi.list().then(setClients).catch(() => setClients([])),
      auditApi.list().then(setAuditLog).catch(() => setAuditLog([])),
    ]).finally(() => setLoading(false));
  }, []);

  const active = campaigns.filter(
    (c) => c.status === "running" || c.status === "live",
  ).length;
  const inReview = campaigns.filter((c) => c.status === "review").length;
  const total = campaigns.length;
  const clientCount = clients.length;

  const stats = [
    {
      label: "Active Campaigns",
      value: loading ? "—" : String(active),
      change: `${total} total`,
      icon: Rocket,
      color: "text-voltage",
      bg: "bg-voltage/10",
    },
    {
      label: "Active Clients",
      value: loading ? "—" : String(clientCount),
      change: `${clients.filter((c) => c.status === "active").length} active`,
      icon: Users,
      color: "text-signal",
      bg: "bg-signal/10",
    },
    {
      label: "Awaiting Review",
      value: loading ? "—" : String(inReview),
      change: "Need approval",
      icon: TrendingUp,
      color: "text-gold",
      bg: "bg-gold/10",
    },
    {
      label: "Running Now",
      value: loading ? "—" : String(active),
      change: "Live agents",
      icon: Activity,
      color: "text-signal",
      bg: "bg-signal/10",
    },
  ];

  const recentCampaigns = campaigns.slice(0, 5);
  const recentActivity = auditLog.slice(0, 8);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Command Center
        </h1>
        <p className="mt-1 text-sm text-muted-text">
          Agency overview — all operations at a glance
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-text">
                {stat.label}
              </span>
              <div className={`rounded-lg p-2 ${stat.bg}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums">
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin text-muted-text" />
              ) : (
                stat.value
              )}
            </p>
            <p className="mt-1 text-xs text-muted-text">{stat.change}</p>
          </div>
        ))}
      </div>

      {/* Two-column layout: Recent Campaigns + Activity Feed */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent Campaigns — 3/5 */}
        <div className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Campaigns</h2>
            <a
              href="/dashboard/campaigns"
              className="flex items-center gap-1 text-xs text-voltage hover:underline underline-offset-4"
            >
              View all
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          <div className="card-surface overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-muted-text">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Loading campaigns…
              </div>
            ) : recentCampaigns.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Rocket className="h-8 w-8 text-muted-text/30 mb-2" />
                <p className="text-sm text-muted-text">No campaigns yet</p>
                <a
                  href="/dashboard/campaigns/new"
                  className="mt-3 text-xs text-voltage hover:underline"
                >
                  Create your first campaign →
                </a>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-voltage/8 text-left text-xs font-medium text-muted-text">
                    <th className="px-5 py-3">Campaign</th>
                    <th className="px-5 py-3">Client</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">
                      <div className="flex items-center gap-1">
                        <Brain className="h-3 w-3" />
                        Agents
                      </div>
                    </th>
                    <th className="px-5 py-3">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCampaigns.map((campaign) => (
                    <tr
                      key={campaign.id}
                      className="border-b border-voltage/5 last:border-0 transition-colors hover:bg-ink-surface/30"
                    >
                      <td className="px-5 py-3.5">
                        <a
                          href={`/dashboard/campaigns/${campaign.id}`}
                          className="text-sm font-medium text-platinum hover:text-voltage transition-colors"
                        >
                          {campaign.brief.goal ?? campaign.id}
                        </a>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-muted-text">
                        {campaign.clientId}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                            statusColors[campaign.status] ?? statusColors.draft
                          }`}
                        >
                          {(campaign.status === "running" ||
                            campaign.status === "live") && (
                            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-voltage animate-pulse" />
                          )}
                          {campaign.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-sm tabular-nums text-muted-text">
                        {campaign.status === "running" ? (
                          <span className="flex items-center gap-1.5">
                            <Zap className="h-3 w-3 text-voltage" />
                            Active
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-muted-text tabular-nums">
                        {new Date(campaign.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Activity Feed — 2/5 */}
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Activity</h2>
            <a
              href="/dashboard/settings"
              className="flex items-center gap-1 text-xs text-muted-text hover:text-voltage transition-colors"
            >
              Full log
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          <div className="card-surface p-4">
            {loading ? (
              <div className="flex items-center justify-center py-8 text-muted-text">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Loading…
              </div>
            ) : recentActivity.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Clock className="h-6 w-6 text-muted-text/30 mb-2" />
                <p className="text-sm text-muted-text">No activity yet</p>
                <p className="text-xs text-muted-text/60 mt-1">
                  Actions will appear here as you use CampaignOS
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {recentActivity.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-ink-surface/40"
                  >
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-surface">
                      {getAuditIcon(entry.action)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-platinum truncate">
                        {formatAuditAction(entry.action)}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {entry.resourceId && (
                          <span className="text-[11px] font-mono text-muted-text/70 truncate max-w-[120px]">
                            {entry.resourceId.slice(0, 8)}…
                          </span>
                        )}
                        <span className="text-[11px] text-muted-text/50">
                          {timeAgo(entry.timestamp)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
