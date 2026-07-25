/**
 * CampaignOS E2E Test Script — Agent Pipeline Smoke Test
 * ══════════════════════════════════════════════════════
 * Directly invokes agents against OpenRouter's free tier
 * to validate the LLM routing + agent execution pipeline.
 *
 * Runs: Strategy → Research → Copywriter (3 of 13 agents)
 * Skips: Supabase DB writes, NestJS auth, SSE streaming
 *
 * Usage: cd apps/api && npx tsx test-campaign-run.ts
 */

// Use dotenv manually since we're outside NestJS
import * as dotenv from "dotenv";
import * as path from "path";

// Load .env from monorepo root
dotenv.config({ path: path.resolve(__dirname, "..", "..", ".env") });

// ── Verify critical env vars ─────────────────────────────────────────────
const requiredVars = [
  "OPENROUTER_API_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
];

const missing = requiredVars.filter((v) => !process.env[v]);
if (missing.length > 0) {
  console.error(`\n❌ Missing required env vars: ${missing.join(", ")}`);
  console.error("   Copy .env.example to .env and fill in the values.\n");
  process.exit(1);
}

console.log("\n" + "═".repeat(60));
console.log("🚀 CampaignOS — Agent Pipeline Smoke Test");
console.log("═".repeat(60));
console.log(`\n📍 OpenRouter API Key: ${process.env.OPENROUTER_API_KEY?.slice(0, 12)}...`);
console.log(`📍 Jina API Key: ${process.env.JINA_API_KEY ? process.env.JINA_API_KEY.slice(0, 12) + "..." : "NOT SET (memory will return empty)"}`);
console.log(`📍 LiteLLM Base URL: ${process.env.LITELLM_BASE_URL || "https://openrouter.ai/api (default)"}`);

// ── Direct LLM Router Test ───────────────────────────────────────────────
async function testLLMRouter(): Promise<boolean> {
  console.log("\n" + "─".repeat(60));
  console.log("🧠 Test 1: LLM Router — Direct OpenRouter Call");
  console.log("─".repeat(60));

  try {
    const { routeLLMCall, MODEL_TIERS } = require("@campaignos/llm-router");

    console.log("\n📋 Model Tier Configuration:");
    for (const [tier, config] of Object.entries(MODEL_TIERS) as [string, any][]) {
      console.log(`   ${tier.padEnd(12)} → primary: ${config.primary}`);
    }

    console.log("\n⏳ Calling OpenRouter (fast tier)...");
    const start = Date.now();

    const result = await routeLLMCall({
      tier: "fast",
      system: "You are a helpful assistant. Reply in one short sentence.",
      messages: [{ role: "user", content: "Say hello and confirm you are working." }],
      maxTokens: 100,
      thinkingBudget: 0,
    });

    const latency = Date.now() - start;
    console.log(`\n✅ LLM Response received!`);
    console.log(`   Model: ${result.model}`);
    console.log(`   Tokens: ${result.tokensUsed}`);
    console.log(`   Latency: ${latency}ms`);
    console.log(`   Content: "${result.content.slice(0, 200)}"`);
    return true;
  } catch (err: any) {
    console.error(`\n❌ LLM Router FAILED:`, err.message || err);
    if (err.message?.includes("fetch")) {
      console.error("   → Network error. Check your internet connection.");
    }
    if (err.message?.includes("401") || err.message?.includes("403")) {
      console.error("   → Auth error. Your OPENROUTER_API_KEY may be invalid.");
    }
    return false;
  }
}

