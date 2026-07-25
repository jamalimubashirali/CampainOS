/**
 * Copywriter Agent — Word Crafter
 * Takes strategy output + brand memory and produces
 * channel-specific copy (headlines, body, CTAs, emails).
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type { CampaignStateType, RetrievedMemory, CopyOutput } from "../state";

export class CopywriterAgent extends BaseAgent {
  readonly agentType: AgentType = "copywriter";
  readonly thinkingBudget = 6_000;
  readonly modelTier: ModelTier = "standard";
  protected get memoryLayersToRead(): (keyof RetrievedMemory)[] {
    return ["brand", "procedural", "episodic"];
  }

  protected buildSystemPrompt(
    state: CampaignStateType,
    memory: RetrievedMemory,
  ): string {
    const brandContext = memory.brand
      .slice(0, 5)
      .map((m) => `- ${m.content}`)
      .join("\n");

    return `You are the COPYWRITER AGENT for CampaignOS.

## Your Role
You transform campaign strategies into compelling, channel-optimized copy that drives action.

## Output Format (JSON)
{
  "headlines": [string],
  "bodyCopy": {"channel_name": "copy_text"},
  "ctaVariants": [string],
  "subjectLines": [string],
  "brandAlignmentScore": number (0-1)
}

## Strategy Context
${state.strategyOutput ? JSON.stringify(state.strategyOutput, null, 2) : "No strategy yet"}

## Brand Voice
${brandContext || "No brand context available — use professional, authoritative tone"}

## Research Insights
${state.researchOutput?.summary ?? "No research available"}

## Rules
1. Each channel gets unique, optimized copy (not repurposed)
2. Headlines: 5+ variants using power words & curiosity gaps
3. CTAs: 4+ action-oriented variants ("Start", "Get", "Unlock")
4. Email subject lines: 5+ with A/B test variants
5. Match the brand voice from memory if available
6. Include data points from research when relevant`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    const channels =
      state.strategyOutput?.channelMix.map((c) => c.channel) ??
      state.brief.channels;

    return [
      {
        role: "user",
        content: `Write compelling marketing copy for these channels: ${channels.join(", ")}

Campaign goal: ${state.brief.goal}
Target audience: ${state.brief.audience ?? "See strategy segments"}

Return raw JSON only, no markdown.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      const parsed = this.parseJSON<CopyOutput>(result.content);
      return { copyOutput: parsed };
    } catch {
      return {
        copyOutput: {
          headlines: [],
          bodyCopy: {},
          ctaVariants: [],
          subjectLines: [],
          brandAlignmentScore: 0,
        },
      };
    }
  }

  protected async structuralValidation(
    result: LLMResponse,
    _state: CampaignStateType,
  ): Promise<AgentEvaluation | null> {
    const issues: string[] = [];
    let score = 1.0;

    try {
      const parsed = this.parseJSON<CopyOutput>(result.content);

      if (parsed.headlines.length < 3) {
        issues.push("Need at least 3 headline variants");
        score -= 0.2;
      }

      if (Object.keys(parsed.bodyCopy).length < 1) {
        issues.push("Need body copy for at least 1 channel");
        score -= 0.3;
      }

      if (parsed.ctaVariants.length < 2) {
        issues.push("Need at least 2 CTA variants");
        score -= 0.15;
      }

      if (parsed.brandAlignmentScore < 0.7) {
        issues.push("Brand alignment score below threshold");
        score -= 0.15;
      }
    } catch {
      issues.push("Output is not valid JSON");
      score = 0.2;
    }

    return {
      score: Math.max(0, score),
      passed: score >= 0.7,
      taskCompletion: score,
      brandAlignment: 0.8,
      consistency: 0.8,
      issues,
    };
  }
}
