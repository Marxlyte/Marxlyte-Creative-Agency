import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// Admin & Authenticated Users (synced with Firebase Auth or admin credentials)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').default(''),
  role: text('role').notNull().default('viewer'), // 'admin' | 'analyst' | 'viewer'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Server-side hashed admin credentials for /admin/login fallback / first-run setup
export const adminCredentials = pgTable('admin_credentials', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  salt: text('salt').notNull(),
  role: text('role').notNull().default('admin'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Team members assignable to audit requests
export const teamMembers = pgTable('team_members', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  role: text('role').notNull().default('Growth Strategist'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Normalized Business Information linked across requests, scans, and reports
export const businesses = pgTable('businesses', {
  id: serial('id').primaryKey(),
  businessName: text('business_name').notNull(),
  websiteUrl: text('website_url').default(''),
  industry: text('industry').notNull(),
  location: text('location').default(''),
  email: text('email').notNull(),
  phone: text('phone').default(''),
  contactName: text('contact_name').default(''),
  socialPlatforms: jsonb('social_platforms').$type<string[]>().default([]),
  primaryObjective: text('primary_objective').default(''),
  targetAudience: text('target_audience').default(''),
  competitorWebsites: jsonb('competitor_websites').$type<string[]>().default([]),
  additionalInfo: text('additional_info').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 1. Get Free Audit (5-Step Multi-Step Submissions)
export const auditRequests = pgTable('audit_requests', {
  id: serial('id').primaryKey(),
  requestCode: text('request_code').notNull().unique(),
  businessId: integer('business_id').references(() => businesses.id),
  status: text('status').notNull().default('New'),
  assignedToId: integer('assigned_to_id').references(() => teamMembers.id),

  // Step 1: Business Information
  businessName: text('business_name').notNull(),
  websiteUrl: text('website_url').default(''),
  industry: text('industry').notNull(),
  country: text('country').notNull(),
  city: text('city').notNull(),
  yearEstablished: text('year_established').default(''),
  businessSize: text('business_size').notNull(),
  businessStage: text('business_stage').notNull(),
  businessDescription: text('business_description').notNull(),
  primaryOfferings: text('primary_offerings').notNull(),
  socialPlatforms: jsonb('social_platforms').$type<string[]>().default([]),
  socialLinks: jsonb('social_links').$type<Record<string, string>>().default({}),

  // Step 2: Business Objectives
  primaryGoals: jsonb('primary_goals').$type<string[]>().default([]),
  marketingOutcomes: jsonb('marketing_outcomes').$type<string[]>().default([]),
  targetAudience: text('target_audience').notNull(),
  idealCustomerDemographic: text('ideal_customer_demographic').notNull(),
  geographicalMarket: text('geographical_market').notNull(),
  majorCompetitors: text('major_competitors').default(''),
  uniqueDifferentiator: text('unique_differentiator').notNull(),
  marketingChallenges: jsonb('marketing_challenges').$type<string[]>().default([]),

  // Step 3: Digital Marketing Information
  currentStrategies: jsonb('current_strategies').$type<string[]>().default([]),
  monthlyBudget: text('monthly_budget').default(''),
  adPlatforms: jsonb('ad_platforms').$type<string[]>().default([]),
  runsPaidAds: text('runs_paid_ads').notNull(),
  usesSeo: text('uses_seo').notNull(),
  hasEmailMarketing: text('has_email_marketing').notNull(),
  hasContentStrategy: text('has_content_strategy').notNull(),
  tracksTraffic: text('tracks_traffic').notNull(),
  hasAnalytics: text('has_analytics').notNull(),
  hasCrm: text('has_crm').notNull(),
  leadGenStrategy: text('lead_gen_strategy').notNull(),
  acquisitionProcess: text('acquisition_process').notNull(),

  // Step 4: Contact Information
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  whatsapp: text('whatsapp').default(''),
  jobTitle: text('job_title').notNull(),
  preferredContactMethod: text('preferred_contact_method').notNull(),
  additionalNotes: text('additional_notes').default(''),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Scan My Business Submissions
export const businessScans = pgTable('business_scans', {
  id: serial('id').primaryKey(),
  scanCode: text('scan_code').notNull().unique(),
  businessId: integer('business_id').references(() => businesses.id),
  businessName: text('business_name').notNull(),
  websiteUrl: text('website_url').notNull(),
  industry: text('industry').notNull(),
  location: text('location').notNull(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  phone: text('phone').default(''),
  socialPlatforms: jsonb('social_platforms').$type<string[]>().default([]),
  primaryObjective: text('primary_objective').notNull(),
  targetAudience: text('target_audience').notNull(),
  competitorWebsites: jsonb('competitor_websites').$type<string[]>().default([]),
  additionalInfo: text('additional_info').default(''),
  status: text('status').notNull().default('Queued'), // 'Queued' | 'Scanning' | 'Completed' | 'Failed'
  errorMessage: text('error_message').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Evidence and scores collected by the automated scanning engine
export const scanResults = pgTable('scan_results', {
  id: serial('id').primaryKey(),
  scanId: integer('scan_id')
    .references(() => businessScans.id)
    .notNull()
    .unique(),
  finalUrl: text('final_url').default(''),
  httpStatus: integer('http_status'),
  httpsEnabled: boolean('https_enabled').notNull().default(false),
  responseTimeMs: integer('response_time_ms'),
  pageTitle: text('page_title').default(''),
  metaDescription: text('meta_description').default(''),
  h1Count: integer('h1_count').default(0),
  h2Count: integer('h2_count').default(0),
  imageCount: integer('image_count').default(0),
  imagesMissingAlt: integer('images_missing_alt').default(0),
  internalLinksCount: integer('internal_links_count').default(0),
  externalLinksCount: integer('external_links_count').default(0),
  brokenLinksChecked: integer('broken_links_checked').default(0),
  brokenLinksFound: integer('broken_links_found').default(0),
  hasViewportMeta: boolean('has_viewport_meta').notNull().default(false),
  hasRobotsTxt: boolean('has_robots_txt').notNull().default(false),
  hasSitemapXml: boolean('has_sitemap_xml').notNull().default(false),
  hasPrivacyPolicy: boolean('has_privacy_policy').notNull().default(false),
  hasCookieConsent: boolean('has_cookie_consent').notNull().default(false),
  hasFaqSection: boolean('has_faq_section').notNull().default(false),
  hasLeadForm: boolean('has_lead_form').notNull().default(false),
  hasWhatsappLink: boolean('has_whatsapp_link').notNull().default(false),
  hasBlog: boolean('has_blog').notNull().default(false),
  detectedSocialLinks: jsonb('detected_social_links').$type<Record<string, string>>().default({}),
  detectedAnalytics: jsonb('detected_analytics').$type<string[]>().default([]),
  detectedPixels: jsonb('detected_pixels').$type<string[]>().default([]),
  pageSpeedMetrics: jsonb('page_speed_metrics').$type<Record<string, unknown>>().default({}),
  rawEvidence: jsonb('raw_evidence').$type<Record<string, unknown>>().default({}),
  categoryScores: jsonb('category_scores').$type<Record<string, unknown>>().default({}),
  coveragePercent: integer('coverage_percent').notNull().default(0),
  overallScore: integer('overall_score').notNull().default(0),
  ratingLabel: text('rating_label').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Generated Elaborate Audit Reports
export const auditReports = pgTable('audit_reports', {
  id: serial('id').primaryKey(),
  reportCode: text('report_code').notNull().unique(),
  scanId: integer('scan_id')
    .references(() => businessScans.id)
    .notNull(),
  businessId: integer('business_id').references(() => businesses.id),
  businessName: text('business_name').notNull(),
  websiteUrl: text('website_url').notNull(),
  recipientEmail: text('recipient_email').notNull(),
  overallScore: integer('overall_score').notNull(),
  ratingLabel: text('rating_label').notNull(),
  coveragePercent: integer('coverage_percent').notNull(),
  status: text('status').notNull().default('Generated'), // 'Generated' | 'Sent' | 'Delivery Failed' | 'Regenerated'
  deliveryStatus: text('delivery_status').notNull().default('Pending'),
  reportData: jsonb('report_data').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Website Contact & Inquiry Form Submissions
export const contactInquiries = pgTable('contact_inquiries', {
  id: serial('id').primaryKey(),
  inquiryCode: text('inquiry_code').notNull().unique(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').default(''),
  serviceNeeded: text('service_needed').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('New'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Email Delivery Records
export const emailDeliveryLogs = pgTable('email_delivery_logs', {
  id: serial('id').primaryKey(),
  recipientEmail: text('recipient_email').notNull(),
  subject: text('subject').notNull(),
  emailType: text('email_type').notNull(),
  relatedEntityType: text('related_entity_type').default(''),
  relatedEntityId: integer('related_entity_id'),
  provider: text('provider').notNull().default('unconfigured'),
  status: text('status').notNull().default('pending'), // 'sent' | 'failed' | 'not_configured'
  providerMessageId: text('provider_message_id').default(''),
  errorMessage: text('error_message').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Internal Admin Notes
export const internalNotes = pgTable('internal_notes', {
  id: serial('id').primaryKey(),
  entityType: text('entity_type').notNull(), // 'audit_request' | 'business_scan' | 'audit_report'
  entityId: integer('entity_id').notNull(),
  authorEmail: text('author_email').notNull(),
  note: text('note').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Admin Activity & Audit Logs
export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').default(''),
  entityId: integer('entity_id'),
  details: jsonb('details').$type<Record<string, unknown>>().default({}),
  ipAddress: text('ip_address').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ==========================================
// CMS TABLES (Admin-Managed Website Content)
// ==========================================

export const cmsUseCases = pgTable('cms_use_cases', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  industry: text('industry').default(''),
  status: text('status').notNull().default('published'), // 'published' | 'draft' | 'archived'
  featured: boolean('featured').notNull().default(false),
  summary: text('summary').notNull(),
  problem: text('problem').notNull(),
  approach: text('approach').notNull(),
  outcome: text('outcome').default(''),
  imageUrl: text('image_url').default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cmsProjects = pgTable('cms_projects', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  clientName: text('client_name').default(''),
  category: text('category').notNull(),
  tags: jsonb('tags').$type<string[]>().default([]),
  status: text('status').notNull().default('published'), // 'published' | 'draft' | 'archived'
  featured: boolean('featured').notNull().default(false),
  summary: text('summary').notNull(),
  problem: text('problem').notNull(),
  approach: text('approach').notNull(),
  outcome: text('outcome').default(''),
  metricsBadge: text('metrics_badge').default(''),
  imageUrl: text('image_url').default(''),
  projectUrl: text('project_url').default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cmsServices = pgTable('cms_services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  icon: text('icon').notNull().default('Layers'),
  deliverables: jsonb('deliverables').$type<string[]>().default([]),
  featured: boolean('featured').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cmsTestimonials = pgTable('cms_testimonials', {
  id: serial('id').primaryKey(),
  authorName: text('author_name').notNull(),
  authorRole: text('author_role').notNull(),
  companyName: text('company_name').notNull(),
  quote: text('quote').notNull(),
  outcome: text('outcome').default(''),
  avatarUrl: text('avatar_url').default(''),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cmsSiteSettings = pgTable('cms_site_settings', {
  id: serial('id').primaryKey(),
  settingKey: text('setting_key').notNull().unique().default('main'),
  brandTagline: text('brand_tagline').notNull().default('Digital Strategy, Engineering & Growth Systems'),
  heroEyebrow: text('hero_eyebrow').notNull().default('Technology · Growth Strategy · Digital Transformation'),
  heroTitle: text('hero_title').notNull().default('We Engineer Digital Growth That Commands Attention.'),
  heroSubtitle: text('hero_subtitle').notNull().default('Marxlyte partners with ambitious organisations to design high-converting digital platforms, automated audit pipelines, and performance marketing engines built for measurable scale.'),
  whatWeDoTitle: text('what_we_do_title').notNull().default('Built for Organisations That Refuse to Blend In.'),
  whatWeDoDescription: text('what_we_do_description').notNull().default('We combine software engineering, conversion-focused design, search authority, and paid acquisition into cohesive growth infrastructure—diagnostics first, measurable execution second.'),
  ctaTitle: text('cta_title').notNull().default('Ready to Transform Your Digital Trajectory?'),
  ctaSubtitle: text('cta_subtitle').notNull().default('Request a comprehensive digital business audit or launch an automated scan of your live website in under two minutes.'),
  contactEmail: text('contact_email').notNull().default('marxlyte@gmail.com'),
  contactPhone: text('contact_phone').notNull().default('+2347063849067'),
  whatsappNumber: text('whatsapp_number').notNull().default('2347063849067'),
  officeAddress: text('office_address').notNull().default('Digital Hub, Innovation District'),
  socialLinks: jsonb('social_links').$type<Record<string, string>>().default({}),
  keyStats: jsonb('key_stats').$type<{ label: string; value: string; note?: string }[]>().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const businessScansRelations = relations(businessScans, ({ one, many }) => ({
  business: one(businesses, {
    fields: [businessScans.businessId],
    references: [businesses.id],
  }),
  scanResult: one(scanResults, {
    fields: [businessScans.id],
    references: [scanResults.scanId],
  }),
  reports: many(auditReports),
}));

export const auditRequestsRelations = relations(auditRequests, ({ one }) => ({
  business: one(businesses, {
    fields: [auditRequests.businessId],
    references: [businesses.id],
  }),
  assignee: one(teamMembers, {
    fields: [auditRequests.assignedToId],
    references: [teamMembers.id],
  }),
}));

export const auditReportsRelations = relations(auditReports, ({ one }) => ({
  scan: one(businessScans, {
    fields: [auditReports.scanId],
    references: [businessScans.id],
  }),
  business: one(businesses, {
    fields: [auditReports.businessId],
    references: [businesses.id],
  }),
}));
