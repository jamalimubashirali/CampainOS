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

export interface PublisherOutput {
  publishedItems: Array<{ channel: string; postId: string; url?: string }>;
  scheduledItems: Array<{ channel: string; scheduledAt: string }>;
  summary: string;
}

export interface ReportingOutput {
  executiveSummary: string;
  metrics: Record<string, number>;
  insights: string[];
  recommendations: string[];
}

export interface LocalizationOutput {
  locale: string;
  translatedCopy: Record<string, string>;
  culturalNotes: string[];
  brandConsistencyScore: number;
}

export interface MemoryConsolidationOutput {
  distilledInsights: string[];
  prunedEntries: number;
  updatedLayers: string[];
}

// ── Inter-Agent Communication ───────────────────────────────────────
export interface ConsultationRequest {
  from: AgentType;
  to: AgentType;
  query: string;
  response?: string;
  status: "pending" | "resolved";
}

export interface AgentEscalation {
  agent: AgentType;
  reason: string;
  confidence: number;
  status: "pending" | "resolved";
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
  publisherOutput: PublisherOutput | null;
  reportingOutput: ReportingOutput | null;
  localizationOutput: LocalizationOutput | null;
  memoryConsolidationOutput: MemoryConsolidationOutput | null;

  // Execution control
  currentAgent: AgentType;
  agentQueue: AgentType[];
  completedAgents: AgentType[];
  failedAgents: AgentType[];

  // Memory context
  retrievedMemory: RetrievedMemory;

  // Inter-agent communication
  consultationRequests: ConsultationRequest[];
  escalations: AgentEscalation[];

  // Human-in-the-loop
  requiresHumanApproval: boolean;
  humanApprovalCheckpoint: string | null;
  humanApprovalResponse: HumanApprovalResponse | null;

  // Streaming
  progressEvents: ProgressEvent[];

  // Errors
  errors: AgentError[];
  retryCount: Partial<Record<AgentType, number>>;

  // Tokens & Budget
  totalTokensUsed: number;
  tokenBudget: number;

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
    publisherOutput: null,
    reportingOutput: null,
    localizationOutput: null,
    memoryConsolidationOutput: null,
    currentAgent: "strategy",
    agentQueue: [
      "research",
      "copywriter",
      "creative_director",
      "seo",
      "email",
      "paid_ads",
      "analytics",
      "publisher",
      "reporting",
      "memory",
      "quality_judge",
    ],
    completedAgents: [],
    failedAgents: [],
    retrievedMemory: { episodic: [], semantic: [], procedural: [], brand: [] },
    consultationRequests: [],
    escalations: [],
    requiresHumanApproval: false,
    humanApprovalCheckpoint: null,
    humanApprovalResponse: null,
    progressEvents: [],
    errors: [],
    retryCount: {},
    totalTokensUsed: 0,
    tokenBudget: 500_000, // Defaut Campaign Budget
    publishedAssets: [],
    campaignStatus: "briefing",
  };
}
