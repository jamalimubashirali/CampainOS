import Link from "next/link";
import { Plus, Search, Filter, Rocket } from "lucide-react";

// Mock campaigns data
const campaigns = [
  {
    id: "1",
    name: "Q2 Brand Awareness Push",
    client: "TechCorp",
    status: "running",
    channels: ["linkedin", "email", "instagram"],
    tokensUsed: 45200,
    costUsd: 2.34,
    createdAt: "2026-04-10",
  },
  {
    id: "2",
    name: "Product Launch — Series X",
    client: "InnovateLabs",
    status: "review",
    channels: ["linkedin", "email", "ads"],
    tokensUsed: 82100,
    costUsd: 4.12,
    createdAt: "2026-04-08",
  },
  {
    id: "3",
    name: "Holiday Email Sequence",
    client: "RetailMax",
    status: "draft",
    channels: ["email"],
    tokensUsed: 1200,
    costUsd: 0.06,
    createdAt: "2026-04-12",
  },
  {
    id: "4",
    name: "LinkedIn Thought Leadership",
    client: "ConsultPro",
    status: "live",
    channels: ["linkedin"],
    tokensUsed: 32500,
    costUsd: 1.67,
    createdAt: "2026-04-05",
  },
  {
    id: "5",
    name: "SEO Content Blitz",
    client: "GrowthCo",
    status: "completed",
    channels: ["seo", "email", "linkedin"],
    tokensUsed: 120000,
    costUsd: 6.8,
    createdAt: "2026-03-28",
  },
];

const statusColors: Record<string, string> = {
  draft: "bg-muted/20 text-muted-text",
  running: "bg-voltage/15 text-voltage",
  review: "bg-amber/15 text-amber",
  live: "bg-signal/15 text-signal",
  completed: "bg-signal/15 text-signal",
  failed: "bg-alert/15 text-alert",
};

export default function CampaignsPage() {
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
            placeholder="Search campaigns..."
            className="h-9 w-full rounded-lg border border-voltage/15 bg-ink-surface pl-9 pr-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
          />
        </div>
        <button className="flex items-center gap-2 rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-xs font-medium text-muted-text transition-colors hover:border-voltage/30 hover:text-platinum">
          <Filter className="h-3.5 w-3.5" />
          Filters
        </button>
      </div>

      {/* Campaign Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {campaigns.map((campaign) => (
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
                    statusColors[campaign.status]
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

            <h3 className="mt-3 text-sm font-semibold group-hover:text-voltage transition-colors">
              {campaign.name}
            </h3>
            <p className="mt-1 text-xs text-muted-text">{campaign.client}</p>

            {/* Channels */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {campaign.channels.map((ch) => (
                <span
                  key={ch}
                  className="rounded-md bg-ink-deep px-2 py-0.5 text-[10px] font-medium text-muted-text capitalize"
                >
                  {ch}
                </span>
              ))}
            </div>

            {/* Footer */}
            <div className="mt-4 flex items-center justify-between border-t border-voltage/5 pt-3 text-[10px] text-muted-text tabular-nums">
              <span>{campaign.tokensUsed.toLocaleString()} tokens</span>
              <span>${campaign.costUsd.toFixed(2)}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
