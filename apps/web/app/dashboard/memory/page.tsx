"use client";

import { useEffect, useState } from "react";
import { 
  Brain, 
  Database, 
  Layers, 
  Search, 
  Loader2, 
  RefreshCw, 
  Clock, 
  Terminal, 
  SlidersHorizontal 
} from "lucide-react";
import { memoryApi, type MemoryStats, type MemoryLog } from "@/lib/api";

export default function MemoryPage() {
  const [stats, setStats] = useState<MemoryStats | null>(null);
  const [logs, setLogs] = useState<MemoryLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [statsData, logsData] = await Promise.all([
        memoryApi.getStats(),
        memoryApi.getRecent(),
      ]);
      setStats(statsData);
      setLogs(logsData || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load memory data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const matchesType = filterType === "all" || log.eventType.toLowerCase() === filterType.toLowerCase();
    const matchesSearch = 
      log.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.agentId || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const uniqueEventTypes = Array.from(new Set(logs.map((l) => l.eventType)));

  const layerCards = stats ? [
    {
      name: "Episodic",
      count: stats.episodic,
      icon: Layers,
      description: "Event logs per client",
      color: "text-voltage",
      bg: "bg-voltage/5 border-voltage/10",
    },
    {
      name: "Semantic",
      count: stats.semantic,
      icon: Brain,
      description: "Distilled strategic knowledge",
      color: "text-signal",
      bg: "bg-signal/5 border-signal/10",
    },
    {
      name: "Procedural",
      count: stats.procedural,
      icon: Database,
      description: "Successful campaign playbooks",
      color: "text-gold",
      bg: "bg-gold/5 border-gold/10",
    },
    {
      name: "Knowledge Vault",
      count: stats.knowledgeVault,
      icon: Search,
      description: "Platform-wide intelligence",
      color: "text-voltage",
      bg: "bg-voltage/5 border-voltage/10",
    },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Memory Explorer</h1>
          <p className="mt-1 text-sm text-muted-text">
            Inspect, audit, and debug the 6-layer agent memory system
          </p>
        </div>
        <button
          onClick={() => fetchData(true)}
          disabled={loading || refreshing}
          className="flex items-center gap-2 rounded-lg border border-voltage/10 bg-ink-surface px-4 py-2.5 text-xs font-semibold text-platinum transition-all hover:bg-ink-surface/70 disabled:opacity-50"
        >
          {refreshing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Refresh Memory
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-voltage" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-20 text-center border border-alert/20 bg-alert/5 rounded-xl">
          <AlertCircle className="h-10 w-10 text-alert mb-3" />
          <p className="text-sm font-medium">{error}</p>
          <button onClick={() => fetchData()} className="mt-4 text-xs text-voltage hover:underline">
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Layer Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {layerCards.map((layer) => (
              <div key={layer.name} className={`rounded-xl border p-5 bg-ink-surface shadow-md ${layer.bg}`}>
                <layer.icon className={`h-6 w-6 ${layer.color} mb-3`} />
                <h3 className="text-sm font-semibold">{layer.name}</h3>
                <p className="mt-0.5 text-xs text-muted-text leading-tight">
                  {layer.description}
                </p>
                <p className="mt-4 text-3xl font-bold tracking-tight tabular-nums text-platinum">
                  {layer.count.toLocaleString()}
                </p>
                <p className="text-[10px] text-muted-text mt-0.5">active entries</p>
              </div>
            ))}
          </div>

          {/* Terminal / Logs panel */}
          <div className="card-surface overflow-hidden shadow-lg">
            {/* Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-voltage/10 bg-ink-deep/20 px-5 py-4">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-voltage" />
                <h2 className="text-sm font-semibold">Episodic Event Stream</h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-text" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search logs..."
                    className="rounded-lg bg-ink-deep border border-voltage/10 pl-9 pr-4 py-2 text-xs text-platinum placeholder:text-muted-text/50 focus:outline-none focus:border-voltage/40 w-44"
                  />
                </div>
                {/* Event Type Filter */}
                <div className="flex items-center gap-1.5 border border-voltage/10 rounded-lg bg-ink-deep px-3 py-2 text-xs">
                  <SlidersHorizontal className="h-3 w-3 text-muted-text" />
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="bg-transparent text-platinum focus:outline-none text-xs"
                  >
                    <option value="all">All Events</option>
                    {uniqueEventTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Log Stream Feed */}
            <div className="max-h-[500px] overflow-y-auto bg-black/40 font-mono text-xs p-5 space-y-4">
              {filteredLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center text-muted-text">
                  <Clock className="h-6 w-6 opacity-40 mb-2" />
                  <p>No episodic logs match filters or have been created.</p>
                </div>
              ) : (
                filteredLogs.map((log) => (
                  <div key={log.id} className="border-b border-voltage/5 pb-3 last:border-b-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] text-muted-text tabular-nums shrink-0">
                        [{new Date(log.createdAt).toLocaleTimeString()}]
                      </span>
                      <span className="text-voltage font-bold shrink-0">
                        {log.clientName}
                      </span>
                      <span className="bg-voltage/15 text-voltage px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0">
                        {log.eventType}
                      </span>
                      {log.agentId && (
                        <span className="text-gold text-[10px] font-bold shrink-0">
                          🤖 {log.agentId}
                        </span>
                      )}
                    </div>
                    <p className="text-platinum/90 pl-0 leading-relaxed text-sm whitespace-pre-wrap">
                      {log.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// Inline SVG alert circle if lucide-react load issue
function AlertCircle(props: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}
