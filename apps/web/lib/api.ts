/**
 * CampaignOS API Client
 * Centralised fetch wrapper for all calls to the NestJS backend (localhost:4000).
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

function getAuthToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/sb-access-token=([^;]+)/);
  return match ? match[1] : null;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${text}`);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ─── Campaign Types ───────────────────────────────────────────────────────────

export interface Campaign {
  id: string;
  clientId: string;
  status:
    | "draft"
    | "running"
    | "review"
    | "live"
    | "completed"
    | "publishing"
    | "failed";
  brief: {
    goal?: string;
    audience?: string;
    budget?: number;
    channels?: string[];
    timeline?: string;
  };
  createdAt: string;
}

export interface CreateCampaignPayload {
  clientId: string;
  goal: string;
  audience: string;
  budget: number;
  channels: string[];
  timeline: string;
}

// ─── Campaigns API ────────────────────────────────────────────────────────────

export const campaignsApi = {
  /** List all campaigns */
  list: () => request<Campaign[]>("/campaigns"),

  /** Get a single campaign by ID */
  get: (id: string) => request<Campaign>(`/campaigns/${id}`),

  /** Create a new campaign from a brief */
  create: (payload: CreateCampaignPayload) =>
    request<Campaign>("/campaigns", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** Start agent execution */
  run: (id: string) =>
    request<{ status: string }>(`/campaigns/${id}/run`, { method: "POST" }),

  /** Approve or reject assets */
  approve: (id: string, assetIds: string[], action: "approve" | "reject") =>
    request<{ status: string }>(`/campaigns/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ assetIds, action }),
    }),

  /** Publish approved campaign assets */
  publish: (id: string) =>
    request<{ status: string }>(`/campaigns/${id}/publish`, { method: "POST" }),
};

// ─── Health ───────────────────────────────────────────────────────────────────

export const healthApi = {
  check: () => request<{ status: string }>("/health"),
};
