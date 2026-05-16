"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users,
  Plus,
  ArrowUpRight,
  Search,
  Loader2,
  X,
  Building,
  Globe,
  Mail,
  Briefcase,
  Trash2,
} from "lucide-react";
import { clientsApi } from "@/lib/api";
import type { Client, CreateClientPayload } from "@/lib/api";

// Fallback data for when the API is unavailable
const FALLBACK_CLIENTS: Client[] = [
  {
    id: "1",
    name: "TechCorp",
    industry: "SaaS",
    website: "techcorp.io",
    contactEmail: "hello@techcorp.io",
    campaigns: 4,
    status: "active",
    createdAt: "2026-01-15T00:00:00Z",
  },
  {
    id: "2",
    name: "InnovateLabs",
    industry: "AI/ML",
    website: "innovatelabs.ai",
    contactEmail: "team@innovatelabs.ai",
    campaigns: 2,
    status: "active",
    createdAt: "2026-02-20T00:00:00Z",
  },
  {
    id: "3",
    name: "RetailMax",
    industry: "E-Commerce",
    website: "retailmax.com",
    contactEmail: "marketing@retailmax.com",
    campaigns: 3,
    status: "active",
    createdAt: "2026-03-01T00:00:00Z",
  },
  {
    id: "4",
    name: "ConsultPro",
    industry: "Consulting",
    website: "consultpro.co",
    contactEmail: "info@consultpro.co",
    campaigns: 1,
    status: "active",
    createdAt: "2026-03-15T00:00:00Z",
  },
  {
    id: "5",
    name: "GrowthCo",
    industry: "FinTech",
    website: "growthco.com",
    contactEmail: "team@growthco.com",
    campaigns: 2,
    status: "active",
    createdAt: "2026-04-01T00:00:00Z",
  },
];

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newClient, setNewClient] = useState<CreateClientPayload>({
    name: "",
    industry: "",
    website: "",
    contactEmail: "",
  });

  const loadClients = useCallback(async () => {
    try {
      const data = await clientsApi.list();
      setClients(data);
    } catch {
      // API not available — use fallback data
      setClients(FALLBACK_CLIENTS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const handleCreate = async () => {
    if (!newClient.name.trim()) return;
    setCreating(true);
    try {
      const created = await clientsApi.create(newClient);
      setClients((prev) => [created, ...prev]);
      setShowModal(false);
      setNewClient({ name: "", industry: "", website: "", contactEmail: "" });
    } catch {
      // If API fails, add locally with a temp ID
      const tempClient: Client = {
        id: crypto.randomUUID(),
        ...newClient,
        campaigns: 0,
        status: "active",
        createdAt: new Date().toISOString(),
      };
      setClients((prev) => [tempClient, ...prev]);
      setShowModal(false);
      setNewClient({ name: "", industry: "", website: "", contactEmail: "" });
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await clientsApi.delete(id);
    } catch {
      // API may not be available
    }
    setClients((prev) => prev.filter((c) => c.id !== id));
  };

  const filtered = clients.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.industry?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
          <p className="mt-1 text-sm text-muted-text">
            Manage client accounts and brand configurations
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-lg bg-voltage px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20"
        >
          <Plus className="h-4 w-4" />
          Add Client
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search clients..."
          className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface pl-10 pr-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
        />
      </div>

      {/* Client Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-voltage" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Users className="mb-3 h-10 w-10 text-muted" />
          <p className="text-sm text-muted-text">
            {search
              ? "No clients match your search"
              : "No clients yet — add your first client to get started"}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((client) => (
            <div
              key={client.id}
              className="card-surface p-5 transition-all hover:border-voltage/20 hover:shadow-lg hover:shadow-voltage/5 group relative"
            >
              {/* Delete button */}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  handleDelete(client.id);
                }}
                className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 rounded-md p-1.5 text-muted-text hover:text-alert hover:bg-alert/10 transition-all"
                title="Remove client"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>

              <a href={`/dashboard/clients/${client.id}`} className="block">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-voltage/10">
                    <Users className="h-5 w-5 text-voltage" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold group-hover:text-voltage transition-colors">
                      {client.name}
                    </h3>
                    {client.industry && (
                      <p className="text-[10px] text-muted-text">
                        {client.industry}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-md bg-ink-deep px-3 py-2">
                    <p className="text-[10px] text-muted-text">Campaigns</p>
                    <p className="text-sm font-semibold tabular-nums">
                      {client.campaigns}
                    </p>
                  </div>
                  <div className="rounded-md bg-ink-deep px-3 py-2">
                    <p className="text-[10px] text-muted-text">Status</p>
                    <p
                      className={`text-sm font-semibold ${client.status === "active" ? "text-signal" : "text-muted-text"}`}
                    >
                      {client.status}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] text-muted-text">
                  <span>
                    Since{" "}
                    {new Date(client.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <ArrowUpRight className="h-3 w-3 text-voltage opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </a>
            </div>
          ))}
        </div>
      )}

      {/* ── Create Client Modal ──────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-ink-deep/80 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          />

          {/* Modal */}
          <div className="glass-panel relative w-full max-w-md p-6 mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Add New Client</h2>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-md p-1.5 text-muted-text hover:text-platinum hover:bg-ink-surface transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 flex items-center gap-2 text-xs font-medium text-muted-text">
                  <Building className="h-3.5 w-3.5" /> Client Name *
                </label>
                <input
                  value={newClient.name}
                  onChange={(e) =>
                    setNewClient((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g. TechCorp Inc."
                  className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                  autoFocus
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-xs font-medium text-muted-text">
                  <Briefcase className="h-3.5 w-3.5" /> Industry
                </label>
                <input
                  value={newClient.industry}
                  onChange={(e) =>
                    setNewClient((p) => ({ ...p, industry: e.target.value }))
                  }
                  placeholder="e.g. SaaS, E-Commerce, FinTech"
                  className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-xs font-medium text-muted-text">
                  <Globe className="h-3.5 w-3.5" /> Website
                </label>
                <input
                  value={newClient.website}
                  onChange={(e) =>
                    setNewClient((p) => ({ ...p, website: e.target.value }))
                  }
                  placeholder="e.g. techcorp.io"
                  className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-xs font-medium text-muted-text">
                  <Mail className="h-3.5 w-3.5" /> Contact Email
                </label>
                <input
                  value={newClient.contactEmail}
                  onChange={(e) =>
                    setNewClient((p) => ({
                      ...p,
                      contactEmail: e.target.value,
                    }))
                  }
                  placeholder="hello@techcorp.io"
                  className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 transition-all"
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3 justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-sm font-medium text-muted-text transition-colors hover:text-platinum"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!newClient.name.trim() || creating}
                className="flex items-center gap-2 rounded-lg bg-voltage px-5 py-2 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Create Client
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
