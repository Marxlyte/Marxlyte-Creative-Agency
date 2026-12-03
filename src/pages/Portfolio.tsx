import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, X } from 'lucide-react';
import { useCms, type CmsProject } from '../context/CmsContext';
import { cn } from '../lib/utils';

export default function Portfolio() {
  const { cms } = useCms();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeProject, setActiveProject] = useState<CmsProject | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(cms.projects.map((p) => p.category).filter(Boolean)));
    return ['All', ...unique];
  }, [cms.projects]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return cms.projects;
    return cms.projects.filter((p) => p.category === selectedCategory);
  }, [cms.projects, selectedCategory]);

  return (
    <div className="pt-28 pb-24 px-6 bg-white dark:bg-[#050D1E] min-h-screen">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
            Work &amp; Portfolio
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
            Projects, Platforms &amp; Digital Transformations.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            Selected websites, automated systems, and multi-channel growth campaigns published from our portfolio CMS.
          </p>
        </div>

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
            No published portfolio projects in this category yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((project) => (
              <article
                key={project.id}
                className="surface-card overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#0A1D3B] relative">
                    <img
                      src={project.imageUrl || '/assets/images/project_digital_platform_1796322445939.jpg'}
                      alt={project.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {project.metricsBadge && (
                      <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-[#0A1D3B]/90 border border-[#C6972C]/60 text-[11px] font-bold text-[#E2B84B]">
                        {project.metricsBadge}
                      </div>
                    )}
                  </div>

                  <div className="p-6 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                      {project.category}
                      {project.clientName ? ` · ${project.clientName}` : ''}
                    </p>
                    <h2 className="text-xl font-bold text-[#0A1D3B] dark:text-white leading-snug">
                      {project.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {project.summary}
                    </p>
                    {Array.isArray(project.tags) && project.tags.length > 0 && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {project.tags.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setActiveProject(project)}
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-[#E2B84B] hover:text-[#9E7416] cursor-pointer"
                  >
                    Inspect Case Study
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  {project.projectUrl && (
                    <a
                      href={project.projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${project.title}`}
                      className="text-slate-500 dark:text-slate-300 hover:text-[#9E7416]"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {activeProject && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setActiveProject(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] overflow-hidden shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#0A1D3B] relative">
              <img
                src={activeProject.imageUrl || '/assets/images/project_digital_platform_1796322445939.jpg'}
                alt={activeProject.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#0A1D3B]/90 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 md:p-8 space-y-5 text-sm">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                  {activeProject.category}
                  {activeProject.clientName ? ` · ${activeProject.clientName}` : ''}
                </p>
                <h2 className="text-2xl font-extrabold text-[#0A1D3B] dark:text-white mt-1">
                  {activeProject.title}
                </h2>
              </div>
              <div>
                <h3 className="font-bold text-[#0A1D3B] dark:text-white">Problem Solved</h3>
                <p className="text-slate-600 dark:text-slate-300 mt-1">{activeProject.problem}</p>
              </div>
              <div>
                <h3 className="font-bold text-[#0A1D3B] dark:text-white">Approach &amp; Execution</h3>
                <p className="text-slate-600 dark:text-slate-300 mt-1">{activeProject.approach}</p>
              </div>
              <div>
                <h3 className="font-bold text-[#9E7416] dark:text-[#E2B84B]">Measurable Outcome</h3>
                <p className="text-slate-700 dark:text-slate-200 mt-1">{activeProject.outcome}</p>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link to="/free-audit" className="btn-primary text-xs">
                  Build a Similar System
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
