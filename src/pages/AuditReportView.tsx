import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Info,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { ElaborateAuditReport } from '../server/reportGenerator';
import { cn } from '../lib/utils';

interface ReportResponse {
  reportCode: string;
  businessName: string;
  websiteUrl: string;
  overallScore: number;
  ratingLabel: string;
  coveragePercent: number;
  status: string;
  deliveryStatus: string;
  createdAt: string;
  reportData: ElaborateAuditReport;
}

export default function AuditReportView() {
  const { reportCode } = useParams<{ reportCode: string }>();
  const [data, setData] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/reports/${encodeURIComponent(reportCode || '')}`);
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || 'Report not found');
        if (!cancelled) setData(json);
      } catch (err: any) {
        if (!cancelled) setError(err?.message || 'Unable to load report');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [reportCode]);

  if (loading) {
    return (
      <div className="pt-36 pb-24 px-6 bg-[#FAF7F2] dark:bg-[#050D1E] min-h-screen flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-[#C6972C] animate-spin" />
        <p className="text-slate-600 dark:text-slate-300">Loading digital business audit report...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="pt-36 pb-24 px-6 bg-[#FAF7F2] dark:bg-[#050D1E] min-h-screen flex items-center justify-center">
        <div className="surface-card max-w-lg w-full p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto" />
          <h1 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">Report Unavailable</h1>
          <p className="text-slate-600 dark:text-slate-300">
            {error || 'This audit report could not be located.'}
          </p>
          <Link to="/scan" className="btn-primary inline-flex">
            Run a New Business Scan
          </Link>
        </div>
      </div>
    );
  }

  const report = data.reportData;
  const chartData = report.categoryScores.map((c) => ({
    name: c.label.split(' ')[0],
    fullLabel: c.label,
    score: c.score ?? 0,
    assessed: c.assessed,
  }));

  const getScoreColor = (score: number | null) => {
    if (score === null) return '#64748b';
    if (score >= 75) return '#10b981';
    if (score >= 60) return '#C6972C';
    if (score >= 40) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="pt-28 pb-24 px-6 bg-[#FAF7F2] dark:bg-[#050D1E] min-h-screen">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Top Consultancy Header */}
        <div className="surface-card p-8 md:p-10 space-y-6 glow-primary">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                <span className="text-[#9E7416] dark:text-[#E2B84B] font-bold">
                  REPORT {data.reportCode}
                </span>
                <span>·</span>
                <span>{new Date(data.createdAt).toLocaleString()}</span>
                <span>·</span>
                <span>Status: {data.status}</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
                {report.businessOverview.businessName}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-300">
                <a
                  href={report.businessOverview.finalUrl || report.businessOverview.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9E7416] dark:text-[#E2B84B] font-semibold hover:underline"
                >
                  {report.businessOverview.finalUrl || report.businessOverview.websiteUrl}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <span>·</span>
                <span>{report.businessOverview.industry}</span>
                <span>·</span>
                <span>{report.businessOverview.location}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href={`/api/reports/${encodeURIComponent(data.reportCode)}/pdf`}
                className="btn-primary gap-2"
              >
                <Download className="w-4 h-4" />
                Download PDF Report
              </a>
              <Link
                to="/free-audit"
                className="px-5 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C] text-[#0A1D3B] dark:text-white font-semibold text-sm transition-colors"
              >
                Book Strategy Review
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-6 border-t border-[#E5E0D5] dark:border-[#1E3563]">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-base font-bold text-[#9E7416] dark:text-[#E2B84B] uppercase tracking-wider">
                Executive Summary
              </h2>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                {report.executiveSummary}
              </p>
              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] flex items-start gap-3">
                <Info className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B] shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {report.coverageDisclosure}
                </p>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#0A1D3B] border border-[#C6972C]/50 flex flex-col justify-center items-center text-center space-y-2">
              <span className="text-xs uppercase tracking-widest text-slate-300 font-bold">
                Overall Digital Health
              </span>
              <div
                className="text-6xl font-black tabular-nums"
                style={{ color: getScoreColor(report.overallScore) }}
              >
                {report.overallScore}
                <span className="text-2xl text-slate-400">/100</span>
              </div>
              <div className="text-base font-bold text-white">{report.ratingLabel}</div>
              <div className="text-xs font-mono text-slate-300 tabular-nums">
                Assessment Coverage: {report.coveragePercent}%
              </div>
            </div>
          </div>
        </div>

        {/* Business Overview Grid */}
        <div className="surface-card p-6 md:p-8 space-y-4">
          <h2 className="text-xl font-bold text-[#0A1D3B] dark:text-white">Business Overview</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <OverviewItem label="Primary Objective" value={report.businessOverview.primaryObjective} />
            <OverviewItem label="Target Audience" value={report.businessOverview.targetAudience} />
            <OverviewItem
              label="Declared Social Channels"
              value={report.businessOverview.declaredSocialPlatforms.join(', ') || 'None specified'}
            />
            <OverviewItem
              label="Competitors Provided"
              value={report.businessOverview.competitorWebsites.join(', ') || 'None supplied'}
            />
          </div>
        </div>

        {/* Category Score Chart & Weighted Table */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="surface-card p-6 md:p-8 space-y-4">
            <h2 className="text-xl font-bold text-[#0A1D3B] dark:text-white">
              Category Score Distribution
            </h2>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A1D3B',
                      border: '1px solid #C6972C',
                      borderRadius: '10px',
                      color: '#ffffff',
                    }}
                  />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.assessed ? getScoreColor(entry.score) : '#64748b'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="surface-card p-6 md:p-8 space-y-4 overflow-x-auto">
            <h2 className="text-xl font-bold text-[#0A1D3B] dark:text-white">
              Weighted Scoring Framework
            </h2>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#E5E0D5] dark:border-[#1E3563] text-slate-500 dark:text-slate-400 text-xs uppercase">
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 px-3 text-right">Weight</th>
                  <th className="py-2 px-3 text-right">Score</th>
                  <th className="py-2 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D5] dark:divide-[#1E3563]">
                {report.categoryScores.map((cat) => (
                  <tr key={cat.key}>
                    <td className="py-2.5 pr-3 font-medium text-[#0A1D3B] dark:text-white">
                      {cat.label}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {cat.weight}%
                    </td>
                    <td
                      className="py-2.5 px-3 text-right font-mono font-bold tabular-nums"
                      style={{ color: getScoreColor(cat.score) }}
                    >
                      {cat.score !== null ? `${cat.score}/100` : 'N/A'}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-xs text-slate-500 dark:text-slate-400">
                      {cat.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Strengths, Weaknesses, Critical Issues, Missed Opportunities */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <BulletCard
            title="Identified Strengths"
            icon={<CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
            items={report.strengths}
          />
          <BulletCard
            title="Critical Issues Requiring Immediate Attention"
            icon={<XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />}
            items={
              report.criticalIssues.length
                ? report.criticalIssues
                : ['No critical website reachability blockers detected.']
            }
          />
          <BulletCard
            title="Identified Weaknesses"
            icon={<AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
            items={report.weaknesses}
          />
          <BulletCard
            title="Missed Digital Marketing Opportunities"
            icon={<Sparkles className="w-5 h-5 text-[#9E7416] dark:text-[#E2B84B]" />}
            items={
              report.missedOpportunities.length
                ? report.missedOpportunities
                : ['Continue scaling high-intent acquisition funnels.']
            }
          />
        </div>

        {/* Detailed 10-Category Audit Findings */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">
            Detailed Findings Across All 10 Audit Categories
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {report.categoryFindings.map((cat, idx) => (
              <div key={idx} className="surface-card p-6 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-bold text-[#0A1D3B] dark:text-white">{cat.category}</h3>
                  <span className="text-sm font-mono font-bold tabular-nums text-[#9E7416] dark:text-[#E2B84B]">
                    {cat.score !== null ? `${cat.score}/100` : cat.status}
                  </span>
                </div>
                <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {cat.findings.map((f, i) => (
                    <li key={i}>· {f}</li>
                  ))}
                </ul>
                {cat.unavailableMetrics.length > 0 && (
                  <div className="pt-2 border-t border-[#E5E0D5] dark:border-[#1E3563] text-xs text-slate-500 dark:text-slate-400">
                    {cat.unavailableMetrics.map((u, i) => (
                      <div key={i}>Note: {u}</div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Domain Deep-Dive Analyses */}
        <div className="surface-card p-6 md:p-8 space-y-6">
          <h2 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">
            Comprehensive Domain Analyses
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <AnalysisBlock title="SEO Analysis" text={report.analyses.seoAnalysis} />
            <AnalysisBlock title="Website Performance Analysis" text={report.analyses.websitePerformanceAnalysis} />
            <AnalysisBlock title="Brand Positioning Analysis" text={report.analyses.brandPositioningAnalysis} />
            <AnalysisBlock title="Social Media Analysis" text={report.analyses.socialMediaAnalysis} />
            <AnalysisBlock title="Conversion Optimization Analysis" text={report.analyses.conversionOptimizationAnalysis} />
            <AnalysisBlock title="Customer Experience Analysis" text={report.analyses.customerExperienceAnalysis} />
            <div className="md:col-span-2">
              <AnalysisBlock title="Competitor Analysis" text={report.analyses.competitorAnalysis} />
            </div>
          </div>
        </div>

        {/* Recommended Strategies Matrix */}
        <div className="surface-card p-6 md:p-8 space-y-6">
          <h2 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">
            Recommended Digital Marketing Strategies
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {report.recommendedStrategies.map((s, idx) => (
              <div
                key={idx}
                className="p-5 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                    {s.channel}
                  </span>
                  <span
                    className={cn(
                      'text-xs font-mono font-bold px-2 py-0.5 rounded',
                      s.difficulty === 'Low'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : s.difficulty === 'Medium'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          : 'bg-red-500/15 text-red-700 dark:text-red-400'
                    )}
                  >
                    Difficulty: {s.difficulty}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0A1D3B] dark:text-white">{s.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{s.rationale}</p>
                <p className="text-xs font-semibold text-[#0A1D3B] dark:text-slate-100 pt-1">
                  Potential Business Impact: {s.businessImpact}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 30 / 60 / 90 Day Roadmap */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold flex items-center gap-2 text-[#0A1D3B] dark:text-white">
            <Calendar className="w-6 h-6 text-[#9E7416] dark:text-[#E2B84B]" />
            30 / 60 / 90-Day Growth Roadmap
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <RoadmapColumn title="Prioritized 30-Day Action Plan" steps={report.roadmap30Days} />
            <RoadmapColumn title="60-Day Improvement Roadmap" steps={report.roadmap60Days} />
            <RoadmapColumn title="90-Day Growth Strategy" steps={report.roadmap90Days} />
          </div>
        </div>

        {/* Final Professional Recommendations */}
        <div className="surface-card p-8 md:p-10 space-y-6 border-[#C6972C]/50 glow-primary">
          <h2 className="text-2xl font-bold text-[#0A1D3B] dark:text-white">
            Final Professional Recommendations
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-lg leading-relaxed">
            {report.finalRecommendations}
          </p>
          <div className="flex flex-wrap gap-4">
            <Link to="/free-audit" className="btn-primary gap-2">
              Schedule Implementation Strategy Call
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={`/api/reports/${encodeURIComponent(data.reportCode)}/pdf`}
              className="px-6 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C] text-[#0A1D3B] dark:text-white font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
              Download Full PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function OverviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-1">
      <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</div>
      <div className="font-semibold text-[#0A1D3B] dark:text-white">{value}</div>
    </div>
  );
}

function BulletCard({ title, icon, items }: { title: string; icon: React.ReactNode; items: string[] }) {
  return (
    <div className="surface-card p-6 space-y-4">
      <h3 className="text-lg font-bold flex items-center gap-2 text-[#0A1D3B] dark:text-white">
        {icon}
        <span>{title}</span>
      </h3>
      <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
        {items.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            · {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AnalysisBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="p-5 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-2">
      <h3 className="font-bold text-[#9E7416] dark:text-[#E2B84B]">{title}</h3>
      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{text}</p>
    </div>
  );
}

function RoadmapColumn({
  title,
  steps,
}: {
  title: string;
  steps: ElaborateAuditReport['roadmap30Days'];
}) {
  return (
    <div className="surface-card p-6 space-y-4">
      <h3 className="font-bold text-lg text-[#9E7416] dark:text-[#E2B84B]">{title}</h3>
      <div className="space-y-4">
        {steps.map((s, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-1.5 text-sm"
          >
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
              <span>{s.priority} Priority</span>
              <span>Difficulty: {s.difficulty}</span>
            </div>
            <p className="font-semibold text-[#0A1D3B] dark:text-white">{s.action}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Owner: {s.owner} · Impact: {s.expectedImpact}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
