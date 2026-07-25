"use client";

import {
  RiFlashlightFill,
  RiGithubFill,
  RiTwitterFill,
  RiLinkedinFill,
  RiPulseLine,
} from "react-icons/ri";

export function Footer() {
  return (
    <footer className="relative border-t border-white/10 bg-slate-deep/95 py-16 text-xs text-slate-text">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-8 md:grid-cols-5 mb-12">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <a href="#" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan shadow-md shadow-cyan/30">
                <RiFlashlightFill className="h-4 w-4 text-slate-deep" />
              </div>
              <span className="text-base font-bold text-white tracking-tight">
                Campaign<span className="text-gradient-cyan">OS</span>
              </span>
            </a>
            <p className="text-xs text-slate-text max-w-sm leading-relaxed font-medium">
              Autonomous 12-agent marketing stack engineered for high-velocity teams. Strategy, copy, creative, publishing, and compounding memory.
            </p>
            <div className="flex items-center gap-2 text-[11px] font-mono text-emerald bg-emerald/10 border border-emerald/30 px-3 py-1 rounded-full w-fit font-bold">
              <RiPulseLine className="h-3.5 w-3.5 animate-pulse" /> All Systems Operational (v2.4.0)
            </div>
          </div>

          {/* Links 1 */}
          <div>
            <h4 className="font-bold text-white mb-3 text-xs tracking-wider uppercase font-mono">Product</h4>
            <ul className="space-y-2">
              <li><a href="#demo" className="hover:text-cyan transition-colors font-medium">Instant AI Engine</a></li>
              <li><a href="#blueprints" className="hover:text-cyan transition-colors font-medium">Blueprints Hub</a></li>
              <li><a href="#agents" className="hover:text-cyan transition-colors font-medium">12 AI Agents</a></li>
              <li><a href="#calculator" className="hover:text-cyan transition-colors font-medium">ROI Simulator</a></li>
            </ul>
          </div>

          {/* Links 2 */}
          <div>
            <h4 className="font-bold text-white mb-3 text-xs tracking-wider uppercase font-mono">Resources</h4>
            <ul className="space-y-2">
              <li><a href="#" className="hover:text-cyan transition-colors font-medium">API Documentation</a></li>
              <li><a href="#" className="hover:text-cyan transition-colors font-medium">Agent Graph Architecture</a></li>
              <li><a href="#" className="hover:text-cyan transition-colors font-medium">FTC Policy Rules</a></li>
              <li><a href="#" className="hover:text-cyan transition-colors font-medium">System Status</a></li>
            </ul>
          </div>

          {/* Links 3 */}
          <div>
            <h4 className="font-bold text-white mb-3 text-xs tracking-wider uppercase font-mono">Company</h4>
            <ul className="space-y-2">
              <li><a href="#" className="hover:text-cyan transition-colors font-medium">About Us</a></li>
              <li><a href="#" className="hover:text-cyan transition-colors font-medium">Careers</a></li>
              <li><a href="#" className="hover:text-cyan transition-colors font-medium">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-cyan transition-colors font-medium">Terms of Service</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} CampaignOS Inc. All rights reserved.</p>
          <div className="flex items-center gap-4 text-slate-text">
            <a href="#" className="hover:text-cyan transition-colors"><RiTwitterFill className="h-4 w-4" /></a>
            <a href="#" className="hover:text-cyan transition-colors"><RiGithubFill className="h-4 w-4" /></a>
            <a href="#" className="hover:text-cyan transition-colors"><RiLinkedinFill className="h-4 w-4" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
