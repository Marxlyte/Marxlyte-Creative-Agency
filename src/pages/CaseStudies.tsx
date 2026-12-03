import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCms } from '../context/CmsContext';

export default function CaseStudies() {
  const { cms } = useCms();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const combinedCases = [
    ...cms.projects.map((p) => ({
      uid: `project-${p.id}`,
      title: p.title,
      subtitle: `${p.category}${p.clientName ? ` · ${p.clientName}` : ''}`,
      problem: p.problem,
      approach: p.approach,
      outcome: p.outcome,
      summary: p.summary,
      image: p.imageUrl || '/assets/images/project_digital_platform_1796322445939.jpg',
    })),
    ...cms.useCases.map((u) => ({
      uid: `usecase-${u.id}`,
      title: u.title,
      subtitle: `${u.category} · ${u.industry}`,
      problem: u.problem,
      approach: u.approach,
      outcome: u.outcome,
      summary: u.summary,
      image: u.imageUrl || '/assets/images/usecase_growth_strategy_1796322445165.jpg',
    })),
  ];

  return (
    <div className="pt-28 pb-24 px-6 bg-[#FAF7F2] dark:bg-[#050D1E] min-h-screen">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
            Client Success Stories
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
            Deep Dives &amp; Case Studies
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
            Examine the bottlenecks, architectural strategies, and operational outcomes behind our featured engagements.
          </p>
        </div>

        <div className="space-y-10">
          {combinedCases.map((c) => {
            const expanded = expandedId === c.uid;
            return (
              <article key={c.uid} className="surface-card overflow-hidden">
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#0A1D3B]">
                  <img
                    src={c.image}
                    alt={c.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-7 md:p-10 space-y-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                      {c.subtitle}
                    </p>
                    <h2 className="text-2xl md:text-3xl font-extrabold text-[#0A1D3B] dark:text-white mt-1">
                      {c.title}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                    <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                        The Problem
                      </h3>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{c.problem}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-[#E2B84B]">
                        Our Solution
                      </h3>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{c.approach}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Outcome
                      </h3>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                        {c.outcome}
                      </p>
                    </div>
                  </div>

                  {expanded && (
                    <div className="p-5 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#C6972C]/40 space-y-4">
                      <p className="text-sm text-[#0A1D3B] dark:text-slate-200 leading-relaxed">
                        {c.summary}
                      </p>
                      <Link to="/free-audit" className="btn-primary text-xs">
                        Request a Strategy Audit for Your Brand
                      </Link>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : c.uid)}
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-[#E2B84B] hover:text-[#9E7416] cursor-pointer"
                  >
                    {expanded ? 'Hide Executive Summary' : 'Read Executive Summary'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
