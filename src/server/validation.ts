import { z } from 'zod';
import dns from 'node:dns/promises';
import net from 'node:net';

export const AUDIT_STATUSES = [
  'New',
  'Pending',
  'Under Review',
  'In Progress',
  'Completed',
  'Contacted',
  'Converted',
  'Rejected',
] as const;

export const auditRequestSchema = z.object({
  // Step 1: Business Information
  businessName: z.string().trim().min(2, 'Business name is required').max(150),
  websiteUrl: z.string().trim().max(300).optional().default(''),
  industry: z.string().trim().min(2, 'Industry is required').max(100),
  country: z.string().trim().min(2, 'Country is required').max(100),
  city: z.string().trim().min(2, 'City is required').max(100),
  yearEstablished: z.string().trim().max(20).optional().default(''),
  businessSize: z.string().trim().min(2, 'Business size is required').max(80),
  businessStage: z.string().trim().min(2, 'Business stage is required').max(80),
  businessDescription: z.string().trim().min(10, 'Please describe your business (min 10 chars)').max(2000),
  primaryOfferings: z.string().trim().min(3, 'Primary products or services are required').max(1000),
  socialPlatforms: z.array(z.string().trim()).optional().default([]),
  socialLinks: z.record(z.string(), z.string()).optional().default({}),

  // Step 2: Business Objectives
  primaryGoals: z.array(z.string().trim()).min(1, 'Select at least one primary goal'),
  marketingOutcomes: z.array(z.string().trim()).min(1, 'Select at least one marketing outcome'),
  targetAudience: z.string().trim().min(3, 'Target audience is required').max(1000),
  idealCustomerDemographic: z.string().trim().min(3, 'Ideal customer demographic is required').max(1000),
  geographicalMarket: z.string().trim().min(2, 'Geographical market is required').max(300),
  majorCompetitors: z.string().trim().max(1000).optional().default(''),
  uniqueDifferentiator: z.string().trim().min(3, 'Differentiator is required').max(1000),
  marketingChallenges: z.array(z.string().trim()).min(1, 'Select at least one marketing challenge'),

  // Step 3: Digital Marketing Information
  currentStrategies: z.array(z.string().trim()).optional().default([]),
  monthlyBudget: z.string().trim().max(100).optional().default(''),
  adPlatforms: z.array(z.string().trim()).optional().default([]),
  runsPaidAds: z.string().trim().min(1, 'Please indicate paid advertising status').max(40),
  usesSeo: z.string().trim().min(1, 'Please indicate SEO status').max(40),
  hasEmailMarketing: z.string().trim().min(1, 'Please indicate email marketing status').max(40),
  hasContentStrategy: z.string().trim().min(1, 'Please indicate content strategy status').max(40),
  tracksTraffic: z.string().trim().min(1, 'Please indicate traffic tracking status').max(40),
  hasAnalytics: z.string().trim().min(1, 'Please indicate analytics status').max(40),
  hasCrm: z.string().trim().min(1, 'Please indicate CRM status').max(40),
  leadGenStrategy: z.string().trim().min(2, 'Current lead generation strategy is required').max(1000),
  acquisitionProcess: z.string().trim().min(2, 'Customer acquisition process is required').max(1000),

  // Step 4: Contact Information
  fullName: z.string().trim().min(2, 'Full name is required').max(150),
  email: z.string().trim().email('Valid business email is required').max(200),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s\-()]{7,25}$/, 'Valid phone number including country code is required'),
  whatsapp: z
    .string()
    .trim()
    .refine((v) => !v || /^\+?[0-9\s\-()]{7,25}$/.test(v), 'Invalid WhatsApp number format')
    .optional()
    .default(''),
  jobTitle: z.string().trim().min(2, 'Job title/position is required').max(120),
  preferredContactMethod: z.string().trim().min(2, 'Preferred contact method is required').max(60),
  additionalNotes: z.string().trim().max(2000).optional().default(''),
});

export const businessScanSchema = z.object({
  businessName: z.string().trim().min(2, 'Business name is required').max(150),
  websiteUrl: z.string().trim().min(3, 'Website URL is required').max(300),
  industry: z.string().trim().min(2, 'Business industry is required').max(100),
  location: z.string().trim().min(2, 'Business location is required').max(150),
  email: z.string().trim().email('A valid business email address is required').max(200),
  fullName: z.string().trim().min(2, 'Full name is required').max(150),
  phone: z
    .string()
    .trim()
    .refine((v) => !v || /^\+?[0-9\s\-()]{7,25}$/.test(v), 'Invalid phone number format')
    .optional()
    .default(''),
  socialPlatforms: z.array(z.string().trim()).optional().default([]),
  primaryObjective: z.string().trim().min(2, 'Primary business objective is required').max(500),
  targetAudience: z.string().trim().min(2, 'Target audience is required').max(500),
  competitorWebsites: z.array(z.string().trim()).max(5).optional().default([]),
  additionalInfo: z.string().trim().max(2000).optional().default(''),
});

export const contactInquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(150),
  email: z.string().trim().email('Valid email address is required').max(200),
  phone: z
    .string()
    .trim()
    .refine((v) => !v || /^\+?[0-9\s\-()]{7,25}$/.test(v), 'Invalid phone number format')
    .optional()
    .default(''),
  serviceNeeded: z.string().trim().min(2, 'Please select a service').max(150),
  message: z.string().trim().min(5, 'Please share a brief message').max(3000),
});

