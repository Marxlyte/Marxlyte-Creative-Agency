import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from 'lucide-react';
import { useCms } from '../context/CmsContext';

export default function Contact() {
  const { cms } = useCms();
  const s = cms.settings;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceNeeded, setServiceNeeded] = useState('Website Design & Engineering');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    inquiryCode: string;
    emailDelivery?: { admin?: { status: string }; sender?: { status: string } };
  } | null>(null);

  const whatsappDigits = String(s.whatsappNumber || '2347063849067').replace(/[^\d]/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          serviceNeeded,
          message: message.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Unable to submit your inquiry right now.');
      }
      setResult(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Submission failed. Please verify your inputs and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const serviceOptions =
    cms.services.length > 0
      ? cms.services.map((svc) => svc.title)
      : [
          'Website Design & Engineering',
          'Digital Diagnostics & Growth Audits',
          'Paid Media & Performance Acquisition',
          'Technical SEO & Search Authority',
          'Brand Identity & Executive Creative',
        ];

  return (
    <section id="contact" className="py-20 lg:py-24 px-6 bg-[#FAF7F2] dark:bg-[#0A1733]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9E7416] dark:text-[#E2B84B]">
                Direct Consultation
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white leading-tight">
                Start a Conversation With Our Strategy Team.
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
                Reach out directly via email, phone, or WhatsApp, or submit a brief inquiry to schedule a consultation.
              </p>
            </div>

            <div className="space-y-4">
              <a
                href={`mailto:${s.contactEmail}`}
                className="surface-card p-4 flex items-center gap-4 group"
              >
                <div className="w-11 h-11 rounded-xl bg-[#FAF7F2] dark:bg-[#142D57] border border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-center text-[#9E7416] dark:text-[#E2B84B]">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Email Us
                  </p>
                  <p className="text-base font-bold text-[#0A1D3B] dark:text-white group-hover:text-[#9E7416] dark:group-hover:text-[#E2B84B]">
                    {s.contactEmail}
                  </p>
                </div>
              </a>

              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-card p-4 flex items-center gap-4 group"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    WhatsApp Consultation
                  </p>
                  <p className="text-base font-bold text-[#0A1D3B] dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                    {s.contactPhone}
                  </p>
                </div>
              </a>

              <a
                href={`tel:${s.contactPhone}`}
                className="surface-card p-4 flex items-center gap-4 group"
              >
                <div className="w-11 h-11 rounded-xl bg-[#FAF7F2] dark:bg-[#142D57] border border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-center text-[#9E7416] dark:text-[#E2B84B]">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Call Directly
                  </p>
                  <p className="text-base font-bold text-[#0A1D3B] dark:text-white group-hover:text-[#9E7416] dark:group-hover:text-[#E2B84B]">
                    {s.contactPhone}
                  </p>
                </div>
              </a>

              <div className="surface-card p-4 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#FAF7F2] dark:bg-[#142D57] border border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-center text-[#9E7416] dark:text-[#E2B84B]">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Studio Office
                  </p>
                  <p className="text-base font-bold text-[#0A1D3B] dark:text-white">{s.officeAddress}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 surface-card p-7 md:p-10 glow-primary">
            {result ? (
              <div className="py-10 text-center space-y-6">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <p className="font-mono text-xs font-bold text-[#9E7416] dark:text-[#E2B84B]">
                    Reference ID: {result.inquiryCode}
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0A1D3B] dark:text-white">
                    Inquiry Saved
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                    Thank you, {fullName}. Our team received your inquiry for {serviceNeeded} and will reply to {email}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setFullName('');
                    setEmail('');
                    setPhone('');
                    setMessage('');
                  }}
                  className="btn-primary"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form className="space-y-5" onSubmit={handleSubmit}>
                {errorMsg && (
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-sm flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="john@company.com"
                      className="w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Phone / WhatsApp (Optional)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 706 384 9067"
                      className="w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Service Needed *
                    </label>
                    <select
                      value={serviceNeeded}
                      onChange={(e) => setServiceNeeded(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white"
                    >
                      {serviceOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Project Scope &amp; Objectives *
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your website URL, growth targets, and timeline..."
                    className="w-full px-4 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none resize-none text-[#0A1D3B] dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full py-4 gap-2 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Sending Inquiry...
                    </>
                  ) : (
                    <>
                      Send Inquiry
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
