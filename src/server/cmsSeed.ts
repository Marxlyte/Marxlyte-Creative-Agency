import { sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  cmsProjects,
  cmsServices,
  cmsSiteSettings,
  cmsTestimonials,
  cmsUseCases,
} from '../db/schema.ts';

let seededChecked = false;

export async function ensureCmsSeeded() {
  if (seededChecked) return;

  try {
    const [settingsCount, servicesCount, useCasesCount, projectsCount, testimonialsCount] =
      await Promise.all([
        db.select({ c: sql<number>`count(*)::int` }).from(cmsSiteSettings),
        db.select({ c: sql<number>`count(*)::int` }).from(cmsServices),
        db.select({ c: sql<number>`count(*)::int` }).from(cmsUseCases),
        db.select({ c: sql<number>`count(*)::int` }).from(cmsProjects),
        db.select({ c: sql<number>`count(*)::int` }).from(cmsTestimonials),
      ]);

    if ((settingsCount[0]?.c ?? 0) === 0) {
      await db
        .insert(cmsSiteSettings)
        .values({
          settingKey: 'main',
          brandTagline: 'Digital Strategy, Engineering & Growth Systems',
          heroEyebrow: 'Technology · Growth Strategy · Digital Transformation',
          heroTitle: 'We Engineer Digital Growth That Commands Attention.',
          heroSubtitle:
            'Marxlyte partners with ambitious organisations to architect high-converting digital platforms, automated audit diagnostics, and measurable acquisition systems.',
          whatWeDoTitle: 'Precision Digital Systems Built for Market Leaders.',
          whatWeDoDescription:
            'We unite conversion-focused web engineering, technical SEO, brand positioning, and paid media orchestration into one accountable growth engine—backed by live diagnostic evidence.',
          ctaTitle: 'Ready to Elevate Your Digital Presence?',
          ctaSubtitle:
            'Launch an instant automated scan of your live website or submit a full business audit brief to receive your tailored growth roadmap.',
          contactEmail: 'marxlyte@gmail.com',
          contactPhone: '+2347063849067',
          whatsappNumber: '2347063849067',
          officeAddress: 'Digital Hub, Innovation District',
          socialLinks: {
            linkedin: 'https://www.linkedin.com',
            instagram: 'https://www.instagram.com',
            facebook: 'https://www.facebook.com',
            x: 'https://x.com',
            youtube: 'https://www.youtube.com',
          },
          keyStats: [
            { label: 'Audit Pillars Evaluated', value: '9 Pillars', note: 'Weighted live diagnostics' },
            { label: 'Automated Report Sections', value: '23 Sections', note: 'Web & PDF deliverables' },
            { label: 'Core Growth Disciplines', value: '10+', note: 'Strategy to execution' },
            { label: 'Client Audit Turnaround', value: '< 2 Min', note: 'Real-time website scan' },
          ],
        })
        .onConflictDoNothing();
    }

    if ((servicesCount[0]?.c ?? 0) === 0) {
      await db.insert(cmsServices).values([
        {
          slug: 'website-design-engineering',
          title: 'Website Design & Engineering',
          description:
            'Conversion-first corporate websites, SaaS portals, and landing systems engineered for speed, accessibility, and lead capture.',
          icon: 'Layout',
          deliverables: ['Responsive Architecture', 'Speed Optimization', 'Conversion Funnels', 'Analytics Instrumentation'],
          featured: true,
          isPublished: true,
          sortOrder: 1,
        },
        {
          slug: 'digital-audits-diagnostics',
          title: 'Digital Diagnostics & Growth Audits',
          description:
            'Comprehensive technical, SEO, conversion, and competitive evaluations paired with actionable 30/60/90-day implementation plans.',
          icon: 'ScanLine',
          deliverables: ['Technical Crawl Audit', 'CRO Leak Analysis', 'Tracking Verification', '90-Day Roadmap'],
          featured: true,
          isPublished: true,
          sortOrder: 2,
        },
        {
          slug: 'paid-advertising-acquisition',
          title: 'Paid Media & Performance Acquisition',
          description:
            'Disciplined campaign architectures across Meta, Google Search, and LinkedIn built around qualified pipeline rather than vanity clicks.',
          icon: 'Target',
          deliverables: ['Campaign Architecture', 'Retargeting Pixels', 'Creative Testing', 'ROAS Attribution'],
          featured: true,
          isPublished: true,
          sortOrder: 3,
        },
        {
          slug: 'seo-search-authority',
          title: 'Technical SEO & Search Authority',
          description:
            'Structured metadata, crawl optimisation, schema architecture, and intent-driven content hubs that earn durable organic traffic.',
          icon: 'Search',
          deliverables: ['On-Page Optimisation', 'Schema & Sitemaps', 'Content Clusters', 'Local Search'],
          featured: false,
          isPublished: true,
          sortOrder: 4,
        },
        {
          slug: 'brand-positioning-creative',
          title: 'Brand Identity & Executive Creative',
          description:
            'Cohesive visual systems, editorial storytelling, and high-trust digital branding tailored for premium market positioning.',
          icon: 'Palette',
          deliverables: ['Visual Identity', 'Messaging Architecture', 'Studio Direction', 'Campaign Assets'],
          featured: false,
          isPublished: true,
          sortOrder: 5,
        },
        {
          slug: 'social-media-lead-engines',
          title: 'Social Media & Automated Lead Funnels',
          description:
            'End-to-end social management paired with WhatsApp, CRM, and email capture workflows that convert attention into conversations.',
          icon: 'TrendingUp',
          deliverables: ['Channel Management', 'Lead Capture Flows', 'CRM Handoff', 'Conversion Copy'],
          featured: false,
          isPublished: true,
          sortOrder: 6,
        },
      ]);
    }

    if ((useCasesCount[0]?.c ?? 0) === 0) {
      await db.insert(cmsUseCases).values([
        {
          slug: 'b2b-lead-capture-modernisation',
          title: 'Automated Lead Qualification & Pipeline Capture',
          category: 'Lead Generation',
          industry: 'B2B & Professional Services',
          status: 'published',
          featured: true,
          summary:
            'Transforming static brochure websites into structured diagnostic and consultation pipelines with instant CRM visibility.',
          problem:
            'Service organisations frequently generate website visits without capturing structured prospect intent, forcing teams into manual back-and-forth qualification.',
          approach:
            'We deploy multi-step intake workflows, instant automated website health scans, and server-side lead routing connected directly to administrative review queues.',
          outcome:
            'Verified Template — Replace or enrich with live client metrics inside Admin CMS.',
          imageUrl: '/assets/images/usecase_growth_strategy_1796322445165.jpg',
          sortOrder: 1,
        },
        {
          slug: 'technical-seo-conversion-overhaul',
          title: 'Search Visibility & Conversion Infrastructure Audit',
          category: 'Conversion Optimization',
          industry: 'E-Commerce & Retail',
          status: 'published',
          featured: true,
          summary:
            'Eliminating broken conversion paths, missing attribution pixels, and slow page bottlenecks before scaling ad spend.',
          problem:
            'Brands investing in paid traffic often lose high-intent buyers due to missing analytics instrumentation, slow mobile response, and unclear above-the-fold calls to action.',
          approach:
            'Our diagnostic engine audits crawlability, metadata, pixel coverage, and form friction, generating a prioritised 30/60/90-day remediation schedule.',
          outcome:
            'Verified Template — Edit or publish custom industry outcomes via Admin CMS.',
          imageUrl: '/assets/images/usecase_automation_lab_1796322445083.jpg',
          sortOrder: 2,
        },
        {
          slug: 'executive-brand-repositioning',
          title: 'Executive Brand Authority & Multi-Channel Growth',
          category: 'Brand Strategy',
          industry: 'Technology & Finance',
          status: 'published',
          featured: true,
          summary:
            'Aligning visual design, editorial storytelling, and targeted acquisition to establish immediate institutional trust.',
          problem:
            'Capable technology and advisory firms often suffer from outdated digital interfaces that undermine enterprise buyer confidence during due diligence.',
          approach:
            'We rebuild the visual identity system, introduce clear case-study storytelling, and unify social channels with conversion-tested landing journeys.',
          outcome:
            'Verified Template — Customise case metrics directly inside Use Case Management.',
          imageUrl: '/assets/images/project_creative_studio_1796322445171.jpg',
          sortOrder: 3,
        },
      ]);
    }

    if ((projectsCount[0]?.c ?? 0) === 0) {
      await db.insert(cmsProjects).values([
        {
          slug: 'marxlyte-diagnostic-audit-platform',
          title: 'Marxlyte Automated Digital Audit & Reporting Engine',
          clientName: 'Marxlyte Internal Platform',
          category: 'Digital Engineering',
          tags: ['TypeScript', 'PostgreSQL', 'Automated Diagnostics', 'PDF Engine'],
          status: 'published',
          featured: true,
          summary:
            'End-to-end live website diagnostic platform evaluating technical health, SEO, conversion readiness, and tracking infrastructure in real time.',
          problem:
            'Manual website audits took days of repetitive inspection before teams could deliver structured recommendations to prospective partners.',
          approach:
            'Engineered a secure live crawler, 9-pillar weighted scoring engine, interactive report viewer, and automated multi-page PDF generator.',
          outcome:
            'Delivers 23-section evidence-backed audit reports and persistent administrative workflows in under two minutes.',
          metricsBadge: '9-Pillar Live Diagnostic',
          imageUrl: '/assets/images/project_digital_platform_1796322445939.jpg',
          projectUrl: '',
          sortOrder: 1,
        },
        {
          slug: 'local-service-lead-funnel-case',
          title: 'Local Service Lead Generation & Acquisition Architecture',
          clientName: 'Service Sector Showcase',
          category: 'Lead Generation',
          tags: ['Paid Media', 'WhatsApp Funnel', 'Search Authority'],
          status: 'published',
          featured: true,
          summary:
            'Structured local search positioning, high-intent Meta lead campaigns, and instant WhatsApp qualification workflows.',
          problem:
            'Heavy reliance on offline word-of-mouth left digital demand uncaptured and created unpredictable monthly inquiry volume.',
          approach:
            'Rebuilt service landing architecture, deployed targeted paid campaigns, and streamlined rapid response follow-up sequences.',
          outcome:
            'Showcase Project — Update with verified client campaign figures in Admin CMS.',
          metricsBadge: 'Showcase Case Study',
          imageUrl: '/assets/images/usecase_growth_strategy_1796322445165.jpg',
          projectUrl: '',
          sortOrder: 2,
        },
        {
          slug: 'brand-studio-production-system',
          title: 'Editorial Brand Identity & Studio Production System',
          clientName: 'Brand Transformation Showcase',
          category: 'Branding & Creative',
          tags: ['Brand Design', 'Editorial Video', 'Conversion UX'],
          status: 'published',
          featured: true,
          summary:
            'Cohesive creative direction pairing documentary studio production with high-trust digital storefront UX.',
          problem:
            'Fragmented visual messaging reduced buyer confidence and depressed checkout and consultation completion rates.',
          approach:
            'Produced structured visual assets, simplified buyer navigation paths, and introduced trust signals near decision points.',
          outcome:
            'Showcase Project — Edit or replace with live portfolio engagements in Admin CMS.',
          metricsBadge: 'Showcase Case Study',
          imageUrl: '/assets/images/project_creative_studio_1796322445171.jpg',
          projectUrl: '',
          sortOrder: 3,
        },
      ]);
    }

    if ((testimonialsCount[0]?.c ?? 0) === 0) {
      await db.insert(cmsTestimonials).values([
        {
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
        {
          authorName: 'Sample Growth Partner',
          authorRole: 'Operations Director',
          companyName: 'Commercial Showcase',
          quote:
            'The combination of technical website auditing, conversion copy, and transparent reporting gave our team full visibility from first click to consultation.',
          outcome: 'Editable via Admin CMS',
          avatarUrl: '',
          isPublished: true,
          sortOrder: 2,
        },
      ]);
    }

    seededChecked = true;
  } catch (err) {
    console.error('CMS seed check error:', err);
  }
}
