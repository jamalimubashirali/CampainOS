"use client";

import { RiStarSFill, RiCheckboxCircleFill, RiLineChartLine } from "react-icons/ri";

export function Testimonials() {
  const stories = [
    {
      quote: "CampaignOS generated 40 ad variants and launched our Q3 campaign in 4 hours instead of 3 weeks. It completely revolutionized our marketing velocity.",
      author: "Sarah Lin",
      role: "VP of Growth",
      company: "Velox Financial",
      metric: "+410% ARR Growth",
      metricColor: "text-emerald",
      rating: 5,
    },
    {
      quote: "The compounding memory layer is unreal. Every campaign gets smarter. Our cost per acquisition dropped 34% within 14 days of agent optimization.",
      author: "Marcus Vance",
      role: "Founder & CEO",
      company: "Aura Skincare",
      metric: "-34% CPA Reduction",
      metricColor: "text-cyan",
      rating: 5,
    },
    {
      quote: "It's like having a 12-person senior growth team working around the clock. The Quality Judge ensures zero policy violations before we even review.",
      author: "Elena Rostova",
      role: "Chief Marketing Officer",
      company: "Synthetix AI",
      metric: "$2.4M Ad Revenue",
      metricColor: "text-amber",
      rating: 5,
    },
  ];

  return (
    <section id="testimonials" className="relative py-24 bg-slate-deep overflow-hidden">
      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber/40 bg-amber/10 px-4 py-1.5 text-xs font-semibold text-amber mb-3">
            <RiStarSFill className="h-4 w-4 text-amber" /> Verified Customer Case Studies
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Loved by high-growth founders <br />
            <span className="text-gradient-amber">and elite marketing teams.</span>
          </h2>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {stories.map((story, idx) => (
            <div
              key={idx}
              className="energy-card p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                {/* Rating & Metric */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1">
                    {[...Array(story.rating)].map((_, i) => (
                      <RiStarSFill key={i} className="h-4 w-4 text-amber" />
                    ))}
                  </div>
                  <span className={`text-xs font-mono font-bold ${story.metricColor} bg-white/5 border border-white/10 px-2.5 py-1 rounded-full flex items-center gap-1`}>
                    <RiLineChartLine className="h-3.5 w-3.5" /> {story.metric}
                  </span>
                </div>

                {/* Quote */}
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed italic mb-6 font-medium">
                  "{story.quote}"
                </p>
              </div>

              {/* Author Footer */}
              <div className="border-t border-white/10 pt-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-cyan to-teal-500 flex items-center justify-center font-extrabold text-slate-deep text-sm border border-white/20">
                  {story.author[0]}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-1">
                    {story.author} <RiCheckboxCircleFill className="h-4 w-4 text-emerald" />
                  </h4>
                  <p className="text-xs text-slate-text">
                    {story.role} • <span className="text-white/80 font-semibold">{story.company}</span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
