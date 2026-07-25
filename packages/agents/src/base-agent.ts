/**
 * @campaignos/agents — Base Agent
 * Abstract class implementing the Observe → Think → Plan → Act → Reflect → Emit loop.
 * Every agent extends this and provides its own system prompt and tool set.
 *
 * Self-evaluation uses a secondary LLM call to score output on:
 *   - Task completion
 *   - Brand alignment
 *   - Consistency with prior campaign outputs
 */

import type { AgentType } from "@campaignos/shared";
import {
  logger,
  TransientError,
  BusinessLogicError,
  DataError,
  CriticalError,
} from "@campaignos/shared";
import {
  routeLLMCall,
  type ModelTier,
  type LLMResponse,
} from "@campaignos/llm-router";
import {
  memoryOrchestrator,
  type MemoryEntry,
  type MemoryLayer,
} from "@campaignos/memory";
import type {
  CampaignStateType,
  RetrievedMemory,
  ConsultationRequest,
  AgentEscalation,
} from "./state";

// ── Types ─────────────────────────────────────────────────────────────
export interface AgentEvaluation {
  score: number; // 0–1
  passed: boolean;
  taskCompletion: number;
  brandAlignment: number;
  consistency: number;
  issues: string[];
}

export interface AgentEmitResult {
  statePatch: Partial<CampaignStateType>;
  consultation?: ConsultationRequest;
  escalation?: AgentEscalation;
}

// ── Base Agent ────────────────────────────────────────────────────────
export abstract class BaseAgent {
  abstract readonly agentType: AgentType;
  abstract readonly thinkingBudget: number;
  abstract readonly modelTier: ModelTier;

  /**
   * Memory layers this agent reads before execution.
   * Override in subclass to restrict per the spec table.
   */
  protected get memoryLayersToRead(): (keyof RetrievedMemory)[] {
    return ["episodic", "semantic", "procedural", "brand"];
  }

  /**
   * Memory layers this agent writes to after execution.
   * Default: episodic. Override in subclass for agents that write
   * to semantic, resource, etc.
   */
  protected get memoryLayersToWrite(): MemoryLayer[] {
    return ["episodic"];
  }

  protected getEffectiveModelTier(state: CampaignStateType): ModelTier {
    if (state.totalTokensUsed > state.tokenBudget * 0.8) {
      if (this.modelTier === "premium") return "standard";
      if (this.modelTier === "standard") return "fast";
      if (this.modelTier === "fast") return "degraded";
    }
    return this.modelTier;
  }

