/**
 * @campaignos/agents
 * LangGraph agent definitions for CampaignOS.
 * 10 agents: Strategy, Research, Copywriter, Creative Director,
 * SEO, Email, Paid Ads, Analytics, Quality Judge, Publisher.
 */
export * from "./state";
export { BaseAgent, type AgentEvaluation } from "./base-agent";

// ── Agent Implementations ─────────────────────────────────────────────
export { StrategyAgent } from "./agents/strategy-agent";
export { ResearchAgent } from "./agents/research-agent";
export { CopywriterAgent } from "./agents/copywriter-agent";
export { CreativeDirectorAgent } from "./agents/creative-director-agent";
export { SEOAgent } from "./agents/seo-agent";
export { EmailAgent } from "./agents/email-agent";
export { PaidAdsAgent } from "./agents/paid-ads-agent";
export { AnalyticsAgent } from "./agents/analytics-agent";
export { QualityJudgeAgent } from "./agents/quality-judge-agent";
export { PublisherAgent } from "./agents/publisher-agent";
