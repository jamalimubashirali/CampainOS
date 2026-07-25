"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle,
  AlertCircle,
  Loader2,
  Plug,
  ExternalLink,
  Info,
  X,
  ShieldCheck,
  KeyRound,
} from "lucide-react";
import { clientsApi, integrationsApi, type Client, type Integration } from "@/lib/api";

interface PlatformInfo {
  name: string;
  key: string;
  icon: string;
  description: string;
  defaultScopes: string[];
}

const SUPPORTED_PLATFORMS: PlatformInfo[] = [
  {
    name: "HubSpot",
    key: "hubspot",
    icon: "🟠",
    description: "Publish blog posts, sync CRM contacts, and track lead activities.",
    defaultScopes: ["crm.objects.contacts.read", "crm.objects.contacts.write", "content.posts.write"],
  },
  {
    name: "LinkedIn",
    key: "linkedin",
    icon: "🔗",
    description: "Publish content directly to personal profiles or company pages.",
    defaultScopes: ["w_member_social", "r_liteprofile"],
  },
  {
    name: "Mailchimp",
    key: "mailchimp",
    icon: "📧",
    description: "Deploy email newsletters, sync campaign stats, and segment lists.",
    defaultScopes: ["campaigns.read", "campaigns.write", "lists.read"],
  },
  {
    name: "Klaviyo",
    key: "klaviyo",
    icon: "✉️",
    description: "Sync e-commerce flows, track user behavior, and run SMS campaigns.",
    defaultScopes: ["lists:read", "lists:write", "flows:read"],
  },
  {
    name: "Google Ads",
    key: "google_ads",
    icon: "📊",
    description: "Launch search campaigns, configure tracking pixels, and optimize budget.",
    defaultScopes: ["adwords.manage"],
  },
  {
    name: "Meta Ads",
    key: "meta_ads",
    icon: "📱",
    description: "Deploy Instagram/Facebook ad creatives and query pixel conversion data.",
    defaultScopes: ["ads_management", "ads_read"],
  },
];

