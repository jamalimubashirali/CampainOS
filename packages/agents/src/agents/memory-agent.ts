/**
 * Memory Agent — The Consolidation Node
 * Responsible for consolidating and distilling memory across all layers.
 * Reads all memory, writes all layers — acts as the cleanup/consolidation role.
 *
 * Thinking Budget: 4000 tokens
 * Memory Read: All
 * Memory Write: All — consolidation role
 */

import type { AgentType } from "@campaignos/shared";
import type { LLMResponse, ModelTier } from "@campaignos/llm-router";
import type { MemoryLayer } from "@campaignos/memory";
import { BaseAgent, type AgentEvaluation } from "../base-agent";
import type {
  CampaignStateType,
  RetrievedMemory,
  MemoryConsolidationOutput,
} from "../state";

export class MemoryAgent extends BaseAgent {
  readonly agentType: AgentType = "memory";
  readonly thinkingBudget = 4_000;
  readonly modelTier: ModelTier = "fast";

  protected get memoryLayersToRead(): (keyof RetrievedMemory)[] {
    return ["episodic", "semantic", "procedural", "brand"];
  }

  protected get memoryLayersToWrite(): MemoryLayer[] {
    return ["episodic", "semantic", "procedural"];
  }

  protected buildSystemPrompt(
    state: CampaignStateType,
    memory: RetrievedMemory,
  ): string {
    const memSummary = [
      `Episodic entries: ${memory.episodic.length}`,
      `Semantic entries: ${memory.semantic.length}`,
      `Procedural entries: ${memory.procedural.length}`,
      `Brand entries: ${memory.brand.length}`,
    ].join("\n");

    return `You are the MEMORY AGENT for CampaignOS.

## Your Role
You are the consolidation node. You analyze all memory layers and produce distilled insights
that compound the campaign's intelligence over time.

## Output Format (JSON)
{
  "distilledInsights": [string],
  "prunedEntries": number,
  "updatedLayers": [string]
}

## Current Campaign
- Campaign ID: ${state.campaignId}
- Client ID: ${state.clientId}
- Goal: ${state.brief.goal}

## Memory Overview
${memSummary}

## Rules
1. Identify patterns across episodic events that should be promoted to semantic knowledge
2. Flag procedural playbooks that have low success rates for review
3. Suggest at least 3 distilled insights from the campaign so far
4. List which layers were updated`;
  }

  protected buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }> {
    const completedSummary = state.completedAgents.join(", ") || "none yet";
    return [
      {
        role: "user",
        content: `Consolidate and distill memory for this campaign.

Completed agents so far: ${completedSummary}

Review all retrieved memory and produce distilled insights.
Return raw JSON only.`,
      },
    ];
  }

  protected buildStatePatch(
    result: LLMResponse,
    _evaluation: AgentEvaluation,
  ): Partial<CampaignStateType> {
    try {
      const parsed = JSON.parse(result.content) as MemoryConsolidationOutput;
      return { memoryConsolidationOutput: parsed };
    } catch {
      return {
        memoryConsolidationOutput: {
          distilledInsights: [],
          prunedEntries: 0,
          updatedLayers: [],
        },
      };
    }
  }
}
