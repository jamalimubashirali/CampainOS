import { Brain, Database, Layers, Search } from "lucide-react";

const memoryLayers = [
  {
    name: "Episodic",
    count: 1247,
    icon: Layers,
    description: "Event logs per client",
    color: "text-voltage",
  },
  {
    name: "Semantic",
    count: 89,
    icon: Brain,
    description: "Distilled knowledge",
    color: "text-signal",
  },
  {
    name: "Procedural",
    count: 34,
    icon: Database,
    description: "Successful playbooks",
    color: "text-gold",
  },
  {
    name: "Knowledge Vault",
    count: 156,
    icon: Search,
    description: "Platform-wide intelligence",
    color: "text-voltage",
  },
];

export default function MemoryPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Memory Explorer
        </h1>
        <p className="mt-1 text-sm text-muted-text">
          Inspect and debug the 6-layer memory system
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {memoryLayers.map((layer) => (
          <div key={layer.name} className="card-surface p-5">
            <layer.icon className={`h-6 w-6 ${layer.color} mb-3`} />
            <h3 className="text-sm font-semibold">{layer.name}</h3>
            <p className="mt-0.5 text-xs text-muted-text">
              {layer.description}
            </p>
            <p className="mt-3 text-2xl font-semibold tabular-nums">
              {layer.count.toLocaleString()}
            </p>
            <p className="text-[10px] text-muted-text">entries</p>
          </div>
        ))}
      </div>
    </div>
  );
}
