import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { and, desc, eq, gte, ilike, lte, or, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  activityLogs,
  auditReports,
  auditRequests,
  businesses,
  businessScans,
  contactInquiries,
  emailDeliveryLogs,
  internalNotes,
  scanResults,
  teamMembers,
} from '../db/schema.ts';
import {
  AUDIT_STATUSES,
  auditRequestSchema,
  businessScanSchema,
  contactInquirySchema,
  normalizeHttpUrl,
} from './validation.ts';
import {
  authenticateAdminCredentials,
  getAuthBootstrapStatus,
  logAdminActivity,
  requireAdmin,
  setupFirstAdminCredential,
  type AdminRequest,
} from './auth.ts';
import {
  buildAuditRequestEmails,
  buildScanReportEmails,
  getAdminNotificationEmail,
  getEmailIntegrationStatus,
  sendTransactionalEmail,
} from './email.ts';
import { runAutomatedBusinessScan } from './scanner.ts';
import { generateElaborateAuditReport, type ElaborateAuditReport } from './reportGenerator.ts';
import { buildAuditReportPdfBuffer } from './pdfGenerator.ts';
import { registerCmsRoutes, registerUploadRoute } from './cmsRoutes.ts';

function generateCode(prefix: string): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${rand}`;
}

function getAppBaseUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${proto}://${host}`;
}

function sanitizeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function registerApiRoutes(app: Express) {
  registerUploadRoute(app);
  app.use('/api', express.json({ limit: '1mb' }));
  registerCmsRoutes(app);

  const publicSubmitLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many submissions from this IP. Please try again in a few minutes.' },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please wait a few minutes.' },
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // ==========================================
  // 1. GET FREE AUDIT SUBMISSION
  // ==========================================
  app.post('/api/audits', publicSubmitLimiter, async (req: Request, res: Response) => {
    try {
      const parsed = auditRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Validation failed. Please review your answers.',
          fieldErrors: parsed.error.flatten().fieldErrors,
        });
      }

      const data = parsed.data;
      let cleanWebsite = '';
      if (data.websiteUrl) {
        try {
          cleanWebsite = normalizeHttpUrl(data.websiteUrl);
        } catch (err: any) {
          return res.status(400).json({
            error: err?.message || 'Invalid business website URL',
            fieldErrors: { websiteUrl: [err?.message || 'Invalid URL'] },
          });
        }
      }

      const requestCode = generateCode('AUD');

      const [business] = await db
        .insert(businesses)
        .values({
          businessName: data.businessName,
          websiteUrl: cleanWebsite,
          industry: data.industry,
          location: `${data.city}, ${data.country}`,
          email: data.email.toLowerCase(),
          phone: data.phone,
          contactName: data.fullName,
          socialPlatforms: data.socialPlatforms,
          primaryObjective: data.primaryGoals.join(', '),
          targetAudience: data.targetAudience,
          additionalInfo: data.additionalNotes,
        })
        .returning();

      const [created] = await db
        .insert(auditRequests)
        .values({
          requestCode,
          businessId: business.id,
          status: 'New',
          businessName: data.businessName,
          websiteUrl: cleanWebsite,
          industry: data.industry,
          country: data.country,
          city: data.city,
          yearEstablished: data.yearEstablished,
          businessSize: data.businessSize,
          businessStage: data.businessStage,
          businessDescription: data.businessDescription,
          primaryOfferings: data.primaryOfferings,
          socialPlatforms: data.socialPlatforms,
          socialLinks: data.socialLinks,
          primaryGoals: data.primaryGoals,
          marketingOutcomes: data.marketingOutcomes,
          targetAudience: data.targetAudience,
          idealCustomerDemographic: data.idealCustomerDemographic,
          geographicalMarket: data.geographicalMarket,
          majorCompetitors: data.majorCompetitors,
          uniqueDifferentiator: data.uniqueDifferentiator,
          marketingChallenges: data.marketingChallenges,
          currentStrategies: data.currentStrategies,
          monthlyBudget: data.monthlyBudget,
          adPlatforms: data.adPlatforms,
          runsPaidAds: data.runsPaidAds,
          usesSeo: data.usesSeo,
          hasEmailMarketing: data.hasEmailMarketing,
          hasContentStrategy: data.hasContentStrategy,
          tracksTraffic: data.tracksTraffic,
          hasAnalytics: data.hasAnalytics,
          hasCrm: data.hasCrm,
          leadGenStrategy: data.leadGenStrategy,
          acquisitionProcess: data.acquisitionProcess,
          fullName: data.fullName,
          email: data.email.toLowerCase(),
          phone: data.phone,
          whatsapp: data.whatsapp,
          jobTitle: data.jobTitle,
          preferredContactMethod: data.preferredContactMethod,
          additionalNotes: data.additionalNotes,
        })
        .returning();

      const baseUrl = getAppBaseUrl(req);
      const emailPayload = buildAuditRequestEmails({
        requestCode,
        businessName: data.businessName,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        industry: data.industry,
        country: data.country,
        city: data.city,
        primaryGoals: data.primaryGoals,
        adminPortalUrl: `${baseUrl}/admin`,
      });

      const [adminEmailRes, applicantEmailRes] = await Promise.all([
        sendTransactionalEmail({
          to: getAdminNotificationEmail(),
          subject: emailPayload.adminSubject,
          html: emailPayload.adminHtml,
          text: emailPayload.adminText,
          emailType: 'audit_admin_notification',
          relatedEntityType: 'audit_request',
          relatedEntityId: created.id,
        }),
        sendTransactionalEmail({
          to: data.email.toLowerCase(),
          subject: emailPayload.applicantSubject,
          html: emailPayload.applicantHtml,
          text: emailPayload.applicantText,
          emailType: 'audit_applicant_confirmation',
          relatedEntityType: 'audit_request',
          relatedEntityId: created.id,
        }),
      ]);

      return res.status(201).json({
        success: true,
        id: created.id,
        requestCode: created.requestCode,
        createdAt: created.createdAt,
        emailDelivery: {
          admin: adminEmailRes,
          applicant: applicantEmailRes,
        },
      });
    } catch (err: any) {
      console.error('Audit submission failed:', err);
      return res.status(500).json({
        error: 'Unable to save your audit request right now. Please try again.',
      });
    }
  });

  // ==========================================
  // 2. SCAN MY BUSINESS & REPORT GENERATION
  // ==========================================
  app.post('/api/scans', publicSubmitLimiter, async (req: Request, res: Response) => {
    try {
      const parsed = businessScanSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Please check your scan submission fields.',
          fieldErrors: parsed.error.flatten().fieldErrors,
        });
      }

      const data = parsed.data;
      let cleanUrl = '';
      try {
        cleanUrl = normalizeHttpUrl(data.websiteUrl);
      } catch (err: any) {
        return res.status(400).json({
          error: err?.message || 'Invalid website URL',
          fieldErrors: { websiteUrl: [err?.message || 'Invalid URL'] },
        });
      }

      const scanCode = generateCode('SCN');
      const reportCode = generateCode('RPT');

      const [business] = await db
        .insert(businesses)
        .values({
          businessName: data.businessName,
          websiteUrl: cleanUrl,
          industry: data.industry,
          location: data.location,
          email: data.email.toLowerCase(),
          phone: data.phone,
          contactName: data.fullName,
          socialPlatforms: data.socialPlatforms,
          primaryObjective: data.primaryObjective,
          targetAudience: data.targetAudience,
          competitorWebsites: data.competitorWebsites,
          additionalInfo: data.additionalInfo,
        })
        .returning();

      const [scanRecord] = await db
        .insert(businessScans)
        .values({
          scanCode,
          businessId: business.id,
          businessName: data.businessName,
          websiteUrl: cleanUrl,
          industry: data.industry,
          location: data.location,
          email: data.email.toLowerCase(),
          fullName: data.fullName,
          phone: data.phone,
          socialPlatforms: data.socialPlatforms,
          primaryObjective: data.primaryObjective,
          targetAudience: data.targetAudience,
          competitorWebsites: data.competitorWebsites,
          additionalInfo: data.additionalInfo,
          status: 'Scanning',
        })
        .returning();

      try {
        const evidence = await runAutomatedBusinessScan({
          websiteUrl: cleanUrl,
          socialPlatforms: data.socialPlatforms,
          competitorWebsites: data.competitorWebsites,
        });

        await db.insert(scanResults).values({
          scanId: scanRecord.id,
          finalUrl: evidence.finalUrl,
          httpStatus: evidence.httpStatus,
          httpsEnabled: evidence.httpsEnabled,
          responseTimeMs: evidence.responseTimeMs,
          pageTitle: evidence.pageTitle,
          metaDescription: evidence.metaDescription,
          h1Count: evidence.h1Count,
          h2Count: evidence.h2Count,
          imageCount: evidence.imageCount,
          imagesMissingAlt: evidence.imagesMissingAlt,
          internalLinksCount: evidence.internalLinksCount,
          externalLinksCount: evidence.externalLinksCount,
          brokenLinksChecked: evidence.brokenLinksChecked,
          brokenLinksFound: evidence.brokenLinksFound,
          hasViewportMeta: evidence.hasViewportMeta,
          hasRobotsTxt: evidence.hasRobotsTxt,
          hasSitemapXml: evidence.hasSitemapXml,
          hasPrivacyPolicy: evidence.hasPrivacyPolicy,
          hasCookieConsent: evidence.hasCookieConsent,
          hasFaqSection: evidence.hasFaqSection,
          hasLeadForm: evidence.hasLeadForm,
          hasWhatsappLink: evidence.hasWhatsappLink,
          hasBlog: evidence.hasBlog,
          detectedSocialLinks: evidence.detectedSocialLinks,
          detectedAnalytics: evidence.detectedAnalytics,
          detectedPixels: evidence.detectedPixels,
          pageSpeedMetrics: evidence.pageSpeedMetrics,
          rawEvidence: evidence as unknown as Record<string, unknown>,
          categoryScores: evidence.categoryScores as unknown as Record<string, unknown>,
          coveragePercent: evidence.coveragePercent,
          overallScore: evidence.overallScore,
          ratingLabel: evidence.ratingLabel,
        });

        const report = generateElaborateAuditReport({
          reportCode,
          businessName: data.businessName,
          websiteUrl: cleanUrl,
          industry: data.industry,
          location: data.location,
          primaryObjective: data.primaryObjective,
          targetAudience: data.targetAudience,
          socialPlatforms: data.socialPlatforms,
          competitorWebsites: data.competitorWebsites,
          evidence,
        });

        const [reportRecord] = await db
          .insert(auditReports)
          .values({
            reportCode,
            scanId: scanRecord.id,
            businessId: business.id,
            businessName: data.businessName,
            websiteUrl: cleanUrl,
            recipientEmail: data.email.toLowerCase(),
            overallScore: report.overallScore,
            ratingLabel: report.ratingLabel,
            coveragePercent: report.coveragePercent,
            status: 'Generated',
            deliveryStatus: 'Pending',
            reportData: report as unknown as Record<string, unknown>,
          })
          .returning();

        await db
          .update(businessScans)
          .set({ status: 'Completed', updatedAt: new Date() })
          .where(eq(businessScans.id, scanRecord.id));

        const baseUrl = getAppBaseUrl(req);
        const reportUrl = `${baseUrl}/reports/${reportCode}`;
        const pdfUrl = `${baseUrl}/api/reports/${reportCode}/pdf`;

        const emails = buildScanReportEmails({
          reportCode,
          scanCode,
          businessName: data.businessName,
          websiteUrl: cleanUrl,
          fullName: data.fullName,
          recipientEmail: data.email.toLowerCase(),
          overallScore: report.overallScore,
          ratingLabel: report.ratingLabel,
          coveragePercent: report.coveragePercent,
          reportUrl,
          pdfUrl,
        });

        const [applicantEmailRes, adminEmailRes] = await Promise.all([
          sendTransactionalEmail({
            to: data.email.toLowerCase(),
            subject: emails.applicantSubject,
            html: emails.applicantHtml,
            text: emails.applicantText,
            emailType: 'scan_report_applicant',
            relatedEntityType: 'audit_report',
            relatedEntityId: reportRecord.id,
          }),
          sendTransactionalEmail({
            to: getAdminNotificationEmail(),
            subject: emails.adminSubject,
            html: emails.adminHtml,
            text: emails.adminText,
            emailType: 'scan_report_admin',
            relatedEntityType: 'audit_report',
            relatedEntityId: reportRecord.id,
          }),
        ]);

        const deliveryStatus =
          applicantEmailRes.status === 'sent'
            ? 'Delivered'
            : applicantEmailRes.status === 'not_configured'
              ? 'Skipped (Email Not Configured)'
              : 'Delivery Failed';

        await db
          .update(auditReports)
          .set({
            status: applicantEmailRes.status === 'sent' ? 'Sent' : applicantEmailRes.status === 'failed' ? 'Delivery Failed' : 'Generated',
            deliveryStatus,
            updatedAt: new Date(),
          })
          .where(eq(auditReports.id, reportRecord.id));

        return res.status(201).json({
          success: true,
          scanCode,
          reportCode,
          reportUrl: `/reports/${reportCode}`,
          pdfUrl: `/api/reports/${reportCode}/pdf`,
          report,
          emailDelivery: {
            applicant: applicantEmailRes,
            admin: adminEmailRes,
          },
        });
      } catch (scanErr: any) {
        const msg = scanErr?.message || 'Automated scan encountered an error';
        await db
          .update(businessScans)
          .set({ status: 'Failed', errorMessage: msg, updatedAt: new Date() })
          .where(eq(businessScans.id, scanRecord.id));

        await sendTransactionalEmail({
          to: getAdminNotificationEmail(),
          subject: `[Marxlyte Scan Failed ${scanCode}] ${data.businessName}`,
          html: `<p>Scan ${scanCode} failed for ${data.businessName} (${cleanUrl}): ${msg}</p>`,
          text: `Scan ${scanCode} failed for ${data.businessName} (${cleanUrl}): ${msg}`,
          emailType: 'scan_failed_alert',
          relatedEntityType: 'business_scan',
          relatedEntityId: scanRecord.id,
        }).catch(() => {});

        return res.status(422).json({
          error: msg,
          scanCode,
        });
      }
    } catch (err: any) {
      console.error('Business scan request error:', err);
      return res.status(500).json({ error: 'Unable to initiate business scan. Please try again.' });
    }
  });

  // View Generated Report by unique reportCode
  app.get('/api/reports/:reportCode', async (req: Request, res: Response) => {
    try {
      const reportCode = String(req.params.reportCode || '').trim();
      const rows = await db
        .select()
        .from(auditReports)
        .where(eq(auditReports.reportCode, reportCode))
        .limit(1);

      if (!rows[0]) {
        return res.status(404).json({ error: 'Audit report not found' });
      }

      const r = rows[0];
      return res.json({
        id: r.id,
        reportCode: r.reportCode,
        businessName: r.businessName,
        websiteUrl: r.websiteUrl,
        overallScore: r.overallScore,
        ratingLabel: r.ratingLabel,
        coveragePercent: r.coveragePercent,
        status: r.status,
        deliveryStatus: r.deliveryStatus,
        createdAt: r.createdAt,
        reportData: r.reportData,
      });
    } catch (err) {
      console.error('Failed to load report:', err);
      return res.status(500).json({ error: 'Failed to retrieve audit report' });
    }
  });

  // Download PDF Report
  app.get('/api/reports/:reportCode/pdf', async (req: Request, res: Response) => {
    try {
      const reportCode = String(req.params.reportCode || '').trim();
      const rows = await db
        .select()
        .from(auditReports)
        .where(eq(auditReports.reportCode, reportCode))
        .limit(1);

      if (!rows[0]) {
        return res.status(404).json({ error: 'Audit report not found' });
      }

      const pdfBuffer = await buildAuditReportPdfBuffer(
        rows[0].reportData as unknown as ElaborateAuditReport
      );

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="Marxlyte-Audit-${rows[0].reportCode}.pdf"`
      );
      return res.send(pdfBuffer);
    } catch (err) {
      console.error('PDF generation failed:', err);
      return res.status(500).json({ error: 'Failed to generate PDF report' });
    }
  });

  // ==========================================
  // 3. CONTACT FORM SUBMISSION
  // ==========================================
  app.post('/api/contact', publicSubmitLimiter, async (req: Request, res: Response) => {
    try {
      const parsed = contactInquirySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Please fill out all required fields accurately.',
          fieldErrors: parsed.error.flatten().fieldErrors,
        });
      }

      const data = parsed.data;
      const inquiryCode = generateCode('INQ');

      const [created] = await db
        .insert(contactInquiries)
        .values({
          inquiryCode,
          fullName: data.fullName,
          email: data.email.toLowerCase(),
          phone: data.phone,
          serviceNeeded: data.serviceNeeded,
          message: data.message,
          status: 'New',
        })
        .returning();

      const [adminEmailRes, senderEmailRes] = await Promise.all([
        sendTransactionalEmail({
          to: getAdminNotificationEmail(),
          subject: `[Marxlyte Inquiry ${inquiryCode}] ${data.serviceNeeded} — ${data.fullName}`,
          html: `<p><strong>Inquiry:</strong> ${inquiryCode}</p><p><strong>From:</strong> ${data.fullName} (${data.email}) ${data.phone}</p><p><strong>Service:</strong> ${data.serviceNeeded}</p><p><strong>Message:</strong> ${data.message}</p>`,
          text: `New contact inquiry ${inquiryCode} from ${data.fullName} (${data.email}) for ${data.serviceNeeded}: ${data.message}`,
          emailType: 'contact_admin_notification',
          relatedEntityType: 'contact_inquiry',
          relatedEntityId: created.id,
        }),
        sendTransactionalEmail({
          to: data.email.toLowerCase(),
          subject: `We Received Your Message (${inquiryCode}) — Marxlyte Digital Marketers`,
          html: `<p>Hi ${data.fullName},</p><p>Thank you for contacting Marxlyte Digital Marketers regarding <strong>${data.serviceNeeded}</strong>. Reference ID: ${inquiryCode}. Our team will follow up shortly.</p>`,
          text: `Hi ${data.fullName}, thank you for contacting Marxlyte Digital Marketers regarding ${data.serviceNeeded}. Reference ID: ${inquiryCode}.`,
          emailType: 'contact_sender_confirmation',
          relatedEntityType: 'contact_inquiry',
          relatedEntityId: created.id,
        }),
      ]);

      return res.status(201).json({
        success: true,
        inquiryCode: created.inquiryCode,
        createdAt: created.createdAt,
        emailDelivery: {
          admin: adminEmailRes,
          sender: senderEmailRes,
        },
      });
    } catch (err) {
      console.error('Contact form error:', err);
      return res.status(500).json({ error: 'Unable to submit your inquiry right now. Please try again.' });
    }
  });

  // ==========================================
  // 4. ADMIN AUTHENTICATION ROUTES
  // ==========================================
  app.get('/api/admin/auth/status', async (_req, res) => {
    try {
      const status = await getAuthBootstrapStatus();
      return res.json(status);
    } catch (err) {
      console.error('Auth status check failed:', err);
      return res.status(500).json({ error: 'Unable to check admin auth status' });
    }
  });

  app.post('/api/admin/auth/setup', authLimiter, async (req, res) => {
    try {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      if (!email || !email.includes('@')) {
        return res.status(400).json({ error: 'Valid admin email is required' });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters' });
      }

      const token = await setupFirstAdminCredential(email, password);
      await logAdminActivity({
        actorEmail: email,
        action: 'ADMIN_FIRST_RUN_SETUP',
        ipAddress: req.ip,
      });

      return res.status(201).json({ token, email, role: 'admin' });
    } catch (err: any) {
      return res.status(400).json({ error: err?.message || 'Admin setup failed' });
    }
  });

  app.post('/api/admin/auth/login', authLimiter, async (req, res) => {
    try {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      const token = await authenticateAdminCredentials(email, password);
      if (!token) {
        await logAdminActivity({
          actorEmail: email,
          action: 'ADMIN_LOGIN_FAILED',
          ipAddress: req.ip,
        });
        return res.status(401).json({ error: 'Invalid admin credentials' });
      }

      await logAdminActivity({
        actorEmail: email,
        action: 'ADMIN_LOGIN_SUCCESS',
        ipAddress: req.ip,
      });

      return res.json({ token, email, role: 'admin' });
    } catch (err) {
      console.error('Admin login error:', err);
      return res.status(500).json({ error: 'Authentication failed' });
    }
  });

  app.get('/api/admin/auth/me', requireAdmin, (req: AdminRequest, res: Response) => {
    return res.json({
      user: req.adminUser,
      integrations: {
        email: getEmailIntegrationStatus(),
        pageSpeedConfigured: Boolean(process.env.PAGE_SPEED_API_KEY?.trim()),
      },
    });
  });

  // ==========================================
  // 5. PROTECTED ADMIN DASHBOARD ROUTES
  // ==========================================
  app.get('/api/admin/overview', requireAdmin, async (_req: AdminRequest, res: Response) => {
    try {
      const [
        auditStats,
        scanStats,
        reportStats,
        contactStats,
        recentAudits,
        recentScans,
        recentEmails,
      ] = await Promise.all([
        db
          .select({
            total: sql<number>`count(*)::int`,
            completed: sql<number>`count(*) filter (where ${auditRequests.status} = 'Completed')::int`,
            pending: sql<number>`count(*) filter (where ${auditRequests.status} in ('New','Pending','Under Review','In Progress'))::int`,
            newLeads: sql<number>`count(*) filter (where ${auditRequests.status} = 'New')::int`,
            converted: sql<number>`count(*) filter (where ${auditRequests.status} = 'Converted')::int`,
          })
          .from(auditRequests),
        db
          .select({
            total: sql<number>`count(*)::int`,
            completed: sql<number>`count(*) filter (where ${businessScans.status} = 'Completed')::int`,
            failed: sql<number>`count(*) filter (where ${businessScans.status} = 'Failed')::int`,
            pending: sql<number>`count(*) filter (where ${businessScans.status} in ('Queued','Scanning'))::int`,
          })
          .from(businessScans),
        db
          .select({
            total: sql<number>`count(*)::int`,
            sent: sql<number>`count(*) filter (where ${auditReports.deliveryStatus} = 'Delivered')::int`,
          })
          .from(auditReports),
        db
          .select({
            total: sql<number>`count(*)::int`,
            newCount: sql<number>`count(*) filter (where ${contactInquiries.status} = 'New')::int`,
          })
          .from(contactInquiries),
        db.select().from(auditRequests).orderBy(desc(auditRequests.createdAt)).limit(6),
        db
          .select({
            id: businessScans.id,
            scanCode: businessScans.scanCode,
            businessName: businessScans.businessName,
            websiteUrl: businessScans.websiteUrl,
            email: businessScans.email,
            industry: businessScans.industry,
            status: businessScans.status,
            createdAt: businessScans.createdAt,
            overallScore: scanResults.overallScore,
            ratingLabel: scanResults.ratingLabel,
          })
          .from(businessScans)
          .leftJoin(scanResults, eq(businessScans.id, scanResults.scanId))
          .orderBy(desc(businessScans.createdAt))
          .limit(6),
        db.select().from(emailDeliveryLogs).orderBy(desc(emailDeliveryLogs.createdAt)).limit(8),
      ]);

      const a = auditStats[0] || { total: 0, completed: 0, pending: 0, newLeads: 0, converted: 0 };
      const s = scanStats[0] || { total: 0, completed: 0, failed: 0, pending: 0 };
      const r = reportStats[0] || { total: 0, sent: 0 };
      const c = contactStats[0] || { total: 0, newCount: 0 };

      const conversionRate = a.total > 0 ? Math.round((a.converted / a.total) * 100) : 0;

      return res.json({
        kpis: {
          totalAuditRequests: a.total,
          totalBusinessScans: s.total,
          completedAudits: a.completed + s.completed,
          pendingAudits: a.pending + s.pending,
          failedScans: s.failed,
          newLeads: a.newLeads + c.newCount,
          reportsGenerated: r.total,
          reportsDelivered: r.sent,
          convertedAudits: a.converted,
          conversionRate,
          contactInquiries: c.total,
        },
        recentAudits,
        recentScans,
        recentEmails,
        integrations: {
          email: getEmailIntegrationStatus(),
          pageSpeedConfigured: Boolean(process.env.PAGE_SPEED_API_KEY?.trim()),
        },
      });
    } catch (err) {
      console.error('Admin overview query failed:', err);
      return res.status(500).json({ error: 'Failed to load dashboard overview' });
    }
  });

  // Audit Requests List + Search + Status Filter
  app.get('/api/admin/audits', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const q = String(req.query.q || '').trim();
      const status = String(req.query.status || '').trim();
      const industry = String(req.query.industry || '').trim();

      const filters = [];
      if (status && status !== 'All') {
        filters.push(eq(auditRequests.status, status));
      }
      if (industry && industry !== 'All') {
        filters.push(ilike(auditRequests.industry, `%${industry}%`));
      }
      if (q) {
        filters.push(
          or(
            ilike(auditRequests.businessName, `%${q}%`),
            ilike(auditRequests.email, `%${q}%`),
            ilike(auditRequests.fullName, `%${q}%`),
            ilike(auditRequests.requestCode, `%${q}%`)
          )
        );
      }

      const rows = await db
        .select({
          audit: auditRequests,
          assigneeName: teamMembers.name,
          assigneeEmail: teamMembers.email,
        })
        .from(auditRequests)
        .leftJoin(teamMembers, eq(auditRequests.assignedToId, teamMembers.id))
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(auditRequests.createdAt));

      return res.json(
        rows.map((r) => ({
          ...r.audit,
          assigneeName: r.assigneeName || null,
          assigneeEmail: r.assigneeEmail || null,
        }))
      );
    } catch (err) {
      console.error('Failed to list audit requests:', err);
      return res.status(500).json({ error: 'Failed to load audit requests' });
    }
  });

  // CSV Export of Audit Requests
  app.get('/api/admin/audits/export.csv', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const rows = await db.select().from(auditRequests).orderBy(desc(auditRequests.createdAt));

      const headers = [
        'Request ID',
        'Status',
        'Business Name',
        'Website URL',
        'Industry',
        'Country',
        'City',
        'Size',
        'Stage',
        'Contact Name',
        'Email',
        'Phone',
        'Job Title',
        'Preferred Contact',
        'Monthly Budget',
        'Primary Goals',
        'Submitted At',
      ];

      const lines = [headers.map(sanitizeCsvCell).join(',')];
      for (const row of rows) {
        lines.push(
          [
            row.requestCode,
            row.status,
            row.businessName,
            row.websiteUrl,
            row.industry,
            row.country,
            row.city,
            row.businessSize,
            row.businessStage,
            row.fullName,
            row.email,
            row.phone,
            row.jobTitle,
            row.preferredContactMethod,
            row.monthlyBudget,
            (row.primaryGoals || []).join('; '),
            row.createdAt?.toISOString(),
          ]
            .map(sanitizeCsvCell)
            .join(',')
        );
      }

      await logAdminActivity({
        actorEmail: req.adminUser!.email,
        action: 'EXPORT_AUDITS_CSV',
        details: { rowCount: rows.length },
        ipAddress: req.ip,
      });

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="marxlyte-audit-requests.csv"');
      return res.send(lines.join('\n'));
    } catch (err) {
      console.error('CSV export failed:', err);
      return res.status(500).json({ error: 'Failed to export CSV' });
    }
  });

  // Single Audit Request Detail + Notes
  app.get('/api/admin/audits/:id', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid audit ID' });
      }

      const [row] = await db.select().from(auditRequests).where(eq(auditRequests.id, id)).limit(1);
      if (!row) return res.status(404).json({ error: 'Audit request not found' });

      const notes = await db
        .select()
        .from(internalNotes)
        .where(and(eq(internalNotes.entityType, 'audit_request'), eq(internalNotes.entityId, id)))
        .orderBy(desc(internalNotes.createdAt));

      return res.json({ ...row, notes });
    } catch (err) {
      console.error('Failed to fetch audit detail:', err);
      return res.status(500).json({ error: 'Failed to load audit detail' });
    }
  });

  // Update Audit Status / Assignment
  app.patch('/api/admin/audits/:id', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid audit ID' });

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (req.body?.status !== undefined) {
        const status = String(req.body.status);
        if (!AUDIT_STATUSES.includes(status as any)) {
          return res.status(400).json({ error: 'Invalid audit status' });
        }
        updates.status = status;
      }
      if (req.body?.assignedToId !== undefined) {
        updates.assignedToId = req.body.assignedToId ? Number(req.body.assignedToId) : null;
      }

      const [updated] = await db
        .update(auditRequests)
        .set(updates)
        .where(eq(auditRequests.id, id))
        .returning();

      if (!updated) return res.status(404).json({ error: 'Audit request not found' });

      await logAdminActivity({
        actorEmail: req.adminUser!.email,
        action: 'UPDATE_AUDIT_REQUEST',
        entityType: 'audit_request',
        entityId: id,
        details: updates,
        ipAddress: req.ip,
      });

      return res.json(updated);
    } catch (err) {
      console.error('Update audit failed:', err);
      return res.status(500).json({ error: 'Failed to update audit request' });
    }
  });

  app.post('/api/admin/audits/:id/notes', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const note = String(req.body?.note || '').trim();
      if (!Number.isInteger(id) || id <= 0 || !note) {
        return res.status(400).json({ error: 'Valid note text is required' });
      }

      const [created] = await db
        .insert(internalNotes)
        .values({
          entityType: 'audit_request',
          entityId: id,
          authorEmail: req.adminUser!.email,
          note,
        })
        .returning();

      await logAdminActivity({
        actorEmail: req.adminUser!.email,
        action: 'ADD_AUDIT_NOTE',
        entityType: 'audit_request',
        entityId: id,
        ipAddress: req.ip,
      });

      return res.status(201).json(created);
    } catch (err) {
      console.error('Add note failed:', err);
      return res.status(500).json({ error: 'Failed to save note' });
    }
  });

  // Business Scans List + Search + Filters
  app.get('/api/admin/scans', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const q = String(req.query.q || '').trim();
      const status = String(req.query.status || '').trim();
      const industry = String(req.query.industry || '').trim();
      const dateFrom = String(req.query.dateFrom || '').trim();
      const dateTo = String(req.query.dateTo || '').trim();

      const filters = [];
      if (status && status !== 'All') filters.push(eq(businessScans.status, status));
      if (industry && industry !== 'All') filters.push(ilike(businessScans.industry, `%${industry}%`));
      if (dateFrom) filters.push(gte(businessScans.createdAt, new Date(dateFrom)));
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filters.push(lte(businessScans.createdAt, end));
      }
      if (q) {
        filters.push(
          or(
            ilike(businessScans.businessName, `%${q}%`),
            ilike(businessScans.email, `%${q}%`),
            ilike(businessScans.scanCode, `%${q}%`),
            ilike(businessScans.websiteUrl, `%${q}%`)
          )
        );
      }

      const rows = await db
        .select({
          scan: businessScans,
          overallScore: scanResults.overallScore,
          ratingLabel: scanResults.ratingLabel,
          coveragePercent: scanResults.coveragePercent,
        })
        .from(businessScans)
        .leftJoin(scanResults, eq(businessScans.id, scanResults.scanId))
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(businessScans.createdAt));

      const allReports = await db
        .select({
          id: auditReports.id,
          scanId: auditReports.scanId,
          reportCode: auditReports.reportCode,
          status: auditReports.status,
          deliveryStatus: auditReports.deliveryStatus,
          createdAt: auditReports.createdAt,
        })
        .from(auditReports)
        .orderBy(desc(auditReports.createdAt));

      const reportByScan = new Map<number, typeof allReports[0]>();
      for (const rep of allReports) {
        if (!reportByScan.has(rep.scanId)) {
          reportByScan.set(rep.scanId, rep);
        }
      }

      return res.json(
        rows.map((r) => ({
          ...r.scan,
          overallScore: r.overallScore ?? null,
          ratingLabel: r.ratingLabel ?? null,
          coveragePercent: r.coveragePercent ?? null,
          latestReport: reportByScan.get(r.scan.id) || null,
        }))
      );
    } catch (err) {
      console.error('Failed to list scans:', err);
      return res.status(500).json({ error: 'Failed to load business scans' });
    }
  });

  // Single Business Scan Detail + Raw Results + Reports + Notes
  app.get('/api/admin/scans/:id', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid scan ID' });

      const [scan] = await db.select().from(businessScans).where(eq(businessScans.id, id)).limit(1);
      if (!scan) return res.status(404).json({ error: 'Business scan not found' });

      const [resultRow] = await db.select().from(scanResults).where(eq(scanResults.scanId, id)).limit(1);
      const reports = await db
        .select()
        .from(auditReports)
        .where(eq(auditReports.scanId, id))
        .orderBy(desc(auditReports.createdAt));
      const notes = await db
        .select()
        .from(internalNotes)
        .where(and(eq(internalNotes.entityType, 'business_scan'), eq(internalNotes.entityId, id)))
        .orderBy(desc(internalNotes.createdAt));

      return res.json({
        scan,
        scanResult: resultRow || null,
        reports,
        notes,
      });
    } catch (err) {
      console.error('Failed to load scan detail:', err);
      return res.status(500).json({ error: 'Failed to load scan details' });
    }
  });

  app.post('/api/admin/scans/:id/notes', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const note = String(req.body?.note || '').trim();
      if (!Number.isInteger(id) || id <= 0 || !note) {
        return res.status(400).json({ error: 'Valid comment is required' });
      }

      const [created] = await db
        .insert(internalNotes)
        .values({
          entityType: 'business_scan',
          entityId: id,
          authorEmail: req.adminUser!.email,
          note,
        })
        .returning();

      await logAdminActivity({
        actorEmail: req.adminUser!.email,
        action: 'ADD_SCAN_COMMENT',
        entityType: 'business_scan',
        entityId: id,
        ipAddress: req.ip,
      });

      return res.status(201).json(created);
    } catch (err) {
      console.error('Failed to add scan comment:', err);
      return res.status(500).json({ error: 'Failed to save comment' });
    }
  });

  // Regenerate Scan & Report
  app.post('/api/admin/scans/:id/regenerate', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid scan ID' });

      const [scan] = await db.select().from(businessScans).where(eq(businessScans.id, id)).limit(1);
      if (!scan) return res.status(404).json({ error: 'Business scan not found' });

      const evidence = await runAutomatedBusinessScan({
        websiteUrl: scan.websiteUrl,
        socialPlatforms: scan.socialPlatforms || [],
        competitorWebsites: scan.competitorWebsites || [],
      });

      await db
        .insert(scanResults)
        .values({
          scanId: scan.id,
          finalUrl: evidence.finalUrl,
          httpStatus: evidence.httpStatus,
          httpsEnabled: evidence.httpsEnabled,
          responseTimeMs: evidence.responseTimeMs,
          pageTitle: evidence.pageTitle,
          metaDescription: evidence.metaDescription,
          h1Count: evidence.h1Count,
          h2Count: evidence.h2Count,
          imageCount: evidence.imageCount,
          imagesMissingAlt: evidence.imagesMissingAlt,
          internalLinksCount: evidence.internalLinksCount,
          externalLinksCount: evidence.externalLinksCount,
          brokenLinksChecked: evidence.brokenLinksChecked,
          brokenLinksFound: evidence.brokenLinksFound,
          hasViewportMeta: evidence.hasViewportMeta,
          hasRobotsTxt: evidence.hasRobotsTxt,
          hasSitemapXml: evidence.hasSitemapXml,
          hasPrivacyPolicy: evidence.hasPrivacyPolicy,
          hasCookieConsent: evidence.hasCookieConsent,
          hasFaqSection: evidence.hasFaqSection,
          hasLeadForm: evidence.hasLeadForm,
          hasWhatsappLink: evidence.hasWhatsappLink,
          hasBlog: evidence.hasBlog,
          detectedSocialLinks: evidence.detectedSocialLinks,
          detectedAnalytics: evidence.detectedAnalytics,
          detectedPixels: evidence.detectedPixels,
          pageSpeedMetrics: evidence.pageSpeedMetrics,
          rawEvidence: evidence as unknown as Record<string, unknown>,
          categoryScores: evidence.categoryScores as unknown as Record<string, unknown>,
          coveragePercent: evidence.coveragePercent,
          overallScore: evidence.overallScore,
          ratingLabel: evidence.ratingLabel,
        })
        .onConflictDoUpdate({
          target: scanResults.scanId,
          set: {
            finalUrl: evidence.finalUrl,
            httpStatus: evidence.httpStatus,
            httpsEnabled: evidence.httpsEnabled,
            responseTimeMs: evidence.responseTimeMs,
            pageTitle: evidence.pageTitle,
            metaDescription: evidence.metaDescription,
            h1Count: evidence.h1Count,
            h2Count: evidence.h2Count,
            imageCount: evidence.imageCount,
            imagesMissingAlt: evidence.imagesMissingAlt,
            internalLinksCount: evidence.internalLinksCount,
            externalLinksCount: evidence.externalLinksCount,
            brokenLinksChecked: evidence.brokenLinksChecked,
            brokenLinksFound: evidence.brokenLinksFound,
            hasViewportMeta: evidence.hasViewportMeta,
            hasRobotsTxt: evidence.hasRobotsTxt,
            hasSitemapXml: evidence.hasSitemapXml,
            hasPrivacyPolicy: evidence.hasPrivacyPolicy,
            hasCookieConsent: evidence.hasCookieConsent,
            hasFaqSection: evidence.hasFaqSection,
            hasLeadForm: evidence.hasLeadForm,
            hasWhatsappLink: evidence.hasWhatsappLink,
            hasBlog: evidence.hasBlog,
            detectedSocialLinks: evidence.detectedSocialLinks,
            detectedAnalytics: evidence.detectedAnalytics,
            detectedPixels: evidence.detectedPixels,
            pageSpeedMetrics: evidence.pageSpeedMetrics,
            rawEvidence: evidence as unknown as Record<string, unknown>,
            categoryScores: evidence.categoryScores as unknown as Record<string, unknown>,
            coveragePercent: evidence.coveragePercent,
            overallScore: evidence.overallScore,
            ratingLabel: evidence.ratingLabel,
            updatedAt: new Date(),
          },
        });

      const reportCode = generateCode('RPT');
      const report = generateElaborateAuditReport({
        reportCode,
        businessName: scan.businessName,
        websiteUrl: scan.websiteUrl,
        industry: scan.industry,
        location: scan.location,
        primaryObjective: scan.primaryObjective,
        targetAudience: scan.targetAudience,
        socialPlatforms: scan.socialPlatforms || [],
        competitorWebsites: scan.competitorWebsites || [],
        evidence,
      });

      const [newReport] = await db
        .insert(auditReports)
        .values({
          reportCode,
          scanId: scan.id,
          businessId: scan.businessId,
          businessName: scan.businessName,
          websiteUrl: scan.websiteUrl,
          recipientEmail: scan.email,
          overallScore: report.overallScore,
          ratingLabel: report.ratingLabel,
          coveragePercent: report.coveragePercent,
          status: 'Regenerated',
          deliveryStatus: 'Pending',
          reportData: report as unknown as Record<string, unknown>,
        })
        .returning();

      await db
        .update(businessScans)
        .set({ status: 'Completed', errorMessage: '', updatedAt: new Date() })
        .where(eq(businessScans.id, scan.id));

      await logAdminActivity({
        actorEmail: req.adminUser!.email,
        action: 'REGENERATE_REPORT',
        entityType: 'audit_report',
        entityId: newReport.id,
        details: { scanId: scan.id, reportCode },
        ipAddress: req.ip,
      });

      return res.status(201).json(newReport);
    } catch (err: any) {
      console.error('Regenerate scan failed:', err);
      return res.status(500).json({ error: err?.message || 'Failed to regenerate report' });
    }
  });

  // Report Library
  app.get('/api/admin/reports', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const q = String(req.query.q || '').trim();
      const status = String(req.query.status || '').trim();

      const filters = [];
      if (status && status !== 'All') filters.push(eq(auditReports.status, status));
      if (q) {
        filters.push(
          or(
            ilike(auditReports.businessName, `%${q}%`),
            ilike(auditReports.recipientEmail, `%${q}%`),
            ilike(auditReports.reportCode, `%${q}%`)
          )
        );
      }

      const reports = await db
        .select()
        .from(auditReports)
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(auditReports.createdAt));

      return res.json(reports);
    } catch (err) {
      console.error('Failed to list reports:', err);
      return res.status(500).json({ error: 'Failed to load reports' });
    }
  });

  app.patch('/api/admin/reports/:id', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const status = String(req.body?.status || '').trim();
      if (!Number.isInteger(id) || id <= 0 || !status) {
        return res.status(400).json({ error: 'Valid report status is required' });
      }

      const [updated] = await db
        .update(auditReports)
        .set({ status, updatedAt: new Date() })
        .where(eq(auditReports.id, id))
        .returning();

      if (!updated) return res.status(404).json({ error: 'Report not found' });

      await logAdminActivity({
        actorEmail: req.adminUser!.email,
        action: 'UPDATE_REPORT_STATUS',
        entityType: 'audit_report',
        entityId: id,
        details: { status },
        ipAddress: req.ip,
      });

      return res.json(updated);
    } catch (err) {
      console.error('Failed to update report:', err);
      return res.status(500).json({ error: 'Failed to update report' });
    }
  });

  app.post('/api/admin/reports/:id/notes', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const note = String(req.body?.note || '').trim();
      if (!Number.isInteger(id) || id <= 0 || !note) {
        return res.status(400).json({ error: 'Valid assessment note is required' });
      }

      const [created] = await db
        .insert(internalNotes)
        .values({
          entityType: 'audit_report',
          entityId: id,
          authorEmail: req.adminUser!.email,
          note,
        })
        .returning();

      return res.status(201).json(created);
    } catch (err) {
      console.error('Failed to add report note:', err);
      return res.status(500).json({ error: 'Failed to add report note' });
    }
  });

  app.get('/api/admin/reports/:id/notes', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const notes = await db
        .select()
        .from(internalNotes)
        .where(and(eq(internalNotes.entityType, 'audit_report'), eq(internalNotes.entityId, id)))
        .orderBy(desc(internalNotes.createdAt));
      return res.json(notes);
    } catch (err) {
      console.error('Failed to fetch report notes:', err);
      return res.status(500).json({ error: 'Failed to load report notes' });
    }
  });

  // Resend Report Email
  app.post('/api/admin/reports/:id/resend', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid report ID' });

      const [reportRow] = await db.select().from(auditReports).where(eq(auditReports.id, id)).limit(1);
      if (!reportRow) return res.status(404).json({ error: 'Report not found' });

      const [scanRow] = await db
        .select()
        .from(businessScans)
        .where(eq(businessScans.id, reportRow.scanId))
        .limit(1);

      const targetEmail = String(req.body?.recipientEmail || reportRow.recipientEmail).trim().toLowerCase();
      const baseUrl = getAppBaseUrl(req);
      const reportUrl = `${baseUrl}/reports/${reportRow.reportCode}`;
      const pdfUrl = `${baseUrl}/api/reports/${reportRow.reportCode}/pdf`;

      const emails = buildScanReportEmails({
        reportCode: reportRow.reportCode,
        scanCode: scanRow?.scanCode || `SCN-${reportRow.scanId}`,
        businessName: reportRow.businessName,
        websiteUrl: reportRow.websiteUrl,
        fullName: scanRow?.fullName || reportRow.businessName,
        recipientEmail: targetEmail,
        overallScore: reportRow.overallScore,
        ratingLabel: reportRow.ratingLabel,
        coveragePercent: reportRow.coveragePercent,
        reportUrl,
        pdfUrl,
      });

      const emailRes = await sendTransactionalEmail({
        to: targetEmail,
        subject: emails.applicantSubject,
        html: emails.applicantHtml,
        text: emails.applicantText,
        emailType: 'scan_report_resend',
        relatedEntityType: 'audit_report',
        relatedEntityId: reportRow.id,
      });

      const deliveryStatus =
        emailRes.status === 'sent'
          ? 'Delivered'
          : emailRes.status === 'not_configured'
            ? 'Skipped (Email Not Configured)'
            : 'Delivery Failed';

      const [updated] = await db
        .update(auditReports)
        .set({
          status: emailRes.status === 'sent' ? 'Sent' : emailRes.status === 'failed' ? 'Delivery Failed' : reportRow.status,
          deliveryStatus,
          updatedAt: new Date(),
        })
        .where(eq(auditReports.id, reportRow.id))
        .returning();

      await logAdminActivity({
        actorEmail: req.adminUser!.email,
        action: 'RESEND_REPORT_EMAIL',
        entityType: 'audit_report',
        entityId: reportRow.id,
        details: { targetEmail, emailStatus: emailRes.status },
        ipAddress: req.ip,
      });

      return res.json({ report: updated, emailResult: emailRes });
    } catch (err) {
      console.error('Resend report failed:', err);
      return res.status(500).json({ error: 'Failed to resend report' });
    }
  });

  // Contact Inquiries
  app.get('/api/admin/contacts', requireAdmin, async (_req: AdminRequest, res: Response) => {
    try {
      const rows = await db.select().from(contactInquiries).orderBy(desc(contactInquiries.createdAt));
      return res.json(rows);
    } catch (err) {
      console.error('Failed to load contact inquiries:', err);
      return res.status(500).json({ error: 'Failed to load inquiries' });
    }
  });

  app.patch('/api/admin/contacts/:id', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      const status = String(req.body?.status || '').trim();
      const [updated] = await db
        .update(contactInquiries)
        .set({ status, updatedAt: new Date() })
        .where(eq(contactInquiries.id, id))
        .returning();
      return res.json(updated);
    } catch (err) {
      console.error('Failed to update inquiry:', err);
      return res.status(500).json({ error: 'Failed to update inquiry' });
    }
  });

  // Team Members
  app.get('/api/admin/team', requireAdmin, async (_req: AdminRequest, res: Response) => {
    try {
      const rows = await db.select().from(teamMembers).orderBy(desc(teamMembers.createdAt));
      return res.json(rows);
    } catch (err) {
      console.error('Failed to list team members:', err);
      return res.status(500).json({ error: 'Failed to load team members' });
    }
  });

  app.post('/api/admin/team', requireAdmin, async (req: AdminRequest, res: Response) => {
    try {
      const name = String(req.body?.name || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const role = String(req.body?.role || 'Growth Strategist').trim();
      if (!name || !email.includes('@')) {
        return res.status(400).json({ error: 'Valid name and email are required' });
      }

      const [created] = await db
        .insert(teamMembers)
        .values({ name, email, role, isActive: true })
        .onConflictDoUpdate({
          target: teamMembers.email,
          set: { name, role, isActive: true, updatedAt: new Date() },
        })
        .returning();

      await logAdminActivity({
        actorEmail: req.adminUser!.email,
        action: 'ADD_TEAM_MEMBER',
        entityType: 'team_member',
        entityId: created.id,
        details: { email, role },
        ipAddress: req.ip,
      });

      return res.status(201).json(created);
    } catch (err) {
      console.error('Failed to save team member:', err);
      return res.status(500).json({ error: 'Failed to save team member' });
    }
  });

  // Activity Logs & Email Logs
  app.get('/api/admin/logs', requireAdmin, async (_req: AdminRequest, res: Response) => {
    try {
      const [activities, emails] = await Promise.all([
        db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(100),
        db.select().from(emailDeliveryLogs).orderBy(desc(emailDeliveryLogs.createdAt)).limit(100),
      ]);
      return res.json({ activities, emails });
    } catch (err) {
      console.error('Failed to load logs:', err);
      return res.status(500).json({ error: 'Failed to load activity and email logs' });
    }
  });
}
