import { BarChart, CheckCircle, TrendingUp } from "lucide-react";

// This simulates a read-only, white-labeled client portal
export default async function ReportingPortalPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;

  return (
    <div className="min-h-screen bg-ink-base text-platinum">
      {/* Client-Facing Navbar */}
      <header className="border-b border-voltage/10 bg-ink-surface/50 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded bg-voltage/20 flex items-center justify-center font-bold text-voltage">
              A
            </div>
            <span className="font-semibold tracking-tight text-lg">
              Acme Marketing
            </span>
          </div>
          <div className="text-sm text-muted-text">
            Client Portal:{" "}
            <span className="text-platinum font-medium">{domain}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-6 py-12 space-y-12">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Campaign Performance
          </h1>
          <p className="mt-2 text-muted-text">
            Live analytics and content generated for your brand.
          </p>
        </div>

        {/* Highlight Stats */}
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-voltage/10 bg-ink-surface p-6 shadow-xl shadow-black/20">
            <div className="flex items-center gap-3 text-muted-text mb-4">
              <TrendingUp className="h-5 w-5 text-signal" />
              <span className="text-sm font-medium uppercase tracking-wider">
                Leads Generated
              </span>
            </div>
            <p className="text-4xl font-semibold tracking-tight">2,450</p>
            <p className="text-sm text-signal mt-2 font-medium">
              +15% vs last month
            </p>
          </div>
          <div className="rounded-xl border border-voltage/10 bg-ink-surface p-6 shadow-xl shadow-black/20">
            <div className="flex items-center gap-3 text-muted-text mb-4">
              <BarChart className="h-5 w-5 text-voltage" />
              <span className="text-sm font-medium uppercase tracking-wider">
                Ad Spend
              </span>
            </div>
            <p className="text-4xl font-semibold tracking-tight">$12,400</p>
            <p className="text-sm text-muted-text mt-2 font-medium">
              On-track with budget
            </p>
          </div>
          <div className="rounded-xl border border-voltage/10 bg-ink-surface p-6 shadow-xl shadow-black/20">
            <div className="flex items-center gap-3 text-muted-text mb-4">
              <CheckCircle className="h-5 w-5 text-gold" />
              <span className="text-sm font-medium uppercase tracking-wider">
                Assets Deployed
              </span>
            </div>
            <p className="text-4xl font-semibold tracking-tight">64</p>
            <p className="text-sm text-muted-text mt-2 font-medium">
              Last 30 days
            </p>
          </div>
        </div>

        {/* Live Feed Mock */}
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Recent Campaign Activity</h2>
          <div className="space-y-4">
            {[
              "LinkedIn Q2 Push published and tracking clicks",
              "Newsletter sent to 15,000 subscribers (32% open rate)",
              "Google Search Ads optimized. CPL down $4.50",
            ].map((activity, idx) => (
              <div
                key={idx}
                className="flex gap-4 p-4 rounded-lg bg-ink-surface/50 border border-voltage/5"
              >
                <div className="mt-1 flex-shrink-0 h-4 w-4 rounded-full bg-strategy/20 border border-strategy flex items-center justify-center">
                  <div className="h-1.5 w-1.5 rounded-full bg-strategy animate-pulse" />
                </div>
                <div>
                  <p className="font-medium text-sm">{activity}</p>
                  <p className="text-xs text-muted-text mt-1">Today</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
