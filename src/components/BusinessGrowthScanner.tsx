import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { cn } from '../lib/utils';

const SOCIAL_CHOICES = ['Instagram', 'Facebook', 'LinkedIn', 'TikTok', 'X / Twitter', 'YouTube'];

export default function BusinessGrowthScanner() {
  const navigate = useNavigate();

  const [businessName, setBusinessName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [socialPlatforms, setSocialPlatforms] = useState<string[]>([]);
  const [primaryObjective, setPrimaryObjective] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [competitorWebsitesRaw, setCompetitorWebsitesRaw] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');

  const [scanning, setScanning] = useState(false);
  const [scanStage, setScanStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<{
    reportCode: string;
    scanCode: string;
    overallScore: number;
    ratingLabel: string;
    coveragePercent: number;
    pdfUrl: string;
    reportUrl: string;
    emailDelivery: { applicant: { status: string; error?: string }; admin: { status: string } };
  } | null>(null);

  const toggleSocial = (platform: string) => {
    setSocialPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    );
  };

  const handleStartScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scanning) return;

    if (!businessName.trim() || !websiteUrl.trim() || !industry.trim() || !location.trim()) {
      setError('Business name, website URL, industry, and location are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('A valid business email address is mandatory so we can deliver your audit report.');
      return;
    }
    if (!fullName.trim() || !primaryObjective.trim() || !targetAudience.trim()) {
      setError('Full name, primary business objective, and target audience are required.');
      return;
    }

    setError(null);
    setScanning(true);
    setScanStage('Validating URL & fetching live website metadata...');

    const stageTimer1 = setTimeout(
      () => setScanStage('Inspecting technical SEO, crawl files, conversion forms & analytics pixels...'),
      1800
    );
    const stageTimer2 = setTimeout(
      () => setScanStage('Evaluating 9 weighted audit categories & compiling 30/60/90-day report...'),
      3800
    );

    try {
      const competitorWebsites = competitorWebsitesRaw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          websiteUrl,
          industry,
          location,
          email,
          fullName,
          phone,
          socialPlatforms,
          primaryObjective,
          targetAudience,
          competitorWebsites,
          additionalInfo,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Automated website scan failed. Please verify the URL and try again.');
      }

      setCompleted({
        reportCode: data.reportCode,
        scanCode: data.scanCode,
        overallScore: data.report.overallScore,
        ratingLabel: data.report.ratingLabel,
        coveragePercent: data.report.coveragePercent,
        pdfUrl: data.pdfUrl,
        reportUrl: data.reportUrl,
        emailDelivery: data.emailDelivery,
      });
    } catch (err: any) {
      setError(err?.message || 'Unable to complete automated scan.');
    } finally {
      clearTimeout(stageTimer1);
      clearTimeout(stageTimer2);
      setScanning(false);
    }
  };

  const inputCls =
    'w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white text-sm';

  return (
    <section
      id="scanner"
      className="py-20 lg:py-24 px-6 bg-white dark:bg-[#050D1E] border-b border-[#E5E0D5] dark:border-[#1E3563]"
    >
      <div className="max-w-5xl mx-auto space-y-10">
        <div className="text-center space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B] inline-flex items-center gap-2">
            <Zap className="w-4 h-4" />
            <span>Evidence-Based Automated Audit</span>
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
            Scan My Business
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg max-w-2xl mx-auto">
            Enter your live website URL and business details. Our engine inspects technical health, SEO, conversion readiness, tracking pixels, and customer experience to build a 23-section report.
          </p>
        </div>

        {completed ? (
          <div className="surface-card p-8 md:p-12 space-y-8 glow-primary">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border-b border-[#E5E0D5] dark:border-[#1E3563] pb-8">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Automated Audit Report Generated</span>
                </div>
                <h3 className="text-3xl font-extrabold text-[#0A1D3B] dark:text-white">
                  {businessName}
                </h3>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Report ID: {completed.reportCode} · Scan ID: {completed.scanCode}
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-[#0A1D3B] border border-[#C6972C]/60 text-center min-w-[190px]">
                <div className="text-4xl font-black text-[#E2B84B] tabular-nums">
                  {completed.overallScore}/100
                </div>
                <div className="text-xs font-bold text-white mt-1">{completed.ratingLabel}</div>
                <div className="text-[11px] text-slate-300 mt-1 tabular-nums">
                  {completed.coveragePercent}% framework coverage
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563]">
                <div className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold">
                  Email Delivery Status
                </div>
                <div className="font-semibold text-[#0A1D3B] dark:text-white mt-1">
                  {completed.emailDelivery.applicant.status === 'sent'
                    ? `Report sent to ${email}`
                    : `Report ready online (${completed.emailDelivery.applicant.error || 'email provider unconfigured'})`}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563]">
                <div className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider font-semibold">
                  Team Submission Status
                </div>
                <div className="font-semibold text-[#0A1D3B] dark:text-white mt-1">
                  Saved to Marxlyte Audit Database for strategist review
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => navigate(completed.reportUrl)}
                className="btn-primary gap-2"
              >
                View Full Interactive Report
                <ExternalLink className="w-4 h-4" />
              </button>
              <a
                href={completed.pdfUrl}
                className="px-6 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#C6972C]/60 hover:border-[#C6972C] text-[#0A1D3B] dark:text-white font-bold inline-flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                Download PDF Report
              </a>
              <button
                type="button"
                onClick={() => setCompleted(null)}
                className="px-6 py-3 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] text-slate-600 dark:text-slate-300 hover:border-[#C6972C] font-semibold transition-colors cursor-pointer"
              >
                Scan Another Website
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleStartScan} className="surface-card p-6 md:p-10 space-y-6 glow-primary">
            <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#C6972C]/40 flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#9E7416] dark:text-[#E2B84B] shrink-0 mt-0.5" />
              <p className="text-sm text-slate-600 dark:text-slate-300">
                <strong className="text-[#0A1D3B] dark:text-white">Report Delivery Notice:</strong> Your digital audit report and PDF link will be sent to your business email address and logged for our audit specialists.
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/40 text-red-700 dark:text-red-300 flex items-center gap-3">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Business Name *
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Horizon Advisory"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Website URL *
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://example.com"
                    className={`${inputCls} pl-10`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Business Industry *
                </label>
                <input
                  type="text"
                  required
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. E-commerce, Fintech, Hospitality"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Business Location *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, Country"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Business Email (Mandatory) *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@company.com"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Primary Business Objective *
                </label>
                <input
                  type="text"
                  required
                  value={primaryObjective}
                  onChange={(e) => setPrimaryObjective(e.target.value)}
                  placeholder="e.g. Generate 50 qualified inbound leads/month"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Target Audience *
              </label>
              <input
                type="text"
                required
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Who are your ideal buyers?"
                className={inputCls}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
                Main Social Media Platforms
              </label>
              <div className="flex flex-wrap gap-2">
                {SOCIAL_CHOICES.map((p) => {
                  const active = socialPlatforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => toggleSocial(p)}
                      className={cn(
                        'px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer',
                        active
                          ? 'bg-[#0A1D3B] dark:bg-[#C6972C] border-[#C6972C] text-white dark:text-[#050D1E]'
                          : 'bg-[#FAF7F2] dark:bg-[#0A1733] border-[#E5E0D5] dark:border-[#1E3563] text-slate-700 dark:text-slate-200 hover:border-[#C6972C]'
                      )}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Competitor Websites (Optional)
                </label>
                <textarea
                  rows={2}
                  value={competitorWebsitesRaw}
                  onChange={(e) => setCompetitorWebsitesRaw(e.target.value)}
                  placeholder="https://competitor1.com, https://competitor2.com"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Additional Information
                </label>
                <textarea
                  rows={2}
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                  placeholder="Key challenges or launch timelines..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#E5E0D5] dark:border-[#1E3563]">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                <span>Real evidence scan · Missing private metrics marked Not Available</span>
              </div>

              <button
                type="submit"
                disabled={scanning}
                className="btn-primary px-8 py-4 gap-2 disabled:opacity-60"
              >
                {scanning ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{scanStage || 'Scanning Business...'}</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Run Full Business Scan</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        <div className="text-center text-sm text-slate-600 dark:text-slate-300">
          Want a human strategist intake without running an automated crawl first?{' '}
          <Link
            to="/free-audit"
            className="text-[#9E7416] dark:text-[#E2B84B] font-bold hover:underline"
          >
            Complete the 5-Step Free Audit Questionnaire
          </Link>
        </div>
      </div>
    </section>
  );
}
