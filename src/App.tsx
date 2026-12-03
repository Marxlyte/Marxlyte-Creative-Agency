import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import About from './pages/About';
import ServicesPage from './components/Services';
import Portfolio from './pages/Portfolio';
import CaseStudies from './pages/CaseStudies';
import Contact from './components/Contact';

function Footer() {
  return (
    <footer className="py-12 px-6 border-t border-border-subtle bg-bg-secondary">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-12 h-12 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-lg shadow-primary/25 ring-1 ring-primary/40 overflow-hidden">
            <img
              src="/assets/aistudio/FB_IMG_1733792030904_936f0b07.jpg"
              alt="Marxlyte Digital Marketers Logo"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <span className="text-2xl font-black tracking-tighter text-white block leading-none">MARXLYTE</span>
            <span className="text-[11px] font-bold tracking-[0.2em] text-text-secondary uppercase">Digital Marketers</span>
          </div>
        </Link>
        <p className="text-text-secondary text-sm">© 2026 Marxlyte Digital Marketers. All rights reserved.</p>
        <div className="flex gap-6 text-text-secondary text-sm">
          <Link to="/services" className="hover:text-primary-light transition-colors">Services</Link>
          <Link to="/portfolio" className="hover:text-primary-light transition-colors">Portfolio</Link>
          <Link to="/contact" className="hover:text-primary-light transition-colors">Contact</Link>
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

function GlobalEffects() {
  const location = useLocation();

  useEffect(() => {
    // Intersection Observer for animations
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('show');
        }
      });
    }, { threshold: 0.1 });

    // Find all sections and add 'animate' class if not present, then observe
    const sections = document.querySelectorAll('section, .animate-reveal');
    sections.forEach(s => {
      s.classList.add('animate');
      observer.observe(s);
    });

    return () => observer.disconnect();
  }, [location.pathname]);

  useEffect(() => {
    // Scroll progress bar
    const handleScroll = () => {
      const bar = document.getElementById('scroll-progress');
      if (bar) {
        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = (winScroll / height) * 100;
        bar.style.width = scrolled + "%";
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return null;
}

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <GlobalEffects />
      <div id="scroll-progress" />
      <div className="min-h-screen">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/services" element={<div className="pt-20"><ServicesPage /></div>} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/case-studies" element={<CaseStudies />} />
            <Route path="/contact" element={<div className="pt-20"><Contact /></div>} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}
