import { ArrowRight, Zap, Brain, BarChart3, Shield } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background grid */}
      <div className="pointer-events-none fixed inset-0 bg-grid-pattern opacity-40" />

      {/* Radial glow */}
      <div className="pointer-events-none fixed left-1/2 top-0 -translate-x-1/2 h-[600px] w-[800px] rounded-full bg-voltage/5 blur-[120px]" />

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-voltage">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-semibold tracking-tight">
            CampaignOS
          </span>
        </div>
        <div className="flex items-center gap-6">
          <a
            href="/login"
            className="text-sm text-muted-text transition-colors hover:text-platinum"
          >
            Sign In
          </a>
          <a
            href="/signup"
            className="inline-flex items-center gap-2 rounded-lg bg-voltage px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20"
          >
            Get Started
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 mx-auto max-w-5xl px-8 pt-24 pb-32 text-center">
        {/* Badge */}
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-voltage/20 bg-voltage/5 px-4 py-1.5 text-xs font-medium text-voltage">
          <span className="h-1.5 w-1.5 rounded-full bg-signal animate-pulse" />
          Intelligence-Led Campaign Operations
        </div>

        {/* Headline — Cormorant Garamond display */}
        <h1
          className="mb-6 text-5xl leading-[1.1] tracking-tight md:text-7xl lg:text-8xl"
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 300,
            fontStyle: "italic",
          }}
        >
          Your campaigns
          <br />
          <span className="text-gradient-voltage not-italic font-semibold">
            run themselves.
          </span>
        </h1>

        <p className="mx-auto mb-12 max-w-2xl text-lg text-muted-text leading-relaxed">
          CampaignOS is an autonomous multi-agent system that takes a campaign
          brief and independently researches, strategizes, creates, publishes,
          and learns — across every marketing channel.
        </p>

        {/* CTA */}
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <a
            href="/signup"
            className="inline-flex items-center gap-2 rounded-lg bg-voltage px-8 py-3.5 text-base font-semibold text-white transition-all hover:bg-voltage-hover hover:shadow-xl hover:shadow-voltage/25 glow-voltage"
          >
            Start Building Campaigns
            <ArrowRight className="h-5 w-5" />
          </a>
          <a
            href="#features"
            className="inline-flex items-center gap-2 rounded-lg border border-voltage/15 bg-ink-surface/50 px-8 py-3.5 text-base font-medium text-platinum transition-all hover:border-voltage/30 hover:bg-ink-surface"
          >
            See How It Works
          </a>
        </div>
      </main>

      {/* Feature Grid */}
      <section
        id="features"
        className="relative z-10 mx-auto max-w-6xl px-8 pb-32"
      >
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Brain,
              title: "12 Specialized Agents",
              description:
                "Strategy, Research, Copywriting, Creative Direction, SEO, Email, Paid Ads, Analytics, Publishing, Memory, Reporting, and Quality Judge.",
              color: "text-voltage",
            },
            {
              icon: BarChart3,
              title: "Compounding Intelligence",
              description:
                "6-layer memory system learns from every campaign. Performance improves over time, not just per-session.",
              color: "text-signal",
            },
            {
              icon: Shield,
              title: "Human-in-the-Loop",
              description:
                "Review gates ensure nothing publishes without approval. Quality Judge scores every asset before it reaches you.",
              color: "text-gold",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="card-surface p-8 transition-all hover:border-voltage/20 hover:shadow-lg hover:shadow-voltage/5"
            >
              <feature.icon className={`mb-4 h-8 w-8 ${feature.color}`} />
              <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-muted-text">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-voltage/10 px-8 py-8 text-center text-xs text-muted">
        © {new Date().getFullYear()} CampaignOS · Intelligence-Led Campaign
        Operations
      </footer>
    </div>
  );
}
