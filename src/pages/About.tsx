import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Target, Users } from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { ParallaxFrame } from '../components/MotionPrimitives';

export default function About() {
  const { cms } = useCms();
  const s = cms.settings;

  return (
    <div className="pt-28 pb-24 px-6 bg-white dark:bg-[#050D1E] min-h-screen">
      <div className="max-w-7xl mx-auto space-y-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
              About Marxlyte Digital
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white leading-tight">
              Strategy, Engineering &amp; Measurable Brand Authority.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              {s.whatWeDoDescription}
            </p>
            <div className="grid grid-cols-2 gap-6 pt-4 border-t border-[#E5E0D5] dark:border-[#1E3563]">
              {(s.keyStats || []).slice(0, 2).map((st, idx) => (
                <div key={idx}>
                  <div className="text-3xl font-extrabold text-[#9E7416] dark:text-[#E2B84B] tabular-nums">
                    {st.value}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">
                    {st.label}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link to="/free-audit" className="btn-primary text-sm gap-2">
                Get Free Audit
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/scan"
                className="px-6 py-3 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] bg-[#FAF7F2] dark:bg-[#0F2144] text-sm font-bold text-[#0A1D3B] dark:text-white hover:border-[#C6972C]"
              >
                Scan My Business
              </Link>
            </div>
          </div>

          <ParallaxFrame offset={24} className="lg:col-span-6">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E5E0D5] dark:border-[#1E3563] shadow-2xl bg-[#0A1D3B]">
              <img
                src="/assets/images/about_leadership_team_1796322445700.jpg"
                alt="Marxlyte Digital leadership team"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
          </ParallaxFrame>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {[
            {
              icon: Shield,
              title: 'Evidence Over Guesswork',
              desc: 'Every recommendation starts with verified website diagnostics, crawl inspections, and transparent conversion data.',
            },
            {
              icon: Target,
              title: 'Precision Pipeline Design',
              desc: 'We align SEO, creative production, and paid acquisition to attract high-intent buyers rather than empty impressions.',
            },
            {
              icon: Users,
              title: 'Dedicated Executive Partnership',
              desc: 'We collaborate closely with leadership teams to translate complex digital systems into repeatable commercial growth.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="surface-card p-8 bg-[#FAF7F2] dark:bg-[#0F2144] space-y-4"
            >
              <div className="w-12 h-12 rounded-xl bg-white dark:bg-[#142D57] border border-[#E5E0D5] dark:border-[#1E3563] text-[#9E7416] dark:text-[#E2B84B] flex items-center justify-center">
                <item.icon className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-[#0A1D3B] dark:text-white">{item.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
