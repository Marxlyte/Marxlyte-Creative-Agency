import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Loader2,
  Target,
  UserCheck,
} from 'lucide-react';
import { cn } from '../lib/utils';

const DRAFT_STORAGE_KEY = 'marxlyte_free_audit_draft_v1';

interface AuditFormState {
  businessName: string;
  websiteUrl: string;
  industry: string;
  country: string;
  city: string;
  yearEstablished: string;
  businessSize: string;
  businessStage: string;
  businessDescription: string;
  primaryOfferings: string;
  socialPlatforms: string[];
  socialLinks: Record<string, string>;
  primaryGoals: string[];
  marketingOutcomes: string[];
  targetAudience: string;
  idealCustomerDemographic: string;
  geographicalMarket: string;
  majorCompetitors: string;
  uniqueDifferentiator: string;
  marketingChallenges: string[];
  currentStrategies: string[];
  monthlyBudget: string;
  adPlatforms: string[];
  runsPaidAds: string;
  usesSeo: string;
  hasEmailMarketing: string;
  hasContentStrategy: string;
  tracksTraffic: string;
  hasAnalytics: string;
  hasCrm: string;
  leadGenStrategy: string;
  acquisitionProcess: string;
  fullName: string;
  email: string;
  phone: string;
  whatsapp: string;
  jobTitle: string;
  preferredContactMethod: string;
  additionalNotes: string;
}

const INITIAL_STATE: AuditFormState = {
  businessName: '',
  websiteUrl: '',
  industry: '',
  country: '',
  city: '',
  yearEstablished: '',
  businessSize: 'Small business',
  businessStage: 'Growing',
  businessDescription: '',
  primaryOfferings: '',
  socialPlatforms: [],
  socialLinks: {},
  primaryGoals: [],
  marketingOutcomes: [],
  targetAudience: '',
  idealCustomerDemographic: '',
  geographicalMarket: '',
  majorCompetitors: '',
  uniqueDifferentiator: '',
  marketingChallenges: [],
  currentStrategies: [],
  monthlyBudget: '',
  adPlatforms: [],
  runsPaidAds: 'No',
  usesSeo: 'No',
  hasEmailMarketing: 'No',
  hasContentStrategy: 'No',
  tracksTraffic: 'Not Sure',
  hasAnalytics: 'Not Sure',
  hasCrm: 'No',
  leadGenStrategy: '',
  acquisitionProcess: '',
  fullName: '',
  email: '',
  phone: '',
  whatsapp: '',
  jobTitle: '',
  preferredContactMethod: 'Email',
  additionalNotes: '',
};

const SOCIAL_OPTIONS = ['Instagram', 'Facebook', 'LinkedIn', 'TikTok', 'X / Twitter', 'YouTube'];
const GOAL_OPTIONS = [
  'Increase Qualified Leads',
  'Boost Brand Awareness',
  'Scale Online Sales / E-commerce',
  'Improve Local Market Visibility',
  'Launch New Product / Service',
  'Outperform Competitors',
];
const OUTCOME_OPTIONS = [
  'Predictable Monthly Lead Flow',
  'Higher Website Conversion Rate',
  'Lower Cost Per Acquisition',
  'Stronger Social Authority',
  'Automated Follow-Up & CRM',
  'First-Page Search Rankings',
];
const CHALLENGE_OPTIONS = [
  'Low Website Traffic',
  'Traffic Without Conversions',
  'Inconsistent Social Content',
  'Poor Paid Ad ROAS',
  'Lack of Marketing Time / Team',
  'Weak Brand Differentiation',
  'No Clear Tracking or Analytics',
];
const STRATEGY_OPTIONS = [
  'Organic Social Media',
  'Paid Social Ads',
  'Google Search Ads',
  'SEO & Blogging',
  'Email Marketing',
  'Influencer / PR',
  'Referrals / Word of Mouth',
  'None Yet',
];
const AD_PLATFORM_OPTIONS = [
  'Meta (Facebook & Instagram)',
  'Google Ads',
  'TikTok Ads',
  'LinkedIn Ads',
  'YouTube Ads',
  'None Currently',
];

