import { db } from '../db/index.ts';
import { emailDeliveryLogs } from '../db/schema.ts';

export interface EmailSendResult {
  status: 'sent' | 'failed' | 'not_configured';
  provider: string;
  messageId?: string;
  error?: string;
}

export function getAdminNotificationEmail(): string {
  return process.env.ADMIN_EMAIL?.trim() || 'marxlyte@gmail.com';
}

export function getEmailIntegrationStatus() {
  const apiKey = process.env.EMAIL_API_KEY?.trim() || '';
  const fromEmail = process.env.EMAIL_FROM?.trim() || '';
  const adminEmail = getAdminNotificationEmail();

  let provider = 'unconfigured';
  if (apiKey.startsWith('re_')) provider = 'resend';
  else if (apiKey.startsWith('SG.')) provider = 'sendgrid';
  else if (apiKey) provider = 'resend';

  return {
    configured: Boolean(apiKey && fromEmail),
    provider,
    hasApiKey: Boolean(apiKey),
    hasFromEmail: Boolean(fromEmail),
    adminEmail,
  };
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  emailType: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
}): Promise<EmailSendResult> {
  const apiKey = process.env.EMAIL_API_KEY?.trim() || '';
  const fromEmail = process.env.EMAIL_FROM?.trim() || '';

  let provider = 'unconfigured';
  if (apiKey.startsWith('SG.')) provider = 'sendgrid';
  else if (apiKey) provider = 'resend';

  if (!apiKey || !fromEmail) {
    const reason = !apiKey
      ? 'EMAIL_API_KEY is not configured in server secrets'
      : 'EMAIL_FROM sender address is not configured in server secrets';

    await db.insert(emailDeliveryLogs).values({
      recipientEmail: params.to,
      subject: params.subject,
      emailType: params.emailType,
      relatedEntityType: params.relatedEntityType || '',
      relatedEntityId: params.relatedEntityId,
      provider: 'unconfigured',
      status: 'not_configured',
      errorMessage: reason,
    });

    return {
      status: 'not_configured',
      provider: 'unconfigured',
      error: reason,
    };
  }

  try {
    let messageId = '';

    if (provider === 'sendgrid') {
      const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: params.to }] }],
          from: { email: fromEmail, name: 'Marxlyte Digital Audit Platform' },
          subject: params.subject,
          content: [
            { type: 'text/plain', value: params.text },
            { type: 'text/html', value: params.html },
          ],
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`SendGrid error ${response.status}: ${errBody.slice(0, 200)}`);
      }
      messageId = response.headers.get('x-message-id') || 'sendgrid-accepted';
    } else {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [params.to],
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(`Resend error ${response.status}: ${data?.message || response.statusText}`);
      }
      messageId = data?.id || 'resend-accepted';
    }

    await db.insert(emailDeliveryLogs).values({
      recipientEmail: params.to,
      subject: params.subject,
      emailType: params.emailType,
      relatedEntityType: params.relatedEntityType || '',
      relatedEntityId: params.relatedEntityId,
      provider,
      status: 'sent',
      providerMessageId: messageId,
    });

    return { status: 'sent', provider, messageId };
  } catch (err: any) {
    const errorMsg = err?.message || 'Email delivery request failed';
    await db.insert(emailDeliveryLogs).values({
      recipientEmail: params.to,
      subject: params.subject,
      emailType: params.emailType,
      relatedEntityType: params.relatedEntityType || '',
      relatedEntityId: params.relatedEntityId,
      provider,
      status: 'failed',
      errorMessage: errorMsg,
    });

    return {
      status: 'failed',
      provider,
      error: errorMsg,
    };
  }
}

export function buildAuditRequestEmails(params: {
  requestCode: string;
  businessName: string;
  fullName: string;
  email: string;
  phone: string;
  industry: string;
  country: string;
  city: string;
  primaryGoals: string[];
  adminPortalUrl: string;
}) {
  const adminHtml = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;background:#0A1D3B;color:#ffffff;padding:32px;border:1px solid #1E3563;border-radius:12px;">
      <h2 style="color:#E2B84B;margin-top:0;">New Free Audit Request Received</h2>
      <p><strong>Audit ID:</strong> ${escapeHtml(params.requestCode)}</p>
      <p><strong>Business:</strong> ${escapeHtml(params.businessName)} (${escapeHtml(params.industry)})</p>
      <p><strong>Location:</strong> ${escapeHtml(params.city)}, ${escapeHtml(params.country)}</p>
      <p><strong>Contact:</strong> ${escapeHtml(params.fullName)} — ${escapeHtml(params.email)} | ${escapeHtml(params.phone)}</p>
      <p><strong>Primary Goals:</strong> ${escapeHtml(params.primaryGoals.join(', '))}</p>
      <p style="margin-top:24px;"><a href="${escapeHtml(params.adminPortalUrl)}" style="background:#C6972C;color:#050D1E;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">Open Admin Dashboard</a></p>
    </div>
  `;

  const applicantHtml = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;background:#0A1D3B;color:#ffffff;padding:32px;border:1px solid #1E3563;border-radius:12px;">
      <h2 style="color:#E2B84B;margin-top:0;">We Received Your Free Audit Request</h2>
      <p>Hi ${escapeHtml(params.fullName)},</p>
      <p>Thank you for submitting your digital business audit request for <strong>${escapeHtml(params.businessName)}</strong>.</p>
      <p><strong>Reference ID:</strong> ${escapeHtml(params.requestCode)}</p>
      <p>Our growth strategists are reviewing your business goals and marketing infrastructure and will reach out via your preferred contact method.</p>
      <p style="color:#cbd5e1;font-size:13px;margin-top:24px;">Marxlyte Digital Marketers · marxlyte@gmail.com</p>
    </div>
  `;

  return {
    adminSubject: `[Marxlyte Audit ${params.requestCode}] New Request from ${params.businessName}`,
    adminHtml,
    adminText: `New Audit Request ${params.requestCode} from ${params.businessName} (${params.fullName}, ${params.email}, ${params.phone}). Review in Admin Dashboard: ${params.adminPortalUrl}`,
    applicantSubject: `Audit Request Confirmed (${params.requestCode}) — Marxlyte Digital Marketers`,
    applicantHtml,
    applicantText: `Hi ${params.fullName}, thank you for requesting a free digital business audit for ${params.businessName}. Reference ID: ${params.requestCode}.`,
  };
}

