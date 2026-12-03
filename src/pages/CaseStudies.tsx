import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CaseStudies() {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  const cases = [
    {
      title: 'Scaling a Local Service Business',
      problem: 'Zero online presence, relying entirely on word-of-mouth.',
      strategy: 'Full SMM overhaul + Targeted Meta Ads + Lead Gen Funnel.',
      results: 'Generated 120+ qualified leads in the first 30 days.',
      breakdown: 'We rebuilt their local search footprint, launched high-intent Meta lead campaigns, and automated WhatsApp follow-ups to convert 34% of inbound inquiries.',
      image: 'https://picsum.photos/seed/case1/800/400'
    },
    {
      title: 'E-commerce Brand Explosion',
      problem: 'High traffic but low conversion and weak brand trust.',
      strategy: 'Premium Content Creation + PR Campaign + Website Optimization.',
      results: 'Conversion rate jumped from 1.2% to 4.5% in 60 days.',
      breakdown: 'By pairing studio-grade product reels with streamlined checkout UX and targeted retargeting sequences, average order value rose by 28% alongside conversion.',
      image: 'https://picsum.photos/seed/case2/800/400'
    }
  ];

  return (
    <div className="pt-32 pb-24 px-6 bg-bg-main">
      <div className="max-w-5xl mx-auto space-y-16">
        <div className="space-y-4">
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter">CASE <span className="text-primary-light">STUDIES.</span></h1>
          <p className="text-xl text-text-secondary">Deep dives into how we solve complex growth problems.</p>
        </div>

        <div className="space-y-12">
          {cases.map((c, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="glass-card overflow-hidden hover:border-primary/60 transition-colors"
            >
              <div className="aspect-video w-full overflow-hidden">
                <img src={c.image} alt={c.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div className="p-8 md:p-12 space-y-8">
                <h2 className="text-3xl md:text-4xl font-bold">{c.title}</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-red-400 uppercase tracking-widest">The Problem</h4>
                    <p className="text-text-secondary">{c.problem}</p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-primary-light uppercase tracking-widest">The Strategy</h4>
                    <p className="text-text-secondary">{c.strategy}</p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-emerald-400 uppercase tracking-widest">The Results</h4>
                    <p className="text-text-secondary">{c.results}</p>
                  </div>
                </div>
                {expandedIdx === idx && (
                  <div className="p-6 rounded-xl bg-bg-secondary border border-border-subtle space-y-4">
                    <p className="text-text-main leading-relaxed">{c.breakdown}</p>
                    <Link to="/contact" className="btn-primary text-sm">
                      Request a Similar Strategy
                    </Link>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                  className="flex items-center gap-2 text-primary-light font-bold group"
                >
                  {expandedIdx === idx ? 'Hide Breakdown' : 'Read Full Case Study'}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
