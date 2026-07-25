"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RiBrainLine,
  RiSparklingFill,
  RiPaletteLine,
  RiShieldKeyholeLine,
  RiCpuLine,
  RiSendPlane2Line,
  RiFlashlightFill,
  RiCheckboxCircleFill,
  RiArrowRightLine,
} from "react-icons/ri";

export function AgentShowcase() {
  const agents = [
    {
      id: "strategy",
      name: "Strategy Agent",
      role: "Audience & Positioning",
      icon: RiBrainLine,
      color: "text-cyan bg-cyan/10 border-cyan/40",
      description: "Analyzes target market personas, positioning vectors, messaging pillars, and budget distribution.",
      liveOutput: "Extracted 3 high-converting audience segments with 94.2% overlap confidence. Budget split: 60% Meta, 40% TikTok.",
    },
    {
      id: "copy",
      name: "Copywriting Agent",
      role: "Hooks & Scripts",
      icon: RiSparklingFill,
      color: "text-emerald bg-emerald/10 border-emerald/40",
      description: "Drafts high-converting headlines, short-form video hooks, email drips, and search ad copy variants.",
      liveOutput: "Generated 15 hook variations for video ad campaigns. Top hook curiosity score: 98/100.",
    },
    {
      id: "creative",
      name: "Creative Director",
      role: "Visual Assets & Aesthetics",
      icon: RiPaletteLine,
      color: "text-amber bg-amber/10 border-amber/40",
      description: "Generates image prompts, design asset layouts, color schemes, and visual storyboard specifications.",
      liveOutput: "Rendered 4 asset mockups with vibrant high-contrast palette. Visual contrast score: 99.1%.",
    },
    {
      id: "judge",
      name: "Quality Judge",
      role: "Compliance & Safety",
      icon: RiShieldKeyholeLine,
      color: "text-violet bg-violet/10 border-violet/40",
      description: "Evaluates generated copy and creative against brand guidelines, FTC ad policies, and quality thresholds.",
      liveOutput: "Verified 0 policy violations, 100% brand voice alignment. Gate status: APPROVED.",
    },
    {
      id: "memory",
      name: "Memory Layer Agent",
      role: "Compounding Intelligence",
      icon: RiCpuLine,
      color: "text-cyan bg-cyan/10 border-cyan/40",
      description: "Stores historical performance telemetry across 6 vector layers so every campaign learns from past runs.",
      liveOutput: "Integrated 1,420 CTR data points into vector store. Future hooks auto-adjusted for +18% higher CTR.",
    },
    {
      id: "publishing",
      name: "Publishing Agent",
      role: "Omnichannel API Dispatch",
      icon: RiSendPlane2Line,
      color: "text-emerald bg-emerald/10 border-emerald/40",
      description: "Pushes validated ads, social posts, and email sequences directly to ad platforms and CRMs.",
      liveOutput: "Dispatched 6 Meta ad sets, 3 TikTok campaigns, and 1 Klaviyo flow via API.",
    },
  ];

  const [activeAgentId, setActiveAgentId] = useState(agents[0].id);
  const activeAgent = agents.find((a) => a.id === activeAgentId) || agents[0];

  return (
    <section id="agents" className="relative py-24 bg-slate-deep overflow-hidden">
      <div className="pointer-events-none absolute left-0 bottom-10 h-80 w-80 rounded-full bg-cyan/10 blur-[140px]" />
      
      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/10 px-4 py-1.5 text-xs font-semibold text-cyan mb-4">
            <RiFlashlightFill className="h-3.5 w-3.5" /> 12 Autonomous Specialized Agents
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            An entire growth workforce. <br />
            <span className="text-gradient-cyan">Consolidated into 12 AI agents.</span>
          </h2>
          <p className="mt-4 text-slate-text max-w-2xl mx-auto text-sm sm:text-base font-medium">
            Each agent brings domain specialization, working synchronously in a multi-agent graph with human-in-the-loop review gates.
          </p>
        </div>

        {/* 2-Column Agent Roster & Live Output Inspector */}
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          {/* Left Column: Agent Buttons */}
          <div className="lg:col-span-5 grid gap-3">
            {agents.map((agent) => {
              const isActive = agent.id === activeAgentId;
              const Icon = agent.icon;
              return (
                <div
                  key={agent.id}
                  onClick={() => setActiveAgentId(agent.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-300 flex items-center justify-between ${
                    isActive
                      ? "border-cyan bg-cyan/15 shadow-lg shadow-cyan/20 scale-[1.02]"
                      : "border-white/10 bg-slate-surface/60 hover:bg-slate-surface hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-lg border ${agent.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{agent.name}</h4>
                      <p className="text-xs text-slate-text">{agent.role}</p>
                    </div>
                  </div>
                  {isActive && <RiCheckboxCircleFill className="h-5 w-5 text-cyan" />}
                </div>
              );
            })}
          </div>

          {/* Right Column: Live Output Display Card */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeAgent.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="rounded-2xl border border-cyan/30 bg-slate-surface p-6 sm:p-8 shadow-2xl relative overflow-hidden"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-xl border ${activeAgent.color}`}>
                      <activeAgent.icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">{activeAgent.name}</h3>
                      <span className="text-xs font-mono text-cyan font-bold">{activeAgent.role}</span>
                    </div>
                  </div>
                  <span className="text-xs font-mono bg-cyan/20 text-cyan px-3 py-1 rounded-full border border-cyan/30 font-bold">
                    Active Step
                  </span>
                </div>

                <p className="text-sm text-white/90 leading-relaxed mb-6 font-medium">
                  {activeAgent.description}
                </p>

                <div className="p-4 rounded-xl border border-white/10 bg-slate-deep/90 mb-6">
                  <span className="text-[11px] font-mono text-cyan uppercase block mb-1 font-bold">
                    Telemetry Stream Output
                  </span>
                  <p className="text-xs font-mono text-emerald leading-relaxed font-semibold">
                    {activeAgent.liveOutput}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <span className="text-xs text-slate-text font-medium">
                    Human Review Gate: <strong className="text-white">Enabled</strong>
                  </span>
                  <a
                    href="/signup"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan hover:text-white transition-colors"
                  >
                    <span>Inspect Agent Graph</span>
                    <RiArrowRightLine className="h-4 w-4" />
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
