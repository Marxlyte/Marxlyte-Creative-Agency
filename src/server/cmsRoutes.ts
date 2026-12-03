import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Express, Request, Response } from 'express';
import express from 'express';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  cmsProjects,
  cmsServices,
  cmsSiteSettings,
  cmsTestimonials,
  cmsUseCases,
} from '../db/schema.ts';
import { ensureCmsSeeded } from './cmsSeed.ts';
import { logAdminActivity, requireAdmin, requireAdminRole, type AdminRequest } from './auth.ts';
import {
  cmsProjectSchema,
  cmsServiceSchema,
  cmsSiteSettingsSchema,
  cmsTestimonialSchema,
  cmsUseCaseSchema,
} from './validation.ts';

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = crypto.randomBytes(2).toString('hex');
  return `${base || 'item'}-${suffix}`;
}

function detectImageType(buf: Buffer, declaredMime: string): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  // AVIF: ....ftypavif or ftypavis
  const ftyp = buf.subarray(4, 12).toString('ascii');
  if (ftyp === 'ftypavif' || ftyp === 'ftypavis') {
    return { ext: 'avif', mime: 'image/avif' };
  }
  // Reject mismatched or unknown files
  if (declaredMime) return null;
  return null;
}

export function registerUploadRoute(app: Express) {
  app.post(
    '/api/admin/upload',
    express.json({ limit: '6mb' }),
    requireAdmin,
    requireAdminRole(['admin', 'analyst']),
    async (req: AdminRequest, res: Response) => {
      try {
        const mimeType = String(req.body?.mimeType || '').trim().toLowerCase();
        const dataBase64 = String(req.body?.dataBase64 || '').trim();
        if (!dataBase64) {
          return res.status(400).json({ error: 'Image payload is required.' });
        }

        const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
        if (!allowedMimes.has(mimeType)) {
          return res.status(400).json({
            error: 'Unsupported file type. Upload JPEG, PNG, WebP, or AVIF images only.',
          });
        }

        const cleaned = dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
        const buffer = Buffer.from(cleaned, 'base64');
        if (buffer.length === 0 || buffer.length > 4.5 * 1024 * 1024) {
          return res.status(400).json({ error: 'Image must be non-empty and under 4.5 MB.' });
        }

        const detected = detectImageType(buffer, mimeType);
        if (!detected) {
          return res.status(400).json({
            error: 'Invalid or corrupted image file signature.',
          });
        }

        const uploadsDir = path.resolve(process.cwd(), 'uploads');
        await fs.mkdir(uploadsDir, { recursive: true });

        const filename = `cms-${crypto.randomUUID()}.${detected.ext}`;
        const targetPath = path.resolve(uploadsDir, filename);
        if (!targetPath.startsWith(uploadsDir + path.sep)) {
          return res.status(400).json({ error: 'Invalid upload destination.' });
        }

        await fs.writeFile(targetPath, buffer);

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_UPLOAD_IMAGE',
          details: { filename, bytes: buffer.length, mime: detected.mime },
          ipAddress: req.ip,
        });

        return res.status(201).json({
          url: `/uploads/${filename}`,
          mimeType: detected.mime,
          bytes: buffer.length,
        });
      } catch (err) {
        console.error('CMS image upload failed:', err);
        return res.status(500).json({ error: 'Failed to save uploaded image.' });
      }
    }
  );
}

