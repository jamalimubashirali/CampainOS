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
} from "./api-client";