export default function IntegrationsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loadingClients, setLoadingClients] = useState(true);
  const [loadingIntegrations, setLoadingIntegrations] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Connection modal state
  const [activeModalPlatform, setActiveModalPlatform] = useState<PlatformInfo | null>(null);
  const [customAccessToken, setCustomAccessToken] = useState("");
  const [customRefreshToken, setCustomRefreshToken] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [activeDisconnectPlatform, setActiveDisconnectPlatform] = useState<PlatformInfo | null>(null);

  // Toast / feedback notification state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);

  // Fetch clients on mount
  useEffect(() => {
    async function fetchClients() {
      try {
        setLoadingClients(true);
        const list = await clientsApi.list();
        setClients(list);
        if (list.length > 0) {
          setSelectedClientId(list[0].id);
        }
      } catch (err: any) {
        console.error("Failed to load clients", err);
        setError("Could not load clients. Please check your database connection.");
      } finally {
        setLoadingClients(false);
      }
    }
    fetchClients();
  }, []);

  // Fetch integrations whenever selected client changes
  useEffect(() => {
    if (!selectedClientId) {
      setIntegrations([]);
      return;
    }

    async function fetchIntegrations() {
      try {
        setLoadingIntegrations(true);
        setError(null);
        const data = await integrationsApi.list(selectedClientId);
        setIntegrations(data);
      } catch (err: any) {
        console.error("Failed to load integrations", err);
        setError("Failed to retrieve integration states for the selected client.");
      } finally {
        setLoadingIntegrations(false);
      }
    }

    fetchIntegrations();
  }, [selectedClientId]);

  // Show a temporary success/error toast
  const showToast = (text: string, type: "success" | "error" | "info" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleOpenConnectModal = (platform: PlatformInfo) => {
    setActiveModalPlatform(platform);
    // Autofill with a realistic mock token for testing
    setCustomAccessToken(`mock-${platform.key}-access-token-${Math.random().toString(36).substring(2, 10).toUpperCase()}`);
    setCustomRefreshToken(`mock-${platform.key}-refresh-token-${Math.random().toString(36).substring(2, 10).toUpperCase()}`);
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalPlatform || !selectedClientId) return;

    setConnecting(true);
    try {
      await integrationsApi.connect({
        clientId: selectedClientId,
        platform: activeModalPlatform.key,
        accessToken: customAccessToken,
        refreshToken: customRefreshToken || undefined,
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 30).toISOString(), // 30 days expiry
        metadata: {
          scopes: activeModalPlatform.defaultScopes,
          connectedAt: new Date().toISOString(),
          simulated: true,
        },
      });

      // Reload integrations
      const data = await integrationsApi.list(selectedClientId);
      setIntegrations(data);
      showToast(`Successfully connected to ${activeModalPlatform.name}!`, "success");
      setActiveModalPlatform(null);
    } catch (err: any) {
      console.error("Failed to connect integration", err);
      showToast(`Failed to connect ${activeModalPlatform.name}.`, "error");
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = (platform: PlatformInfo) => {
    setActiveDisconnectPlatform(platform);
  };

  const handleDisconnectConfirm = async () => {
    if (!activeDisconnectPlatform || !selectedClientId) return;

    const platformKey = activeDisconnectPlatform.key;
    const platformName = activeDisconnectPlatform.name;

    try {
      await integrationsApi.disconnect(selectedClientId, platformKey);
      // Reload integrations
      const data = await integrationsApi.list(selectedClientId);
      setIntegrations(data);
      showToast(`Disconnected ${platformName} successfully.`, "info");
      setActiveDisconnectPlatform(null);
    } catch (err: any) {
      console.error("Failed to disconnect integration", err);
      showToast(`Failed to disconnect ${platformName}.`, "error");
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* ── Toast Notifications ──────────────────────────────────── */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-lg border px-4 py-3 shadow-xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-5 ${
            toastMessage.type === "success"
              ? "border-signal/30 bg-signal/10 text-signal shadow-signal/5"
              : toastMessage.type === "error"
                ? "border-alert/30 bg-alert/10 text-alert shadow-alert/5"
                : "border-voltage/30 bg-ink-surface text-platinum shadow-voltage/5"
          }`}
        >
          {toastMessage.type === "success" && <CheckCircle className="h-5 w-5" />}
          {toastMessage.type === "error" && <AlertCircle className="h-5 w-5" />}
          {toastMessage.type === "info" && <Info className="h-5 w-5 text-voltage" />}
          <span className="text-sm font-medium">{toastMessage.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-voltage/8 pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Integrations</h1>
          <p className="mt-1 text-sm text-muted-text">
            Connect and manage OAuth credentials for client marketing platforms
          </p>
        </div>

        {/* Client Selector */}
        <div className="flex items-center gap-3 bg-ink-surface/40 p-2 rounded-lg border border-voltage/8">
          <span className="text-xs font-semibold text-muted-text uppercase tracking-wider pl-1">
            Client Profile:
          </span>
          {loadingClients ? (
            <div className="flex items-center gap-1.5 px-3 py-1">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-voltage" />
              <span className="text-xs text-muted-text">Loading clients...</span>
            </div>
          ) : (
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="bg-ink-deep border border-voltage/10 rounded px-3 py-1 text-sm font-medium text-platinum focus:outline-none focus:ring-1 focus:ring-voltage/40 cursor-pointer transition-all"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Secure Cryptographic Badge */}
      <div className="flex items-center gap-3 rounded-lg border border-signal/20 bg-signal/5 px-4 py-3 text-xs text-muted-text">
        <ShieldCheck className="h-5 w-5 text-signal shrink-0" />
        <div>
          <span className="font-semibold text-platinum">AES-256-GCM Secure Storage: </span>
          All marketing platform credentials are fully encrypted at rest before being saved. Campaign agents decrypt tokens dynamically during campaign runs to coordinate actions securely.
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-alert/30 bg-alert/10 px-4 py-3 text-sm text-alert">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {/* Loading States for Integrations */}
      {loadingIntegrations ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-text">
          <Loader2 className="h-8 w-8 animate-spin text-voltage mb-2" />
          <p className="text-sm">Fetching connection states...</p>
        </div>
      ) : selectedClientId === "" ? (
        <div className="flex flex-col items-center justify-center py-20 text-center card-surface">
          <Plug className="h-10 w-10 text-muted-text/30 mb-3" />
          <h3 className="text-base font-semibold">No Client Active</h3>
          <p className="text-xs text-muted-text mt-1 max-w-xs">
            Please create a client profile in the Clients tab first to manage integrations.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {SUPPORTED_PLATFORMS.map((platform) => {
            const connectedRow = integrations.find((i) => i.platform === platform.key);
            const isConnected = !!connectedRow;
            const connectedMeta = connectedRow?.metadata;

            return (
              <div
                key={platform.key}
                className={`card-surface p-5 flex flex-col justify-between transition-all duration-300 ${
                  isConnected ? "border border-signal/20 bg-ink-surface/10" : "hover:border-voltage/20"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl filter drop-shadow-md select-none">
                        {platform.icon}
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-platinum flex items-center gap-1.5">
                          {platform.name}
                        </h3>
                        {isConnected ? (
                          <div className="flex items-center gap-1 mt-0.5 text-[10px] text-signal font-medium bg-signal/10 px-1.5 py-0.5 rounded-full">
                            <span className="h-1 w-1 rounded-full bg-signal animate-pulse" />
                            Connected
                          </div>
                        ) : (
                          <div className="text-[10px] text-muted-text bg-ink-deep px-1.5 py-0.5 rounded-full inline-block mt-0.5 font-medium">
                            Not connected
                          </div>
                        )}
                      </div>
                    </div>

                    {isConnected ? (
                      <CheckCircle className="h-5 w-5 text-signal" />
                    ) : (
                      <Plug className="h-5 w-5 text-muted-text/40" />
                    )}
                  </div>

                  <p className="mt-3 text-xs text-muted-text leading-relaxed">
                    {platform.description}
                  </p>

                  {isConnected && (
                    <div className="mt-4 bg-ink-deep/60 rounded-lg p-2.5 space-y-1 border border-voltage/5 text-[10px]">
                      <div className="flex justify-between">
                        <span className="text-muted-text">Status:</span>
                        <span className="text-signal font-semibold">Active Sync</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-text">Connected:</span>
                        <span className="text-platinum tabular-nums">
                          {connectedMeta?.connectedAt
                            ? new Date(connectedMeta.connectedAt).toLocaleDateString()
                            : "Recently"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5">
                  {isConnected ? (
                    <button
                      onClick={() => handleDisconnect(platform)}
                      className="w-full rounded-lg border border-alert/20 bg-alert/5 hover:bg-alert/15 px-4 py-2 text-xs font-semibold text-alert transition-all"
                    >
                      Disconnect Platform
                    </button>
                  ) : (
                    <button
                      onClick={() => handleOpenConnectModal(platform)}
                      className="w-full rounded-lg bg-voltage hover:bg-voltage-hover px-4 py-2 text-xs font-semibold text-white transition-all hover:shadow-lg hover:shadow-voltage/15 flex items-center justify-center gap-1.5"
                    >
                      Connect {platform.name}
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Connection / Simulated OAuth Modal ────────────────────── */}
      {activeModalPlatform && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-deep/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="card-surface max-w-md w-full mx-4 overflow-hidden border border-voltage/15 shadow-2xl shadow-voltage/5 relative flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-voltage/8 px-5 py-4 bg-ink-deep">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{activeModalPlatform.icon}</span>
                <div>
                  <h2 className="text-sm font-semibold text-platinum">
                    Connect {activeModalPlatform.name}
                  </h2>
                  <p className="text-[10px] text-muted-text">
                    Simulate OAuth Authorization Flow
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveModalPlatform(null)}
                className="text-muted-text hover:text-platinum transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleConnect} className="p-5 space-y-4">
              <div className="rounded-lg bg-voltage/5 border border-voltage/10 p-3 space-y-1.5">
                <h4 className="text-xs font-bold text-voltage flex items-center gap-1">
                  <KeyRound className="h-3.5 w-3.5" />
                  OAuth Authorizations
                </h4>
                <p className="text-[11px] text-muted-text leading-relaxed">
                  CampaignOS requests permission to act on behalf of your client:
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1.5">
                  {activeModalPlatform.defaultScopes.map((scope) => (
                    <span
                      key={scope}
                      className="bg-ink-deep border border-voltage/5 rounded px-1.5 py-0.5 text-[9px] font-mono text-platinum"
                    >
                      {scope}
                    </span>
                  ))}
                </div>
              </div>

              {/* Mock Access Token Input */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-text">
                  Mock Access Token
                </label>
                <input
                  type="text"
                  required
                  value={customAccessToken}
                  onChange={(e) => setCustomAccessToken(e.target.value)}
                  placeholder="Paste or generate mock access token"
                  className="w-full bg-ink-deep border border-voltage/15 rounded px-3 py-2 text-xs font-mono text-platinum focus:outline-none focus:ring-1 focus:ring-voltage/40 placeholder:text-muted-text/30"
                />
              </div>

              {/* Mock Refresh Token Input */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-text">
                  Mock Refresh Token (Optional)
                </label>
                <input
                  type="text"
                  value={customRefreshToken}
                  onChange={(e) => setCustomRefreshToken(e.target.value)}
                  placeholder="Paste mock refresh token"
                  className="w-full bg-ink-deep border border-voltage/15 rounded px-3 py-2 text-xs font-mono text-platinum focus:outline-none focus:ring-1 focus:ring-voltage/40 placeholder:text-muted-text/30"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-voltage/8">
                <button
                  type="button"
                  onClick={() => setActiveModalPlatform(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-muted-text hover:text-platinum transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={connecting || !customAccessToken}
                  className="bg-voltage hover:bg-voltage-hover text-white rounded-lg px-5 py-2 text-xs font-semibold transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {connecting ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      Confirm Connection
                      <CheckCircle className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ── Disconnection Confirmation Modal ────────────────────── */}
      {activeDisconnectPlatform && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-deep/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="card-surface max-w-sm w-full mx-4 overflow-hidden border border-alert/20 shadow-2xl shadow-alert/5 relative flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-voltage/8 px-5 py-4 bg-ink-deep">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{activeDisconnectPlatform.icon}</span>
                <div>
                  <h2 className="text-sm font-semibold text-platinum">
                    Disconnect {activeDisconnectPlatform.name}
                  </h2>
                  <p className="text-[10px] text-muted-text">
                    Remove platform credentials
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveDisconnectPlatform(null)}
                className="text-muted-text hover:text-platinum transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">
              <div className="rounded-lg bg-alert/5 border border-alert/10 p-3 space-y-1.5 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-alert shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-alert">
                    Warning
                  </h4>
                  <p className="text-[11px] text-muted-text leading-relaxed">
                    Are you sure you want to disconnect <span className="text-platinum font-semibold">{activeDisconnectPlatform.name}</span>? This will permanently delete all stored credentials and API tokens from CampaignOS.
                  </p>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-voltage/8">
                <button
                  type="button"
                  onClick={() => setActiveDisconnectPlatform(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-muted-text hover:text-platinum transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDisconnectConfirm}
                  className="bg-alert hover:bg-alert/90 text-white rounded-lg px-5 py-2 text-xs font-semibold transition-all flex items-center gap-1.5"
                >
                  Confirm Disconnect
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
