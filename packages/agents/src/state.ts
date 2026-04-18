/**
 * @campaignos/agents — LangGraph State Schema
 * Defines the shared state for the CampaignOS agent graph.
 */

import type {
  AgentType,
  CampaignStatus,
  ProgressEvent,
} from "@campaignos/shared";

// ── Campaign Brief (User Input) ──────────────────────────────────────
export interface CampaignBrief {
  goal: string;
  audience?: string;
  budget?: number;
  timeline?: string;
  channels: string[];
  brandAssets?: string[]; // R2 URLs
}

// ── Agent Output Types ───────────────────────────────────────────────
export interface StrategyOutput {
  channelMix: Array<{ channel: string; percentage: number }>;
  budgetSplit: Array<{ channel: string; amount: number }>;
  contentCalendar: Array<{
    date: string;
    channel: string;
    contentType: string;
  }>;
  audienceSegments: Array<{ name: string; description: string }>;
  kpis: Array<{ metric: string; target: string }>;
  summary: string;
}

export interface ResearchOutput {
  competitors: Array<{ name: string; strengths: string; weaknesses: string }>;
  trends: string[];
  keywordOpportunities: Array<{
    keyword: string;
    volume: number;
    difficulty: number;
  }>;
  summary: string;
}

export interface CopyOutput {
  headlines: string[];
  bodyCopy: Record<string, string>; // channel → copy
  ctaVariants: string[];
  subjectLines?: string[];
  brandAlignmentScore: number;
}

export interface CreativeOutput {
  imagePrompts: Array<{ description: string; channel: string }>;
  creativeBriefs: string[];
  altTexts: string[];
}

export interface SEOOutput {
  primaryKeywords: string[];
  metaTitles: Record<string, string>;
  metaDescriptions: Record<string, string>;
  internalLinkingMap: Array<{ from: string; to: string }>;
}

export interface EmailOutput {
  sequenceDesign: Array<{ day: number; subject: string; purpose: string }>;
  subjectLines: string[];
  previewTexts: string[];
  sendTimeRecommendations: string[];
}

export interface AdsOutput {
  campaignStructure: Record<string, unknown>;
  adGroups: Array<{ name: string; keywords: string[]; ads: string[] }>;
  bidStrategy: string;
  audienceTargeting: Record<string, unknown>;
}

export interface AnalyticsOutput {
  baselineMetrics: Record<string, number>;
  conversionFunnel: string[];
  utmSchema: Record<string, string>;
  abTestDesign: Array<{ name: string; variants: string[]; metric: string }>;
}

// ── Memory Context ───────────────────────────────────────────────────
export interface RetrievedMemory {
  episodic: Array<{ content: string; score: number }>;
  semantic: Array<{ content: string; score: number }>;
  procedural: Array<{ content: string; score: number }>;
  brand: Array<{ content: string; score: number }>;
}

// ── Human Approval ──────────────────────────────────────────────────
export interface HumanApprovalResponse {
  approved: boolean;
  feedback?: string;
  editedAssets?: Record<string, string>;
}

// ── Published Asset ─────────────────────────────────────────────────
export interface PublishedAsset {
  assetId: string;
  channel: string;
  platformPostId?: string;
  publishedAt: string;
  url?: string;
}

// ── Agent Error ─────────────────────────────────────────────────────
export interface AgentError {
  agentType: AgentType;
  message: string;
  timestamp: string;
  retryable: boolean;
}

// ── Campaign State ──────────────────────────────────────────────────
export interface CampaignStateType {
  // Core IDs
  campaignId: string;
  clientId: string;
  agencyId: string;

  // User input
  brief: CampaignBrief;

  // Agent outputs
  strategyOutput: StrategyOutput | null;
  researchOutput: ResearchOutput | null;
  copyOutput: CopyOutput | null;
  creativeOutput: CreativeOutput | null;
  seoOutput: SEOOutput | null;
  emailOutput: EmailOutput | null;
  adsOutput: AdsOutput | null;
  analyticsOutput: AnalyticsOutput | null;

  // Execution control
  currentAgent: AgentType;
  agentQueue: AgentType[];
  completedAgents: AgentType[];
  failedAgents: AgentType[];

  // Memory context
  retrievedMemory: RetrievedMemory;

  // Human-in-the-loop
  requiresHumanApproval: boolean;
  humanApprovalCheckpoint: string | null;
  humanApprovalResponse: HumanApprovalResponse | null;

  // Streaming
  progressEvents: ProgressEvent[];

  // Errors
  errors: AgentError[];
  retryCount: Partial<Record<AgentType, number>>;

  // Final output
  publishedAssets: PublishedAsset[];
  campaignStatus: CampaignStatus;
}

/**
 * Creates the initial empty state for a new campaign.
 */
export function createInitialState(
  params: Pick<
    CampaignStateType,
    "campaignId" | "clientId" | "agencyId" | "brief"
  >,
): CampaignStateType {
  return {
    ...params,
    strategyOutput: null,
    researchOutput: null,
    copyOutput: null,
    creativeOutput: null,
    seoOutput: null,
    emailOutput: null,
    adsOutput: null,
    analyticsOutput: null,
    currentAgent: "strategy",
    agentQueue: [
      "research",
      "copywriter",
      "creative_director",
      "seo",
      "email",
      "paid_ads",
      "analytics",
      "quality_judge",
    ],
    completedAgents: [],
    failedAgents: [],
    retrievedMemory: { episodic: [], semantic: [], procedural: [], brand: [] },
    requiresHumanApproval: false,
    humanApprovalCheckpoint: null,
    humanApprovalResponse: null,
    progressEvents: [],
    errors: [],
    retryCount: {},
    publishedAssets: [],
    campaignStatus: "briefing",
  };
}
