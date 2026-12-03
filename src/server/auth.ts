import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { activityLogs, adminCredentials, teamMembers, users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';

const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.AUTH_SECRET?.trim() || IN_MEMORY_SESSION_SECRET;
}

function getPrimaryAdminEmail(): string {
  return (process.env.ADMIN_EMAIL?.trim() || 'marxlyte@gmail.com').toLowerCase();
}

export interface AdminPrincipal {
  email: string;
  name: string;
  role: string;
  authType: 'firebase' | 'session';
  uid?: string;
}

export interface AdminRequest extends Request {
  adminUser?: AdminPrincipal;
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function timingSafeCompareText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signSessionToken(payload: { email: string; role: string; name: string }): string {
  const exp = Date.now() + 8 * 60 * 60 * 1000; // 8 hours
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `mx_${body}.${sig}`;
}

export function verifySessionToken(token: string): { email: string; role: string; name: string } | null {
  if (!token.startsWith('mx_')) return null;
  const raw = token.slice(3);
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  if (!timingSafeCompareText(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed.email || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return {
      email: String(parsed.email),
      role: String(parsed.role || 'admin'),
      name: String(parsed.name || parsed.email),
    };
  } catch {
    return null;
  }
}

export async function logAdminActivity(params: {
  actorEmail: string;
  action: string;
  entityType?: string;
  entityId?: number;
  details?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await db.insert(activityLogs).values({
      actorEmail: params.actorEmail,
      action: params.action,
      entityType: params.entityType || '',
      entityId: params.entityId,
      details: params.details || {},
      ipAddress: params.ipAddress || '',
    });
  } catch (err) {
    console.error('Failed to record admin activity log:', err);
  }
}

export async function getAuthBootstrapStatus() {
  const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const countRes = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(adminCredentials);
  const hasStoredCredentials = (countRes[0]?.count ?? 0) > 0;
  return {
    envPasscodeConfigured,
    hasStoredCredentials,
    needsFirstRunSetup: !envPasscodeConfigured && !hasStoredCredentials,
    primaryAdminEmail: getPrimaryAdminEmail(),
  };
}

export async function setupFirstAdminCredential(email: string, password: string) {
  const status = await getAuthBootstrapStatus();
  if (!status.needsFirstRunSetup) {
    throw new Error('Admin account has already been configured.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { hash, salt } = hashPassword(password);

  await db
    .insert(adminCredentials)
    .values({
      email: normalizedEmail,
      passwordHash: hash,
      salt,
      role: 'admin',
    })
    .onConflictDoNothing();

  await db
    .insert(users)
    .values({
      uid: `local-${crypto.createHash('sha256').update(normalizedEmail).digest('hex').slice(0, 16)}`,
      email: normalizedEmail,
      name: 'Administrator',
      role: 'admin',
    })
    .onConflictDoUpdate({
      target: users.email,
      set: { role: 'admin', updatedAt: new Date() },
    });

  return signSessionToken({ email: normalizedEmail, role: 'admin', name: 'Administrator' });
}

export async function authenticateAdminCredentials(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();

  // Configured environment ADMIN_PASSCODE always takes precedence for primary admin
  if (envPasscode && timingSafeCompareText(password, envPasscode)) {
    const allowedEmails = [getPrimaryAdminEmail()];
    const teamRow = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.email, normalizedEmail))
      .limit(1);

    if (allowedEmails.includes(normalizedEmail) || (teamRow[0] && teamRow[0].isActive)) {
      return signSessionToken({
        email: normalizedEmail,
        role: 'admin',
        name: teamRow[0]?.name || 'Administrator',
      });
    }
  }

  const rows = await db
    .select()
    .from(adminCredentials)
    .where(eq(adminCredentials.email, normalizedEmail))
    .limit(1);

  const cred = rows[0];
  if (!cred || !verifyPassword(password, cred.passwordHash, cred.salt)) {
    return null;
  }

  return signSessionToken({
    email: cred.email,
    role: cred.role,
    name: 'Administrator',
  });
}

export async function upsertFirebaseUser(uid: string, email: string, name?: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const isPrimaryAdmin = normalizedEmail === getPrimaryAdminEmail();

  const teamMatch = await db
    .select()
    .from(teamMembers)
    .where(eq(teamMembers.email, normalizedEmail))
    .limit(1);

  const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);

  let resolvedRole = existing[0]?.role || 'viewer';
  if (isPrimaryAdmin) {
    resolvedRole = 'admin';
  } else if (teamMatch[0]?.isActive && resolvedRole === 'viewer') {
    resolvedRole = 'analyst';
  }

  const result = await db
    .insert(users)
    .values({
      uid,
      email: normalizedEmail,
      name: name || '',
      role: resolvedRole,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: normalizedEmail,
        name: name || existing[0]?.name || '',
        role: resolvedRole,
        updatedAt: new Date(),
      },
    })
    .returning();

  return result[0];
}

export const requireAdmin = async (req: AdminRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  // 1. Check signed server session token
  if (token.startsWith('mx_')) {
    const session = verifySessionToken(token);
    if (!session || (session.role !== 'admin' && session.role !== 'analyst')) {
      return res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
    }
    req.adminUser = {
      email: session.email,
      name: session.name,
      role: session.role,
      authType: 'session',
    };
    return next();
  }

  // 2. Verify Firebase ID Token
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    if (!email) {
      return res.status(403).json({ error: 'Forbidden: Account has no verified email' });
    }

    const dbUser = await upsertFirebaseUser(decoded.uid, email, decoded.name);
    if (dbUser.role !== 'admin' && dbUser.role !== 'analyst') {
      return res.status(403).json({
        error: `Forbidden: ${email} does not have admin access. Sign in with ${getPrimaryAdminEmail()} or request team access.`,
      });
    }

    req.adminUser = {
      email: dbUser.email,
      name: dbUser.name || email,
      role: dbUser.role,
      authType: 'firebase',
      uid: decoded.uid,
    };
    return next();
  } catch (err) {
    console.error('Auth verification error:', err);
    return res.status(401).json({ error: 'Unauthorized: Invalid authentication token' });
  }
};

export function requireAdminRole(allowedRoles: ('admin' | 'analyst')[]) {
  return (req: AdminRequest, res: Response, next: NextFunction) => {
    const role = req.adminUser?.role;
    if (!role || !allowedRoles.includes(role as any)) {
      return res.status(403).json({
        error: `Forbidden: This action requires ${allowedRoles.join(' or ')} permissions.`,
      });
    }
    return next();
  };
}

