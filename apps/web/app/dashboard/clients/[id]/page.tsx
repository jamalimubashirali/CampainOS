import {
  Rocket,
  Activity,
  FileText,
  BarChart,
  Settings,
  ArrowUpRight,
} from "lucide-react";

export default async function ClientWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            TechCorp Workspace
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            Client ID: {id} — Active since Jan 2026
          </p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-sm font-medium text-muted-text transition-colors hover:text-platinum">
            <Settings className="h-4 w-4" />
            Client Settings
          </button>
          <a
            href={`/r/techcorp`}
            target="_blank"
            className="flex items-center gap-2 rounded-lg bg-voltage/15 text-voltage px-4 py-2 text-sm font-medium transition-colors hover:bg-voltage/25"
          >
            View Reporting Portal
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-muted-text mb-2">
            <span className="text-xs font-medium">Active Campaigns</span>
            <Rocket className="h-4 w-4 text-voltage" />
          </div>
          <p className="text-2xl font-semibold">4</p>
        </div>
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-muted-text mb-2">
            <span className="text-xs font-medium">Content Assets</span>
            <FileText className="h-4 w-4 text-gold" />
          </div>
          <p className="text-2xl font-semibold">142</p>
        </div>
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-muted-text mb-2">
            <span className="text-xs font-medium">MQL Generated</span>
            <BarChart className="h-4 w-4 text-signal" />
          </div>
          <p className="text-2xl font-semibold">950</p>
        </div>
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-muted-text mb-2">
            <span className="text-xs font-medium">System Health</span>
            <Activity className="h-4 w-4 text-signal" />
          </div>
          <p className="text-2xl font-semibold">100%</p>
        </div>
      </div>

      {/* Active Campaigns */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Campaign History</h2>

        <div className="grid gap-4">
          {[
            { name: "Q1 B2B Outreach", status: "completed", progress: 100 },
            {
              name: "Q2 Brand Awareness Push",
              status: "running",
              progress: 65,
            },
            {
              name: "Executive Webinar Series",
              status: "review",
              progress: 90,
            },
          ].map((campaign) => (
            <div
              key={campaign.name}
              className="flex items-center justify-between card-surface p-5 hover:border-voltage/20 transition-colors"
            >
              <div>
                <h3 className="font-semibold">{campaign.name}</h3>
                <p className="text-sm text-muted-text mt-1">
                  {campaign.status}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-1.5 w-32 rounded-full bg-ink-deep">
                  <div
                    className="h-1.5 rounded-full bg-voltage transition-all"
                    style={{ width: `${campaign.progress}%` }}
                  />
                </div>
                <span className="text-sm font-medium tabular-nums min-w-8">
                  {campaign.progress}%
                </span>
                <button className="flex items-center gap-1 text-sm text-voltage hover:underline underline-offset-4">
                  Open
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
