import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight, ScanLine, ShieldCheck } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ParallaxFrame } from './MotionPrimitives';

export default function Hero() {
  const { cms } = useCms();
  const prefersReduced = useReducedMotion();
  const s = cms.settings;

  return (
    <section className="relative pt-28 pb-20 lg:pt-36 lg:pb-28 overflow-hidden bg-white dark:bg-[#050D1E] border-b border-[#E5E0D5] dark:border-[#1E3563]">
      {/* Subtle architectural navy & soft cream ambient surface */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 82% 18%, rgba(198, 151, 44, 0.12), transparent 44%), radial-gradient(circle at 10% 85%, rgba(10, 29, 59, 0.08), transparent 48%)',
        }}
      />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Narrative Column */}
          <div className="lg:col-span-6 space-y-8">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
              {s.heroEyebrow}
            </p>

            <motion.h1
              initial={prefersReduced ? false : { opacity: 0.95, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] text-[#0A1D3B] dark:text-white"
            >
              {s.heroTitle}
            </motion.h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {s.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/free-audit"
                className="btn-primary px-7 py-3.5 text-sm sm:text-base gap-2.5"
              >
                Get Free Audit
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/scan"
                className="px-6 py-3.5 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] bg-[#FAF7F2] dark:bg-[#0F2144] hover:border-[#C6972C] text-[#0A1D3B] dark:text-white font-bold text-sm sm:text-base inline-flex items-center gap-2.5 transition-all whitespace-nowrap shrink-0"
              >
                <ScanLine className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                Scan My Business
              </Link>
            </div>

            <div className="pt-6 border-t border-[#E5E0D5] dark:border-[#1E3563] grid grid-cols-3 gap-5 max-w-lg">
              {(s.keyStats || []).slice(0, 3).map((stat, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="text-xl sm:text-2xl font-extrabold text-[#0A1D3B] dark:text-[#E2B84B] tabular-nums">
                    {stat.value}
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Overlapping Studio & Analytics Photography */}
          <div className="lg:col-span-6 relative">
            <div className="relative mx-auto max-w-xl lg:max-w-none">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E5E0D5] dark:border-[#1E3563] shadow-2xl bg-[#0A1D3B]">
                <img
                  src="/assets/images/project_digital_platform_1796322445939.jpg"
                  alt="Marxlyte executive digital strategy and growth analytics showcase"
                  className="w-full h-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              </div>

              {/* Inset overlapping creative studio photography with parallax */}
              <ParallaxFrame
                offset={20}
                className="hidden sm:block absolute -bottom-8 -left-6 w-56 md:w-64 aspect-[4/3] rounded-2xl overflow-hidden border-2 border-[#C6972C] shadow-2xl bg-[#0A1D3B]"
              >
                <div className="relative w-full h-full">
                  <img
                    src="/assets/images/hero_navy_studio_1796322445239.jpg"
                    alt="Marxlyte digital strategy workspace"
                    className="w-full h-full object-cover object-right"
                    loading="eager"
                    decoding="async"
                  />
                  {/* Subtle left navy gradient scrim */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-linear-to-r from-[#0A1D3B]/75 via-transparent to-transparent"
                  />
                </div>
              </ParallaxFrame>

              {/* Floating clean evidence caption */}
              <div className="mt-4 sm:mt-0 sm:absolute sm:bottom-4 sm:right-4 px-4 py-3 rounded-xl bg-white/95 dark:bg-[#0A1733]/95 backdrop-blur-md border border-[#E5E0D5] dark:border-[#1E3563] shadow-lg flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[#9E7416] dark:text-[#E2B84B] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#0A1D3B] dark:text-white">
                    Live 9-Pillar Diagnostic Engine
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Web &amp; PDF Audit Reports
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