const STEPS = [
  { id: 1, title: 'Business Info', icon: Building2 },
  { id: 2, title: 'Objectives', icon: Target },
  { id: 3, title: 'Marketing Stack', icon: BarChart3 },
  { id: 4, title: 'Contact Details', icon: UserCheck },
  { id: 5, title: 'Review & Submit', icon: ClipboardCheck },
];

const fieldInputCls =
  'w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white text-sm';

export default function FreeAudit() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<AuditFormState>(() => {
    try {
      const saved = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        return { ...INITIAL_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage read errors
    }
    return INITIAL_STATE;
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    requestCode: string;
    createdAt: string;
    emailDelivery: { admin: { status: string }; applicant: { status: string } };
  } | null>(null);

  useEffect(() => {
    if (!submittedResult) {
      try {
        sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
      } catch {
        // Ignore storage write errors
      }
    }
  }, [form, submittedResult]);

  const toggleMulti = (field: keyof AuditFormState, value: string) => {
    setForm((prev) => {
      const list = (prev[field] as string[]) || [];
      const exists = list.includes(value);
      return {
        ...prev,
        [field]: exists ? list.filter((i) => i !== value) : [...list, value],
      };
    });
  };

  const validateStep = (s: number): string | null => {
    if (s === 1) {
      if (form.businessName.trim().length < 2) return 'Please enter your business or brand name.';
      if (form.industry.trim().length < 2) return 'Please enter your industry or niche.';
      if (form.country.trim().length < 2 || form.city.trim().length < 2) return 'Please enter both your country and city.';
      if (form.businessDescription.trim().length < 10) return 'Please provide a brief business description (at least 10 characters).';
      if (form.primaryOfferings.trim().length < 3) return 'Please list your primary products or services.';
    }
    if (s === 2) {
      if (form.primaryGoals.length === 0) return 'Please select at least one primary business goal.';
      if (form.marketingOutcomes.length === 0) return 'Please select at least one digital marketing outcome.';
      if (form.targetAudience.trim().length < 3) return 'Please describe your target audience.';
      if (form.idealCustomerDemographic.trim().length < 3) return 'Please describe your ideal customer demographic.';
      if (form.geographicalMarket.trim().length < 2) return 'Please specify your geographical market.';
      if (form.uniqueDifferentiator.trim().length < 3) return 'Please share what makes your business different.';
      if (form.marketingChallenges.length === 0) return 'Please select at least one marketing challenge.';
    }
    if (s === 3) {
      if (form.leadGenStrategy.trim().length < 2) return 'Please describe your current lead generation strategy.';
      if (form.acquisitionProcess.trim().length < 2) return 'Please describe your customer acquisition process.';
    }
    if (s === 4) {
      if (form.fullName.trim().length < 2) return 'Please enter your full name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'Please enter a valid business email address.';
      if (!/^\+?[0-9\s\-()]{7,25}$/.test(form.phone.trim())) return 'Please enter a valid phone number including country code.';
      if (form.whatsapp.trim() && !/^\+?[0-9\s\-()]{7,25}$/.test(form.whatsapp.trim())) {
        return 'Please enter a valid WhatsApp number or leave it blank.';
      }
      if (form.jobTitle.trim().length < 2) return 'Please enter your job title or position.';
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((prev) => Math.min(5, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setError(null);
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    if (submitting) return;
    for (let s = 1; s <= 4; s++) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setError(err);
        return;
      }
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/audits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Submission failed. Your answers remain preserved below.');
      }

      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      setSubmittedResult({
        requestCode: data.requestCode,
        createdAt: data.createdAt,
        emailDelivery: data.emailDelivery,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err?.message || 'Network error while submitting. Your answers are preserved.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    return (
      <div className="pt-28 pb-24 px-6 bg-[#FAF7F2] dark:bg-[#050D1E] min-h-screen">
        <div className="max-w-3xl mx-auto surface-card p-8 md:p-12 space-y-8 glow-primary text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#0A1D3B] dark:bg-[#C6972C]/20 text-[#E2B84B] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9E7416] dark:text-[#E2B84B]">
              Audit Request Saved
            </p>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
              Your Free Audit Request Is Confirmed
            </h1>
            <p className="text-slate-600 dark:text-slate-300 text-lg max-w-xl mx-auto">
              Thank you, {form.fullName}. Every detail for <strong>{form.businessName}</strong> has been saved for our strategy team.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left bg-[#FAF7F2] dark:bg-[#0A1733] p-6 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563]">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Audit Request ID</div>
              <div className="text-xl font-mono font-bold text-[#9E7416] dark:text-[#E2B84B] mt-1">
                {submittedResult.requestCode}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Submitted Timestamp</div>
              <div className="text-sm font-mono text-[#0A1D3B] dark:text-white mt-1 tabular-nums">
                {new Date(submittedResult.createdAt).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Applicant Confirmation Email
              </div>
              <div className="text-sm font-semibold text-[#0A1D3B] dark:text-white mt-1">
                {submittedResult.emailDelivery?.applicant?.status === 'sent'
                  ? `Delivered to ${form.email}`
                  : 'Recorded online (Email provider not configured)'}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Admin Team Notification
              </div>
              <div className="text-sm font-semibold text-[#0A1D3B] dark:text-white mt-1">
                {submittedResult.emailDelivery?.admin?.status === 'sent'
                  ? 'Notified administrator'
                  : 'Logged in Admin Portal'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link to="/scan" className="btn-primary">
              Run Instant Website Scan Now
            </Link>
            <Link
              to="/"
              className="px-6 py-3 rounded-xl bg-white dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C] text-[#0A1D3B] dark:text-white font-bold transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-24 px-6 bg-[#FAF7F2] dark:bg-[#050D1E] min-h-screen">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="space-y-3 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
            Comprehensive Strategic Intake
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
            Get Your Free Growth Audit
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg max-w-2xl mx-auto">
            Complete our 5-step strategic assessment. Your answers are auto-preserved as you move between steps.
          </p>
        </div>

        {/* Stepper Progress */}
        <div className="grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const completed = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) {
                    setError(null);
                    setStep(s.id);
                  }
                }}
                className={cn(
                  'p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5',
                  active
                    ? 'bg-[#0A1D3B] dark:bg-[#C6972C] border-[#C6972C] text-white dark:text-[#050D1E]'
                    : completed
                      ? 'bg-white dark:bg-[#0F2144] border-[#C6972C]/50 text-[#9E7416] dark:text-[#E2B84B] cursor-pointer'
                      : 'bg-white/70 dark:bg-[#0A1733] border-[#E5E0D5] dark:border-[#1E3563] text-slate-400 cursor-default'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold tabular-nums">0{s.id}</span>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold truncate hidden sm:block">{s.title}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/40 text-red-700 dark:text-red-300 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm font-medium">{error}</span>
          </div>
        )}

        <div className="surface-card p-6 md:p-10 space-y-8 glow-primary">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">
                  Step 1: Business Information
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Tell us about your brand, market footprint, and digital channels.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Business / Brand Name *">
                  <input
                    type="text"
                    value={form.businessName}
                    onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                    placeholder="e.g. Acme Studio"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Business Website URL (if available)">
                  <input
                    type="url"
                    value={form.websiteUrl}
                    onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                    placeholder="https://yourbusiness.com"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Business Industry / Niche *">
                  <input
                    type="text"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    placeholder="e.g. E-commerce, Real Estate, SaaS"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Year Established">
                  <input
                    type="text"
                    value={form.yearEstablished}
                    onChange={(e) => setForm({ ...form, yearEstablished: e.target.value })}
                    placeholder="e.g. 2021"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Country *">
                  <input
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    placeholder="e.g. Nigeria, United Kingdom, USA"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="City *">
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Lagos, London, Austin"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Business Size *">
                  <select
                    value={form.businessSize}
                    onChange={(e) => setForm({ ...form, businessSize: e.target.value })}
                    className={fieldInputCls}
                  >
                    <option>Solo entrepreneur</option>
                    <option>Startup</option>
                    <option>Small business</option>
                    <option>Medium-sized business</option>
                    <option>Enterprise</option>
                  </select>
                </Field>

                <Field label="Business Stage *">
                  <select
                    value={form.businessStage}
                    onChange={(e) => setForm({ ...form, businessStage: e.target.value })}
                    className={fieldInputCls}
                  >
                    <option>Idea stage</option>
                    <option>Newly launched</option>
                    <option>Growing</option>
                    <option>Established</option>
                    <option>Rebranding</option>
                  </select>
                </Field>
              </div>

              <Field label="Business Description *">
                <textarea
                  rows={3}
                  value={form.businessDescription}
                  onChange={(e) => setForm({ ...form, businessDescription: e.target.value })}
                  placeholder="Briefly explain what your company does and who you serve..."
                  className={fieldInputCls}
                />
              </Field>

              <Field label="Primary Products or Services *">
                <input
                  type="text"
                  value={form.primaryOfferings}
                  onChange={(e) => setForm({ ...form, primaryOfferings: e.target.value })}
                  placeholder="List your main services or product lines..."
                  className={fieldInputCls}
                />
              </Field>

              <div className="space-y-3">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
                  Social Media Platforms Currently Used
                </label>
                <div className="flex flex-wrap gap-2">
                  {SOCIAL_OPTIONS.map((platform) => {
                    const selected = form.socialPlatforms.includes(platform);
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => toggleMulti('socialPlatforms', platform)}
                        className={cn(
                          'px-4 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer',
                          selected
                            ? 'bg-[#0A1D3B] dark:bg-[#C6972C] border-[#C6972C] text-white dark:text-[#050D1E]'
                            : 'bg-[#FAF7F2] dark:bg-[#0A1733] border-[#E5E0D5] dark:border-[#1E3563] text-slate-700 dark:text-slate-200 hover:border-[#C6972C]'
                        )}
                      >
                        {platform}
                      </button>
                    );
                  })}
                </div>
              </div>

              {form.socialPlatforms.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {form.socialPlatforms.map((platform) => (
                    <div key={platform}>
                      <Field label={`${platform} Profile Link / Handle`}>
                        <input
                          type="text"
                          value={form.socialLinks[platform] || ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              socialLinks: { ...form.socialLinks, [platform]: e.target.value },
                            })
                          }
                          placeholder={`https://${platform.toLowerCase().replace(/[^a-z]/g, '')}.com/yourbrand`}
                          className={fieldInputCls}
                        />
                      </Field>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">
                  Step 2: Business Objectives &amp; Market Positioning
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Select all goals and challenges that apply to your growth priorities.
                </p>
              </div>

              <MultiCheckGroup
                label="What are your primary business goals? *"
                options={GOAL_OPTIONS}
                selected={form.primaryGoals}
                onToggle={(v) => toggleMulti('primaryGoals', v)}
              />

              <MultiCheckGroup
                label="What do you want to achieve through digital marketing? *"
                options={OUTCOME_OPTIONS}
                selected={form.marketingOutcomes}
                onToggle={(v) => toggleMulti('marketingOutcomes', v)}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Who is your target audience? *">
                  <input
                    type="text"
                    value={form.targetAudience}
                    onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                    placeholder="e.g. Busy founders, B2B SaaS buyers"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="What is your ideal customer demographic? *">
                  <input
                    type="text"
                    value={form.idealCustomerDemographic}
                    onChange={(e) => setForm({ ...form, idealCustomerDemographic: e.target.value })}
                    placeholder="e.g. Age 25-45, urban professionals"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="What geographical market do you serve? *">
                  <input
                    type="text"
                    value={form.geographicalMarket}
                    onChange={(e) => setForm({ ...form, geographicalMarket: e.target.value })}
                    placeholder="e.g. Lagos & Abuja, UK Nationwide"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Who are your major competitors?">
                  <input
                    type="text"
                    value={form.majorCompetitors}
                    onChange={(e) => setForm({ ...form, majorCompetitors: e.target.value })}
                    placeholder="List 2-3 competitors or websites"
                    className={fieldInputCls}
                  />
                </Field>
              </div>

              <Field label="What makes your business different? *">
                <textarea
                  rows={2}
                  value={form.uniqueDifferentiator}
                  onChange={(e) => setForm({ ...form, uniqueDifferentiator: e.target.value })}
                  placeholder="Your unique value proposition, speed, pricing, quality..."
                  className={fieldInputCls}
                />
              </Field>

              <MultiCheckGroup
                label="What are your biggest marketing challenges? *"
                options={CHALLENGE_OPTIONS}
                selected={form.marketingChallenges}
                onToggle={(v) => toggleMulti('marketingChallenges', v)}
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">
                  Step 3: Digital Marketing Infrastructure
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Help us assess your active channels, tracking systems, and lead pipelines.
                </p>
              </div>

              <MultiCheckGroup
                label="Current Marketing Strategies"
                options={STRATEGY_OPTIONS}
                selected={form.currentStrategies}
                onToggle={(v) => toggleMulti('currentStrategies', v)}
              />

              <MultiCheckGroup
                label="Advertising Platforms Currently Used"
                options={AD_PLATFORM_OPTIONS}
                selected={form.adPlatforms}
                onToggle={(v) => toggleMulti('adPlatforms', v)}
              />

              <Field label="Monthly Marketing Budget (Optional)">
                <select
                  value={form.monthlyBudget}
                  onChange={(e) => setForm({ ...form, monthlyBudget: e.target.value })}
                  className={fieldInputCls}
                >
                  <option value="">Prefer not to say / Not set</option>
                  <option>Under $500 / ₦500k</option>
                  <option>$500 – $1,500 / ₦500k – ₦1.5M</option>
                  <option>$1,500 – $5,000 / ₦1.5M – ₦5M</option>
                  <option>$5,000+ / ₦5M+</option>
                </select>
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(
                  [
                    ['runsPaidAds', 'Do you run paid ads?'],
                    ['usesSeo', 'Do you use SEO?'],
                    ['hasEmailMarketing', 'Email marketing system?'],
                    ['hasContentStrategy', 'Documented content strategy?'],
                    ['tracksTraffic', 'Do you track website traffic?'],
                    ['hasAnalytics', 'Analytics installed (GA4)?'],
                    ['hasCrm', 'CRM / customer system?'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <Field label={label}>
                      <select
                        value={form[field]}
                        onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                        className={fieldInputCls}
                      >
                        <option>Yes</option>
                        <option>No</option>
                        <option>Partially</option>
                        <option>Not Sure</option>
                      </select>
                    </Field>
                  </div>
                ))}
              </div>

              <Field label="Current Lead Generation Strategy *">
                <textarea
                  rows={2}
                  value={form.leadGenStrategy}
                  onChange={(e) => setForm({ ...form, leadGenStrategy: e.target.value })}
                  placeholder="How do new prospects currently discover and inquire about your business?"
                  className={fieldInputCls}
                />
              </Field>

              <Field label="Customer Acquisition Process *">
                <textarea
                  rows={2}
                  value={form.acquisitionProcess}
                  onChange={(e) => setForm({ ...form, acquisitionProcess: e.target.value })}
                  placeholder="Describe what happens after a prospect contacts you until they pay..."
                  className={fieldInputCls}
                />
              </Field>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">
                  Step 4: Contact Information
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Where should we send your audit confirmation and schedule your review?
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Full Name *">
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Jane Doe"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Business Email Address *">
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="jane@company.com"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Phone Number (with country code) *">
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+234 800 000 0000"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="WhatsApp Number (Optional)">
                  <input
                    type="tel"
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    placeholder="+234 800 000 0000"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Job Title / Position *">
                  <input
                    type="text"
                    value={form.jobTitle}
                    onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                    placeholder="Founder, CEO, Marketing Manager"
                    className={fieldInputCls}
                  />
                </Field>

                <Field label="Preferred Contact Method *">
                  <select
                    value={form.preferredContactMethod}
                    onChange={(e) => setForm({ ...form, preferredContactMethod: e.target.value })}
                    className={fieldInputCls}
                  >
                    <option>Email</option>
                    <option>WhatsApp</option>
                    <option>Phone Call</option>
                    <option>Video Discovery Call</option>
                  </select>
                </Field>
              </div>

              <Field label="Additional Information or Requests">
                <textarea
                  rows={3}
                  value={form.additionalNotes}
                  onChange={(e) => setForm({ ...form, additionalNotes: e.target.value })}
                  placeholder="Anything else you want our audit team to examine..."
                  className={fieldInputCls}
                />
              </Field>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">
                  Step 5: Review &amp; Submit
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Verify your answers before submitting to the Marxlyte Audit Team.
                </p>
              </div>

              <div className="space-y-4">
                <ReviewBlock title="Business Information" onEdit={() => setStep(1)}>
                  <p>
                    <strong>Brand:</strong> {form.businessName} ({form.industry})
                  </p>
                  <p>
                    <strong>Location:</strong> {form.city}, {form.country} · {form.businessSize} · {form.businessStage}
                  </p>
                  <p>
                    <strong>Website:</strong> {form.websiteUrl || 'Not provided'}
                  </p>
                  <p>
                    <strong>Offerings:</strong> {form.primaryOfferings}
                  </p>
                  <p>
                    <strong>Socials:</strong> {form.socialPlatforms.join(', ') || 'None'}
                  </p>
                </ReviewBlock>

                <ReviewBlock title="Business Objectives" onEdit={() => setStep(2)}>
                  <p>
                    <strong>Primary Goals:</strong> {form.primaryGoals.join(', ')}
                  </p>
                  <p>
                    <strong>Desired Outcomes:</strong> {form.marketingOutcomes.join(', ')}
                  </p>
                  <p>
                    <strong>Target Audience:</strong> {form.targetAudience}
                  </p>
                  <p>
                    <strong>Challenges:</strong> {form.marketingChallenges.join(', ')}
                  </p>
                </ReviewBlock>

                <ReviewBlock title="Digital Marketing Infrastructure" onEdit={() => setStep(3)}>
                  <p>
                    <strong>Strategies:</strong> {form.currentStrategies.join(', ') || 'None'}
                  </p>
                  <p>
                    <strong>Paid Ads:</strong> {form.runsPaidAds} · <strong>SEO:</strong> {form.usesSeo} ·{' '}
                    <strong>Analytics:</strong> {form.hasAnalytics} · <strong>CRM:</strong> {form.hasCrm}
                  </p>
                  <p>
                    <strong>Lead Gen:</strong> {form.leadGenStrategy}
                  </p>
                </ReviewBlock>

                <ReviewBlock title="Contact Details" onEdit={() => setStep(4)}>
                  <p>
                    <strong>Contact:</strong> {form.fullName} ({form.jobTitle})
                  </p>
                  <p>
                    <strong>Email:</strong> {form.email} · <strong>Phone:</strong> {form.phone}
                  </p>
                  <p>
                    <strong>Preferred Method:</strong> {form.preferredContactMethod}
                  </p>
                </ReviewBlock>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-6 border-t border-[#E5E0D5] dark:border-[#1E3563]">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1 || submitting}
              className="px-5 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-[#0A1D3B] dark:text-white font-semibold flex items-center gap-2 disabled:opacity-40 hover:border-[#C6972C] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>

            {step < 5 ? (
              <button type="button" onClick={handleNext} className="btn-primary gap-2">
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="btn-primary gap-2 px-8 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting Audit...
                  </>
                ) : (
                  <>
                    Submit Free Audit Request
                    <CheckCircle2 className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">{label}</label>
      {children}
    </div>
  );
}

function MultiCheckGroup({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (val: string) => void;
}) {
  return (
    <div className="space-y-2.5">
      <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">{label}</label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onToggle(opt)}
              className={cn(
                'px-4 py-3 rounded-xl border text-left text-sm font-medium transition-all flex items-center justify-between cursor-pointer',
                active
                  ? 'bg-[#0A1D3B] dark:bg-[#C6972C] border-[#C6972C] text-white dark:text-[#050D1E]'
                  : 'bg-[#FAF7F2] dark:bg-[#0A1733] border-[#E5E0D5] dark:border-[#1E3563] text-slate-700 dark:text-slate-200 hover:border-[#C6972C]'
              )}
            >
              <span>{opt}</span>
              <span
                className={cn(
                  'w-4 h-4 rounded border flex items-center justify-center text-[10px]',
                  active
                    ? 'bg-[#C6972C] dark:bg-[#050D1E] border-[#C6972C] text-white dark:text-[#E2B84B]'
                    : 'border-slate-400'
                )}
              >
                {active ? '✓' : ''}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ReviewBlock({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="p-5 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-[#9E7416] dark:text-[#E2B84B]">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0A1D3B] dark:hover:text-white flex items-center gap-1 cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" /> Edit
        </button>
      </div>
      <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1">{children}</div>
    </div>
  );
}
