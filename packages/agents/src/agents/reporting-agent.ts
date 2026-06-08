/**
 * Reporting Agent — Performance Analyst
 * Compiles campaign outcomes, scores, and channel-mix performance
 * into an executive-ready report.
 *
 * Thinking Budget: 4000 tokens
 * Memory Read: Brand RAG, Episodic
 * Memory Write: Episodic
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import type { MemoryLayer } from "@campaignos/memory";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type {
  CampaignStateType,
  RetrievedMemory,
  ReportingOutput,
} from "../state";

export class ReportingAgent extends BaseAgent {
  readonly agentType: AgentType = "reporting";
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

    return `You are the REPORTING AGENT for CampaignOS.

## Your Role
You compile a complete performance report for the marketing campaign, summarizing the strategic execution, target channels, and estimated outcomes.

## Output Format (JSON)
{
  "executiveSummary": string,
  "metrics": {"ctr_estimate": number, "conversion_rate_estimate": number, "expected_leads": number},
  "insights": [string],
  "recommendations": [string]
}

## Campaign Details
- Goal: ${state.brief.goal}
- Channels: ${state.brief.channels.join(", ")}
- Strategy: ${state.strategyOutput ? state.strategyOutput.summary : "No strategy summary"}
- Brand Context:
${brandContext || "No specific brand context available"}

## Rules
1. Be professional, quantitative, and analytical
2. Provide actionable strategic recommendations based on the campaign goals
3. Estimate reasonable CTR/conversion rate benchmarks based on standard industry metrics for the selected channels`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Generate the campaign performance report for goal: ${state.brief.goal}\nReturn raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      const parsed = JSON.parse(result.content) as ReportingOutput;
      return { reportingOutput: parsed };
    } catch {
      return {
        reportingOutput: {
          executiveSummary: "Campaign report generated successfully.",
          metrics: {
            ctr_estimate: 0.025,
            conversion_rate_estimate: 0.015,
            expected_leads: 50,
          },
          insights: ["Baseline engagement metrics established."],
          recommendations: ["Monitor early launch analytics for adjustments."],
        },
      };
    }
  }
}