export function buildScanReportEmails(params: {
  reportCode: string;
  scanCode: string;
  businessName: string;
  websiteUrl: string;
  fullName: string;
  recipientEmail: string;
  overallScore: number;
  ratingLabel: string;
  coveragePercent: number;
  reportUrl: string;
  pdfUrl: string;
}) {
  const applicantHtml = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;background:#0A1D3B;color:#ffffff;padding:32px;border:1px solid #1E3563;border-radius:12px;">
      <h2 style="color:#E2B84B;margin-top:0;">Your Digital Business Audit Report Is Ready</h2>
      <p>Hi ${escapeHtml(params.fullName)},</p>
      <p>We completed the automated digital audit for <strong>${escapeHtml(params.businessName)}</strong> (${escapeHtml(params.websiteUrl)}).</p>
      <div style="background:#0F274F;border:1px solid #1E3563;padding:20px;border-radius:10px;margin:20px 0;">
        <p style="margin:0 0 8px 0;"><strong>Report ID:</strong> ${escapeHtml(params.reportCode)}</p>
        <p style="margin:0 0 8px 0;"><strong>Digital Health Score:</strong> ${params.overallScore}/100 — ${escapeHtml(params.ratingLabel)}</p>
        <p style="margin:0;"><strong>Automated Assessment Coverage:</strong> ${params.coveragePercent}%</p>
      </div>
      <p style="margin-top:24px;">
        <a href="${escapeHtml(params.reportUrl)}" style="background:#C6972C;color:#050D1E;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;margin-right:12px;display:inline-block;">View Full Web Report</a>
        <a href="${escapeHtml(params.pdfUrl)}" style="background:#0F274F;color:#ffffff;border:1px solid #C6972C;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">Download PDF</a>
      </p>
      <p style="color:#cbd5e1;font-size:13px;margin-top:24px;">Marxlyte Digital Marketers · marxlyte@gmail.com</p>
    </div>
  `;

  const adminHtml = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;background:#0A1D3B;color:#ffffff;padding:32px;border:1px solid #1E3563;border-radius:12px;">
      <h2 style="color:#E2B84B;margin-top:0;">New Business Scan Completed</h2>
      <p><strong>Scan ID:</strong> ${escapeHtml(params.scanCode)} | <strong>Report ID:</strong> ${escapeHtml(params.reportCode)}</p>
      <p><strong>Business:</strong> ${escapeHtml(params.businessName)} (${escapeHtml(params.websiteUrl)})</p>
      <p><strong>Contact:</strong> ${escapeHtml(params.fullName)} — ${escapeHtml(params.recipientEmail)}</p>
      <p><strong>Score:</strong> ${params.overallScore}/100 (${escapeHtml(params.ratingLabel)}, ${params.coveragePercent}% coverage)</p>
      <p style="margin-top:24px;"><a href="${escapeHtml(params.reportUrl)}" style="background:#C6972C;color:#050D1E;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">Open Audit Report</a></p>
    </div>
  `;

  return {
    applicantSubject: `Your Digital Audit Report for ${params.businessName} (${params.reportCode})`,
    applicantHtml,
    applicantText: `Hi ${params.fullName}, your Marxlyte Digital Audit Report (${params.reportCode}) for ${params.businessName} is ready. Score: ${params.overallScore}/100 (${params.ratingLabel}). View report: ${params.reportUrl} | Download PDF: ${params.pdfUrl}`,
    adminSubject: `[Marxlyte Scan ${params.reportCode}] ${params.businessName} Scored ${params.overallScore}/100`,
    adminHtml,
    adminText: `Scan ${params.scanCode} / Report ${params.reportCode} completed for ${params.businessName} (${params.websiteUrl}). Contact: ${params.fullName} <${params.recipientEmail}>. Score: ${params.overallScore}/100. View: ${params.reportUrl}`,
  };
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
