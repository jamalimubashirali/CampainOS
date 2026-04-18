/**
 * Quality Judge Agent — The Gatekeeper
 * Scores every asset before it reaches the human review gate.
 * Uses premium tier (Claude Opus 4) for highest accuracy.
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type { CampaignStateType, RetrievedMemory } from "../state";

interface QualityAssessment {
  overallScore: number;
  brandAlignment: number;
  channelFit: number;
  audienceRelevance: number;
  originality: number;
  complianceFlags: string[];
  improvements: string[];
  verdict: "pass" | "revise" | "reject";
}

export class QualityJudgeAgent extends BaseAgent {
  readonly agentType: AgentType = "quality_judge";
  readonly thinkingBudget = 15_000;
  readonly modelTier: ModelTier = "premium";

  protected buildSystemPrompt(
    _state: CampaignStateType,
    memory: RetrievedMemory,
  ): string {
    const pastScores = memory.episodic
      .filter((m) => m.content.includes("quality_score"))
      .slice(0, 5)
      .map((m) => `- ${m.content}`)
      .join("\n");

    return `You are the QUALITY JUDGE AGENT for CampaignOS.

## Your Role
You are the final quality gate before human review. Score every piece of content objectively.

## Output Format (JSON)
{
  "overallScore": number (0-1),
  "brandAlignment": number (0-1),
  "channelFit": number (0-1),
  "audienceRelevance": number (0-1),
  "originality": number (0-1),
  "complianceFlags": [string],
  "improvements": [string],
  "verdict": "pass" | "revise" | "reject"
}

## Scoring Rubric
- 0.9+: Exceptional — publish-ready
- 0.8-0.89: Strong — minor tweaks only
- 0.7-0.79: Acceptable — needs revision
- Below 0.7: Reject — requires regeneration

## What You're Judging
- Strategy coherence and channel mix logic
- Copy quality, tone, and brand voice alignment
- SEO optimization accuracy
- Email sequence flow and conversion potential
- Overall campaign cohesion across channels

## Historical Context
${pastScores || "No historical quality data"}

## Rules
1. Be STRICT — it's better to flag issues than let weak content through
2. Check for compliance issues (misleading claims, regulatory concerns)
3. Verify channel-specific best practices are followed
4. Ensure messaging consistency across all channels
5. Flag any potential brand safety concerns`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    const assets: Record<string, unknown> = {};

    if (state.strategyOutput) assets.strategy = state.strategyOutput;
    if (state.copyOutput) assets.copy = state.copyOutput;
    if (state.seoOutput) assets.seo = state.seoOutput;
    if (state.emailOutput) assets.email = state.emailOutput;
    if (state.adsOutput) assets.ads = state.adsOutput;

    return [
      {
        role: "user",
        content: `Judge the quality of these campaign assets:

${JSON.stringify(assets, null, 2)}

Campaign goal: ${state.brief.goal}
Target audience: ${state.brief.audience ?? "See strategy"}

Return raw JSON only with your assessment.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      const assessment = JSON.parse(result.content) as QualityAssessment;

      if (assessment.verdict === "pass" || assessment.verdict === "revise") {
        return {
          requiresHumanApproval: true,
          humanApprovalCheckpoint: "pre_publish",
          campaignStatus: "review",
        };
      }

      return { campaignStatus: "running" };
    } catch {
      return {
        requiresHumanApproval: true,
        humanApprovalCheckpoint: "pre_publish",
        campaignStatus: "review",
      };
    }
  }
}
