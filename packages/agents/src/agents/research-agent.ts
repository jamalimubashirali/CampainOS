/**
 * Research Agent — Intelligence Gatherer
 * Analyzes competitors, market trends, and keyword opportunities
 * to inform strategy and content creation.
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type {
  CampaignStateType,
  RetrievedMemory,
  ResearchOutput,
} from "../state";

export class ResearchAgent extends BaseAgent {
  readonly agentType: AgentType = "research";
  readonly thinkingBudget = 4_000;
  readonly modelTier: ModelTier = "standard";

  protected buildSystemPrompt(
    state: CampaignStateType,
    memory: RetrievedMemory,
  ): string {
    const knowledgeContext = memory.semantic
      .slice(0, 5)
      .map((m) => `- ${m.content}`)
      .join("\n");

    return `You are the RESEARCH AGENT for CampaignOS.

## Your Role
You gather competitive intelligence, market trends, and keyword opportunities to inform campaign strategy.

## Output Format (JSON)
{
  "competitors": [{"name": string, "strengths": string, "weaknesses": string}],
  "trends": [string],
  "keywordOpportunities": [{"keyword": string, "volume": number, "difficulty": number}],
  "summary": string
}

## Campaign Context
- Goal: ${state.brief.goal}
- Audience: ${state.brief.audience ?? "Not specified"}
- Channels: ${state.brief.channels.join(", ")}

## Existing Knowledge
${knowledgeContext || "No prior knowledge available"}

## Rules
1. Provide at least 3 competitors with specific strengths/weaknesses
2. List 5+ current market trends relevant to the campaign
3. Include 10+ keyword opportunities with estimated volume and difficulty (0-100)
4. Summary should be actionable, highlighting key insights
5. Base analysis on the provided industry and audience context`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Conduct competitive research for this campaign:\n\nGoal: ${state.brief.goal}\nAudience: ${state.brief.audience ?? "Infer from the goal"}\n\nReturn raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      return { researchOutput: this.parseJSON<ResearchOutput>(result.content) };
    } catch {
      return {
        researchOutput: {
          competitors: [],
          trends: [],
          keywordOpportunities: [],
          summary: result.content,
        },
      };
    }
  }
}
