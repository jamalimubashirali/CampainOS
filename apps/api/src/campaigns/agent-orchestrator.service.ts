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
import { SupabaseService } from "../supabase/supabase.service";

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

  constructor(private readonly supabase: SupabaseService) {}

  private get db() {
    const client = this.supabase.client;
    if (!client) {
      throw new Error("Supabase database client is not initialized");
    }
    return client;
  }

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
    let state = await this.getCampaignState(campaignId);
    if (!state) {
      state = createInitialState({ campaignId, clientId, agencyId, brief });
    }
    
    state.campaignStatus = "running";
    this.campaignStates.set(campaignId, state);

    this.logger.log(
      `Campaign ${campaignId} execution started — 13 agents queued`,
    );

    // Save initial running status to DB
    await (this.db as any)
      .from("campaigns")
      .update({
        status: "running",
        strategy_snapshot: state,
      })
      .eq("id", campaignId);

    const subject = new Subject<AgentProgressEvent>();
    this.progressSubjects.set(campaignId, subject);

    this.emit(campaignId, {
      type: "CAMPAIGN_STATUS",
      campaignId,
      message: "Campaign execution started — 13 agents queued",
      timestamp: new Date().toISOString(),
    });

    // Fire the agent loop async
    void this.executeAgentLoop(campaignId, subject).catch((err) => {
      this.logger.error(`Campaign ${campaignId} fatal error: ${err}`);
    });

    return state;
  }

  /**
   * Get current campaign state. Loads from database strategy_snapshot if needed.
   */
  async getCampaignState(campaignId: string): Promise<CampaignStateType | undefined> {
    let state = this.campaignStates.get(campaignId);
    if (state) return state;

    try {
      const { data, error } = await (this.db as any)
        .from("campaigns")
        .select("strategy_snapshot")
        .eq("id", campaignId)
        .single();
      
      if (!error && data?.strategy_snapshot) {
        state = data.strategy_snapshot as CampaignStateType;
        this.campaignStates.set(campaignId, state);
        return state;
      }
    } catch (err) {
      this.logger.error(`Failed to load campaign state from DB: ${err}`);
    }

    return undefined;
  }

  /**
   * Get in-memory state or fallback to null (for synchronous HTTP checks).
   */
  getCampaignStateSync(campaignId: string): CampaignStateType | undefined {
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
    const state = await this.getCampaignState(campaignId);
    if (!state) return;

    state.humanApprovalResponse = {
      approved,
      feedback,
    };
    state.requiresHumanApproval = false;

    // Save checkpoint status to DB
    await (this.db as any)
      .from("campaigns")
      .update({
        status: approved ? "publishing" : "failed",
        strategy_snapshot: state,
      })
      .eq("id", campaignId);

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
    let state = (await this.getCampaignState(campaignId))!;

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
      const startTime = Date.now();

      // Log task start to database
      let taskId: string | undefined;
      try {
        const { data: taskRow, error: taskErr } = await (this.db as any)
          .from("campaign_tasks")
          .insert({
            campaign_id: campaignId,
            agent_type: agentType,
            status: "running",
            input: { brief: state.brief },
            retry_count: state.retryCount[agentType] ?? 0,
            model_used: agent.modelTier,
          })
          .select("id")
          .single();
        
        if (!taskErr && taskRow) {
          taskId = taskRow.id;
        }
      } catch (err) {
        this.logger.error(`Failed to insert task start log for ${agentType}: ${err}`);
      }

      const patch = await agent.execute(state);
      state = { ...state, ...patch };
      this.campaignStates.set(campaignId, state);

      if (state.failedAgents.includes(agentType)) {
        // Log task failure to database
        if (taskId) {
          await (this.db as any)
            .from("campaign_tasks")
            .update({
              status: "failed",
              error_message: state.errors.filter((e) => e.agentType === agentType).map((e) => e.message).join("; "),
              latency_ms: Date.now() - startTime,
              completed_at: new Date().toISOString(),
            })
            .eq("id", taskId);
        }

        // Save strategy snapshot updates to campaigns table
        await (this.db as any)
          .from("campaigns")
          .update({
            status: "failed",
            strategy_snapshot: state,
            total_tokens_used: state.totalTokensUsed,
          })
          .eq("id", campaignId);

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

      // Log task completion to database
      if (taskId) {
        let confidenceScore = 0.85;
        if (agentType === "copywriter" && state.copyOutput) {
          confidenceScore = state.copyOutput.brandAlignmentScore;
        } else if (agentType === "localization" && state.localizationOutput) {
          confidenceScore = state.localizationOutput.brandConsistencyScore;
        }

        await (this.db as any)
          .from("campaign_tasks")
          .update({
            status: "completed",
            output: patch,
            confidence_score: confidenceScore,
            latency_ms: Date.now() - startTime,
            completed_at: new Date().toISOString(),
          })
          .eq("id", taskId);
      }

      // Map and insert assets
      try {
        if (agentType === "copywriter" && patch.copyOutput) {
          const copy = patch.copyOutput;
          if (copy.headlines?.length > 0) {
            await (this.db as any).from("assets").insert({
              client_id: state.clientId,
              campaign_id: campaignId,
              type: "copy",
              content_text: copy.headlines.join("\n"),
              metadata: { category: "headlines", ctaVariants: copy.ctaVariants },
            });
          }
          for (const [channel, text] of Object.entries(copy.bodyCopy || {})) {
            await (this.db as any).from("assets").insert({
              client_id: state.clientId,
              campaign_id: campaignId,
              type: "copy",
              content_text: text as string,
              metadata: { channel, category: "body" },
            });
          }
        } else if (agentType === "creative_director" && patch.creativeOutput) {
          const creative = patch.creativeOutput;
          for (const prompt of creative.imagePrompts || []) {
            await (this.db as any).from("assets").insert({
              client_id: state.clientId,
              campaign_id: campaignId,
              type: "image",
              content_text: prompt.description,
              metadata: { channel: prompt.channel, category: "image_prompt" },
            });
          }
          for (const brief of creative.creativeBriefs || []) {
            await (this.db as any).from("assets").insert({
              client_id: state.clientId,
              campaign_id: campaignId,
              type: "ad_creative",
              content_text: brief,
              metadata: { category: "creative_brief" },
            });
          }
        } else if (agentType === "email" && patch.emailOutput) {
          const email = patch.emailOutput;
          for (const seq of email.sequenceDesign || []) {
            await (this.db as any).from("assets").insert({
              client_id: state.clientId,
              campaign_id: campaignId,
              type: "email",
              content_text: `Day ${seq.day}: ${seq.subject} - ${seq.purpose}`,
              metadata: { day: seq.day, subject: seq.subject, purpose: seq.purpose },
            });
          }
        } else if (agentType === "paid_ads" && patch.adsOutput) {
          const ads = patch.adsOutput;
          for (const group of ads.adGroups || []) {
            await (this.db as any).from("assets").insert({
              client_id: state.clientId,
              campaign_id: campaignId,
              type: "ad_creative",
              content_text: `Ad Group: ${group.name}\nKeywords: ${group.keywords.join(", ")}\nAds:\n${group.ads.join("\n")}`,
              metadata: { groupName: group.name, bidStrategy: ads.bidStrategy },
            });
          }
        } else if (agentType === "reporting" && patch.reportingOutput) {
          const report = patch.reportingOutput;
          await (this.db as any).from("assets").insert({
            client_id: state.clientId,
            campaign_id: campaignId,
            type: "report",
            content_text: report.executiveSummary,
            metadata: {
              metrics: report.metrics,
              insights: report.insights,
              recommendations: report.recommendations,
            },
          });
        }
      } catch (assetErr) {
        this.logger.error(`Failed to save asset for agent ${agentType}: ${assetErr}`);
      }

      // Save strategy snapshot updates to campaigns table
      await (this.db as any)
        .from("campaigns")
        .update({
          status: state.requiresHumanApproval ? "review" : (state.campaignStatus as any),
          strategy_snapshot: state,
          total_tokens_used: state.totalTokensUsed,
          completed_at: ["completed", "live", "failed"].includes(state.campaignStatus) ? new Date().toISOString() : null,
        })
        .eq("id", campaignId);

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

      await (this.db as any)
        .from("campaigns")
        .update({
          status: "live",
          strategy_snapshot: state,
          completed_at: new Date().toISOString(),
        })
        .eq("id", campaignId);
    }

    subject.complete();
    this.progressSubjects.delete(campaignId);
    this.logger.log(`Campaign ${campaignId} agent loop completed`);
  }

  private emit(campaignId: string, event: AgentProgressEvent): void {
    this.progressSubjects.get(campaignId)?.next(event);
  }
}
