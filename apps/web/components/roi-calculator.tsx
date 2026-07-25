"use client";

import { useState } from "react";
import {
  RiCalculatorFill,
  RiTimeLine,
  RiLineChartLine,
  RiFlashlightFill,
} from "react-icons/ri";

export function RoiCalculator() {
  const [adSpend, setAdSpend] = useState(25000);
  const [campaignsCount, setCampaignsCount] = useState(6);

  // Calculations
  const agencyCostMonthly = Math.round(adSpend * 0.15 + 4000);
  const campaignOsMonthly = 499;
  const monthlySavings = agencyCostMonthly - campaignOsMonthly;
  const hoursSavedPerMonth = campaignsCount * 24;
  const roasLift = ((adSpend * 0.35) / 1000).toFixed(1);

  return (
    <section id="calculator" className="relative py-24 bg-slate-dark/50 overflow-hidden">
      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald/40 bg-emerald/10 px-4 py-1.5 text-xs font-semibold text-emerald mb-3">
            <RiCalculatorFill className="h-3.5 w-3.5" /> ROI & Impact Simulator
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Calculate your team's <br />
            <span className="text-gradient-emerald">time & agency cost savings.</span>
          </h2>
        </div>

        {/* Calculator Widget Box */}
        <div className="rounded-2xl border border-cyan/30 bg-slate-surface/90 p-6 sm:p-10 shadow-2xl backdrop-blur-2xl grid gap-8 md:grid-cols-12 items-center">
          {/* Sliders Area */}
          <div className="md:col-span-6 space-y-8">
            {/* Slider 1 */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-text font-bold">
                  Monthly Ad Spend
                </label>
                <span className="text-lg font-bold text-cyan font-mono">
                  ${adSpend.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={5000}
                max={250000}
                step={5000}
                value={adSpend}
                onChange={(e) => setAdSpend(Number(e.target.value))}
                className="w-full accent-cyan h-2 bg-slate-deep rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-muted font-mono mt-1 font-semibold">
                <span>$5,000</span>
                <span>$250,000+</span>
              </div>
            </div>

            {/* Slider 2 */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-text font-bold">
                  Campaigns / Month
                </label>
                <span className="text-lg font-bold text-cyan font-mono">
                  {campaignsCount} Campaigns
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={30}
                step={1}
                value={campaignsCount}
                onChange={(e) => setCampaignsCount(Number(e.target.value))}
                className="w-full accent-cyan h-2 bg-slate-deep rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-muted font-mono mt-1 font-semibold">
                <span>2 Campaigns</span>
                <span>30+ Campaigns</span>
              </div>
            </div>
          </div>

          {/* Results Summary Box */}
          <div className="md:col-span-6 rounded-xl border border-cyan/40 bg-cyan/10 p-6 sm:p-8 space-y-6">
            <div>
              <span className="text-xs font-mono uppercase text-cyan tracking-widest block mb-1 font-bold">
                Estimated Net Savings
              </span>
              <div className="text-4xl sm:text-5xl font-black text-white font-mono">
                ${monthlySavings.toLocaleString()}
                <span className="text-xs text-slate-text font-sans font-medium ml-2">/ month</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-cyan/20 pt-4">
              <div>
                <span className="text-[10px] font-mono text-slate-text uppercase flex items-center gap-1 font-bold">
                  <RiTimeLine className="h-3.5 w-3.5 text-emerald" /> Hours Saved
                </span>
                <p className="text-xl font-bold text-white font-mono mt-0.5">
                  {hoursSavedPerMonth} hrs/mo
                </p>
              </div>

              <div>
                <span className="text-[10px] font-mono text-slate-text uppercase flex items-center gap-1 font-bold">
                  <RiLineChartLine className="h-3.5 w-3.5 text-amber" /> Estimated ROAS Lift
                </span>
                <p className="text-xl font-bold text-white font-mono mt-0.5">
                  +{roasLift}x ROAS
                </p>
              </div>
            </div>

            <a
              href="/signup"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cyan via-teal-400 to-emerald px-6 py-3.5 text-xs font-bold text-slate-deep shadow-lg shadow-cyan/30 hover:scale-105 transition-all glow-cyan"
            >
              <span>Unlock These Savings Now</span>
              <RiFlashlightFill className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
