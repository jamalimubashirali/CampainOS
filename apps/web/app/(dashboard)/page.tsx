import {
  Rocket,
  Users,
  TrendingUp,
  Activity,
  ArrowUpRight,
  Zap,
  Brain,
} from "lucide-react";

// Mock data — will be replaced by real API calls
const stats = [
  {
    label: "Active Campaigns",
    value: "12",
    change: "+3 this week",
    icon: Rocket,
    color: "text-voltage",
    bg: "bg-voltage/10",
  },
  {
    label: "Total Clients",
    value: "8",
    change: "+1 this month",
    icon: Users,
    color: "text-signal",
    bg: "bg-signal/10",
  },
  {
    label: "Content Generated",
    value: "347",
    change: "+89 this week",
    icon: TrendingUp,
    color: "text-gold",
    bg: "bg-gold/10",
  },
  {
    label: "Agents Active",
    value: "5",
    change: "Running now",
    icon: Activity,
    color: "text-signal",
    bg: "bg-signal/10",
  },
];

const recentCampaigns = [
  {
    id: "1",
    name: "Q2 Brand Awareness Push",
    client: "TechCorp",
    status: "running",
    agents: 3,
    progress: 65,
  },
  {
    id: "2",
    name: "Product Launch — Series X",
    client: "InnovateLabs",
    status: "review",
    agents: 0,
    progress: 90,
  },
  {
    id: "3",
    name: "Holiday Email Sequence",
    client: "RetailMax",
    status: "draft",
    agents: 0,
    progress: 10,
  },
  {
    id: "4",
    name: "LinkedIn Thought Leadership",
    client: "ConsultPro",
    status: "live",
    agents: 1,
    progress: 100,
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

export default function DashboardPage() {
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
              {stat.value}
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
                <th className="px-5 py-3">Progress</th>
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
                      {campaign.name}
                    </a>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-muted-text">
                    {campaign.client}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        statusColors[campaign.status]
                      }`}
                    >
                      {campaign.status === "running" && (
                        <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-voltage animate-pulse" />
                      )}
                      {campaign.status === "live" && (
                        <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-signal animate-pulse" />
                      )}
                      {campaign.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-sm tabular-nums text-muted-text">
                    {campaign.agents > 0 ? (
                      <span className="flex items-center gap-1.5">
                        <Zap className="h-3 w-3 text-voltage" />
                        {campaign.agents} active
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 w-24 rounded-full bg-ink-deep">
                        <div
                          className="h-1.5 rounded-full bg-voltage transition-all"
                          style={{ width: `${campaign.progress}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums text-muted-text">
                        {campaign.progress}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
