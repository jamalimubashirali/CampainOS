/**
 * SEO Agent — Search Optimizer
 * Generates keyword strategies, meta tags, and internal linking maps.
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type { CampaignStateType, RetrievedMemory, SEOOutput } from "../state";

export class SEOAgent extends BaseAgent {
  readonly agentType: AgentType = "seo";
  readonly thinkingBudget = 6_000;
  readonly modelTier: ModelTier = "fast";

  protected buildSystemPrompt(
    state: CampaignStateType,
    _memory: RetrievedMemory,
  ): string {
    return `You are the SEO AGENT for CampaignOS.

## Output Format (JSON)
{
  "primaryKeywords": [string],
  "metaTitles": {"page_name": "title"},
  "metaDescriptions": {"page_name": "description"},
  "internalLinkingMap": [{"from": string, "to": string}]
}

## Research Context
${state.researchOutput ? `Keywords: ${state.researchOutput.keywordOpportunities.map((k) => k.keyword).join(", ")}` : "No research available"}

## Rules
1. Primary keywords: 10+ ranked by priority
2. Meta titles: under 60 characters, include primary keyword
3. Meta descriptions: 150-160 characters, compelling and action-oriented
4. Internal linking map should create topic clusters`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Create SEO optimization plan for: ${state.brief.goal}\nChannels: ${state.brief.channels.join(", ")}\nReturn raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      return { seoOutput: JSON.parse(result.content) as SEOOutput };
    } catch {
      return {
        seoOutput: {
          primaryKeywords: [],
          metaTitles: {},
          metaDescriptions: {},
          internalLinkingMap: [],
        },
      };
    }
  }
}
