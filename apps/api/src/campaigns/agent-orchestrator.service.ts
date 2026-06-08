/**
 * Agent Orchestrator — the brain that drives campaign execution.
 * Runs the LangGraph-style agent loop: queues all 10 agents,
 * handles failures/retries, emits SSE progress events, and manages
 * human-in-the-loop checkpoints.
 */

import { Injectable, Logger } from "@nestjs/common";
import { Subject, type Observable } from "rxjs";
import type { MessageEvent } from "@nestjs/common";
import { map } from "rxjs/operators";
import type { CampaignStateType, CampaignBrief } from "@campaignos/agents";
import {
  createInitialState,
  StrategyAgent,
  ResearchAgent,
  CopywriterAgent,
  CreativeDirectorAgent,
  SEOAgent,
  EmailAgent,
  PaidAdsAgent,
  AnalyticsAgent,
  QualityJudgeAgent,
  PublisherAgent,
  MemoryAgent,
  LocalizationAgent,
  ReportingAgent,
  BaseAgent,
} from "@campaignos/agents";
import type { AgentType } from "@campaignos/shared";

// ── Agent Registry (all 13 agents) ────────────────────────────────────
const agentRegistry = new Map<AgentType, BaseAgent>([
  ["strategy", new StrategyAgent()],
  ["research", new ResearchAgent()],
  ["copywriter", new CopywriterAgent()],
  ["creative_director", new CreativeDirectorAgent()],
  ["seo", new SEOAgent()],
  ["email", new EmailAgent()],
  ["paid_ads", new PaidAdsAgent()],
  ["analytics", new AnalyticsAgent()],
  ["quality_judge", new QualityJudgeAgent()],
  ["publisher", new PublisherAgent()],
  ["memory", new MemoryAgent()],
  ["localization", new LocalizationAgent()],
  ["reporting", new ReportingAgent()],
]);

// Full pipeline order — respects agent dependencies
const EXECUTION_ORDER: AgentType[] = [
  "strategy",          // 1. Strategy first — everything else depends on it
  "research",          // 2. Research in parallel awareness
  "copywriter",        // 3. Copy based on strategy + research
  "creative_director", // 4. Creative direction from strategy + copy
  "seo",               // 5. SEO from research + copy
  "email",             // 6. Email sequences from copy + strategy
  "paid_ads",          // 7. Ads from strategy + copy + research
  "analytics",         // 8. Measurement from strategy KPIs
  "localization",      // 9. Adapt campaign assets for target locale
  "quality_judge",     // 10. Quality gate — scores everything
  "publisher",         // 11. Publisher runs after human approval
  "reporting",         // 12. Generates campaign outcomes report
  "memory",            // 13. Memory consolidation node
];

// ── Progress Event ────────────────────────────────────────────────────
interface AgentProgressEvent {
  type:
    | "AGENT_STARTED"
    | "AGENT_COMPLETED"
    | "AGENT_FAILED"
    | "CAMPAIGN_STATUS"
    | "HUMAN_APPROVAL_REQUIRED";
  agentType?: AgentType;
  campaignId: string;
  message: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

@Injectable()
export class AgentOrchestratorService {
  private readonly logger = new Logger(AgentOrchestratorService.name);
  private readonly progressSubjects = new Map<
    string,
    Subject<AgentProgressEvent>
  >();
  private readonly campaignStates = new Map<string, CampaignStateType>();

  /**
   * Start campaign execution — runs all 10 agents in sequence.
   * Returns immediately; agents execute async. Subscribe to SSE for progress.
   */
  async runCampaign(
    campaignId: string,
    clientId: string,
    agencyId: string,
    brief: CampaignBrief,
  ): Promise<CampaignStateType> {
    const state = createInitialState({ campaignId, clientId, agencyId, brief });
    this.campaignStates.set(campaignId, state);

    const subject = new Subject<AgentProgressEvent>();
    this.progressSubjects.set(campaignId, subject);

    this.logger.log(
      `Campaign ${campaignId} execution started — 10 agents queued`,
    );
    this.emit(campaignId, {
      type: "CAMPAIGN_STATUS",
      campaignId,
      message: "Campaign execution started — 10 agents queued",
      timestamp: new Date().toISOString(),
    });

    // Fire the agent loop async
    void this.executeAgentLoop(campaignId, subject).catch((err) => {
      this.logger.error(`Campaign ${campaignId} fatal error: ${err}`);
    });

    return state;
  }

