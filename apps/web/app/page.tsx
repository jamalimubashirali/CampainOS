import { Navbar } from "@/components/navbar";
import { Hero } from "@/components/hero";
import { LogoMarquee } from "@/components/logo-marquee";
import { PromptDemo } from "@/components/prompt-demo";
import { TemplateExplorer } from "@/components/template-explorer";
import { AgentShowcase } from "@/components/agent-showcase";
import { RoiCalculator } from "@/components/roi-calculator";
import { Testimonials } from "@/components/testimonials";
import { CtaBanner } from "@/components/cta-banner";
import { Footer } from "@/components/footer";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-slate-deep text-platinum selection:bg-cyan selection:text-slate-deep font-sans overflow-hidden">
      {/* Floating navigation header */}
      <Navbar />

      {/* Hero section with spatial perspective mockup */}
      <Hero />

      {/* Generic industry marquee */}
      <LogoMarquee />

      {/* Smart AI Brief Engine */}
      <PromptDemo />

      {/* Pre-built Campaign Blueprints Hub */}
      <TemplateExplorer />

      {/* 12 Autonomous Agents & Memory Showcase */}
      <AgentShowcase />

      {/* Team ROI & Savings Calculator */}
      <RoiCalculator />

      {/* Customer Success Case Studies */}
      <Testimonials />

      {/* High-Energy CTA Banner */}
      <CtaBanner />

      {/* Footer */}
      <Footer />
    </div>
  );
}
