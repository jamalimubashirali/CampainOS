/**
 * Strategy Agent — The Architect of Every Campaign
 * Takes a brief + memory context and produces a comprehensive
 * multi-channel campaign strategy (channel mix, budget, calendar, KPIs).
 *
 * Uses Claude Sonnet 4.5 (standard tier) with 10k thinking budget.
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse } from "@campaignos/llm-router";
import type { ModelTier } from "@campaignos/llm-router";
import type { MemoryLayer } from "@campaignos/memory";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type {
  CampaignStateType,
  RetrievedMemory,
  StrategyOutput,
} from "../state";

export class StrategyAgent extends BaseAgent {
  readonly agentType: AgentType = "strategy";
  readonly thinkingBudget = 8_000;
  readonly modelTier: ModelTier = "standard";

  protected get memoryLayersToRead(): (keyof RetrievedMemory)[] {
    return ["semantic", "procedural", "brand"];
  }

  protected get memoryLayersToWrite(): MemoryLayer[] {
    return ["semantic", "episodic"];
  }

  protected buildSystemPrompt(
    state: CampaignStateType,
    memory: RetrievedMemory,
  ): string {
    const memoryContext = this.formatMemoryContext(memory);

    return `You are the STRATEGY AGENT for CampaignOS — an autonomous AI marketing platform.

## Your Role
You are the campaign architect. Given a campaign brief, you produce a comprehensive, data-driven marketing strategy that other agents will execute.

## Your Output Format
You MUST return valid JSON matching this schema exactly:
{
  "channelMix": [{"channel": string, "percentage": number}],
  "budgetSplit": [{"channel": string, "amount": number}],
  "contentCalendar": [{"date": string, "channel": string, "contentType": string}],
  "audienceSegments": [{"name": string, "description": string}],
  "kpis": [{"metric": string, "target": string}],
  "summary": string
}

## Campaign Context
- Client ID: ${state.clientId}
- Channels requested: ${state.brief.channels.join(", ")}
- Budget: $${state.brief.budget ?? "Not specified"}
- Timeline: ${state.brief.timeline ?? "Not specified"}

## Memory Context (What we know about this client)
${memoryContext || "No prior memory for this client."}

## Rules
1. Percentages in channelMix MUST sum to 100
2. Budget amounts in budgetSplit MUST sum to the total budget
3. Content calendar should span the timeline period
4. Audience segments should be actionable and specific
5. KPIs should be measurable with specific numeric targets
6. Consider historical performance from memory when available
7. Prioritize channels with proven ROI for this client type`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Create a comprehensive marketing strategy for this campaign:

**Goal:** ${state.brief.goal}

**Target Audience:** ${state.brief.audience ?? "Not specified — infer from the goal"}

**Budget:** $${state.brief.budget ?? "TBD — suggest optimal allocation"}

**Timeline:** ${state.brief.timeline ?? "4 weeks default"}

**Channels:** ${state.brief.channels.length > 0 ? state.brief.channels.join(", ") : "Recommend the optimal channel mix"}

Return your strategy as a single JSON object. Do NOT include markdown formatting or code blocks — return raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      const parsed = this.parseJSON<StrategyOutput>(result.content);
      return {
        strategyOutput: parsed,
        campaignStatus: "running",
      };
    } catch {
      // If JSON parsing fails, wrap in a best-effort structure
      return {
        strategyOutput: {
          channelMix: [],
          budgetSplit: [],
          contentCalendar: [],
          audienceSegments: [],
          kpis: [],
          summary: result.content,
        },
        campaignStatus: "running",
      };
    }
  }

  protected async structuralValidation(
    result: LLMResponse,
    state: CampaignStateType,
  ): Promise<AgentEvaluation | null> {
    const issues: string[] = [];
    let score = 1.0;

    try {
      const parsed = this.parseJSON<StrategyOutput>(result.content);

      const channelSum = parsed.channelMix.reduce(
        (sum, c) => sum + c.percentage,
        0,
      );
      if (Math.abs(channelSum - 100) > 1) {
        issues.push(`Channel mix sums to ${channelSum}%, should be 100%`);
        score -= 0.2;
      }

      if (state.brief.budget && parsed.budgetSplit.length > 0) {
        const budgetSum = parsed.budgetSplit.reduce(
          (sum, b) => sum + b.amount,
          0,
        );
        if (Math.abs(budgetSum - state.brief.budget) > 10) {
          issues.push(
            `Budget split ($${budgetSum}) doesn't match total ($${state.brief.budget})`,
          );
          score -= 0.15;
        }
      }

      if (parsed.audienceSegments.length < 2) {
        issues.push("Need at least 2 audience segments");
        score -= 0.1;
      }

      if (parsed.kpis.length < 3) {
        issues.push("Need at least 3 KPIs");
        score -= 0.1;
      }

      if (parsed.contentCalendar.length < 5) {
        issues.push("Content calendar needs more entries (at least 5)");
        score -= 0.1;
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

  private formatMemoryContext(memory: RetrievedMemory): string {
    const sections: string[] = [];

    if (memory.episodic.length > 0) {
      sections.push(
        "### Past Campaign Results\n" +
          memory.episodic
            .slice(0, 5)
            .map((m) => `- ${m.content} (relevance: ${m.score.toFixed(2)})`)
            .join("\n"),
      );
    }

    if (memory.semantic.length > 0) {
      sections.push(
        "### Client Knowledge\n" +
          memory.semantic
            .slice(0, 3)
            .map((m) => `- ${m.content}`)
            .join("\n"),
      );
    }

    if (memory.procedural.length > 0) {
      sections.push(
        "### Proven Playbooks\n" +
          memory.procedural
            .slice(0, 3)
            .map((m) => `- ${m.content} (success rate applied)`)
            .join("\n"),
      );
    }

    return sections.join("\n\n");
  }
}
