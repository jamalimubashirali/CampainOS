/**
 * Re-export from consolidated API client.
 * Existing dashboard pages import from "@/lib/api".
 */
export {
  campaignsApi,
  campaignApi,
  healthApi,
  billingApi,
  clientsApi,
  auditApi,
  agenciesApi,
  memoryApi,
  integrationsApi,
  ApiError,
} from "./api-client";
export type {
  Campaign,
  CreateCampaignPayload,
  AgentProgressEvent,
  PlanInfo,
  SubscriptionInfo,
  Client,
  CreateClientPayload,
  AuditEntry,
  Agency,
  Asset,
  MemoryStats,
  MemoryLog,
  Integration,
} from "./api-client";
