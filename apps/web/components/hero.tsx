"use client";

import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  RiArrowRightLine,
  RiPlayCircleFill,
  RiPulseLine,
  RiRobot2Line,
  RiSparklingFill,
  RiCheckboxCircleFill,
  RiCpuLine,
  RiLoopLeftLine,
  RiStackLine,
} from "react-icons/ri";

export function Hero() {
  const targetRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start start", "end start"],
  });

  // Spatial scroll perspective transforms
  const rotateX = useTransform(scrollYProgress, [0, 0.5], [18, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.5], [0.94, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.8]);

  // Interactive Mockup Tab State
  const [activeTab, setActiveTab] = useState<"flow" | "copy" | "analytics">("flow");

  return (
    <section
      ref={targetRef}
      className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden bg-radial-hero"
    >
      {/* Background Grid Patterns & Energetic Ambient Glows */}
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-50" />
      <div className="pointer-events-none absolute left-1/2 top-12 -translate-x-1/2 h-[500px] w-[800px] rounded-full bg-cyan/15 blur-[140px]" />
      <div className="pointer-events-none absolute right-10 top-40 h-[350px] w-[350px] rounded-full bg-emerald/10 blur-[120px]" />

      <div className="relative z-10 mx-auto max-w-6xl px-6 text-center">
        {/* High-Energy Badge */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-cyan/40 bg-cyan/10 px-4 py-2 text-xs font-semibold text-cyan backdrop-blur-md shadow-lg shadow-cyan/10"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald"></span>
          </span>
          <span>Next-Gen Autonomous Campaign Engine</span>
          <span className="text-white/40">•</span>
          <span className="text-white/90 font-normal">12 Agents Active</span>
        </motion.div>

        {/* High-Impact Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="mb-6 text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight text-white leading-[1.08]"
        >
          Your campaigns don't just launch. <br className="hidden sm:block" />
          <span className="text-gradient-cyan">They run and scale themselves.</span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mx-auto mb-10 max-w-2xl text-base sm:text-lg text-slate-text leading-relaxed font-medium"
        >
          CampaignOS is an autonomous 12-agent AI workforce that takes a brief and independently strategizes, creates copy, designs assets, publishes, and continuously optimizes across channels.
        </motion.p>

        {/* High-Energy Action CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
        >
          <a
            href="#demo"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-cyan via-teal-400 to-emerald-400 px-8 py-4 text-sm font-extrabold text-slate-deep shadow-xl shadow-cyan/30 transition-all duration-300 hover:shadow-cyan/50 hover:scale-[1.03] active:scale-95 glow-cyan"
          >
            <span>Try Instant AI Demo</span>
            <RiArrowRightLine className="h-4 w-4" />
          </a>

          <a
            href="#blueprints"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full border border-white/20 bg-white/5 px-8 py-4 text-sm font-semibold text-white backdrop-blur-md transition-all duration-300 hover:bg-white/10 hover:border-cyan/40"
          >
            <RiPlayCircleFill className="h-5 w-5 text-cyan" />
            <span>Explore Blueprints</span>
          </a>
        </motion.div>

        {/* Spatial 3D Perspective Command Center Mockup */}
        <motion.div
          style={{ rotateX, scale, opacity }}
          className="perspective-1000 mt-6 mx-auto max-w-5xl"
        >
          <div className="relative rounded-2xl border border-cyan/30 bg-slate-surface/90 p-2 sm:p-4 shadow-2xl shadow-cyan/20 backdrop-blur-2xl">
            {/* macOS Window Controls Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 mb-3">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-500/80" />
                <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
                <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-cyan bg-slate-deep/80 px-3 py-1 rounded-md border border-cyan/20">
                <span className="h-2 w-2 rounded-full bg-emerald animate-pulse" />
                campaignos-core // active-run #8492
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab("flow")}
                  className={`text-xs px-3 py-1 rounded-md font-medium transition-all ${
                    activeTab === "flow" ? "bg-cyan text-slate-deep font-bold" : "text-slate-text hover:text-white"
                  }`}
                >
                  Agent Flow
                </button>
                <button
                  onClick={() => setActiveTab("copy")}
                  className={`text-xs px-3 py-1 rounded-md font-medium transition-all ${
                    activeTab === "copy" ? "bg-cyan text-slate-deep font-bold" : "text-slate-text hover:text-white"
                  }`}
                >
                  Copy & Creative
                </button>
                <button
                  onClick={() => setActiveTab("analytics")}
                  className={`text-xs px-3 py-1 rounded-md font-medium transition-all ${
                    activeTab === "analytics" ? "bg-cyan text-slate-deep font-bold" : "text-slate-text hover:text-white"
                  }`}
                >
                  Live Memory
                </button>
              </div>
            </div>

            {/* Mockup Active Content Inspector */}
            <div className="min-h-[360px] sm:min-h-[420px] rounded-xl bg-slate-deep/95 p-4 sm:p-6 border border-white/10 text-left font-sans relative overflow-hidden">
              {activeTab === "flow" && (
                <div className="space-y-6">
                  {/* Top Stats Banner */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded-lg border border-white/10 bg-white/5">
                      <span className="text-[11px] text-slate-text uppercase font-mono tracking-wider">Active Run</span>
                      <p className="text-lg font-bold text-white flex items-center gap-1.5 mt-0.5">
                        <RiPulseLine className="h-4 w-4 text-cyan" /> Q3 Launch Flywheel
                      </p>
                    </div>
                    <div className="p-3 rounded-lg border border-white/10 bg-white/5">
                      <span className="text-[11px] text-slate-text uppercase font-mono tracking-wider">Quality Judge</span>
                      <p className="text-lg font-bold text-emerald flex items-center gap-1.5 mt-0.5">
                        <RiCheckboxCircleFill className="h-4 w-4 text-emerald" /> 98.4 / 100
                      </p>
                    </div>
                    <div className="p-3 rounded-lg border border-white/10 bg-white/5">
                      <span className="text-[11px] text-slate-text uppercase font-mono tracking-wider">Agents Executing</span>
                      <p className="text-lg font-bold text-amber flex items-center gap-1.5 mt-0.5">
                        <RiRobot2Line className="h-4 w-4 text-amber" /> 7 Parallel
                      </p>
                    </div>
                    <div className="p-3 rounded-lg border border-white/10 bg-white/5">
                      <span className="text-[11px] text-slate-text uppercase font-mono tracking-wider">Memory Sync</span>
                      <p className="text-lg font-bold text-cyan flex items-center gap-1.5 mt-0.5">
                        <RiCpuLine className="h-4 w-4 text-cyan" /> 6-Layer Active
                      </p>
                    </div>
                  </div>

                  {/* Agent Execution Pipeline Display */}
                  <div className="space-y-3">
                    <span className="text-xs font-semibold text-slate-text uppercase tracking-widest block font-mono">
                      Agent Orchestration Pipeline
                    </span>

                    <div className="grid gap-3 md:grid-cols-3">
                      <div className="p-4 rounded-xl border border-cyan/30 bg-cyan/10 relative overflow-hidden">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-cyan flex items-center gap-1.5">
                            <RiCpuLine className="h-4 w-4" /> Strategy Agent
                          </span>
                          <span className="text-[10px] font-mono bg-cyan/20 text-cyan px-2 py-0.5 rounded font-bold">DONE</span>
                        </div>
                        <p className="text-xs text-white/90 line-clamp-2">
                          Extracted target persona, 4 messaging pillars, and budget distribution.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl border border-emerald/30 bg-emerald/10 relative overflow-hidden">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-emerald flex items-center gap-1.5">
                            <RiSparklingFill className="h-4 w-4" /> Copywriter Agent
                          </span>
                          <span className="text-[10px] font-mono bg-emerald/20 text-emerald px-2 py-0.5 rounded flex items-center gap-1 font-bold">
                            <RiLoopLeftLine className="h-3 w-3 animate-spin" /> RUNNING
                          </span>
                        </div>
                        <p className="text-xs text-white/90 line-clamp-2">
                          Generating 15 headline variations & high-converting ad copy angles.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl border border-amber/30 bg-amber/10 relative overflow-hidden">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-amber flex items-center gap-1.5">
                            <RiStackLine className="h-4 w-4" /> Quality Judge
                          </span>
                          <span className="text-[10px] font-mono bg-amber/20 text-amber px-2 py-0.5 rounded font-bold">QUEUED</span>
                        </div>
                        <p className="text-xs text-white/90 line-clamp-2">
                          Evaluating ad policy compliance and brand voice matching.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "copy" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-white/10 bg-white/5">
                    <span className="text-xs font-mono text-cyan uppercase block mb-1 font-bold">Generated Hook Variant A</span>
                    <p className="text-sm font-semibold text-white">
                      "Stop throwing ad budget at static banners. Watch CampaignOS run your entire marketing stack autonomously."
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border border-white/10 bg-white/5">
                    <span className="text-xs font-mono text-emerald uppercase block mb-1 font-bold">Generated Hook Variant B</span>
                    <p className="text-sm font-semibold text-white">
                      "What if your marketing team had 12 specialized AI agents working 24/7 with compounding memory?"
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "analytics" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-cyan/20 bg-cyan/10">
                    <span className="text-xs font-mono text-cyan uppercase block mb-1 font-bold">Compounding Memory Layer</span>
                    <p className="text-xs text-white/90">
                      Memory Node #410 updated with 2,400 CTR data points. Future copy generation will automatically favor curiosity-gap hooks by +28%.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
