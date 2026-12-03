import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Link } from 'react-router-dom';
import { Loader2, Mail, MessageSquare, Phone, Shield } from 'lucide-react';
import Navbar from './components/Navbar';
import FloatingSocials from './components/FloatingSocials';
import Home from './pages/Home';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { CmsProvider, useCms } from './context/CmsContext';

const About = lazy(() => import('./pages/About'));
const ServicesPage = lazy(() => import('./components/Services'));
const UseCases = lazy(() => import('./pages/UseCases'));
const Portfolio = lazy(() => import('./pages/Portfolio'));
const CaseStudies = lazy(() => import('./pages/CaseStudies'));
const Contact = lazy(() => import('./components/Contact'));
const FreeAudit = lazy(() => import('./pages/FreeAudit'));
const BusinessScan = lazy(() => import('./pages/BusinessScan'));
const AuditReportView = lazy(() => import('./pages/AuditReportView'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-white dark:bg-[#050D1E]">
      <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
        <Loader2 className="w-5 h-5 animate-spin text-[#C6972C]" />
        <span className="text-sm font-medium">Loading...</span>
      </div>
    </div>
  );
}

function Footer() {
  const { cms } = useCms();
  const s = cms.settings;
  const whatsappDigits = String(s.whatsappNumber || '2347063849067').replace(/[^\d]/g, '');

  return (
    <footer className="py-16 px-6 bg-[#0A1D3B] text-white border-t border-[#1E3563]">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white p-0.5 flex items-center justify-center ring-1 ring-[#C6972C]/60 overflow-hidden">
                <img
                  src="/assets/aistudio/FB_IMG_1733792030904_936f0b07.jpg"
                  alt="Marxlyte Digital Logo"
                  className="w-full h-full object-contain"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div>
                <span className="text-xl font-black tracking-tight text-white block leading-none">
                  MARXLYTE
                </span>
                <span className="text-[10px] font-bold tracking-[0.2em] text-[#E2B84B] uppercase">
                  Digital Growth
                </span>
              </div>
            </Link>
            <p className="text-sm text-slate-300 leading-relaxed">{s.brandTagline}</p>
          </div>

          {/* Navigation Column */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#E2B84B]">Platform</h3>
            <div className="flex flex-col gap-2 text-sm text-slate-300">
              <Link to="/" className="hover:text-[#E2B84B]">Home</Link>
              <Link to="/services" className="hover:text-[#E2B84B]">Services</Link>
              <Link to="/use-cases" className="hover:text-[#E2B84B]">Use Cases</Link>
              <Link to="/portfolio" className="hover:text-[#E2B84B]">Portfolio</Link>
              <Link to="/case-studies" className="hover:text-[#E2B84B]">Case Studies</Link>
            </div>
          </div>

          {/* Diagnostic Tools Column */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#E2B84B]">
              Diagnostic Tools
            </h3>
            <div className="flex flex-col gap-2 text-sm text-slate-300">
              <Link to="/free-audit" className="hover:text-[#E2B84B]">5-Step Free Audit</Link>
              <Link to="/scan" className="hover:text-[#E2B84B]">Automated Website Scanner</Link>
              <Link to="/about" className="hover:text-[#E2B84B]">About Marxlyte</Link>
              <Link to="/contact" className="hover:text-[#E2B84B]">Schedule Consultation</Link>
            </div>
          </div>

          {/* Contact Column */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#E2B84B]">
              Contact &amp; Channels
            </h3>
            <div className="flex flex-col gap-2.5 text-sm text-slate-300">
              <a
                href={`mailto:${s.contactEmail}`}
                className="inline-flex items-center gap-2 hover:text-[#E2B84B]"
              >
                <Mail className="w-4 h-4 text-[#E2B84B] shrink-0" />
                <span>{s.contactEmail}</span>
              </a>
              <a
                href={`tel:${s.contactPhone}`}
                className="inline-flex items-center gap-2 hover:text-[#E2B84B]"
              >
                <Phone className="w-4 h-4 text-[#E2B84B] shrink-0" />
                <span>{s.contactPhone}</span>
              </a>
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>WhatsApp Direct</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-[#1E3563] flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Marxlyte Digital. All rights reserved.</p>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#E2B84B] transition-colors"
          >
            <Shield className="w-3.5 h-3.5 text-[#E2B84B]" />
            Admin &amp; CMS Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function ScrollProgressBar() {
  useEffect(() => {
    const handleScroll = () => {
      const bar = document.getElementById('scroll-progress');
      if (bar) {
        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = height > 0 ? (winScroll / height) * 100 : 0;
        bar.style.width = `${scrolled}%`;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return <div id="scroll-progress" />;
}

export default function App() {
  return (
    <ThemeProvider>
      <CmsProvider>
        <AdminAuthProvider>
          <Router>
            <ScrollToTop />
            <ScrollProgressBar />
            <div className="min-h-screen flex flex-col bg-white dark:bg-[#050D1E] text-[#0F172A] dark:text-[#F8FAFC] transition-colors duration-300">
              <Navbar />
              <main className="flex-1">
                <Suspense fallback={<PageFallback />}>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/services" element={<div className="pt-20"><ServicesPage /></div>} />
                    <Route path="/use-cases" element={<UseCases />} />
                    <Route path="/portfolio" element={<Portfolio />} />
                    <Route path="/case-studies" element={<CaseStudies />} />
                    <Route path="/contact" element={<div className="pt-20"><Contact /></div>} />
                    <Route path="/free-audit" element={<FreeAudit />} />
                    <Route path="/scan" element={<BusinessScan />} />
                    <Route path="/reports/:reportCode" element={<AuditReportView />} />
                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route path="/admin" element={<AdminDashboard />} />
                  </Routes>
                </Suspense>
              </main>
              <FloatingSocials />
              <Footer />
            </div>
          </Router>
        </AdminAuthProvider>
      </CmsProvider>
    </ThemeProvider>
  );
}
