import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { useCms } from '../context/CmsContext';

export default function Testimonials() {
  const { cms } = useCms();
  const [index, setIndex] = useState(0);

  const items =
    cms.testimonials.length > 0
      ? cms.testimonials
      : [
          {
            id: 1,
            authorName: 'Sample Partner Review',
            authorRole: 'Executive Leadership',
            companyName: 'Verified Client Placeholder',
            quote:
              'Replacing guesswork with structured diagnostics helped us identify leaking landing pages and align our acquisition channels with measurable pipeline goals.',
            outcome: 'Editable via Admin CMS',
            avatarUrl: '',
            isPublished: true,
            sortOrder: 1,
          },
        ];

  const safeIndex = index % items.length;
  const current = items[safeIndex];

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [items.length]);

  return (
    <section className="py-20 lg:py-24 px-6 bg-white dark:bg-[#050D1E] border-b border-[#E5E0D5] dark:border-[#1E3563] overflow-hidden">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12 space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
            Client Perspectives
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0A1D3B] dark:text-white tracking-tight">
            Trusted by Growing Teams
          </h2>
          <p className="text-slate-600 dark:text-slate-300">
            Feedback and verified partner outcomes managed directly from our CMS.
          </p>
        </div>

        <div className="relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id || safeIndex}
              initial={{ opacity: 0.2, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0.2, x: -20 }}
              transition={{ duration: 0.35 }}
              className="surface-card p-8 md:p-12 bg-[#FAF7F2] dark:bg-[#0F2144] relative"
            >
              <Quote className="w-10 h-10 text-[#C6972C]/35 mb-4" />

              <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
                <div className="shrink-0">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#C6972C]/60 bg-[#0A1D3B] text-[#E2B84B] flex items-center justify-center relative">
                    <span className="text-xl font-black">
                      {current.authorName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>
                    {current.avatarUrl && (
                      <img
                        src={current.avatarUrl}
                        alt={current.authorName}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-5 text-center md:text-left">
                  <p className="text-lg md:text-xl leading-relaxed text-[#0A1D3B] dark:text-slate-100 font-medium">
                    "{current.quote}"
                  </p>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#E5E0D5] dark:border-[#1E3563]">
                    <div>
                      <h4 className="text-base font-bold text-[#0A1D3B] dark:text-white">
                        {current.authorName}
                      </h4>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {current.authorRole}
                        {current.companyName ? ` · ${current.companyName}` : ''}
                      </p>
                    </div>
                    {current.outcome && (
                      <div className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                        {current.outcome}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {items.length > 1 && (
            <div className="flex justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev - 1 + items.length) % items.length)}
                aria-label="Previous testimonial"
                className="p-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] text-[#0A1D3B] dark:text-white hover:border-[#C6972C] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev + 1) % items.length)}
                aria-label="Next testimonial"
                className="p-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] text-[#0A1D3B] dark:text-white hover:border-[#C6972C] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
