import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { useCms, type CmsUseCase } from '../context/CmsContext';
import { cn } from '../lib/utils';

export default function UseCases() {
  const { cms } = useCms();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeItem, setActiveItem] = useState<CmsUseCase | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(cms.useCases.map((u) => u.category).filter(Boolean)));
    return ['All', ...unique];
  }, [cms.useCases]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return cms.useCases;
    return cms.useCases.filter((u) => u.category === selectedCategory);
  }, [cms.useCases, selectedCategory]);

  return (
    <div className="pt-28 pb-24 px-6 bg-white dark:bg-[#050D1E] min-h-screen">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
            Digital Use Cases
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
            Practical Solutions to High-Stakes Growth Challenges.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            Explore how Marxlyte resolves visibility leaks, fragmented buyer journeys, and low conversion velocity across industries.
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer',
                  active
                    ? 'bg-[#0A1D3B] dark:bg-[#C6972C] text-white dark:text-[#050D1E] border-[#C6972C]'
                    : 'bg-[#FAF7F2] dark:bg-[#0F2144] text-slate-700 dark:text-slate-200 border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C]'
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="surface-card p-12 text-center text-slate-600 dark:text-slate-300">
            No published use cases match this filter yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((uc) => (
              <article
                key={uc.id}
                className="surface-card overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#0A1D3B]">
                    <img
                      src={uc.imageUrl || '/assets/images/usecase_growth_strategy_1796322445165.jpg'}
                      alt={uc.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6 space-y-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                      {uc.category} · {uc.industry}
                    </p>
                    <h2 className="text-xl font-bold text-[#0A1D3B] dark:text-white leading-snug">
                      {uc.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {uc.summary}
                    </p>

                    <div className="pt-3 border-t border-[#E5E0D5] dark:border-[#1E3563] space-y-2 text-xs">
                      <p className="text-slate-600 dark:text-slate-300">
                        <strong className="text-[#0A1D3B] dark:text-white">Problem:</strong> {uc.problem}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        <strong className="text-[#0A1D3B] dark:text-white">Solution:</strong> {uc.approach}
                      </p>
                      <p className="text-[#9E7416] dark:text-[#E2B84B] font-semibold">
                        <strong>Outcome:</strong> {uc.outcome}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setActiveItem(uc)}
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-[#E2B84B] hover:text-[#9E7416] cursor-pointer"
                  >
                    Read Full Breakdown
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setActiveItem(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] overflow-hidden shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#0A1D3B] relative">
              <img
                src={activeItem.imageUrl || '/assets/images/usecase_growth_strategy_1796322445165.jpg'}
                alt={activeItem.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#0A1D3B]/90 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 md:p-8 space-y-5 text-sm">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                  {activeItem.category} · {activeItem.industry}
                </p>
                <h2 className="text-2xl font-extrabold text-[#0A1D3B] dark:text-white mt-1">
                  {activeItem.title}
                </h2>
              </div>
              <div>
                <h3 className="font-bold text-[#0A1D3B] dark:text-white">Problem Solved</h3>
                <p className="text-slate-600 dark:text-slate-300 mt-1">{activeItem.problem}</p>
              </div>
              <div>
                <h3 className="font-bold text-[#0A1D3B] dark:text-white">Marxlyte Approach</h3>
                <p className="text-slate-600 dark:text-slate-300 mt-1">{activeItem.approach}</p>
              </div>
              <div>
                <h3 className="font-bold text-[#9E7416] dark:text-[#E2B84B]">Outcome &amp; Impact</h3>
                <p className="text-slate-700 dark:text-slate-200 mt-1">{activeItem.outcome}</p>
              </div>
              <div className="pt-2">
                <Link to="/free-audit" className="btn-primary text-xs">
                  Request Strategy Tailored to This Use Case
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
