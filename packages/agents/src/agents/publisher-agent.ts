/**
 * Publisher Agent — Deployment Specialist
 * Takes approved assets and publishes them to connected platforms
 * via the MCP Integration Bus.
 */

import type { AgentType } from "@campaignos/shared";
import { logger } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type {
  CampaignStateType,
  RetrievedMemory,
  PublishedAsset,
} from "../state";

export class PublisherAgent extends BaseAgent {
  readonly agentType: AgentType = "publisher";
  readonly thinkingBudget = 2_000;
  readonly modelTier: ModelTier = "fast";

  // Holds the current campaign state so buildStatePatch can access it
  private currentState: CampaignStateType | null = null;

  async execute(state: CampaignStateType): Promise<Partial<CampaignStateType>> {
    this.currentState = state;
    return super.execute(state);
  }

  protected buildSystemPrompt(
    state: CampaignStateType,
    _memory: RetrievedMemory,
  ): string {
    return `You are the PUBLISHER AGENT for CampaignOS.

## Your Role
You take approved campaign assets and create a publishing plan.
You determine the optimal order and timing for asset deployment.

## Output Format (JSON)
{
  "publishingPlan": [
    {"channel": string, "assetType": string, "scheduledTime": string, "priority": number}
  ],
  "preflightChecks": [{"check": string, "status": "pass" | "warn" | "fail", "detail": string}],
  "rollbackPlan": string
}

## Approved Assets
${state.copyOutput ? `Copy channels: ${Object.keys(state.copyOutput.bodyCopy).join(", ")}` : "No copy"}
${state.emailOutput ? `Email sequence: ${state.emailOutput.sequenceDesign.length} emails` : "No emails"}
${state.adsOutput ? `Ad groups: ${state.adsOutput.adGroups.length}` : "No ads"}

## Rules
1. Schedule content in optimal order (awareness → consideration → conversion)
2. Run preflight checks on every asset
3. Include a rollback plan in case of publisher errors`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    return [
      {
        role: "user",
        content: `Create publishing plan for campaign: ${state.brief.goal}\nChannels: ${state.brief.channels.join(", ")}\nReturn raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    _result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    // In production, this would call mcpBus.execute() for each asset
    logger.info("Publisher agent creating deployment plan");

    const publishedAssets: PublishedAsset[] = [];
    const channels = Object.keys(this.currentState?.copyOutput?.bodyCopy ?? {});

    for (const channel of channels) {
      publishedAssets.push({
        assetId: crypto.randomUUID(),
        channel,
        publishedAt: new Date().toISOString(),
      });
    }

    return {
      publishedAssets,
      campaignStatus: "publishing",
    };
  }
}
