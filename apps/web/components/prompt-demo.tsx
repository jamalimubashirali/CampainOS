"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  RiMagicFill,
  RiSendPlane2Fill,
  RiRobot2Line,
  RiCheckboxCircleFill,
  RiCpuLine,
  RiFireLine,
  RiShieldCheckLine,
  RiSparklingFill,
} from "react-icons/ri";

export function PromptDemo() {
  const samplePrompts = [
    {
      label: "👟 Sustainable Product Launch",
      prompt: "Launch a viral sustainable footwear campaign for Gen-Z across social channels with 5 UGC video scripts and 10 ad hooks.",
      result: {
        strategy: "Targeting eco-conscious Gen-Z (18-26). Messaging centered on zero-waste ocean plastics and style transparency.",
        copy: "Hook #1: 'Your shoes sit in landfills for 500 years. Ours clean the ocean.'\nHook #2: 'We turned 12 ocean bottles into your next favorite drop.'",
        creative: "3D Dynamic Product Render, Split-screen impact metrics, Neon emerald aesthetic tone with high contrast typography.",
        score: "99.4% (Quality Judge Approved)",
      },
    },
    {
      label: "🚀 B2B Enterprise SaaS Launch",
      prompt: "Execute an account-based campaign targeting VP Engineering & CTOs for an enterprise developer security platform.",
      result: {
        strategy: "Sponsored Developer Content + Cold Email Sequence + Tech Megathread.",
        copy: "Subject: 'Zero-day vulnerability patch in 4 seconds (not 4 weeks)'\nHeadline: 'Deploy code without midnight incident calls.'",
        creative: "Terminal Dark Mode UI mockups, SOC-2 compliance badges, minimal architectural flow diagram.",
        score: "98.7% (Quality Judge Approved)",
      },
    },
    {
      label: "🔥 Flash Revenue Blitz",
      prompt: "Plan a high-urgency 72-hour flash sale for a premium skincare brand with SMS, Email, and Social Stories.",
      result: {
        strategy: "3-tier urgency funnel: VIP Early Access → Public Launch → 6-Hour Final Countdown.",
        copy: "SMS: 'VIP ACCESS: 40% Off unlocked for 2 hours only. Code: VIP40'\nEmail: 'It never goes on sale. Until right now.'",
        creative: "Golden hour glow product imagery, countdown timer overlays, sleek minimal aesthetic.",
        score: "99.8% (Quality Judge Approved)",
      },
    },
  ];

  const [selectedPromptIndex, setSelectedPromptIndex] = useState(0);
  const [customPrompt, setCustomPrompt] = useState(samplePrompts[0].prompt);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationStep, setSimulationStep] = useState(0);

  const handleSelectPrompt = (index: number) => {
    setSelectedPromptIndex(index);
    setCustomPrompt(samplePrompts[index].prompt);
    runSimulation();
  };

  const runSimulation = () => {
    setIsSimulating(true);
    setSimulationStep(1);

    setTimeout(() => setSimulationStep(2), 700);
    setTimeout(() => setSimulationStep(3), 1400);
    setTimeout(() => {
      setSimulationStep(4);
      setIsSimulating(false);
    }, 2100);
  };

  const currentResult = samplePrompts[selectedPromptIndex].result;

  return (
    <section id="demo" className="relative py-24 bg-slate-deep overflow-hidden">
      <div className="pointer-events-none absolute right-0 top-1/4 h-96 w-96 rounded-full bg-cyan/10 blur-[130px]" />
      
      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/10 px-4 py-1.5 text-xs font-semibold text-cyan mb-4">
            <RiMagicFill className="h-3.5 w-3.5" /> Smart AI Brief Engine
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Give CampaignOS a brief. <br />
            <span className="text-gradient-cyan">Watch 12 agents build it instantly.</span>
          </h2>
          <p className="mt-4 text-slate-text max-w-2xl mx-auto text-sm sm:text-base font-medium">
            Select a sample campaign brief below or test your own prompt to see how our autonomous multi-agent pipeline strategizes, writes, and verifies in seconds.
          </p>
        </div>

        {/* Smart AI Prompt Box */}
        <div className="rounded-2xl border border-cyan/30 bg-slate-surface/90 p-4 sm:p-6 shadow-2xl backdrop-blur-2xl">
          {/* Preset Chips */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-xs font-mono text-slate-text mr-1">Sample Briefs:</span>
            {samplePrompts.map((item, idx) => (
              <button
                key={item.label}
                onClick={() => handleSelectPrompt(idx)}
                className={`text-xs px-3.5 py-1.5 rounded-full font-medium transition-all ${
                  selectedPromptIndex === idx
                    ? "bg-cyan text-slate-deep font-bold shadow-md shadow-cyan/30 border border-cyan"
                    : "bg-white/5 text-slate-text hover:text-white border border-white/10 hover:bg-white/10"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Search/Input Bar */}
          <div className="relative flex items-center">
            <textarea
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              rows={2}
              className="w-full rounded-xl bg-slate-deep/90 border border-white/15 p-4 pr-32 text-sm text-white placeholder-slate-muted focus:outline-none focus:border-cyan transition-all resize-none font-sans"
              placeholder="Describe any campaign goal (e.g. Launch a new product on social media, scale Facebook ads, or draft email drips)..."
            />
            <button
              onClick={runSimulation}
              disabled={isSimulating}
              className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan via-teal-400 to-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-deep shadow-lg shadow-cyan/30 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 glow-cyan"
            >
              <span>{isSimulating ? "Orchestrating..." : "Run Engine"}</span>
              <RiSendPlane2Fill className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Live Agent Output Results */}
          <div className="mt-6 border-t border-white/10 pt-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono text-cyan uppercase tracking-widest flex items-center gap-2 font-bold">
                <RiCpuLine className="h-4 w-4 text-cyan" /> Agent Telemetry Output
              </span>
              <span className="text-xs font-mono text-emerald flex items-center gap-1.5 font-bold">
                <RiShieldCheckLine className="h-4 w-4" /> Score: {currentResult.score}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {/* Step 1: Strategy */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: simulationStep >= 1 ? 1 : 0.4, y: 0 }}
                className={`p-4 rounded-xl border transition-all ${
                  simulationStep >= 1 ? "border-cyan/40 bg-cyan/10" : "border-white/5 bg-white/5 opacity-50"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <RiRobot2Line className="h-4 w-4 text-cyan" />
                  <span className="text-xs font-bold text-white">1. Strategy Agent</span>
                  {simulationStep >= 1 && <RiCheckboxCircleFill className="h-4 w-4 text-emerald ml-auto" />}
                </div>
                <p className="text-xs text-white/90 leading-relaxed font-mono">
                  {currentResult.strategy}
                </p>
              </motion.div>

              {/* Step 2: Copywriter */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: simulationStep >= 2 ? 1 : 0.4, y: 0 }}
                className={`p-4 rounded-xl border transition-all ${
                  simulationStep >= 2 ? "border-emerald/40 bg-emerald/10" : "border-white/5 bg-white/5 opacity-50"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <RiSparklingFill className="h-4 w-4 text-emerald" />
                  <span className="text-xs font-bold text-white">2. Copywriter Agent</span>
                  {simulationStep >= 2 && <RiCheckboxCircleFill className="h-4 w-4 text-emerald ml-auto" />}
                </div>
                <p className="text-xs text-white/90 leading-relaxed font-mono whitespace-pre-line">
                  {currentResult.copy}
                </p>
              </motion.div>

              {/* Step 3: Creative Director */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: simulationStep >= 3 ? 1 : 0.4, y: 0 }}
                className={`p-4 rounded-xl border transition-all ${
                  simulationStep >= 3 ? "border-amber/40 bg-amber/10" : "border-white/5 bg-white/5 opacity-50"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <RiFireLine className="h-4 w-4 text-amber" />
                  <span className="text-xs font-bold text-white">3. Creative Director</span>
                  {simulationStep >= 3 && <RiCheckboxCircleFill className="h-4 w-4 text-emerald ml-auto" />}
                </div>
                <p className="text-xs text-white/90 leading-relaxed font-mono">
                  {currentResult.creative}
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
