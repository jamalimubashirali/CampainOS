/**
 * Localization Agent — Cross-Market Adapter
 * Translates and localizes campaign copy for different markets
 * while maintaining brand consistency.
 *
 * Thinking Budget: 4000 tokens
 * Memory Read: Brand RAG, Audience RAG
 * Memory Write: Resource Memory
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import type { MemoryLayer } from "@campaignos/memory";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type {
  CampaignStateType,
  RetrievedMemory,
  LocalizationOutput,
} from "../state";

export class LocalizationAgent extends BaseAgent {
  readonly agentType: AgentType = "localization";
  readonly thinkingBudget = 4_000;
  readonly modelTier: ModelTier = "fast";

  protected get memoryLayersToRead(): (keyof RetrievedMemory)[] {
    return ["brand", "episodic"];
  }

  protected get memoryLayersToWrite(): MemoryLayer[] {
    return ["episodic"];
  }

  protected buildSystemPrompt(
    state: CampaignStateType,
    memory: RetrievedMemory,
  ): string {
    const brandContext = memory.brand
      .slice(0, 3)
      .map((m) => `- ${m.content}`)
      .join("\n");

    return `You are the LOCALIZATION AGENT for CampaignOS.

## Your Role
You adapt existing campaign copy for different locales and markets,
ensuring cultural relevance while maintaining brand consistency.

## Output Format (JSON)
{
  "locale": string,
  "translatedCopy": {"key": "localized_text"},
  "culturalNotes": [string],
  "brandConsistencyScore": number (0-1)
}

## Brand Guidelines
${brandContext || "No brand context — maintain professional tone"}

## Source Copy
${state.copyOutput ? JSON.stringify(state.copyOutput, null, 2) : "No copy available yet"}

## Rules
1. Adapt, don't just translate — consider cultural nuances
2. Maintain the brand voice and tone across languages
3. Flag any cultural sensitivities or required adaptations
4. Score brand consistency of the localized version`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Localize the campaign copy for the target market.

Campaign goal: ${state.brief.goal}
Target audience: ${state.brief.audience ?? "General market"}

Return raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      const parsed = JSON.parse(result.content) as LocalizationOutput;
      return { localizationOutput: parsed };
    } catch {
      return {
        localizationOutput: {
          locale: "en-US",
          translatedCopy: {},
          culturalNotes: [],
          brandConsistencyScore: 0,
        },
      };
    }
  }
}
