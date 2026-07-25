"use client";

import {
  RiBuilding4Line,
  RiRocketLine,
  RiBankCardLine,
  RiShoppingBag3Line,
  RiCpuLine,
  RiFlashlightLine,
  RiShieldCheckLine,
  RiGlobalLine,
} from "react-icons/ri";

export function LogoMarquee() {
  const categories = [
    { name: "ENTERPRISE SAAS", label: "Autonomous Workflow", icon: RiBuilding4Line },
    { name: "GLOBAL AGENCIES", label: "Multi-Account Flywheel", icon: RiGlobalLine },
    { name: "FINTECH LEADERS", label: "Compliant Copy & Ads", icon: RiBankCardLine },
    { name: "D2C BRAND LEADERS", label: "Viral TikTok & Meta", icon: RiShoppingBag3Line },
    { name: "AI RESEARCH LABS", label: "Benchmarked Engine", icon: RiCpuLine },
    { name: "HIGH-GROWTH UNICORNS", label: "Compounding Memory", icon: RiRocketLine },
    { name: "OMNICHANNEL NETWORKS", label: "API Distribution", icon: RiFlashlightLine },
    { name: "VERIFIED STANDARDS", label: "FTC Policy Checked", icon: RiShieldCheckLine },
  ];

  return (
    <section className="relative py-12 border-y border-white/10 bg-slate-surface/40 overflow-hidden">
      {/* Gradient Edge Masks for Smooth Fade */}
      <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-slate-deep to-transparent z-10" />
      <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-slate-deep to-transparent z-10" />

      <div className="max-w-6xl mx-auto px-6 mb-6 text-center">
        <p className="text-xs font-mono tracking-widest text-slate-text uppercase font-semibold">
          Engineered for high-velocity teams & enterprise scale performance
        </p>
      </div>

      <div className="flex overflow-hidden select-none">
        <div className="animate-marquee flex items-center gap-12 sm:gap-16">
          {[...categories, ...categories].map((item, idx) => (
            <div
              key={`${item.name}-${idx}`}
              className="flex items-center gap-3 group cursor-pointer"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 border border-white/10 transition-all duration-300 group-hover:border-cyan/50 group-hover:bg-cyan/15 group-hover:scale-110">
                <item.icon className="h-4 w-4 text-slate-text transition-colors group-hover:text-cyan" />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-xs font-bold tracking-widest text-white/80 transition-colors group-hover:text-cyan font-mono">
                  {item.name}
                </span>
                <span className="text-[10px] text-slate-muted transition-colors group-hover:text-emerald font-medium">
                  {item.label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