  /**
   * Get current campaign state.
   */
  getCampaignState(campaignId: string): CampaignStateType | undefined {
    return this.campaignStates.get(campaignId);
  }

  /**
   * SSE stream for campaign progress.
   */
  getProgressStream(campaignId: string): Observable<MessageEvent> {
    let subject = this.progressSubjects.get(campaignId);
    if (!subject) {
      subject = new Subject<AgentProgressEvent>();
      this.progressSubjects.set(campaignId, subject);
    }

    return subject.asObservable().pipe(
      map(
        (event): MessageEvent => ({
          data: JSON.stringify(event),
        }),
      ),
    );
  }

  /**
   * Handle human approval and resume execution.
   */
  async handleApproval(
    campaignId: string,
    approved: boolean,
    feedback?: string,
  ): Promise<void> {
    const state = this.campaignStates.get(campaignId);
    if (!state) return;

    state.humanApprovalResponse = {
      approved,
      feedback,
    };
    state.requiresHumanApproval = false;

    if (approved) {
      this.logger.log(
        `Campaign ${campaignId} approved — resuming remaining agents (Publisher, Reporting, Memory)`,
      );
      
      let subject = this.progressSubjects.get(campaignId);
      if (!subject) {
        subject = new Subject<AgentProgressEvent>();
        this.progressSubjects.set(campaignId, subject);
      }

      void this.executeAgentLoop(campaignId, subject).catch((err) => {
        this.logger.error(`Campaign ${campaignId} fatal error on resume: ${err}`);
      });
    } else {
      state.campaignStatus = "failed";
      this.campaignStates.set(campaignId, state);
      this.logger.log(`Campaign ${campaignId} rejected by human review`);
    }
  }

  // ── Private ─────────────────────────────────────────────────────────

  private async executeAgentLoop(
    campaignId: string,
    subject: Subject<AgentProgressEvent>,
  ): Promise<void> {
    let state = this.campaignStates.get(campaignId)!;

    for (const agentType of EXECUTION_ORDER) {
      // Skip completed agents to allow resumeability
      if (state.completedAgents.includes(agentType)) {
        continue;
      }

      const agent = agentRegistry.get(agentType);
      if (!agent) {
        this.logger.warn(`No agent implementation for: ${agentType}`);
        continue;
      }

      this.emit(campaignId, {
        type: "AGENT_STARTED",
        agentType,
        campaignId,
        message: `${agentType} agent started`,
        timestamp: new Date().toISOString(),
      });

      state.currentAgent = agentType;
      const patch = await agent.execute(state);
      state = { ...state, ...patch };
      this.campaignStates.set(campaignId, state);

      if (state.failedAgents.includes(agentType)) {
        this.emit(campaignId, {
          type: "AGENT_FAILED",
          agentType,
          campaignId,
          message: `${agentType} agent failed`,
          data: {
            errors: state.errors.filter((e) => e.agentType === agentType),
          },
          timestamp: new Date().toISOString(),
        });
        continue; // Skip failures, continue with next agent
      }

      this.emit(campaignId, {
        type: "AGENT_COMPLETED",
        agentType,
        campaignId,
        message: `${agentType} agent completed`,
        timestamp: new Date().toISOString(),
      });

      // HITL checkpoint — pause for human approval
      if (state.requiresHumanApproval) {
        this.emit(campaignId, {
          type: "HUMAN_APPROVAL_REQUIRED",
          campaignId,
          message: "Campaign assets ready for human review",
          data: { checkpoint: state.humanApprovalCheckpoint },
          timestamp: new Date().toISOString(),
        });
        break;
      }
    }

    // Mark campaign as live if all agents finished and no failure
    if (state.completedAgents.includes("memory") && state.failedAgents.length === 0) {
      state.campaignStatus = "live";
      this.campaignStates.set(campaignId, state);
    }

    subject.complete();
    this.progressSubjects.delete(campaignId);
    this.logger.log(`Campaign ${campaignId} agent loop completed`);
  }

  private emit(campaignId: string, event: AgentProgressEvent): void {
    this.progressSubjects.get(campaignId)?.next(event);
  }
}
