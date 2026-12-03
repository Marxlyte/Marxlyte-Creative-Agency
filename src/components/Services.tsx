import React from 'react';
import { Link } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { SERVICES } from '../constants';
import { useCms } from '../context/CmsContext';
import { Reveal } from './MotionPrimitives';

export default function Services({ limit }: { limit?: number }) {
  const { cms } = useCms();

  const items =
    cms.services.length > 0
      ? cms.services
      : SERVICES.map((s, idx) => ({
          id: idx + 1,
          slug: s.id,
          title: s.title,
          description: s.description,
          icon: s.icon,
          deliverables: [],
          featured: Boolean(s.featured),
          isPublished: true,
          sortOrder: idx + 1,
        }));

  const visibleServices = limit ? items.slice(0, limit) : items;

  return (
    <section
      id="services"
      className="py-20 lg:py-24 px-6 bg-[#FAF7F2] dark:bg-[#0A1733] border-b border-[#E5E0D5] dark:border-[#1E3563]"
    >
      <div className="max-w-7xl mx-auto">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
              Core Capabilities
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white leading-tight">
              Disciplined Digital Services Engineered for Pipeline Growth.
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
              Every service tier is structured around measurable buyer journeys, technical clarity, and accountable ROI.
            </p>
          </div>
          {limit ? (
            <Link
              to="/services"
              className="btn-primary px-6 py-3 text-xs uppercase tracking-wider"
            >
              Explore All Services
            </Link>
          ) : (
            <Link
              to="/free-audit"
              className="btn-primary px-6 py-3 text-xs uppercase tracking-wider"
            >
              Request Custom Proposal
            </Link>
          )}
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleServices.map((service, idx) => {
            const Icon = (Icons as Record<string, any>)[service.icon] || Icons.Compass;
            return (
              <div key={service.id} className="h-full">
                <Reveal delay={idx * 0.04} className="h-full">
                  <article className="surface-card p-7 h-full flex flex-col justify-between group">
                    <div className="space-y-4">
                      <div className="w-12 h-12 rounded-xl bg-[#FAF7F2] dark:bg-[#142D57] border border-[#E5E0D5] dark:border-[#1E3563] text-[#9E7416] dark:text-[#E2B84B] flex items-center justify-center group-hover:bg-[#0A1D3B] group-hover:text-[#E2B84B] dark:group-hover:bg-[#C6972C] dark:group-hover:text-[#050D1E] transition-colors duration-200">
                        <Icon className="w-6 h-6" />
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-xl font-bold tracking-tight text-[#0A1D3B] dark:text-white group-hover:text-[#9E7416] dark:group-hover:text-[#E2B84B] transition-colors">
                          {service.title}
                        </h3>
                        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                          {service.description}
                        </p>
                      </div>

                      {Array.isArray(service.deliverables) && service.deliverables.length > 0 && (
                        <ul className="pt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 border-t border-[#E5E0D5] dark:border-[#1E3563]">
                          {service.deliverables.slice(0, 4).map((del, dIdx) => (
                            <li key={dIdx} className="flex items-center gap-2">
                              <Icons.Check className="w-3.5 h-3.5 text-[#9E7416] dark:text-[#E2B84B] shrink-0" />
                              <span>{del}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="pt-6 mt-4 border-t border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between">
                      <Link
                        to="/free-audit"
                        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-[#E2B84B] hover:text-[#9E7416]"
                      >
                        Scope This Service
                        <Icons.ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
