"use client";

import { useState, useEffect } from "react";
import {
  RiFlashlightFill,
  RiArrowRightLine,
  RiMenu3Line,
  RiCloseLine,
  RiSparklingFill,
  RiArrowRightSLine,
} from "react-icons/ri";
import { motion, AnimatePresence } from "framer-motion";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Live Engine", href: "#demo" },
    { name: "Blueprints", href: "#blueprints" },
    { name: "12 Agents", href: "#agents" },
    { name: "ROI Simulator", href: "#calculator" },
    { name: "Case Studies", href: "#testimonials" },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-center px-4 pt-4 sm:pt-6 transition-all duration-300">
      <nav
        className={`w-full max-w-6xl rounded-full transition-all duration-500 ease-out high-energy-glass ${
          scrolled
            ? "py-2.5 px-6 shadow-2xl shadow-cyan/20 border-cyan/30 bg-slate-dark/90 backdrop-blur-2xl"
            : "py-3.5 px-8 bg-slate-deep/60 backdrop-blur-lg border-white/10"
        }`}
      >
        <div className="flex items-center justify-between">
          {/* Logo Brand */}
          <a href="#" className="flex items-center gap-3 group">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan to-teal-400 shadow-md shadow-cyan/40 transition-transform duration-300 group-hover:scale-105">
              <RiFlashlightFill className="h-5 w-5 text-slate-deep transition-transform duration-300 group-hover:rotate-12" />
              <div className="absolute inset-0 rounded-xl bg-cyan/40 blur-md -z-10 group-hover:blur-lg transition-all" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white font-sans">
                  Campaign<span className="text-gradient-cyan">OS</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan/40 bg-cyan/15 px-2 py-0.5 text-[10px] font-semibold text-cyan">
                  <RiSparklingFill className="h-3 w-3" /> 2.0 AI
                </span>
              </div>
            </div>
          </a>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-1 bg-white/5 rounded-full px-4 py-1.5 border border-white/10">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="px-4 py-1.5 text-xs font-medium text-slate-text hover:text-white transition-colors rounded-full hover:bg-white/10"
              >
                {link.name}
              </a>
            ))}
          </div>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-4">
            <a
              href="/login"
              className="text-xs font-medium text-slate-text hover:text-white transition-colors px-3 py-2"
            >
              Sign In
            </a>
            <a
              href="/signup"
              className="relative group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan via-teal-400 to-emerald-400 px-5 py-2 text-xs font-bold text-slate-deep shadow-lg shadow-cyan/30 transition-all duration-300 hover:shadow-cyan/50 hover:scale-[1.03] active:scale-95 glow-cyan"
            >
              <span>Launch App</span>
              <RiArrowRightLine className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-white/80 hover:text-white p-2"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <RiCloseLine className="h-6 w-6" /> : <RiMenu3Line className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Menu Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden mt-4 pt-4 border-t border-white/10 flex flex-col gap-3 pb-2"
            >
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between text-sm text-slate-text hover:text-white py-2 px-3 rounded-lg hover:bg-white/5"
                >
                  <span>{link.name}</span>
                  <RiArrowRightSLine className="h-4 w-4 text-white/40" />
                </a>
              ))}
              <div className="pt-2 flex flex-col gap-2">
                <a
                  href="/login"
                  className="text-center text-sm font-medium text-white/80 py-2.5 rounded-lg border border-white/10 bg-white/5"
                >
                  Sign In
                </a>
                <a
                  href="/signup"
                  className="text-center text-sm font-bold text-slate-deep py-2.5 rounded-lg bg-cyan shadow-lg shadow-cyan/30"
                >
                  Launch App Now
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