export function normalizeHttpUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('URL is required');
  }
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProtocol);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are permitted');
  }
  if (!parsed.hostname || !parsed.hostname.includes('.')) {
    throw new Error('Please provide a valid domain name');
  }
  return parsed.toString();
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fe80:') ||
      lower.startsWith('fc') ||
      lower.startsWith('fd')
    ) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice(7);
      if (net.isIPv4(mapped)) return isPrivateOrBlockedIp(mapped);
    }
    return false;
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const normalized = normalizeHttpUrl(rawUrl);
  const parsed = new URL(normalized);
  const hostname = parsed.hostname.toLowerCase();

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.arpa')
  ) {
    throw new Error('Scanning internal or local hostnames is not permitted');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('Scanning private or reserved IP addresses is not permitted');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error('Domain could not be resolved via DNS');
  }
  for (const record of records) {
    if (isPrivateOrBlockedIp(record.address)) {
      throw new Error('Domain resolves to a private or restricted IP address');
    }
  }
  return parsed;
}

// ==========================================
// CMS SCHEMAS & SAFE ASSET URL VALIDATION
// ==========================================

export function isSafeAssetOrHttpUrl(url?: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/uploads/')) return !trimmed.includes('..');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const safeImageUrlField = z
  .string()
  .trim()
  .max(600)
  .refine((v) => isSafeAssetOrHttpUrl(v), 'Image URL must be an uploaded asset path or http(s) URL')
  .optional()
  .default('');

export const cmsUseCaseSchema = z.object({
  title: z.string().trim().min(3, 'Title is required').max(180),
  category: z.string().trim().min(2, 'Category is required').max(100),
  industry: z.string().trim().max(120).optional().default(''),
  status: z.enum(['published', 'draft', 'archived']).optional().default('published'),
  featured: z.boolean().optional().default(false),
  summary: z.string().trim().min(10, 'Brief description is required').max(1000),
  problem: z.string().trim().min(10, 'Problem statement is required').max(2000),
  approach: z.string().trim().min(10, 'Approach & solution is required').max(2000),
  outcome: z.string().trim().max(1000).optional().default(''),
  imageUrl: safeImageUrlField,
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const cmsProjectSchema = z.object({
  title: z.string().trim().min(3, 'Project title is required').max(180),
  clientName: z.string().trim().max(150).optional().default(''),
  category: z.string().trim().min(2, 'Category is required').max(100),
  tags: z.array(z.string().trim().max(40)).max(12).optional().default([]),
  status: z.enum(['published', 'draft', 'archived']).optional().default('published'),
  featured: z.boolean().optional().default(false),
  summary: z.string().trim().min(10, 'Brief description is required').max(1000),
  problem: z.string().trim().min(10, 'Problem solved is required').max(2000),
  approach: z.string().trim().min(10, 'Approach & solution is required').max(2000),
  outcome: z.string().trim().max(1000).optional().default(''),
  metricsBadge: z.string().trim().max(100).optional().default(''),
  imageUrl: safeImageUrlField,
  projectUrl: z
    .string()
    .trim()
    .max(400)
    .refine((v) => !v || /^https?:\/\//i.test(v), 'Project URL must start with http:// or https://')
    .optional()
    .default(''),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const cmsServiceSchema = z.object({
  title: z.string().trim().min(2, 'Service title is required').max(140),
  description: z.string().trim().min(10, 'Service description is required').max(1000),
  icon: z.string().trim().min(2).max(50).optional().default('Layers'),
  deliverables: z.array(z.string().trim().max(120)).max(12).optional().default([]),
  featured: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const cmsTestimonialSchema = z.object({
  authorName: z.string().trim().min(2, 'Author name is required').max(120),
  authorRole: z.string().trim().min(2, 'Author role is required').max(120),
  companyName: z.string().trim().min(2, 'Company name is required').max(120),
  quote: z.string().trim().min(10, 'Quote is required').max(1200),
  outcome: z.string().trim().max(160).optional().default(''),
  avatarUrl: safeImageUrlField,
  isPublished: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const cmsSiteSettingsSchema = z.object({
  brandTagline: z.string().trim().min(3).max(200),
  heroEyebrow: z.string().trim().min(3).max(200),
  heroTitle: z.string().trim().min(5).max(240),
  heroSubtitle: z.string().trim().min(10).max(600),
  whatWeDoTitle: z.string().trim().min(5).max(240),
  whatWeDoDescription: z.string().trim().min(10).max(1000),
  ctaTitle: z.string().trim().min(5).max(240),
  ctaSubtitle: z.string().trim().min(10).max(600),
  contactEmail: z.string().trim().email().max(200),
  contactPhone: z.string().trim().min(5).max(40),
  whatsappNumber: z.string().trim().min(5).max(30),
  officeAddress: z.string().trim().min(3).max(240),
  socialLinks: z.record(z.string(), z.string().trim().max(400)).optional().default({}),
  keyStats: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.string().trim().min(1).max(40),
        note: z.string().trim().max(120).optional().default(''),
      })
    )
    .max(8)
    .optional()
    .default([]),
});

