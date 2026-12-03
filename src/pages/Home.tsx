import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { ArrowRight, CheckCircle2, ExternalLink, X } from 'lucide-react';
import Hero from '../components/Hero';
import Services from '../components/Services';
import BusinessGrowthScanner from '../components/BusinessGrowthScanner';
import ROICalculator from '../components/ROICalculator';
import Testimonials from '../components/Testimonials';
import Contact from '../components/Contact';
import { useCms, type CmsProject, type CmsUseCase } from '../context/CmsContext';
import { INDUSTRIES_SERVED, PROCESS_STEPS } from '../constants';
import { AnimatedMetric, ParallaxFrame, Reveal } from '../components/MotionPrimitives';

export default function Home() {
  const { cms } = useCms();
  const s = cms.settings;

  const [selectedUseCase, setSelectedUseCase] = useState<CmsUseCase | null>(null);
  const [selectedProject, setSelectedProject] = useState<CmsProject | null>(null);

  const featuredUseCases = (
    cms.useCases.filter((u) => u.featured).length > 0
      ? cms.useCases.filter((u) => u.featured)
      : cms.useCases
  ).slice(0, 3);

  const featuredProjects = (
    cms.projects.filter((p) => p.featured).length > 0
      ? cms.projects.filter((p) => p.featured)
      : cms.projects
  ).slice(0, 3);

  return (
    <div className="space-y-0">
      {/* 1. Hero Section */}
      <Hero />

      {/* 2. What We Do & Value Proposition */}
      <section className="py-20 lg:py-24 px-6 bg-white dark:bg-[#050D1E] border-b border-[#E5E0D5] dark:border-[#1E3563]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <ParallaxFrame offset={24} className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E5E0D5] dark:border-[#1E3563] shadow-xl bg-[#0A1D3B]">
              <img
                src="/assets/images/about_leadership_team_1796322445700.jpg"
                alt="Marxlyte leadership strategy consultation"
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
          </ParallaxFrame>

          <Reveal className="lg:col-span-7 space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
              What We Do
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white leading-tight">
              {s.whatWeDoTitle}
            </h2>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              {s.whatWeDoDescription}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                'Evidence-Backed Technical & SEO Diagnostics',
                'Conversion-First Web Design & Funnel Systems',
                'Transparent Attribution & Analytics Instrumentation',
                'Executive Creative & Authority Positioning',
              ].map((item) => (
                <div
                  key={item}
                  className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] flex items-start gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#9E7416] dark:text-[#E2B84B] shrink-0 mt-0.5" />
                  <span className="text-sm font-semibold text-[#0A1D3B] dark:text-slate-100">
                    {item}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-4 pt-2">
              <Link to="/about" className="btn-primary text-sm gap-2">
                About Our Approach
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/use-cases"
                className="px-6 py-3 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] bg-[#FAF7F2] dark:bg-[#0F2144] hover:border-[#C6972C] text-sm font-bold text-[#0A1D3B] dark:text-white transition-colors"
              >
                Explore Use Cases
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3. Core Services Showcase */}
      <Services limit={6} />

      {/* 4. Featured Use Cases */}
      <section className="py-20 lg:py-24 px-6 bg-white dark:bg-[#050D1E] border-b border-[#E5E0D5] dark:border-[#1E3563]">
        <div className="max-w-7xl mx-auto space-y-12">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
                Real-World Applications
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
                How Organisations Deploy Marxlyte
              </h2>
              <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg">
                Structured use cases connecting business bottlenecks to clear digital architecture and measurable outcomes.
              </p>
            </div>
            <Link to="/use-cases" className="btn-primary px-6 py-3 text-xs uppercase tracking-wider">
              View All Use Cases
            </Link>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {featuredUseCases.map((uc, idx) => (
              <div key={uc.id} className="h-full">
                <Reveal delay={idx * 0.05} className="h-full">
                  <article className="surface-card overflow-hidden h-full flex flex-col group">
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#0A1D3B]">
                      <img
                        src={uc.imageUrl || '/assets/images/usecase_growth_strategy_1796322445165.jpg'}
                        alt={uc.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                      <div className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                          {uc.category} · {uc.industry}
                        </p>
                        <h3 className="text-xl font-bold text-[#0A1D3B] dark:text-white leading-snug">
                          {uc.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {uc.summary}
                        </p>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-[#E5E0D5] dark:border-[#1E3563] text-xs">
                        <div>
                          <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Problem Solved:{' '}
                          </span>
                          <span className="text-slate-700 dark:text-slate-200 line-clamp-2">
                            {uc.problem}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedUseCase(uc)}
                          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-[#E2B84B] hover:text-[#9E7416] cursor-pointer"
                        >
                          Inspect Problem &amp; Solution
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Selected Projects & Portfolio Showcase */}
      <section className="py-20 lg:py-24 px-6 bg-[#FAF7F2] dark:bg-[#0A1733] border-b border-[#E5E0D5] dark:border-[#1E3563]">
        <div className="max-w-7xl mx-auto space-y-12">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
                Selected Portfolio
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
                Projects &amp; Delivered Systems
              </h2>
              <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg">
                Featured digital builds, diagnostic engines, and campaign transformations maintained via our Admin CMS.
              </p>
            </div>
            <Link to="/portfolio" className="btn-primary px-6 py-3 text-xs uppercase tracking-wider">
              Full Portfolio
            </Link>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {featuredProjects.map((proj, idx) => (
              <div key={proj.id} className="h-full">
                <Reveal delay={idx * 0.05} className="h-full">
                  <article className="surface-card overflow-hidden h-full flex flex-col group">
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#0A1D3B] relative">
                      <img
                        src={proj.imageUrl || '/assets/images/project_digital_platform_1796322445939.jpg'}
                        alt={proj.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {proj.metricsBadge && (
                        <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-[#0A1D3B]/90 border border-[#C6972C]/60 text-[11px] font-bold text-[#E2B84B]">
                          {proj.metricsBadge}
                        </div>
                      )}
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                          {proj.category}
                          {proj.clientName ? ` · ${proj.clientName}` : ''}
                        </p>
                        <h3 className="text-xl font-bold text-[#0A1D3B] dark:text-white leading-snug">
                          {proj.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {proj.summary}
                        </p>
                        {Array.isArray(proj.tags) && proj.tags.length > 0 && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                            {proj.tags.join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedProject(proj)}
                          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-[#E2B84B] hover:text-[#9E7416] cursor-pointer"
                        >
                          Project Breakdown
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        {proj.projectUrl && (
                          <a
                            href={proj.projectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${proj.title}`}
                            className="text-slate-500 dark:text-slate-300 hover:text-[#9E7416]"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Key Statistics & Benchmarks Band (Deep Navy + Gold) */}
      <section className="py-16 lg:py-20 px-6 bg-[#0A1D3B] text-white border-b border-[#1E3563]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {(s.keyStats || []).map((stat, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-[#0F274F]/70 border border-[#C6972C]/30 space-y-2"
              >
                <div className="text-3xl sm:text-4xl font-extrabold text-[#E2B84B] tabular-nums">
                  <AnimatedMetric value={stat.value} />
                </div>
                <div className="text-sm font-bold text-white">{stat.label}</div>
                {stat.note && <div className="text-xs text-slate-300">{stat.note}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Industries Served & 4-Step Process */}
      <section className="py-20 lg:py-24 px-6 bg-white dark:bg-[#050D1E] border-b border-[#E5E0D5] dark:border-[#1E3563]">
        <div className="max-w-7xl mx-auto space-y-20">
          {/* Industries */}
          <div className="space-y-10">
            <Reveal className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
                Industries We Serve
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
                Sector-Specific Digital Execution
              </h2>
              <p className="text-slate-600 dark:text-slate-300">
                Tailored positioning, acquisition, and conversion engineering across B2B and consumer verticals.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {INDUSTRIES_SERVED.map((ind) => {
                const Icon = (Icons as Record<string, any>)[ind.icon] || Icons.Building2;
                return (
                  <div key={ind.name} className="surface-card p-6 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF7F2] dark:bg-[#142D57] border border-[#E5E0D5] dark:border-[#1E3563] text-[#9E7416] dark:text-[#E2B84B] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-[#0A1D3B] dark:text-white">{ind.name}</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300">{ind.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-Step Process */}
          <div className="space-y-10 pt-10 border-t border-[#E5E0D5] dark:border-[#1E3563]">
            <Reveal className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
                Our Process &amp; Approach
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
                From Audit Evidence to Compounding Growth
              </h2>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {PROCESS_STEPS.map((step) => (
                <div
                  key={step.step}
                  className="surface-card p-6 bg-[#FAF7F2] dark:bg-[#0F2144] space-y-4"
                >
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0A1D3B] dark:bg-[#C6972C] text-[#E2B84B] dark:text-[#050D1E] font-mono text-sm font-bold">
                    {step.step}
                  </div>
                  <h3 className="text-lg font-bold text-[#0A1D3B] dark:text-white">{step.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Live Automated Business Scanner & ROI Calculator */}
      <BusinessGrowthScanner />
      <ROICalculator />

      {/* 9. Client Success Stories & Testimonials */}
      <Testimonials />

      {/* 10. High-Impact Call to Action */}
      <section className="py-20 px-6 bg-[#0A1D3B] text-white border-t border-[#1E3563]">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#E2B84B]">
            Take Action Today
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            {s.ctaTitle}
          </h2>
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {s.ctaSubtitle}
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link to="/free-audit" className="btn-gold px-8 py-3.5 text-sm sm:text-base gap-2">
              Start 5-Step Free Audit
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/scan"
              className="px-7 py-3.5 rounded-xl border border-white/25 hover:border-[#E2B84B] text-white font-bold text-sm sm:text-base transition-colors"
            >
              Run Instant Website Scan
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Form Section */}
      <Contact />

      {/* Use Case Detail Modal */}
      {selectedUseCase && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedUseCase(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] overflow-hidden shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#0A1D3B] relative">
              <img
                src={selectedUseCase.imageUrl || '/assets/images/usecase_growth_strategy_1796322445165.jpg'}
                alt={selectedUseCase.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedUseCase(null)}
                aria-label="Close details"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#0A1D3B]/90 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 md:p-8 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                  {selectedUseCase.category} · {selectedUseCase.industry}
                </p>
                <h3 className="text-2xl font-extrabold text-[#0A1D3B] dark:text-white mt-1">
                  {selectedUseCase.title}
                </h3>
              </div>
              <div className="space-y-4 text-sm">
                <div>
                  <h4 className="font-bold text-[#0A1D3B] dark:text-white">The Challenge</h4>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{selectedUseCase.problem}</p>
                </div>
                <div>
                  <h4 className="font-bold text-[#0A1D3B] dark:text-white">Our Approach &amp; Solution</h4>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{selectedUseCase.approach}</p>
                </div>
                <div>
                  <h4 className="font-bold text-[#9E7416] dark:text-[#E2B84B]">Measured Outcome</h4>
                  <p className="text-slate-700 dark:text-slate-200 mt-1">{selectedUseCase.outcome}</p>
                </div>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link to="/free-audit" className="btn-primary text-xs">
                  Apply This Solution to Your Business
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Project Detail Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] overflow-hidden shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#0A1D3B] relative">
              <img
                src={selectedProject.imageUrl || '/assets/images/project_digital_platform_1796322445939.jpg'}
                alt={selectedProject.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#0A1D3B]/90 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 md:p-8 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                  {selectedProject.category}
                  {selectedProject.clientName ? ` · ${selectedProject.clientName}` : ''}
                </p>
                <h3 className="text-2xl font-extrabold text-[#0A1D3B] dark:text-white mt-1">
                  {selectedProject.title}
                </h3>
              </div>
              <div className="space-y-4 text-sm">
                <div>
                  <h4 className="font-bold text-[#0A1D3B] dark:text-white">Problem Solved</h4>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{selectedProject.problem}</p>
                </div>
                <div>
                  <h4 className="font-bold text-[#0A1D3B] dark:text-white">Architecture &amp; Execution</h4>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{selectedProject.approach}</p>
                </div>
                <div>
                  <h4 className="font-bold text-[#9E7416] dark:text-[#E2B84B]">Outcome</h4>
                  <p className="text-slate-700 dark:text-slate-200 mt-1">{selectedProject.outcome}</p>
                </div>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link to="/free-audit" className="btn-primary text-xs">
                  Request Similar Build
                </Link>
                {selectedProject.projectUrl && (
                  <a
                    href={selectedProject.projectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] text-xs font-bold text-[#0A1D3B] dark:text-white inline-flex items-center gap-1.5"
                  >
                    Visit Project
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