export function registerCmsRoutes(app: Express) {
  // ==========================================
  // PUBLIC CMS DATA ENDPOINT (Cached cleanly / Fresh on admin edits)
  // ==========================================
  app.get('/api/cms/public', async (_req: Request, res: Response) => {
    try {
      await ensureCmsSeeded();

      const [settingsRows, services, useCases, projects, testimonials] = await Promise.all([
        db.select().from(cmsSiteSettings).where(eq(cmsSiteSettings.settingKey, 'main')).limit(1),
        db
          .select()
          .from(cmsServices)
          .where(eq(cmsServices.isPublished, true))
          .orderBy(asc(cmsServices.sortOrder), asc(cmsServices.id)),
        db
          .select()
          .from(cmsUseCases)
          .where(eq(cmsUseCases.status, 'published'))
          .orderBy(asc(cmsUseCases.sortOrder), desc(cmsUseCases.createdAt)),
        db
          .select()
          .from(cmsProjects)
          .where(eq(cmsProjects.status, 'published'))
          .orderBy(asc(cmsProjects.sortOrder), desc(cmsProjects.createdAt)),
        db
          .select()
          .from(cmsTestimonials)
          .where(eq(cmsTestimonials.isPublished, true))
          .orderBy(asc(cmsTestimonials.sortOrder), desc(cmsTestimonials.createdAt)),
      ]);

      res.setHeader('Cache-Control', 'no-cache');
      return res.json({
        settings: settingsRows[0] || null,
        services,
        useCases,
        projects,
        testimonials,
      });
    } catch (err) {
      console.error('Failed to load public CMS payload:', err);
      return res.status(500).json({ error: 'Unable to load website content.' });
    }
  });

  // ==========================================
  // PROTECTED ADMIN CMS ROUTES
  // ==========================================
  app.get('/api/admin/cms/overview', requireAdmin, async (_req: AdminRequest, res: Response) => {
    try {
      await ensureCmsSeeded();
      const [settingsRows, services, useCases, projects, testimonials] = await Promise.all([
        db.select().from(cmsSiteSettings).where(eq(cmsSiteSettings.settingKey, 'main')).limit(1),
        db.select().from(cmsServices).orderBy(asc(cmsServices.sortOrder), asc(cmsServices.id)),
        db.select().from(cmsUseCases).orderBy(asc(cmsUseCases.sortOrder), desc(cmsUseCases.createdAt)),
        db.select().from(cmsProjects).orderBy(asc(cmsProjects.sortOrder), desc(cmsProjects.createdAt)),
        db.select().from(cmsTestimonials).orderBy(asc(cmsTestimonials.sortOrder), desc(cmsTestimonials.createdAt)),
      ]);

      return res.json({
        settings: settingsRows[0] || null,
        services,
        useCases,
        projects,
        testimonials,
      });
    } catch (err) {
      console.error('Admin CMS overview failed:', err);
      return res.status(500).json({ error: 'Failed to load CMS content.' });
    }
  });

  // --- USE CASES CRUD ---
  app.post(
    '/api/admin/cms/use-cases',
    requireAdmin,
    requireAdminRole(['admin', 'analyst']),
    async (req: AdminRequest, res: Response) => {
      try {
        const parsed = cmsUseCaseSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error: 'Please check use case fields.',
            fieldErrors: parsed.error.flatten().fieldErrors,
          });
        }
        const d = parsed.data;
        const [created] = await db
          .insert(cmsUseCases)
          .values({
            slug: slugify(d.title),
            title: d.title,
            category: d.category,
            industry: d.industry,
            status: d.status,
            featured: d.featured,
            summary: d.summary,
            problem: d.problem,
            approach: d.approach,
            outcome: d.outcome,
            imageUrl: d.imageUrl,
            sortOrder: d.sortOrder,
          })
          .returning();

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_CREATE_USE_CASE',
          entityType: 'cms_use_case',
          entityId: created.id,
          details: { title: created.title, status: created.status },
          ipAddress: req.ip,
        });

        return res.status(201).json(created);
      } catch (err) {
        console.error('Create use case failed:', err);
        return res.status(500).json({ error: 'Failed to create use case.' });
      }
    }
  );

  app.patch(
    '/api/admin/cms/use-cases/:id',
    requireAdmin,
    requireAdminRole(['admin', 'analyst']),
    async (req: AdminRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID' });

        const parsed = cmsUseCaseSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Invalid use case data', fieldErrors: parsed.error.flatten().fieldErrors });
        }

        const [updated] = await db
          .update(cmsUseCases)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(eq(cmsUseCases.id, id))
          .returning();

        if (!updated) return res.status(404).json({ error: 'Use case not found' });

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_UPDATE_USE_CASE',
          entityType: 'cms_use_case',
          entityId: id,
          details: { title: updated.title, status: updated.status },
          ipAddress: req.ip,
        });

        return res.json(updated);
      } catch (err) {
        console.error('Update use case failed:', err);
        return res.status(500).json({ error: 'Failed to update use case.' });
      }
    }
  );

  app.delete(
    '/api/admin/cms/use-cases/:id',
    requireAdmin,
    requireAdminRole(['admin']),
    async (req: AdminRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID' });

        const [deleted] = await db.delete(cmsUseCases).where(eq(cmsUseCases.id, id)).returning();
        if (!deleted) return res.status(404).json({ error: 'Use case not found' });

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_DELETE_USE_CASE',
          entityType: 'cms_use_case',
          entityId: id,
          details: { title: deleted.title },
          ipAddress: req.ip,
        });

        return res.json({ ok: true, id });
      } catch (err) {
        console.error('Delete use case failed:', err);
        return res.status(500).json({ error: 'Failed to delete use case.' });
      }
    }
  );

  // --- PROJECTS & PORTFOLIO CRUD ---
  app.post(
    '/api/admin/cms/projects',
    requireAdmin,
    requireAdminRole(['admin', 'analyst']),
    async (req: AdminRequest, res: Response) => {
      try {
        const parsed = cmsProjectSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error: 'Please check project fields.',
            fieldErrors: parsed.error.flatten().fieldErrors,
          });
        }
        const d = parsed.data;
        const [created] = await db
          .insert(cmsProjects)
          .values({
            slug: slugify(d.title),
            title: d.title,
            clientName: d.clientName,
            category: d.category,
            tags: d.tags,
            status: d.status,
            featured: d.featured,
            summary: d.summary,
            problem: d.problem,
            approach: d.approach,
            outcome: d.outcome,
            metricsBadge: d.metricsBadge,
            imageUrl: d.imageUrl,
            projectUrl: d.projectUrl,
            sortOrder: d.sortOrder,
          })
          .returning();

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_CREATE_PROJECT',
          entityType: 'cms_project',
          entityId: created.id,
          details: { title: created.title, featured: created.featured },
          ipAddress: req.ip,
        });

        return res.status(201).json(created);
      } catch (err) {
        console.error('Create project failed:', err);
        return res.status(500).json({ error: 'Failed to create project.' });
      }
    }
  );

  app.patch(
    '/api/admin/cms/projects/:id',
    requireAdmin,
    requireAdminRole(['admin', 'analyst']),
    async (req: AdminRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID' });

        const parsed = cmsProjectSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Invalid project data', fieldErrors: parsed.error.flatten().fieldErrors });
        }

        const [updated] = await db
          .update(cmsProjects)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(eq(cmsProjects.id, id))
          .returning();

        if (!updated) return res.status(404).json({ error: 'Project not found' });

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_UPDATE_PROJECT',
          entityType: 'cms_project',
          entityId: id,
          details: { title: updated.title, featured: updated.featured, status: updated.status },
          ipAddress: req.ip,
        });

        return res.json(updated);
      } catch (err) {
        console.error('Update project failed:', err);
        return res.status(500).json({ error: 'Failed to update project.' });
      }
    }
  );

  app.delete(
    '/api/admin/cms/projects/:id',
    requireAdmin,
    requireAdminRole(['admin']),
    async (req: AdminRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID' });

        const [deleted] = await db.delete(cmsProjects).where(eq(cmsProjects.id, id)).returning();
        if (!deleted) return res.status(404).json({ error: 'Project not found' });

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_DELETE_PROJECT',
          entityType: 'cms_project',
          entityId: id,
          details: { title: deleted.title },
          ipAddress: req.ip,
        });

        return res.json({ ok: true, id });
      } catch (err) {
        console.error('Delete project failed:', err);
        return res.status(500).json({ error: 'Failed to delete project.' });
      }
    }
  );

  // --- SERVICES CRUD ---
  app.post(
    '/api/admin/cms/services',
    requireAdmin,
    requireAdminRole(['admin', 'analyst']),
    async (req: AdminRequest, res: Response) => {
      try {
        const parsed = cmsServiceSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Invalid service fields', fieldErrors: parsed.error.flatten().fieldErrors });
        }
        const d = parsed.data;
        const [created] = await db
          .insert(cmsServices)
          .values({
            slug: slugify(d.title),
            title: d.title,
            description: d.description,
            icon: d.icon,
            deliverables: d.deliverables,
            featured: d.featured,
            isPublished: d.isPublished,
            sortOrder: d.sortOrder,
          })
          .returning();

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_CREATE_SERVICE',
          entityType: 'cms_service',
          entityId: created.id,
          ipAddress: req.ip,
        });

        return res.status(201).json(created);
      } catch (err) {
        console.error('Create service failed:', err);
        return res.status(500).json({ error: 'Failed to add service.' });
      }
    }
  );

  app.patch(
    '/api/admin/cms/services/:id',
    requireAdmin,
    requireAdminRole(['admin', 'analyst']),
    async (req: AdminRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID' });

        const parsed = cmsServiceSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Invalid service data', fieldErrors: parsed.error.flatten().fieldErrors });
        }

        const [updated] = await db
          .update(cmsServices)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(eq(cmsServices.id, id))
          .returning();

        if (!updated) return res.status(404).json({ error: 'Service not found' });

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_UPDATE_SERVICE',
          entityType: 'cms_service',
          entityId: id,
          ipAddress: req.ip,
        });

        return res.json(updated);
      } catch (err) {
        console.error('Update service failed:', err);
        return res.status(500).json({ error: 'Failed to update service.' });
      }
    }
  );

  app.delete(
    '/api/admin/cms/services/:id',
    requireAdmin,
    requireAdminRole(['admin']),
    async (req: AdminRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        const [deleted] = await db.delete(cmsServices).where(eq(cmsServices.id, id)).returning();
        if (!deleted) return res.status(404).json({ error: 'Service not found' });

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_DELETE_SERVICE',
          entityType: 'cms_service',
          entityId: id,
          ipAddress: req.ip,
        });

        return res.json({ ok: true, id });
      } catch (err) {
        console.error('Delete service failed:', err);
        return res.status(500).json({ error: 'Failed to delete service.' });
      }
    }
  );

  // --- TESTIMONIALS CRUD ---
  app.post(
    '/api/admin/cms/testimonials',
    requireAdmin,
    requireAdminRole(['admin', 'analyst']),
    async (req: AdminRequest, res: Response) => {
      try {
        const parsed = cmsTestimonialSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Invalid testimonial data', fieldErrors: parsed.error.flatten().fieldErrors });
        }
        const [created] = await db.insert(cmsTestimonials).values(parsed.data).returning();

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_CREATE_TESTIMONIAL',
          entityType: 'cms_testimonial',
          entityId: created.id,
          ipAddress: req.ip,
        });

        return res.status(201).json(created);
      } catch (err) {
        console.error('Create testimonial failed:', err);
        return res.status(500).json({ error: 'Failed to create testimonial.' });
      }
    }
  );

  app.patch(
    '/api/admin/cms/testimonials/:id',
    requireAdmin,
    requireAdminRole(['admin', 'analyst']),
    async (req: AdminRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        const parsed = cmsTestimonialSchema.partial().safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Invalid testimonial fields' });
        }
        const [updated] = await db
          .update(cmsTestimonials)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(eq(cmsTestimonials.id, id))
          .returning();

        if (!updated) return res.status(404).json({ error: 'Testimonial not found' });
        return res.json(updated);
      } catch (err) {
        console.error('Update testimonial failed:', err);
        return res.status(500).json({ error: 'Failed to update testimonial.' });
      }
    }
  );

  app.delete(
    '/api/admin/cms/testimonials/:id',
    requireAdmin,
    requireAdminRole(['admin']),
    async (req: AdminRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        const [deleted] = await db.delete(cmsTestimonials).where(eq(cmsTestimonials.id, id)).returning();
        if (!deleted) return res.status(404).json({ error: 'Testimonial not found' });

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_DELETE_TESTIMONIAL',
          entityType: 'cms_testimonial',
          entityId: id,
          ipAddress: req.ip,
        });

        return res.json({ ok: true, id });
      } catch (err) {
        console.error('Delete testimonial failed:', err);
        return res.status(500).json({ error: 'Failed to delete testimonial.' });
      }
    }
  );

  // --- GENERAL SITE SETTINGS (ADMIN ONLY) ---
  app.put(
    '/api/admin/cms/settings',
    requireAdmin,
    requireAdminRole(['admin']),
    async (req: AdminRequest, res: Response) => {
      try {
        const parsed = cmsSiteSettingsSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({
            error: 'Please check site settings fields.',
            fieldErrors: parsed.error.flatten().fieldErrors,
          });
        }

        const [updated] = await db
          .insert(cmsSiteSettings)
          .values({
            settingKey: 'main',
            ...parsed.data,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: cmsSiteSettings.settingKey,
            set: {
              ...parsed.data,
              updatedAt: new Date(),
            },
          })
          .returning();

        await logAdminActivity({
          actorEmail: req.adminUser!.email,
          action: 'CMS_UPDATE_SITE_SETTINGS',
          entityType: 'cms_site_settings',
          entityId: updated.id,
          ipAddress: req.ip,
        });

        return res.json(updated);
      } catch (err) {
        console.error('Update site settings failed:', err);
        return res.status(500).json({ error: 'Failed to update site settings.' });
      }
    }
  );
}