// ── Agent Execution Test ─────────────────────────────────────────────────
async function testAgentPipeline(): Promise<void> {
  console.log("\n" + "─".repeat(60));
  console.log("🤖 Test 2: Agent Pipeline — Strategy → Research → Copywriter");
  console.log("─".repeat(60));

  const {
    createInitialState,
    StrategyAgent,
    ResearchAgent,
    CopywriterAgent,
  } = require("@campaignos/agents");

  // Create a realistic test brief
  const testBrief = {
    goal: "Launch a digital marketing campaign for an AI-powered project management SaaS tool targeting small business owners. Increase sign-ups by 40% in Q3.",
    audience: "Small business owners (10-50 employees), tech-savvy, aged 30-50",
    budget: 15000,
    timeline: "8 weeks",
    channels: ["linkedin", "email", "google_ads", "content_marketing"],
  };

  const state = createInitialState({
    campaignId: "test-campaign-" + Date.now(),
    clientId: "test-client-001",
    agencyId: "test-agency-001",
    brief: testBrief,
  });

  console.log(`\n📋 Test Brief:`);
  console.log(`   Goal: ${testBrief.goal.slice(0, 80)}...`);
  console.log(`   Budget: $${testBrief.budget}`);
  console.log(`   Timeline: ${testBrief.timeline}`);
  console.log(`   Channels: ${testBrief.channels.join(", ")}`);

  // ── Run agents sequentially ────────────────────────────────────────────
  const agentsToRun = [
    { name: "Strategy", agent: new StrategyAgent(), outputKey: "strategyOutput" },
    { name: "Research", agent: new ResearchAgent(), outputKey: "researchOutput" },
    { name: "Copywriter", agent: new CopywriterAgent(), outputKey: "copyOutput" },
  ];

  let currentState = { ...state };

  for (const { name, agent, outputKey } of agentsToRun) {
    console.log(`\n${"─".repeat(40)}`);
    console.log(`🔄 Agent: ${name} (tier: ${agent.modelTier})`);
    console.log(`${"─".repeat(40)}`);

    const agentStart = Date.now();
    console.log(`⏳ Executing ${name} agent...`);

    try {
      const patch = await agent.execute(currentState);
      const agentLatency = Date.now() - agentStart;

      // Merge patch into state
      currentState = { ...currentState, ...patch };

      const output = (currentState as any)[outputKey];
      const completed = currentState.completedAgents;
      const failed = currentState.failedAgents;

      if ((failed as string[]).includes(agent.agentType)) {
        const errors = (currentState.errors as any[])
          .filter((e: any) => e.agentType === agent.agentType)
          .map((e: any) => e.message);
        console.log(`\n⚠️  ${name} Agent FAILED (${agentLatency}ms)`);
        console.log(`   Errors: ${errors.join("; ")}`);
        console.log(`   Continuing to next agent...`);
        continue;
      }

      console.log(`\n✅ ${name} Agent COMPLETED (${agentLatency}ms)`);
      console.log(`   Tokens used so far: ${currentState.totalTokensUsed}`);
      console.log(`   Completed agents: [${(completed as string[]).join(", ")}]`);

      if (output) {
        const outputStr = JSON.stringify(output, null, 2);
        console.log(`\n   📄 Output preview (${outputStr.length} chars):`);
        const lines = outputStr.split("\n").slice(0, 15);
        for (const line of lines) {
          console.log(`   ${line}`);
        }
        if (outputStr.split("\n").length > 15) {
          console.log(`   ... (${outputStr.split("\n").length - 15} more lines)`);
        }
      }
    } catch (err: any) {
      const agentLatency = Date.now() - agentStart;
      console.error(`\n❌ ${name} Agent CRASHED (${agentLatency}ms):`, err.message || err);
    }
  }

  // ── Summary ────────────────────────────────────────────────────────────
  console.log("\n" + "═".repeat(60));
  console.log("📊 Pipeline Summary");
  console.log("═".repeat(60));
  console.log(`   Campaign ID: ${currentState.campaignId}`);
  console.log(`   Status: ${currentState.campaignStatus}`);
  console.log(`   Total Tokens Used: ${currentState.totalTokensUsed}`);
  console.log(`   Completed: [${(currentState.completedAgents as string[]).join(", ")}]`);
  console.log(`   Failed: [${(currentState.failedAgents as string[]).join(", ") || "none"}]`);
  console.log(`   Errors: ${(currentState.errors as any[]).length}`);

  if ((currentState.errors as any[]).length > 0) {
    console.log(`\n   ⚠️  Error Details:`);
    for (const err of currentState.errors as any[]) {
      console.log(`      [${err.agentType}] ${err.message.slice(0, 120)}`);
    }
  }

  const hasStrategy = !!(currentState as any).strategyOutput?.summary;
  const hasResearch = !!(currentState as any).researchOutput?.summary;
  const hasCopy = !!(currentState as any).copyOutput?.headlines?.length;

  console.log(`\n   🏁 Results:`);
  console.log(`      Strategy Output: ${hasStrategy ? "✅" : "❌"}`);
  console.log(`      Research Output: ${hasResearch ? "✅" : "❌"}`);
  console.log(`      Copy Output:     ${hasCopy ? "✅" : "❌"}`);
  console.log("");
}

// ── Main ──────────────────────────────────────────────────────────────────
async function main() {
  const overallStart = Date.now();

  // Test 1: Raw LLM call
  const llmOk = await testLLMRouter();
  if (!llmOk) {
    console.error("\n🛑 LLM Router test failed — aborting agent pipeline test.");
    console.error("   Check your OPENROUTER_API_KEY and network connectivity.\n");
    process.exit(1);
  }

  // Test 2: Agent pipeline
  await testAgentPipeline();

  const totalTime = Date.now() - overallStart;
  console.log(`⏱️  Total test duration: ${(totalTime / 1000).toFixed(1)}s`);
  console.log("═".repeat(60) + "\n");
}

main().catch((err) => {
  console.error("\n💥 Unhandled error:", err);
  process.exit(1);
});
