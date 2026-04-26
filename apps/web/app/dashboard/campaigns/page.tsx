"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Filter,
  Rocket,
  Loader2,
  AlertCircle,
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

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    campaignsApi
      .list()
      .then(setCampaigns)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = campaigns.filter(
    (c) =>
      c.id.toLowerCase().includes(search.toLowerCase()) ||
      (c.brief.goal ?? "").toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
          <p className="mt-1 text-sm text-muted-text">
            All campaigns across your agency
          </p>
        </div>
        <Link
          href="/dashboard/campaigns/new"
          className="flex items-center gap-2 rounded-lg bg-voltage px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaigns..."
            className="h-9 w-full rounded-lg border border-voltage/15 bg-ink-surface pl-9 pr-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
          />
        </div>
        <button className="flex items-center gap-2 rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-xs font-medium text-muted-text transition-colors hover:border-voltage/30 hover:text-platinum">
          <Filter className="h-3.5 w-3.5" />
          Filters
        </button>
      </div>

      {/* States */}
      {loading && (
        <div className="flex items-center justify-center py-20 text-muted-text">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Loading campaigns…
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-alert/30 bg-alert/10 px-4 py-3 text-sm text-alert">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Rocket className="h-10 w-10 text-muted-text/40 mb-3" />
          <p className="text-sm font-medium">No campaigns yet</p>
          <p className="mt-1 text-xs text-muted-text">
            Create your first campaign to get started
          </p>
        </div>
      )}

      {/* Campaign Cards Grid */}
      {!loading && !error && filtered.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((campaign) => (
            <Link
              key={campaign.id}
              href={`/dashboard/campaigns/${campaign.id}`}
              className="card-surface p-5 transition-all hover:border-voltage/20 hover:shadow-lg hover:shadow-voltage/5 group"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-voltage/10">
                    <Rocket className="h-4 w-4 text-voltage" />
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${
                      statusColors[campaign.status] ?? statusColors.draft
                    }`}
                  >
                    {(campaign.status === "running" ||
                      campaign.status === "live") && (
                      <span className="mr-1 h-1 w-1 rounded-full bg-current animate-pulse" />
                    )}
                    {campaign.status}
                  </span>
                </div>
              </div>

              <h3 className="mt-3 text-sm font-semibold group-hover:text-voltage transition-colors truncate">
                {campaign.brief.goal ?? campaign.id}
              </h3>
              <p className="mt-1 text-xs text-muted-text">
                Client: {campaign.clientId}
              </p>

              {/* Channels */}
              {campaign.brief.channels &&
                campaign.brief.channels.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {campaign.brief.channels.map((ch) => (
                      <span
                        key={ch}
                        className="rounded-md bg-ink-deep px-2 py-0.5 text-[10px] font-medium text-muted-text capitalize"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                )}

              {/* Footer */}
              <div className="mt-4 flex items-center justify-between border-t border-voltage/5 pt-3 text-[10px] text-muted-text tabular-nums">
                <span>
                  Created {new Date(campaign.createdAt).toLocaleDateString()}
                </span>
                <span className="capitalize">{campaign.status}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
