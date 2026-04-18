import { Users, Plus, ArrowUpRight } from "lucide-react";

const clients = [
  {
    id: "1",
    name: "TechCorp",
    campaigns: 4,
    status: "active",
    onboarded: "2026-01-15",
  },
  {
    id: "2",
    name: "InnovateLabs",
    campaigns: 2,
    status: "active",
    onboarded: "2026-02-20",
  },
  {
    id: "3",
    name: "RetailMax",
    campaigns: 3,
    status: "active",
    onboarded: "2026-03-01",
  },
  {
    id: "4",
    name: "ConsultPro",
    campaigns: 1,
    status: "active",
    onboarded: "2026-03-15",
  },
  {
    id: "5",
    name: "GrowthCo",
    campaigns: 2,
    status: "active",
    onboarded: "2026-04-01",
  },
];

export default function ClientsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
          <p className="mt-1 text-sm text-muted-text">
            Manage client accounts and brand configurations
          </p>
        </div>
        <button className="flex items-center gap-2 rounded-lg bg-voltage px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20">
          <Plus className="h-4 w-4" />
          Add Client
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clients.map((client) => (
          <a
            key={client.id}
            href={`/dashboard/clients/${client.id}`}
            className="card-surface p-5 transition-all hover:border-voltage/20 hover:shadow-lg hover:shadow-voltage/5 group"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-voltage/10">
                <Users className="h-5 w-5 text-voltage" />
              </div>
              <div>
                <h3 className="text-sm font-semibold group-hover:text-voltage transition-colors">
                  {client.name}
                </h3>
                <p className="text-xs text-muted-text">
                  {client.campaigns} campaigns
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-muted-text">
              <span>Onboarded {client.onboarded}</span>
              <ArrowUpRight className="h-3 w-3 text-voltage opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
