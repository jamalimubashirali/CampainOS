/**
 * CampaignOS API Client — Single source of truth.
 * Typed fetch wrapper with auth token injection and SSE streaming.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

// ── Types ─────────────────────────────────────────────────────────────
export interface Campaign {
  id: string;
  clientId: string;
  agencyId: string;
  status:
    | "draft"
    | "briefing"
    | "running"
    | "review"
    | "publishing"
    | "live"
    | "paused"
    | "completed"
    | "failed";
  brief: {
    goal?: string;
    audience?: string;
    budget?: number;
    channels?: string[];
    timeline?: string;
  };
  createdAt: string;
  assets?: Asset[];
}

export interface CreateCampaignPayload {
  clientId: string;
  goal: string;
  audience?: string;
  budget?: number;
  channels: string[];
  timeline?: string;
}

export interface AgentProgressEvent {
  type:
    | "AGENT_STARTED"
    | "AGENT_THINKING"
    | "AGENT_TOOL_CALL"
    | "AGENT_COMPLETED"
    | "AGENT_FAILED"
    | "AGENT_CONSULTATION"
    | "AGENT_ESCALATION"
    | "CAMPAIGN_COMPLETE";
  agentType: string;
  message: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

import { createBrowserSupabase } from "./supabase";

// ── Auth Token Extraction ─────────────────────────────────────────────
async function getAuthToken(): Promise<string | null> {
  // 1. If on the server (Next.js SSR/Server Actions)
  if (typeof window === "undefined") {
    try {
      const { cookies } = await import("next/headers");
      const cookieStore = await cookies();
      const legacyToken = cookieStore.get("sb-access-token")?.value;
      if (legacyToken) return legacyToken;
    } catch {
      // Next.js context not available
    }
    return null;
  }

  // 2. If on the browser (Client Components)
  const supabase = createBrowserSupabase();
  if (supabase) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        // Sync to cookie for SSR/middleware compatibility
        const isHttps = typeof window !== "undefined" && window.location.protocol === "https:";
        document.cookie = `sb-access-token=${session.access_token}; path=/; max-age=${session.expires_in ?? 3600}; SameSite=Lax${isHttps ? "; Secure" : ""}`;
        return session.access_token;
      }
    } catch {}
  }

  // 3. Fallback to browser cookies (dev-mode token or legacy SSR cookie)
  if (typeof document !== "undefined") {
    const match = document.cookie.match(/sb-access-token=([^;]+)/);
    return match ? match[1] : null;
  }

  return null;
}

// ── Error Handling ────────────────────────────────────────────────────
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// ── Core Fetch ────────────────────────────────────────────────────────
async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "Unknown error");

    // 401 — log the error but do NOT force a redirect.
    // The dashboard uses Promise.allSettled and will gracefully show
    // empty state if API calls fail. Forcing a redirect here causes
    // an infinite login loop when the backend can't validate tokens
    // (e.g., Supabase project paused, DNS issues, network errors).
    if (response.status === 401 && typeof window !== "undefined") {
      console.warn("[api-client] 401 Unauthorized:", path);
    }

    throw new ApiError(response.status, body);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

// ── Campaign API ──────────────────────────────────────────────────────
export const campaignApi = {
  /** List all campaigns for the current agency. */
  list: () => apiFetch<Campaign[]>("/campaigns"),

  /** Get a single campaign by ID. */
  get: (id: string) => apiFetch<Campaign>(`/campaigns/${id}`),

  /** Create a new campaign from a brief. */
  create: (payload: CreateCampaignPayload) =>
    apiFetch<Campaign>("/campaigns", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** Start agent execution for a campaign. */
  run: (id: string) =>
    apiFetch<Record<string, unknown>>(`/campaigns/${id}/run`, {
      method: "POST",
    }),

  /** Approve or reject campaign assets (HITL). */
  approve: (id: string, action: "approve" | "reject", assetIds: string[]) =>
    apiFetch<{ status: string }>(`/campaigns/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ action, assetIds }),
    }),

  /** Publish approved campaign assets. */
  publish: (id: string) =>
    apiFetch<{ status: string }>(`/campaigns/${id}/publish`, {
      method: "POST",
    }),

  /**
   * Subscribe to real-time agent progress via SSE.
   * Returns a cleanup function to close the connection.
   */
  subscribeToProgress: (
    campaignId: string,
    onEvent: (event: AgentProgressEvent) => void,
    onError?: (error: Event) => void,
  ): (() => void) => {
    const url = `${API_BASE}/campaigns/${campaignId}/stream`;
    const source = new EventSource(url);

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as AgentProgressEvent;
        onEvent(data);
      } catch {
        // Ignore malformed events
      }
    };

    source.onerror = (event) => {
      onError?.(event);
    };

    return () => source.close();
  },
};

// ── Backwards-compatible alias ────────────────────────────────────────
export const campaignsApi = {
  list: campaignApi.list,
  get: campaignApi.get,
  create: campaignApi.create,
  run: campaignApi.run,
  approve: (id: string, assetIds: string[], action: "approve" | "reject") =>
    campaignApi.approve(id, action, assetIds),
  publish: campaignApi.publish,
};

// ── Health ────────────────────────────────────────────────────────────
export const healthApi = {
  check: () => apiFetch<{ status: string }>("/health"),
};

// ── Billing API ───────────────────────────────────────────────────────
export interface PlanInfo {
  tier: string;
  campaigns: number;
  clients: number;
  integrations: number;
  agents: number;
  whiteLabel: boolean;
  customDomain: boolean;
  priorityLlm: boolean;
  customRag: boolean;
  monthlyPriceCents: number;
  monthlyPriceUsd: string;
}

export interface SubscriptionInfo {
  plan: string;
  status: string;
  currentPeriodEnd?: string;
  limits: {
    campaigns: number;
    clients: number;
    integrations: number;
    agents: number;
    whiteLabel: boolean;
    customDomain: boolean;
    priorityLlm: boolean;
    customRag: boolean;
    monthlyPriceCents: number;
  };
}

export const billingApi = {
  /** Get available pricing plans (public). */
  plans: () => apiFetch<PlanInfo[]>("/billing/plans"),

  /** Get current agency subscription. */
  subscription: () => apiFetch<SubscriptionInfo>("/billing/subscription"),

  /** Create a Stripe checkout session for plan upgrade. */
  checkout: (plan: string) =>
    apiFetch<{ url?: string; sessionId?: string; error?: string }>(
      "/billing/checkout",
      { method: "POST", body: JSON.stringify({ plan }) },
    ),

  /** Create a Stripe customer portal session. */
  portal: () =>
    apiFetch<{ url?: string; returnUrl?: string; message?: string }>(
      "/billing/portal",
      { method: "POST" },
    ),
};

// ── Clients API ───────────────────────────────────────────────────────
export interface Asset {
  id: string;
  campaignId?: string;
  type: 'copy' | 'image' | 'video_script' | 'report' | 'email' | 'ad_creative';
  contentText?: string;
  contentUrl?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  industry?: string;
  website?: string;
  contactEmail?: string;
  campaigns: number;
  status: "active" | "inactive";
  createdAt: string;
}

export interface CreateClientPayload {
  name: string;
  industry?: string;
  website?: string;
  contactEmail?: string;
}

export const clientsApi = {
  /** List all clients for the current agency. */
  list: () => apiFetch<Client[]>("/clients"),

  /** Get a single client by ID. */
  get: (id: string) => apiFetch<Client>(`/clients/${id}`),

  /** Create a new client. */
  create: (payload: CreateClientPayload) =>
    apiFetch<Client>("/clients", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** Update a client. */
  update: (id: string, payload: Partial<CreateClientPayload>) =>
    apiFetch<Client>(`/clients/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  /** Delete a client. */
  delete: (id: string) =>
    apiFetch<void>(`/clients/${id}`, { method: "DELETE" }),

  /** Get public client details and campaigns by domain (no auth token required). */
  getByDomain: (domain: string) => {
    const cleanDomain = domain
      .replace(/^https?:\/\//i, "")
      .replace(/^www\./i, "")
      .replace(/\/$/, "");
    return apiFetch<{
      client: Client;
      agency: { id: string; name: string; whiteLabelConfig: Record<string, unknown> };
      campaigns: Campaign[];
      assets: Asset[];
    }>(`/clients/public/by-domain/${encodeURIComponent(cleanDomain)}`);
  },

  /** Publicly approve/reject campaign assets (no auth token required). */
  publicApprove: (
    campaignId: string,
    action: "approve" | "reject",
    feedback?: string,
    assetIds?: string[],
  ) =>
    apiFetch<{ status: string }>(`/clients/public/campaigns/${campaignId}/approve`, {
      method: "POST",
      body: JSON.stringify({ action, feedback, assetIds: assetIds || [] }),
    }),
};

// ── Audit API ─────────────────────────────────────────────────────────
export interface AuditEntry {
  id: string;
  agencyId: string;
  userId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

export const auditApi = {
  /** Get recent audit log entries for the current agency. */
  list: () => apiFetch<AuditEntry[]>("/billing/audit"),
};

// ── Agencies API ──────────────────────────────────────────────────────
export interface Agency {
  id: string;
  name: string;
  planTier: string;
  whiteLabelConfig: Record<string, unknown>;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  createdAt: string;
}

export const agenciesApi = {
  /** Get current agency details */
  getMe: () => apiFetch<Agency>("/agencies/me"),

  /** Update current agency details */
  updateMe: (payload: { name?: string; whiteLabelConfig?: Record<string, unknown> }) =>
    apiFetch<Agency>("/agencies/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

// ── Memory API ────────────────────────────────────────────────────────
export interface MemoryStats {
  episodic: number;
  semantic: number;
  procedural: number;
  knowledgeVault: number;
}

export interface MemoryLog {
  id: string;
  clientName: string;
  campaignId?: string;
  eventType: string;
  content: string;
  agentId?: string;
  createdAt: string;
}

export const memoryApi = {
  /** Get count stats for episodic, semantic, procedural and knowledge vault layers. */
  getStats: () => apiFetch<MemoryStats>("/memory/stats"),

  /** Get recent episodic memory logs. */
  getRecent: () => apiFetch<MemoryLog[]>("/memory/recent"),
};

// ── Integrations API ───────────────────────────────────────────────────
export interface Integration {
  id: string;
  clientId: string;
  platform: string;
  scopes: string[];
  expiresAt: string | null;
  metadata: Record<string, any>;
  createdAt: string;
  connected: boolean;
}

export const integrationsApi = {
  /** List all integrations for a client. */
  list: (clientId: string) =>
    apiFetch<Integration[]>(`/integrations?clientId=${encodeURIComponent(clientId)}`),

  /** Connect or update platform credentials. */
  connect: (payload: {
    clientId: string;
    platform: string;
    accessToken: string;
    refreshToken?: string;
    expiresAt?: string;
    metadata?: Record<string, any>;
  }) =>
    apiFetch<Integration>("/integrations/connect", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** Disconnect platform credentials. */
  disconnect: (clientId: string, platform: string) =>
    apiFetch<void>("/integrations/disconnect", {
      method: "POST",
      body: JSON.stringify({ clientId, platform }),
    }),
};
