import { Service, ScannerQuestion } from './types';

export const SERVICES: Service[] = [
  {
    id: 'web-design',
    title: 'Website Design & Engineering',
    description:
      'Conversion-first corporate websites, SaaS portals, and landing systems engineered for speed, accessibility, and lead capture.',
    icon: 'Layout',
    featured: true,
  },
  {
    id: 'diagnostics',
    title: 'Digital Diagnostics & Growth Audits',
    description:
      'Comprehensive technical, SEO, conversion, and competitive evaluations paired with actionable 30/60/90-day implementation plans.',
    icon: 'ScanLine',
    featured: true,
  },
  {
    id: 'paid-ads',
    title: 'Paid Media & Performance Acquisition',
    description:
      'Disciplined campaign architectures across Meta, Google Search, and LinkedIn built around qualified pipeline rather than vanity clicks.',
    icon: 'Target',
    featured: true,
  },
  {
    id: 'seo',
    title: 'Technical SEO & Search Authority',
    description:
      'Structured metadata, crawl optimisation, schema architecture, and intent-driven content hubs that earn durable organic traffic.',
    icon: 'Search',
  },
  {
    id: 'branding',
    title: 'Brand Identity & Executive Creative',
    description:
      'Cohesive visual systems, editorial storytelling, and high-trust digital branding tailored for premium market positioning.',
    icon: 'Palette',
  },
  {
    id: 'sm-marketing',
    title: 'Social Media & Automated Lead Funnels',
    description:
      'End-to-end social management paired with WhatsApp, CRM, and email capture workflows that convert attention into conversations.',
    icon: 'TrendingUp',
  },
];

export const INDUSTRIES_SERVED = [
  {
    name: 'Technology & SaaS',
    detail: 'Product positioning, onboarding funnels, and technical demand capture.',
    icon: 'Cpu',
  },
  {
    name: 'Professional & Advisory Firms',
    detail: 'Executive credibility, automated consultation booking, and search authority.',
    icon: 'Briefcase',
  },
  {
    name: 'E-Commerce & Retail',
    detail: 'Checkout UX optimisation, product storytelling, and full-funnel ROAS tracking.',
    icon: 'ShoppingBag',
  },
  {
    name: 'Real Estate & Architecture',
    detail: 'High-trust portfolio showcases paired with WhatsApp & CRM buyer qualification.',
    icon: 'Building2',
  },
  {
    name: 'Healthcare & Wellness',
    detail: 'Patient acquisition systems, local search visibility, and compliant conversion flows.',
    icon: 'HeartPulse',
  },
  {
    name: 'Education & Training',
    detail: 'Cohort enrollment funnels, webinar pipelines, and brand trust architecture.',
    icon: 'GraduationCap',
  },
];

export const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Diagnose & Audit',
    description:
      'We inspect live website performance, technical SEO, tracking instrumentation, and competitive positioning to expose hidden conversion leaks.',
  },
  {
    step: '02',
    title: 'Architect Strategy',
    description:
      'We define clear acquisition objectives, buyer journeys, messaging pillars, and a sequenced 30/60/90-day execution roadmap.',
  },
  {
    step: '03',
    title: 'Engineer & Launch',
    description:
      'Our specialists build high-converting web experiences, analytics attribution, studio visuals, and targeted paid/organic campaigns.',
  },
  {
    step: '04',
    title: 'Measure & Compound',
    description:
      'Weekly telemetry reviews tighten cost per acquisition, eliminate friction, and scale the channels driving verified revenue.',
  },
];

export const LOCAL_FALLBACK_IMAGES = [
  '/assets/images/project_digital_platform_1796322445939.jpg',
  '/assets/images/usecase_growth_strategy_1796322445165.jpg',
  '/assets/images/usecase_automation_lab_1796322445083.jpg',
  '/assets/images/project_creative_studio_1796322445171.jpg',
  '/assets/images/hero_navy_studio_1796322445239.jpg',
  '/assets/images/about_leadership_team_1796322445700.jpg',
];

export const SCANNER_QUESTIONS: ScannerQuestion[] = [
  {
    id: 1,
    question: 'How often do you post on social media?',
    options: [
      { label: 'Daily', score: 90, category: 'social' },
      { label: 'Weekly', score: 60, category: 'social' },
      { label: 'Rarely', score: 30, category: 'social' },
      { label: 'Never', score: 0, category: 'social' },
    ],
  },
  {
    id: 2,
    question: 'Do you currently run paid advertisements?',
    options: [
      { label: 'Yes, consistently', score: 95, category: 'leads' },
      { label: 'Sometimes', score: 60, category: 'leads' },
      { label: 'Rarely', score: 30, category: 'leads' },
      { label: 'Never', score: 0, category: 'leads' },
    ],
  },
  {
    id: 3,
    question: 'Does your business have a website?',
    options: [
      { label: 'Yes, and it performs well', score: 95, category: 'website' },
      { label: 'Yes, but it needs improvement', score: 50, category: 'website' },
      { label: 'No website yet', score: 0, category: 'website' },
    ],
  },
];
