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
} from "lucide-react";
import { campaignsApi, type Campaign } from "@/lib/api";

const statusColors: Record<string, string> = {
  draft: "bg-muted/20 text-muted-text",
  running: "bg-voltage/15 text-voltage",
  review: "bg-amber/15 text-amber",
  live: "bg-signal/15 text-signal",
  completed: "bg-signal/15 text-signal",
  publishing: "bg-voltage/15 text-voltage",
  failed: "bg-alert/15 text-alert",
};

export default function DashboardPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    campaignsApi
      .list()
      .then(setCampaigns)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const active = campaigns.filter(
    (c) => c.status === "running" || c.status === "live",
  ).length;
  const inReview = campaigns.filter((c) => c.status === "review").length;
  const total = campaigns.length;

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
      label: "Total Campaigns",
      value: loading ? "—" : String(total),
      change: "All time",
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

      {/* Recent Campaigns */}
      <div>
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
    </div>
  );
}
