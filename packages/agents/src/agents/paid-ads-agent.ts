/**
 * Paid Ads Agent — Ad Campaign Architect
 * Designs ad campaign structure, ad groups, bid strategies,
 * and audience targeting for Google Ads, Meta Ads, etc.
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type { CampaignStateType, RetrievedMemory, AdsOutput } from "../state";

export class PaidAdsAgent extends BaseAgent {
  readonly agentType: AgentType = "paid_ads";
  readonly thinkingBudget = 8_000;
  readonly modelTier: ModelTier = "standard";

  protected buildSystemPrompt(
    state: CampaignStateType,
    _memory: RetrievedMemory,
  ): string {
    return `You are the PAID ADS AGENT for CampaignOS.

## Output Format (JSON)
{
  "campaignStructure": {objective, budget, duration, platforms},
  "adGroups": [{"name": string, "keywords": [string], "ads": [string]}],
  "bidStrategy": string,
  "audienceTargeting": {demographics, interests, lookalike_sources}
}

## Budget Context
Total budget: $${state.brief.budget ?? "TBD"}
${
  state.strategyOutput
    ? `Ad budget: $${state.strategyOutput.budgetSplit
        .filter((b) => b.channel.includes("ads") || b.channel.includes("Ads"))
        .map((b) => b.amount)
        .reduce((a, b) => a + b, 0)}`
    : ""
}

## Rules
1. Objective should align with campaign goal
2. Create 3+ ad groups with distinct themes
3. Include keyword lists for search campaigns
4. Bid strategy recommendation with rationale
5. Audience targeting should be specific and actionable`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Design paid ad campaigns for: ${state.brief.goal}\nPlatforms: ${state.brief.channels.filter((c) => c.toLowerCase().includes("ads")).join(", ") || "Google Ads, Meta Ads"}\nReturn raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      return { adsOutput: JSON.parse(result.content) as AdsOutput };
    } catch {
      return {
        adsOutput: {
          campaignStructure: {},
          adGroups: [],
          bidStrategy: "",
          audienceTargeting: {},
        },
      };
    }
  }
}
