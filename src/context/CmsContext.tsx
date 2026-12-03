import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface CmsKeyStat {
  label: string;
  value: string;
  note?: string;
}

export interface CmsSocialLinks {
  linkedin?: string;
  instagram?: string;
  facebook?: string;
  x?: string;
  youtube?: string;
}

export interface CmsSiteSettings {
  id?: number;
  settingKey?: string;
  brandTagline: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  whatWeDoTitle: string;
  whatWeDoDescription: string;
  ctaTitle: string;
  ctaSubtitle: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  officeAddress: string;
  socialLinks: CmsSocialLinks;
  keyStats: CmsKeyStat[];
}

export interface CmsService {
  id: number;
  slug: string;
  title: string;
  description: string;
  icon: string;
  deliverables: string[];
  featured: boolean;
  isPublished: boolean;
  sortOrder: number;
}

export interface CmsUseCase {
  id: number;
  slug: string;
  title: string;
  category: string;
  industry: string;
  status: 'published' | 'draft' | 'archived';
  featured: boolean;
  summary: string;
  problem: string;
  approach: string;
  outcome: string;
  imageUrl: string;
  sortOrder: number;
  createdAt?: string;
}

export interface CmsProject {
  id: number;
  slug: string;
  title: string;
  clientName: string;
  category: string;
  tags: string[];
  status: 'published' | 'draft' | 'archived';
  featured: boolean;
  summary: string;
  problem: string;
  approach: string;
  outcome: string;
  metricsBadge: string;
  imageUrl: string;
  projectUrl: string;
  sortOrder: number;
  createdAt?: string;
}

export interface CmsTestimonial {
  id: number;
  authorName: string;
  authorRole: string;
  companyName: string;
  quote: string;
  outcome: string;
  avatarUrl: string;
  isPublished: boolean;
  sortOrder: number;
}

export interface PublicCmsPayload {
  settings: CmsSiteSettings;
  services: CmsService[];
  useCases: CmsUseCase[];
  projects: CmsProject[];
  testimonials: CmsTestimonial[];
}

const DEFAULT_SETTINGS: CmsSiteSettings = {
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
};

interface CmsContextValue {
  cms: PublicCmsPayload;
  loading: boolean;
  refreshCms: () => Promise<void>;
}

const CmsContext = createContext<CmsContextValue | null>(null);

export function CmsProvider({ children }: { children: React.ReactNode }) {
  const [cms, setCms] = useState<PublicCmsPayload>({
    settings: DEFAULT_SETTINGS,
    services: [],
    useCases: [],
    projects: [],
    testimonials: [],
  });
  const [loading, setLoading] = useState(true);

  const refreshCms = useCallback(async () => {
    try {
      const res = await fetch('/api/cms/public', { cache: 'no-cache' });
      if (!res.ok) return;
      const data = await res.json();
      setCms({
        settings: data.settings || DEFAULT_SETTINGS,
        services: Array.isArray(data.services) ? data.services : [],
        useCases: Array.isArray(data.useCases) ? data.useCases : [],
        projects: Array.isArray(data.projects) ? data.projects : [],
        testimonials: Array.isArray(data.testimonials) ? data.testimonials : [],
      });
    } catch {
      // Keep clean default fallback on transient network failures
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCms();
  }, [refreshCms]);

  return (
    <CmsContext.Provider value={{ cms, loading, refreshCms }}>
      {children}
    </CmsContext.Provider>
  );
}

export function useCms() {
  const ctx = useContext(CmsContext);
  if (!ctx) {
    throw new Error('useCms must be used inside CmsProvider');
  }
  return ctx;
}
