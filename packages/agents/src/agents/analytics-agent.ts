/**
 * Analytics Agent — Measurement Architect
 * Designs analytics setup, conversion funnels, UTM schemas,
 * and A/B test plans for campaign measurement.
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type {
  CampaignStateType,
  RetrievedMemory,
  AnalyticsOutput,
} from "../state";

export class AnalyticsAgent extends BaseAgent {
  readonly agentType: AgentType = "analytics";
  readonly thinkingBudget = 6_000;
  readonly modelTier: ModelTier = "fast";

  protected buildSystemPrompt(
    state: CampaignStateType,
    _memory: RetrievedMemory,
  ): string {
    return `You are the ANALYTICS AGENT for CampaignOS.

## Output Format (JSON)
{
  "baselineMetrics": {"metric_name": number},
  "conversionFunnel": [string],
  "utmSchema": {"parameter": "format"},
  "abTestDesign": [{"name": string, "variants": [string], "metric": string}]
}

## KPIs from Strategy
${state.strategyOutput ? state.strategyOutput.kpis.map((k) => `- ${k.metric}: ${k.target}`).join("\n") : "No KPIs defined"}

## Rules
1. Baseline metrics for every KPI from strategy
2. Full conversion funnel from awareness to conversion
3. UTM schema covering source, medium, campaign, content, term
4. At least 3 A/B test designs with clear metrics`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Design analytics measurement plan for: ${state.brief.goal}\nReturn raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      return { analyticsOutput: JSON.parse(result.content) as AnalyticsOutput };
    } catch {
      return {
        analyticsOutput: {
          baselineMetrics: {},
          conversionFunnel: [],
          utmSchema: {},
          abTestDesign: [],
        },
      };
    }
  }
}
