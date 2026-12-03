import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, Moon, Sun, X, ArrowRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const primaryLinks = [
    { name: 'Home', path: '/' },
    { name: 'Services', path: '/services' },
    { name: 'Use Cases', path: '/use-cases' },
    { name: 'Portfolio', path: '/portfolio' },
    { name: 'Scan Business', path: '/scan' },
  ];

  const drawerLinks = [
    ...primaryLinks,
    { name: 'Case Studies', path: '/case-studies' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        isScrolled
          ? 'bg-white/92 dark:bg-[#050D1E]/92 backdrop-blur-xl border-b border-[#E5E0D5] dark:border-[#1E3563] py-3 shadow-sm'
          : 'bg-white/70 dark:bg-[#050D1E]/75 backdrop-blur-md py-3.5 border-b border-transparent'
      )}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand Identity (Left) */}
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 rounded-xl bg-white p-0.5 flex items-center justify-center ring-1 ring-[#C6972C]/50 shadow-sm overflow-hidden transition-transform duration-200 group-hover:scale-105">
            <img
              src="/assets/aistudio/FB_IMG_1733792030904_936f0b07.jpg"
              alt="Marxlyte Digital Logo"
              className="w-full h-full object-contain"
              decoding="async"
            />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white whitespace-nowrap shrink-0">
            MARXLYTE
          </span>
        </Link>

        {/* Core Navigation Links (Center) */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-7">
          {primaryLinks.map((link) => {
            const active = location.pathname === link.path;
            return (
              <Link
                key={link.name}
                to={link.path}
                className={cn(
                  'nav-link text-[13px] font-semibold tracking-wide whitespace-nowrap shrink-0',
                  active
                    ? 'text-[#9E7416] dark:text-[#E2B84B]'
                    : 'text-slate-700 dark:text-slate-200 hover:text-[#0A1D3B] dark:hover:text-[#E2B84B]'
                )}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions: Theme Switcher + Primary CTA */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-10 h-10 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] bg-[#FAF7F2] dark:bg-[#0F2144] text-[#0A1D3B] dark:text-[#E2B84B] flex items-center justify-center hover:border-[#C6972C] transition-colors cursor-pointer shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <Link
            to="/free-audit"
            className="btn-primary text-xs uppercase tracking-wider px-5 py-2.5 gap-2"
          >
            Get Free Audit
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mobile Actions */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-9 h-9 rounded-lg border border-[#E5E0D5] dark:border-[#1E3563] bg-[#FAF7F2] dark:bg-[#0F2144] text-[#0A1D3B] dark:text-[#E2B84B] flex items-center justify-center cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-lg text-[#0A1D3B] dark:text-white hover:bg-[#FAF7F2] dark:hover:bg-[#0F2144] transition-colors cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-white dark:bg-[#0A1733] border-b border-[#E5E0D5] dark:border-[#1E3563] overflow-hidden"
          >
            <div className="flex flex-col gap-3 px-6 py-6">
              {drawerLinks.map((link) => {
                const active = location.pathname === link.path;
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      'py-2 text-base font-bold tracking-tight transition-colors',
                      active
                        ? 'text-[#9E7416] dark:text-[#E2B84B]'
                        : 'text-[#0A1D3B] dark:text-slate-100 hover:text-[#9E7416] dark:hover:text-[#E2B84B]'
                    )}
                  >
                    {link.name}
                  </Link>
                );
              })}

              <div className="pt-3 border-t border-[#E5E0D5] dark:border-[#1E3563] grid grid-cols-2 gap-3">
                <Link
                  to="/scan"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-3 px-4 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] text-center text-sm font-bold text-[#0A1D3B] dark:text-white"
                >
                  Scan Website
                </Link>
                <Link
                  to="/free-audit"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="btn-primary py-3 px-4 text-sm text-center"
                >
                  Free Audit
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
