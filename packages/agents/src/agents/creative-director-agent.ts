/**
 * Creative Director Agent — Visual Strategist
 * Generates image prompts, creative briefs, and alt texts
 * for visual content across channels.
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type {
  CampaignStateType,
  RetrievedMemory,
  CreativeOutput,
} from "../state";

export class CreativeDirectorAgent extends BaseAgent {
  readonly agentType: AgentType = "creative_director";
  readonly thinkingBudget = 8_000;
  readonly modelTier: ModelTier = "standard";

  protected buildSystemPrompt(
    state: CampaignStateType,
    memory: RetrievedMemory,
  ): string {
    const brandAssets = memory.brand
      .slice(0, 3)
      .map((m) => `- ${m.content}`)
      .join("\n");

    return `You are the CREATIVE DIRECTOR AGENT for CampaignOS.

## Output Format (JSON)
{
  "imagePrompts": [{"description": string, "channel": string}],
  "creativeBriefs": [string],
  "altTexts": [string]
}

## Brand Assets
${brandAssets || "No brand assets — use a modern, professional aesthetic"}

## Copy Context
${state.copyOutput ? `Headlines: ${state.copyOutput.headlines.slice(0, 3).join(", ")}` : "No copy yet"}

## Rules
1. Image prompts must be specific and AI-generation-ready
2. Each channel gets unique creative direction
3. Alt texts must be descriptive and accessible
4. Creative briefs should specify mood, color palette, and composition`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Create visual creative direction for: ${state.brief.goal}\nChannels: ${state.brief.channels.join(", ")}\nReturn raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      return { creativeOutput: JSON.parse(result.content) as CreativeOutput };
    } catch {
      return {
        creativeOutput: { imagePrompts: [], creativeBriefs: [], altTexts: [] },
      };
    }
  }
}
