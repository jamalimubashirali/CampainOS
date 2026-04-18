import { CheckCircle, AlertCircle } from "lucide-react";

const platforms = [
  { name: "LinkedIn", connected: true, icon: "🔗", lastSync: "2h ago" },
  { name: "Mailchimp", connected: true, icon: "📧", lastSync: "4h ago" },
  { name: "HubSpot", connected: false, icon: "🟠", lastSync: null },
  { name: "Google Ads", connected: false, icon: "📊", lastSync: null },
  { name: "Meta Ads", connected: false, icon: "📱", lastSync: null },
  { name: "Search Console", connected: false, icon: "🔍", lastSync: null },
];

export default function IntegrationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Integrations</h1>
        <p className="mt-1 text-sm text-muted-text">
          Connect your marketing platforms via OAuth
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {platforms.map((platform) => (
          <div key={platform.name} className="card-surface p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{platform.icon}</span>
                <div>
                  <h3 className="text-sm font-semibold">{platform.name}</h3>
                  {platform.connected && (
                    <p className="text-[10px] text-muted-text">
                      Last sync: {platform.lastSync}
                    </p>
                  )}
                </div>
              </div>
              {platform.connected ? (
                <CheckCircle className="h-5 w-5 text-signal" />
              ) : (
                <AlertCircle className="h-5 w-5 text-muted-text" />
              )}
            </div>
            <button
              className={`mt-4 w-full rounded-lg px-4 py-2 text-xs font-medium transition-all ${
                platform.connected
                  ? "border border-signal/20 text-signal hover:bg-signal/10"
                  : "bg-voltage text-white hover:bg-voltage-hover"
              }`}
            >
              {platform.connected ? "Connected" : "Connect"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
