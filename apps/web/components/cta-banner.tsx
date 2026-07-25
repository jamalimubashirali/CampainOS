"use client";

import {
  RiArrowRightLine,
  RiFlashlightFill,
  RiSparklingFill,
  RiShieldCheckLine,
} from "react-icons/ri";

export function CtaBanner() {
  return (
    <section className="relative py-20 bg-slate-deep overflow-hidden">
      <div className="relative z-10 mx-auto max-w-5xl px-6">
        <div className="relative rounded-3xl border border-cyan/40 bg-gradient-to-br from-cyan/20 via-slate-surface to-teal-950/60 p-8 sm:p-14 text-center overflow-hidden shadow-2xl shadow-cyan/20">
          {/* Radial Glow Orb */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-cyan/25 blur-[120px]" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan/40 bg-cyan/20 px-4 py-1.5 text-xs font-semibold text-white mb-6 backdrop-blur-md">
              <RiSparklingFill className="h-3.5 w-3.5 text-cyan" />
              <span>Ready for Autonomous Campaign Operations?</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-6 leading-tight">
              Start building campaigns <br />
              <span className="text-gradient-cyan">in minutes, not weeks.</span>
            </h2>

            <p className="text-sm sm:text-base text-slate-text mb-8 leading-relaxed font-medium">
              Join growth teams at high-velocity companies leveraging 12 specialized AI agents with compounding memory.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-cyan via-teal-400 to-emerald-400 px-8 py-4 text-sm font-extrabold text-slate-deep shadow-xl shadow-cyan/40 hover:scale-105 transition-all glow-cyan"
              >
                <span>Deploy CampaignOS Free</span>
                <RiArrowRightLine className="h-4 w-4" />
              </a>
              <a
                href="#demo"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-8 py-4 text-sm font-semibold text-white hover:bg-white/10 transition-all"
              >
                <span>Test Live Engine</span>
              </a>
            </div>

            <div className="mt-8 flex items-center justify-center gap-6 text-xs text-slate-text font-medium">
              <span className="flex items-center gap-1.5">
                <RiShieldCheckLine className="h-4 w-4 text-emerald" /> No Credit Card Required
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <RiFlashlightFill className="h-4 w-4 text-amber" /> 14-Day Free Trial
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
