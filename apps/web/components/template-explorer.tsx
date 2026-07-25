"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RiLayoutGridFill,
  RiLineChartLine,
  RiTimeLine,
  RiExternalLinkLine,
  RiCloseLine,
  RiCheckboxCircleFill,
  RiRobot2Line,
  RiFlashlightFill,
} from "react-icons/ri";

export function TemplateExplorer() {
  const categories = ["All", "Product Launch", "Viral Social", "B2B SaaS Growth", "E-Commerce Flash"];

  const templates = [
    {
      id: "t1",
      title: "Omnichannel Product Launch Engine",
      category: "Product Launch",
      roas: "+420% ROAS",
      time: "24h Setup",
      agents: 12,
      channels: ["Paid Social", "Short Video", "Search Intent", "Email Drips"],
      description: "Complete autonomous launch workflow: market positioning research, 20 visual ad variations, 5 email drips, and high-intent search campaign.",
      steps: [
        "Strategy Agent analyzes competitor ad hooks",
        "Copywriter Agent crafts 15 high-converting angles",
        "Creative Director generates image asset specs",
        "Quality Judge scores compliance > 95%",
        "Publishing Agent pushes live to ad accounts",
      ],
      badgeColor: "text-cyan bg-cyan/15 border-cyan/40",
    },
    {
      id: "t2",
      title: "Viral Short-Form Organic & Ad Blitz",
      category: "Viral Social",
      roas: "+380% ROAS",
      time: "12h Setup",
      agents: 9,
      channels: ["Social Video", "Reels & Shorts", "Creator Briefs"],
      description: "Generate 30 short-form video hooks, creator brief templates, trending sound match recommendations, and automated engagement drips.",
      steps: [
        "Social Agent identifies top 5 trending audio hooks",
        "Copywriter Agent writes 3-second attention grabbers",
        "Quality Judge verifies ad policy rules",
        "Publisher schedules 3x daily posting sequence",
      ],
      badgeColor: "text-emerald bg-emerald/15 border-emerald/40",
    },
    {
      id: "t3",
      title: "B2B Enterprise Account-Based Flywheel",
      category: "B2B SaaS Growth",
      roas: "+290% ROAS",
      time: "36h Setup",
      agents: 10,
      channels: ["Professional Social", "Outbound Email", "Tech Networks"],
      description: "Target enterprise decision makers with hyper-personalized messaging, case study summaries, and interactive ROI calculator embeds.",
      steps: [
        "Research Agent scrapes industry pain points",
        "Copywriter Agent drafts 4-touch cold email sequence",
        "Paid Ad Agent builds sponsored carousel ads",
        "Memory Layer syncs prospect responses to CRM",
      ],
      badgeColor: "text-amber bg-amber/15 border-amber/40",
    },
    {
      id: "t4",
      title: "High-Urgency Flash Sale Surge",
      category: "E-Commerce Flash",
      roas: "+510% ROAS",
      time: "6h Setup",
      agents: 12,
      channels: ["SMS Blast", "Dynamic Product Ads", "Email Drips"],
      description: "High-urgency flash discount orchestration across SMS, email countdowns, and dynamic retargeting for peak revenue lift.",
      steps: [
        "Strategy Agent structures 3-tier discount gates",
        "Copywriter Agent generates high-urgency SMS copy",
        "Creative Director builds countdown overlay assets",
        "Memory Layer tracks cart abandoner patterns",
      ],
      badgeColor: "text-cyan bg-cyan/15 border-cyan/40",
    },
  ];

  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedTemplate, setSelectedTemplate] = useState<(typeof templates)[0] | null>(null);

  const filteredTemplates = activeCategory === "All"
    ? templates
    : templates.filter((t) => t.category === activeCategory);

  return (
    <section id="blueprints" className="relative py-24 bg-slate-dark/70 overflow-hidden">
      <div className="relative z-10 mx-auto max-w-6xl px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald/40 bg-emerald/10 px-4 py-1.5 text-xs font-semibold text-emerald mb-3">
              <RiLayoutGridFill className="h-3.5 w-3.5" /> High-Converting Campaign Blueprints
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Pre-built campaign blueprints <br />
              <span className="text-gradient-emerald">ready to deploy in 1 click.</span>
            </h2>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`text-xs px-4 py-2 rounded-full font-bold transition-all ${
                  activeCategory === cat
                    ? "bg-cyan text-slate-deep shadow-lg scale-105"
                    : "bg-white/5 text-slate-text hover:text-white border border-white/10 hover:bg-white/10"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Template Cards Grid */}
        <div className="grid gap-8 md:grid-cols-2">
          {filteredTemplates.map((tpl) => (
            <div
              key={tpl.id}
              onClick={() => setSelectedTemplate(tpl)}
              className="energy-card p-6 sm:p-8 cursor-pointer flex flex-col justify-between group"
            >
              <div>
                {/* Header Metrics Badges */}
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border ${tpl.badgeColor}`}>
                    {tpl.category}
                  </span>
                  <div className="flex items-center gap-3 text-xs font-mono text-white/80">
                    <span className="flex items-center gap-1 text-emerald font-bold">
                      <RiLineChartLine className="h-3.5 w-3.5" /> {tpl.roas}
                    </span>
                    <span className="flex items-center gap-1">
                      <RiTimeLine className="h-3.5 w-3.5 text-slate-muted" /> {tpl.time}
                    </span>
                  </div>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold text-white mb-2 group-hover:text-cyan transition-colors">
                  {tpl.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-text line-clamp-2 leading-relaxed mb-6 font-medium">
                  {tpl.description}
                </p>
              </div>

              {/* Channels & Action Footer */}
              <div className="border-t border-white/10 pt-4 flex items-center justify-between">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {tpl.channels.slice(0, 3).map((ch) => (
                    <span key={ch} className="text-[10px] bg-white/5 border border-white/10 text-white/90 px-2.5 py-1 rounded-md font-mono font-semibold">
                      {ch}
                    </span>
                  ))}
                  {tpl.channels.length > 3 && (
                    <span className="text-[10px] text-slate-muted font-mono font-bold">+{tpl.channels.length - 3}</span>
                  )}
                </div>

                <button className="inline-flex items-center gap-1 text-xs font-bold text-white group-hover:text-cyan transition-colors">
                  <span>Inspect Blueprint</span>
                  <RiExternalLinkLine className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Inspection Modal */}
        <AnimatePresence>
          {selectedTemplate && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-deep/90 backdrop-blur-md"
              onClick={() => setSelectedTemplate(null)}
            >
              <motion.div
                initial={{ scale: 0.95, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-2xl rounded-2xl border border-cyan/30 bg-slate-surface p-6 sm:p-8 shadow-2xl"
              >
                <button
                  onClick={() => setSelectedTemplate(null)}
                  className="absolute right-4 top-4 p-2 text-white/60 hover:text-white rounded-full bg-white/5 hover:bg-white/10"
                >
                  <RiCloseLine className="h-5 w-5" />
                </button>

                <div className="flex items-center gap-2 mb-3">
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border ${selectedTemplate.badgeColor}`}>
                    {selectedTemplate.category}
                  </span>
                  <span className="text-xs font-mono text-emerald flex items-center gap-1 font-bold">
                    <RiLineChartLine className="h-3.5 w-3.5" /> {selectedTemplate.roas}
                  </span>
                </div>

                <h3 className="text-2xl font-bold text-white mb-2">{selectedTemplate.title}</h3>
                <p className="text-sm text-slate-text mb-6 font-medium">{selectedTemplate.description}</p>

                <div className="mb-6">
                  <h4 className="text-xs font-mono uppercase text-cyan mb-3 tracking-widest font-bold">
                    Autonomous Execution Workflow Steps
                  </h4>
                  <div className="space-y-2">
                    {selectedTemplate.steps.map((step, index) => (
                      <div key={index} className="flex items-center gap-3 p-3 rounded-lg border border-white/10 bg-slate-deep/80 text-xs text-white font-medium">
                        <RiCheckboxCircleFill className="h-4 w-4 text-emerald shrink-0" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <span className="text-xs font-mono text-slate-text flex items-center gap-1">
                    <RiRobot2Line className="text-cyan" />
                    {selectedTemplate.agents} Autonomous Agents Assigned
                  </span>

                  <a
                    href="/signup"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan to-emerald px-6 py-2.5 text-xs font-bold text-slate-deep shadow-lg shadow-cyan/30 hover:scale-105 transition-all"
                  >
                    <span>Deploy Blueprint Now</span>
                    <RiFlashlightFill className="h-3.5 w-3.5" />
                  </a>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
