import React, { useState } from 'react';
import {
  Facebook,
  Instagram,
  Linkedin,
  MessageCircle,
  Share2,
  X,
  Youtube,
} from 'lucide-react';
import { useCms } from '../context/CmsContext';
import { cn } from '../lib/utils';

function XBrandIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default function FloatingSocials() {
  const { cms } = useCms();
  const [mobileOpen, setMobileOpen] = useState(false);

  const social = cms.settings?.socialLinks || {};
  const whatsappClean = String(cms.settings?.whatsappNumber || '2347063849067').replace(/[^\d]/g, '');

  const links = [
    {
      name: 'LinkedIn',
      href: social.linkedin,
      icon: Linkedin,
      accent: 'hover:text-[#0A66C2] dark:hover:text-[#60A5FA]',
    },
    {
      name: 'Instagram',
      href: social.instagram,
      icon: Instagram,
      accent: 'hover:text-[#E1306C]',
    },
    {
      name: 'Facebook',
      href: social.facebook,
      icon: Facebook,
      accent: 'hover:text-[#1877F2]',
    },
    {
      name: 'X',
      href: social.x,
      icon: XBrandIcon,
      accent: 'hover:text-[#0A1D3B] dark:hover:text-[#E2B84B]',
    },
    {
      name: 'YouTube',
      href: social.youtube,
      icon: Youtube,
      accent: 'hover:text-[#FF0000]',
    },
    {
      name: 'WhatsApp',
      href: whatsappClean ? `https://wa.me/${whatsappClean}` : undefined,
      icon: MessageCircle,
      accent: 'text-emerald-600 dark:text-emerald-400 hover:text-emerald-500',
    },
  ].filter((item) => Boolean(item.href && item.href.trim()));

  if (links.length === 0) return null;

  return (
    <>
      {/* Desktop: Subtle left floating vertical dock */}
      <aside
        aria-label="Marxlyte Social Channels"
        className="hidden xl:flex fixed left-5 bottom-8 z-40 flex-col items-center gap-1.5 p-2 rounded-2xl bg-white/90 dark:bg-[#0F2144]/90 backdrop-blur-md border border-[#E5E0D5] dark:border-[#1E3563] shadow-lg"
      >
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.name}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit Marxlyte on ${item.name}`}
              title={item.name}
              className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-[#FAF7F2] dark:hover:bg-[#17366B] transition-all duration-200 hover:-translate-y-0.5',
                item.accent
              )}
            >
              <Icon className="w-4 h-4" />
            </a>
          );
        })}
      </aside>

      {/* Mobile & Tablet: Compact non-obstructive expandable corner button */}
      <div className="xl:hidden fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2">
        {mobileOpen && (
          <div className="flex flex-col gap-1.5 p-2 rounded-2xl bg-white/95 dark:bg-[#0F2144]/95 backdrop-blur-md border border-[#E5E0D5] dark:border-[#1E3563] shadow-xl">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit Marxlyte on ${item.name}`}
                  className={cn(
                    'flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#FAF7F2] dark:hover:bg-[#17366B]',
                    item.accent
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </a>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close social channels' : 'Open social channels'}
          className="w-11 h-11 rounded-full bg-[#0A1D3B] dark:bg-[#C6972C] text-white dark:text-[#050D1E] border border-[#C6972C]/50 shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Share2 className="w-4 h-4" />}
        </button>
      </div>
    </>
  );
}
