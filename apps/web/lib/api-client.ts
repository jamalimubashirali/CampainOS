/**
 * API client for CampaignOS frontend → NestJS backend.
 * Typed fetch wrapper with error handling and SSE streaming.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

// ── Types ─────────────────────────────────────────────────────────────
export interface Campaign {
  id: string;
  clientId: string;
  status: string;
  brief: {
    goal: string;
    audience?: string;
    budget?: number;
    channels: string[];
    timeline?: string;
  };
  createdAt: string;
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
  type: string;
  agentType?: string;
  campaignId: string;
  message: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

// ── Error Handling ────────────────────────────────────────────────────
class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${API_BASE}${path}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "Unknown error");
    throw new ApiError(response.status, body);
  }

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
    apiFetch<Record<string, unknown>>(`/campaigns/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ action, assetIds }),
    }),

  /** Publish approved campaign. */
  publish: (id: string) =>
    apiFetch<Record<string, unknown>>(`/campaigns/${id}/publish`, {
      method: "POST",
    }),

  /**
   * Subscribe to real-time agent progress via SSE.
   * Returns an EventSource that emits AgentProgressEvents.
   */
  subscribeToProgress: (
    campaignId: string,
    onEvent: (event: AgentProgressEvent) => void,
    onError?: (error: Event) => void,
  ): EventSource => {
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

    return source;
  },
};
