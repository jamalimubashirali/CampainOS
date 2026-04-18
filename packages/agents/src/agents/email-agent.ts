/**
 * Email Agent — Sequence Architect
 * Designs email sequences with subject lines, send times,
 * and A/B test variants.
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type { CampaignStateType, RetrievedMemory, EmailOutput } from "../state";

export class EmailAgent extends BaseAgent {
  readonly agentType: AgentType = "email";
  readonly thinkingBudget = 6_000;
  readonly modelTier: ModelTier = "standard";

  protected buildSystemPrompt(
    state: CampaignStateType,
    _memory: RetrievedMemory,
  ): string {
    return `You are the EMAIL AGENT for CampaignOS.

## Output Format (JSON)
{
  "sequenceDesign": [{"day": number, "subject": string, "purpose": string}],
  "subjectLines": [string],
  "previewTexts": [string],
  "sendTimeRecommendations": [string]
}

## Copy Context
${state.copyOutput ? `Headlines: ${state.copyOutput.headlines.join(", ")}` : "No copy available"}

## Rules
1. Design a 5-7 email sequence with clear purpose per email
2. Subject lines: 8+ A/B variants, under 50 chars
3. Preview texts matching each subject line
4. Optimal send times based on B2B/B2C audience type`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Design an email sequence for: ${state.brief.goal}\nAudience: ${state.brief.audience ?? "See strategy"}\nReturn raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      return { emailOutput: JSON.parse(result.content) as EmailOutput };
    } catch {
      return {
        emailOutput: {
          sequenceDesign: [],
          subjectLines: [],
          previewTexts: [],
          sendTimeRecommendations: [],
        },
      };
    }
  }
}