  /**
   * Main execution loop: Observe → Think → Plan → Act → Reflect → Emit
   */
  async execute(state: CampaignStateType): Promise<Partial<CampaignStateType>> {
    const startTime = Date.now();

    logger.info(
      {
        agent: this.agentType,
        campaignId: state.campaignId,
        thinkingBudget: this.thinkingBudget,
      },
      "Agent execution started [Observe → Think → Plan → Act → Reflect → Emit]",
    );

    try {
      // ── OBSERVE — retrieve relevant memory layers ──
      const memory = await this.retrieveMemory(state);

      // ── THINK + PLAN + ACT — LLM call with extended thinking ──
      const effectiveTier = this.getEffectiveModelTier(state);

      const result = await routeLLMCall({
        tier: effectiveTier,
        system: this.buildSystemPrompt(state, memory),
        messages: this.buildMessages(state),
        thinkingBudget: this.thinkingBudget,
      });

      // ── REFLECT — LLM-based self-evaluation ──
      const evaluation = await this.selfEvaluate(result, state);

      // Quality gate: if score < 0.70 and retries < 2, re-run with feedback
      const retries = state.retryCount[this.agentType] ?? 0;
      if (evaluation.score < 0.7 && retries < 2) {
        logger.warn(
          {
            agent: this.agentType,
            score: evaluation.score,
            retries,
            issues: evaluation.issues,
          },
          "Below quality threshold — retrying with evaluation feedback",
        );
        return this.executeWithFeedback(state, evaluation);
      }

      // Check for escalation (confidence < 0.65)
      if (evaluation.score < 0.65) {
        logger.warn(
          { agent: this.agentType, score: evaluation.score },
          "Escalating to human — confidence below 0.65",
        );

        const escalation: AgentEscalation = {
          agent: this.agentType,
          reason: `Agent confidence ${evaluation.score.toFixed(2)} is below the 0.65 escalation threshold. Issues: ${evaluation.issues.join("; ")}`,
          confidence: evaluation.score,
          status: "pending",
        };

        return {
          escalations: [...state.escalations, escalation],
          requiresHumanApproval: true,
          humanApprovalCheckpoint: this.agentType,
        };
      }

      // ── EMIT — write to memory, return state patch ──
      void this.writeToMemory(state, result, evaluation);

      const latencyMs = Date.now() - startTime;
      logger.info(
        {
          agent: this.agentType,
          campaignId: state.campaignId,
          score: evaluation.score,
          taskCompletion: evaluation.taskCompletion,
          brandAlignment: evaluation.brandAlignment,
          consistency: evaluation.consistency,
          tokensUsed: result.tokensUsed,
          latencyMs,
        },
        "Agent execution completed",
      );

      return {
        ...this.buildStatePatch(result, evaluation),
        completedAgents: [...state.completedAgents, this.agentType],
        totalTokensUsed: state.totalTokensUsed + result.tokensUsed,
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

      // ── Context Length: Clear episodic, retry will use compressed memory ──
      if (error instanceof Error && error.name === "ContextLengthError") {
        logger.warn(
          "Context length exceeded. Clearing episodic memory for retry.",
        );
        state.retrievedMemory.episodic = [];
      }

      // ── AllProvidersDown: 5-minute recovery queue ──
      if (error instanceof Error && error.name === "AllProvidersDownError") {
        logger.fatal("All LLM providers down. Queuing for 5-min recovery.");
        return {
          failedAgents: [...state.failedAgents, this.agentType],
          errors: [
            ...state.errors,
            {
              agentType: this.agentType,
              message: `[5-MIN RECOVERY DELAY] ${error.message}`,
              timestamp: new Date().toISOString(),
              retryable: true,
            },
          ],
        };
      }

      // ── TransientError: Exponential backoff retry (max 3, base 2s, jitter ±20%) ──
      if (error instanceof TransientError) {
        const retries = state.retryCount[this.agentType] ?? 0;
        if (retries < 3) {
          const baseMs = Math.min(2000 * Math.pow(2, retries), 32_000);
          const jitter = baseMs * 0.2 * (Math.random() * 2 - 1);
          const delayMs = Math.round(baseMs + jitter);
          logger.warn(
            { agent: this.agentType, retries, delayMs },
            "TransientError — retrying with exponential backoff",
          );
          await new Promise((res) => setTimeout(res, delayMs));
          return this.execute({
            ...state,
            retryCount: { ...state.retryCount, [this.agentType]: retries + 1 },
          });
        }
        // Exhausted retries — push to DLQ marker
        return {
          failedAgents: [...state.failedAgents, this.agentType],
          campaignStatus: "failed",
          errors: [
            ...state.errors,
            {
              agentType: this.agentType,
              message: `[DLQ] TransientError exhausted retries: ${error.message}`,
              timestamp: new Date().toISOString(),
              retryable: false,
            },
          ],
        };
      }

      // ── BusinessLogicError: Pause campaign and notify user ──
      if (error instanceof BusinessLogicError) {
        logger.error(
          { agent: this.agentType, userMessage: error.userMessage },
          "BusinessLogicError — pausing campaign, requires human review",
        );
        return {
          campaignStatus: "paused",
          requiresHumanApproval: true,
          humanApprovalCheckpoint: this.agentType,
          errors: [
            ...state.errors,
            {
              agentType: this.agentType,
              message: error.userMessage ?? error.message,
              timestamp: new Date().toISOString(),
              retryable: false,
            },
          ],
        };
      }

      // ── DataError: Log fully, skip this agent, continue workflow ──
      if (error instanceof DataError) {
        logger.error(
          { agent: this.agentType, rawPayload: error.rawPayload },
          "DataError — logging and skipping",
        );
        return {
          // Mark as completed to allow downstream to continue
          completedAgents: [...state.completedAgents, this.agentType],
          errors: [
            ...state.errors,
            {
              agentType: this.agentType,
              message: `[SKIPPED/DataError] ${error.message}`,
              timestamp: new Date().toISOString(),
              retryable: false,
            },
          ],
        };
      }

      // ── CriticalError: Halt campaign immediately ──
      if (error instanceof CriticalError) {
        logger.fatal(
          { agent: this.agentType, recoveryHint: error.recoveryHint },
          "CriticalError — halting campaign",
        );
        return {
          campaignStatus: "failed",
          failedAgents: [...state.failedAgents, this.agentType],
          errors: [
            ...state.errors,
            {
              agentType: this.agentType,
              message: `[HALT] ${error.message}. Recovery hint: ${error.recoveryHint ?? "Manual review required"}`,
              timestamp: new Date().toISOString(),
              retryable: false,
            },
          ],
        };
      }

      // ── Unknown Error: Generic fallback ──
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
      "## Self-Evaluation Feedback (MUST ADDRESS)",
      `Overall Score: ${evaluation.score.toFixed(2)} / 1.00`,
      `Task Completion: ${evaluation.taskCompletion.toFixed(2)}`,
      `Brand Alignment: ${evaluation.brandAlignment.toFixed(2)}`,
      `Consistency: ${evaluation.consistency.toFixed(2)}`,
      "",
      "Issues to fix:",
      ...evaluation.issues.map((i) => `- ${i}`),
      "",
      "Please revise your output to address ALL issues above.",
    ].join("\n");

    const effectiveTier = this.getEffectiveModelTier(state);

    const result = await routeLLMCall({
      tier: effectiveTier,
      system: this.buildSystemPrompt(state, state.retrievedMemory),
      messages: [
        ...this.buildMessages(state),
        { role: "user", content: feedbackPrompt },
      ],
      thinkingBudget: this.thinkingBudget,
    });

    const retryEval = await this.selfEvaluate(result, state);
    void this.writeToMemory(state, result, retryEval);

    return {
      ...this.buildStatePatch(result, retryEval),
      completedAgents: [...state.completedAgents, this.agentType],
      totalTokensUsed: state.totalTokensUsed + result.tokensUsed,
      retryCount: {
        ...state.retryCount,
        [this.agentType]: (state.retryCount[this.agentType] ?? 0) + 1,
      },
    };
  }

  /**
   * Emit a consultation request to another agent through state.
   * The orchestrator will suspend this agent, run the target, and resume.
   */
  protected emitConsultation(
    state: CampaignStateType,
    targetAgent: AgentType,
    query: string,
  ): Partial<CampaignStateType> {
    const consultation: ConsultationRequest = {
      from: this.agentType,
      to: targetAgent,
      query,
      status: "pending",
    };

    return {
      consultationRequests: [...state.consultationRequests, consultation],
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

  protected parseJSON<T>(content: string): T {
    try {
      return JSON.parse(content) as T;
    } catch (err) {
      const match = content.match(/\{[\s\S]*\}/);
      if (match) {
        return JSON.parse(match[0]) as T;
      }
      throw err;
    }
  }

  /** Extract a state patch from the LLM response. */
  protected abstract buildStatePatch(
    result: LLMResponse,
    evaluation: AgentEvaluation,
  ): Partial<CampaignStateType>;

  // ── Default implementations (overridable) ──────────────────────────

  /** Retrieve memory from orchestrator based on agent's read layers. */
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

  /**
   * LLM-based self-evaluation.
   * Scores output on three axes: task completion, brand alignment, consistency.
   * Override in subclass for agent-specific structural validation
   * (e.g. StrategyAgent checks JSON schema conformance).
   */
  protected async selfEvaluate(
    result: LLMResponse,
    state: CampaignStateType,
  ): Promise<AgentEvaluation> {
    // First: do any structural validation the subclass provides
    const structuralEval = await this.structuralValidation(result, state);
    if (structuralEval && !structuralEval.passed) {
      return structuralEval;
    }

    // Then: LLM-based quality evaluation
    try {
      const evalResult = await routeLLMCall({
        tier: "fast",
        system: `You are a quality evaluator for an AI marketing agent's output.
Score the output on three dimensions (0.0 to 1.0 each):

1. **task_completion** — Does the output fully address all requirements in the task?
2. **brand_alignment** — Is the output consistent with brand guidelines and tone?
3. **consistency** — Does the output avoid contradicting other campaign content?

Return ONLY a JSON object:
{"task_completion": 0.0, "brand_alignment": 0.0, "consistency": 0.0, "issues": ["issue1"]}`,
        messages: [
          {
            role: "user",
            content: `Agent: ${this.agentType}
Task Goal: ${state.brief.goal}
Agent Output (first 2000 chars):
${result.content.slice(0, 2000)}

Evaluate this output.`,
          },
        ],
        thinkingBudget: 0,
        maxTokens: 300,
      });

      const match = evalResult.content.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]) as {
          task_completion: number;
          brand_alignment: number;
          consistency: number;
          issues: string[];
        };

        const avgScore =
          (parsed.task_completion +
            parsed.brand_alignment +
            parsed.consistency) /
          3;

        // Merge structural issues if available
        const allIssues = [...(structuralEval?.issues ?? []), ...parsed.issues];

        return {
          score: structuralEval
            ? Math.min(structuralEval.score, avgScore)
            : avgScore,
          passed: avgScore >= 0.7,
          taskCompletion: parsed.task_completion,
          brandAlignment: parsed.brand_alignment,
          consistency: parsed.consistency,
          issues: allIssues,
        };
      }
    } catch (error) {
      logger.warn(
        { error: error instanceof Error ? error.message : error },
        "LLM self-evaluation failed — using structural evaluation only",
      );
    }

    // Fallback if LLM eval fails
    if (structuralEval) return structuralEval;

    const hasContent = result.content.length > 50;
    return {
      score: hasContent ? 0.75 : 0.3,
      passed: hasContent,
      taskCompletion: hasContent ? 0.75 : 0.3,
      brandAlignment: 0.75,
      consistency: 0.75,
      issues: hasContent ? [] : ["Response too short or empty"],
    };
  }

  /**
   * Optional structural validation hook for subclasses.
   * Override this for agent-specific checks (JSON schema, numeric constraints, etc)
   * Return null to skip structural validation.
   */
  protected async structuralValidation(
    _result: LLMResponse,
    _state: CampaignStateType,
  ): Promise<AgentEvaluation | null> {
    return null;
  }

  /** Write execution results to memory (async, non-blocking). */
  protected async writeToMemory(
    state: CampaignStateType,
    result: LLMResponse,
    evaluation: AgentEvaluation,
  ): Promise<void> {
    try {
      for (const layer of this.memoryLayersToWrite) {
        await memoryOrchestrator.write({
          clientId: state.clientId,
          campaignId: state.campaignId,
          layer,
          content: result.content,
          metadata: {
            agent: this.agentType,
            score: evaluation.score,
            taskCompletion: evaluation.taskCompletion,
            brandAlignment: evaluation.brandAlignment,
            consistency: evaluation.consistency,
            issues: evaluation.issues,
            passed: evaluation.passed,
          },
        });
      }
    } catch (error) {
      logger.error(
        {
          error: error instanceof Error ? error.message : String(error),
          agent: this.agentType,
        },
        "Failed to write memory asynchronously",
      );
    }
  }
}
