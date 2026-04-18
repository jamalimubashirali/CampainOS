/**
 * @campaignos/agents — Base Agent
 * Abstract class implementing the Observe → Think → Plan → Act → Reflect → Emit loop.
 * Every agent extends this and provides its own system prompt and tool set.
 */

import type { AgentType } from "@campaignos/shared";
import { logger } from "@campaignos/shared";
import {
  routeLLMCall,
  type ModelTier,
  type LLMResponse,
} from "@campaignos/llm-router";
import { memoryOrchestrator, type MemoryEntry } from "@campaignos/memory";
import type { CampaignStateType, RetrievedMemory } from "./state";

export interface AgentEvaluation {
  score: number; // 0–1
  passed: boolean;
  issues: string[];
}

export abstract class BaseAgent {
  abstract readonly agentType: AgentType;
  abstract readonly thinkingBudget: number;
  abstract readonly modelTier: ModelTier;

  /**
   * Memory layers this agent reads before execution.
   * Override in subclass to customize.
   */
  protected get memoryLayersToRead(): (keyof RetrievedMemory)[] {
    return ["episodic", "semantic", "procedural", "brand"];
  }

  /**
   * Main execution loop: Observe → Think → Plan → Act → Reflect → Emit
   */
  async execute(state: CampaignStateType): Promise<Partial<CampaignStateType>> {
    const startTime = Date.now();

    logger.info(
      { agent: this.agentType, campaignId: state.campaignId },
      "Agent execution started",
    );

    try {
      // 1. OBSERVE — retrieve relevant memory
      const memory = await this.retrieveMemory(state);

      // 2. THINK + PLAN + ACT — LLM call
      const result = await routeLLMCall({
        tier: this.modelTier,
        system: this.buildSystemPrompt(state, memory),
        messages: this.buildMessages(state),
        thinkingBudget: this.thinkingBudget,
      });

      // 3. REFLECT — self-evaluate output
      const evaluation = await this.selfEvaluate(result, state);

      // If quality below threshold and retries available, re-run with feedback
      const retries = state.retryCount[this.agentType] ?? 0;
      if (evaluation.score < 0.7 && retries < 2) {
        logger.warn(
          {
            agent: this.agentType,
            score: evaluation.score,
            retries,
            issues: evaluation.issues,
          },
          "Below quality threshold, retrying with feedback",
        );
        return this.executeWithFeedback(state, evaluation);
      }

      // 4. EMIT — write to memory async, return state patch
      void this.writeToMemory(state, result, evaluation);

      const latencyMs = Date.now() - startTime;
      logger.info(
        {
          agent: this.agentType,
          campaignId: state.campaignId,
          score: evaluation.score,
          tokensUsed: result.tokensUsed,
          latencyMs,
        },
        "Agent execution completed",
      );

      return {
        ...this.buildStatePatch(result, evaluation),
        completedAgents: [...state.completedAgents, this.agentType],
      };
    } catch (error) {
      const latencyMs = Date.now() - startTime;
      logger.error(
        {
          agent: this.agentType,
          campaignId: state.campaignId,
          error,
          latencyMs,
        },
        "Agent execution failed",
      );

      return {
        failedAgents: [...state.failedAgents, this.agentType],
        errors: [
          ...state.errors,
          {
            agentType: this.agentType,
            message: error instanceof Error ? error.message : String(error),
            timestamp: new Date().toISOString(),
            retryable: true,
          },
        ],
      };
    }
  }

  /**
   * Retry with evaluation feedback injected into the prompt.
   */
  private async executeWithFeedback(
    state: CampaignStateType,
    evaluation: AgentEvaluation,
  ): Promise<Partial<CampaignStateType>> {
    const feedbackPrompt = [
      "Your previous output scored below the quality threshold.",
      `Score: ${evaluation.score}`,
      `Issues: ${evaluation.issues.join("; ")}`,
      "Please address these issues and improve your output.",
    ].join("\n");

    const result = await routeLLMCall({
      tier: this.modelTier,
      system: this.buildSystemPrompt(state, state.retrievedMemory),
      messages: [
        ...this.buildMessages(state),
        { role: "user", content: feedbackPrompt },
      ],
      thinkingBudget: this.thinkingBudget,
    });

    return {
      ...this.buildStatePatch(result, evaluation),
      completedAgents: [...state.completedAgents, this.agentType],
      retryCount: {
        ...state.retryCount,
        [this.agentType]: (state.retryCount[this.agentType] ?? 0) + 1,
      },
    };
  }

  // ── Abstract methods for subclasses ────────────────────────────────

  /** Build the system prompt with memory context. */
  protected abstract buildSystemPrompt(
    state: CampaignStateType,
    memory: RetrievedMemory,
  ): string;

  /** Build the message array for the LLM call. */
  protected abstract buildMessages(
    state: CampaignStateType,
  ): Array<{ role: string; content: string }>;

  /** Extract a state patch from the LLM response. */
  protected abstract buildStatePatch(
    result: LLMResponse,
    evaluation: AgentEvaluation,
  ): Partial<CampaignStateType>;

  // ── Default implementations (overridable) ──────────────────────────

  /** Retrieve memory from orchestrator. */
  protected async retrieveMemory(
    state: CampaignStateType,
  ): Promise<RetrievedMemory> {
    const memoryResult = await memoryOrchestrator.retrieve({
      clientId: state.clientId,
      query: state.brief.goal,
      layers: this.memoryLayersToRead,
      topK: 5,
    });

    return {
      episodic: memoryResult.episodic.map((m: MemoryEntry) => ({
        content: m.content,
        score: m.score,
      })),
      semantic: memoryResult.semantic.map((m: MemoryEntry) => ({
        content: m.content,
        score: m.score,
      })),
      procedural: memoryResult.procedural.map((m: MemoryEntry) => ({
        content: m.content,
        score: m.score,
      })),
      brand: memoryResult.brand.map((m: MemoryEntry) => ({
        content: m.content,
        score: m.score,
      })),
    };
  }

  /** Self-evaluate output quality. Override for agent-specific evaluation. */
  protected async selfEvaluate(
    result: LLMResponse,
    _state: CampaignStateType,
  ): Promise<AgentEvaluation> {
    // Default: pass if response has content
    const hasContent = result.content.length > 50;
    return {
      score: hasContent ? 0.8 : 0.3,
      passed: hasContent,
      issues: hasContent ? [] : ["Response too short or empty"],
    };
  }

  /** Write execution results to memory (async, non-blocking). */
  protected async writeToMemory(
    state: CampaignStateType,
    result: LLMResponse,
    evaluation: AgentEvaluation,
  ): Promise<void> {
    try {
      await memoryOrchestrator.write({
        clientId: state.clientId,
        campaignId: state.campaignId,
        layer: "episodic",
        content: result.content,
        metadata: {
          agent: this.agentType,
          score: evaluation.score,
          issues: evaluation.issues,
          passed: evaluation.passed,
        },
      });
    } catch (error) {
      logger.error(
        {
          error: error instanceof Error ? error.message : String(error),
          agent: this.agentType,
        },
        "Failed to write episodic memory asynchronously",
      );
    }
  }
}
