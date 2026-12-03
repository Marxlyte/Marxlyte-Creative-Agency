import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Phone,
  RefreshCw,
  ScanLine,
  Search,
  Send,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useCms } from '../context/CmsContext';
import {
  ProjectsCmsPanel,
  SiteContentCmsPanel,
  UseCasesCmsPanel,
} from '../components/admin/CmsManagementPanels';

type TabKey =
  | 'overview'
  | 'audits'
  | 'scans'
  | 'reports'
  | 'contacts'
  | 'cms_use_cases'
  | 'cms_projects'
  | 'cms_content'
  | 'team_logs';

const AUDIT_STATUS_OPTIONS = [
  'New',
  'Pending',
  'Under Review',
  'In Progress',
  'Report Sent',
  'Completed',
  'Follow-Up Needed',
  'Converted',
];

const REPORT_STATUS_OPTIONS = [
  'Generated',
  'Sent',
  'Regenerated',
  'Reviewed',
  'Delivery Failed',
  'Archived',
];

const CONTACT_STATUS_OPTIONS = ['New', 'Replied', 'Qualified', 'Archived'];

function StatusBadge({ label }: { label?: string | null }) {
  const val = String(label || 'Unknown');
  const lower = val.toLowerCase();
  let cls = 'bg-[#FAF7F2] dark:bg-[#0A1733] text-slate-600 dark:text-slate-300 border-[#E5E0D5] dark:border-[#1E3563]';
  if (lower.includes('complete') || lower.includes('sent') || lower.includes('delivered') || lower.includes('convert')) {
    cls = 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30';
  } else if (lower.includes('fail') || lower.includes('error')) {
    cls = 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30';
  } else if (lower.includes('progress') || lower.includes('review') || lower.includes('scanning') || lower.includes('regenerat')) {
    cls = 'bg-[#0A1D3B] dark:bg-[#C6972C]/20 text-[#E2B84B] border-[#C6972C]/50';
  } else if (lower.includes('new') || lower.includes('pending') || lower.includes('follow')) {
    cls = 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30';
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-semibold ${cls}`}>
      {val}
    </span>
  );
}

function formatDate(val?: string | null) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function cleanPhoneForWhatsApp(phone?: string | null) {
  return String(phone || '').replace(/[^\d]/g, '');
}

const inputBoxCls =
  'px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-sm text-[#0A1D3B] dark:text-white';

export default function AdminDashboard() {
  const { user, loading: authLoading, logout, getAuthHeaders } = useAdminAuth();
  const { refreshCms } = useCms();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Overview state
  const [overview, setOverview] = useState<any>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Audits state
  const [audits, setAudits] = useState<any[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditStatusFilter, setAuditStatusFilter] = useState('All');
  const [auditIndustryFilter, setAuditIndustryFilter] = useState('');
  const [loadingAudits, setLoadingAudits] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<any>(null);
  const [auditNoteText, setAuditNoteText] = useState('');
  const [savingAuditAction, setSavingAuditAction] = useState(false);

  // Scans state
  const [scans, setScans] = useState<any[]>([]);
  const [scanSearch, setScanSearch] = useState('');
  const [scanStatusFilter, setScanStatusFilter] = useState('All');
  const [scanIndustryFilter, setScanIndustryFilter] = useState('');
  const [scanDateFrom, setScanDateFrom] = useState('');
  const [scanDateTo, setScanDateTo] = useState('');
  const [loadingScans, setLoadingScans] = useState(false);
  const [selectedScanDetail, setSelectedScanDetail] = useState<any>(null);
  const [scanNoteText, setScanNoteText] = useState('');
  const [regeneratingScanId, setRegeneratingScanId] = useState<number | null>(null);

  // Reports state
  const [reports, setReports] = useState<any[]>([]);
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState('All');
  const [loadingReports, setLoadingReports] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [reportNotes, setReportNotes] = useState<any[]>([]);
  const [reportNoteText, setReportNoteText] = useState('');
  const [resendEmailOverride, setResendEmailOverride] = useState('');
  const [resendingReportId, setResendingReportId] = useState<number | null>(null);

  // Contacts state
  const [contacts, setContacts] = useState<any[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);

  // Team & Logs state
  const [team, setTeam] = useState<any[]>([]);
  const [logs, setLogs] = useState<{ activities: any[]; emails: any[] }>({ activities: [], emails: [] });
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Growth Strategist');

  // CMS state
  const [cmsOverview, setCmsOverview] = useState<{
    settings: any;
    services: any[];
    useCases: any[];
    projects: any[];
    testimonials: any[];
  }>({ settings: null, services: [], useCases: [], projects: [], testimonials: [] });
  const [loadingCms, setLoadingCms] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/admin/login', { replace: true });
    }
  }, [authLoading, user, navigate]);

  const notifySuccess = (msg: string) => {
    setBannerError(null);
    setBannerSuccess(msg);
    setTimeout(() => setBannerSuccess(null), 5000);
  };

  const notifyError = (msg: string) => {
    setBannerSuccess(null);
    setBannerError(msg);
  };

  const apiFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const headers: Record<string, string> = {
        ...getAuthHeaders(),
        ...((init?.headers as Record<string, string>) || {}),
      };
      const res = await fetch(url, { ...init, headers });
      if (res.status === 401) {
        await logout();
        navigate('/admin/login', { replace: true });
        throw new Error('Session expired. Please sign in again.');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Request failed');
      }
      return data;
    },
    [getAuthHeaders, logout, navigate]
  );

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await apiFetch('/api/admin/overview');
      setOverview(data);
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setLoadingOverview(false);
    }
  }, [apiFetch]);

  const loadCmsOverview = useCallback(async () => {
    setLoadingCms(true);
    try {
      const data = await apiFetch('/api/admin/cms/overview');
      setCmsOverview({
        settings: data.settings || null,
        services: data.services || [],
        useCases: data.useCases || [],
        projects: data.projects || [],
        testimonials: data.testimonials || [],
      });
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setLoadingCms(false);
    }
  }, [apiFetch]);

  const loadTeam = useCallback(async () => {
    try {
      const data = await apiFetch('/api/admin/team');
      setTeam(Array.isArray(data) ? data : []);
    } catch {
      // Handled inside logs tab if needed
    }
  }, [apiFetch]);

  const loadAudits = useCallback(async () => {
    setLoadingAudits(true);
    try {
      const params = new URLSearchParams();
      if (auditSearch.trim()) params.set('q', auditSearch.trim());
      if (auditStatusFilter !== 'All') params.set('status', auditStatusFilter);
      if (auditIndustryFilter.trim()) params.set('industry', auditIndustryFilter.trim());
      const data = await apiFetch(`/api/admin/audits?${params.toString()}`);
      setAudits(Array.isArray(data) ? data : []);
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setLoadingAudits(false);
    }
  }, [apiFetch, auditSearch, auditStatusFilter, auditIndustryFilter]);

  const loadScans = useCallback(async () => {
    setLoadingScans(true);
    try {
      const params = new URLSearchParams();
      if (scanSearch.trim()) params.set('q', scanSearch.trim());
      if (scanStatusFilter !== 'All') params.set('status', scanStatusFilter);
      if (scanIndustryFilter.trim()) params.set('industry', scanIndustryFilter.trim());
      if (scanDateFrom) params.set('dateFrom', scanDateFrom);
      if (scanDateTo) params.set('dateTo', scanDateTo);
      const data = await apiFetch(`/api/admin/scans?${params.toString()}`);
      setScans(Array.isArray(data) ? data : []);
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setLoadingScans(false);
    }
  }, [apiFetch, scanSearch, scanStatusFilter, scanIndustryFilter, scanDateFrom, scanDateTo]);

  const loadReports = useCallback(async () => {
    setLoadingReports(true);
    try {
      const params = new URLSearchParams();
      if (reportSearch.trim()) params.set('q', reportSearch.trim());
      if (reportStatusFilter !== 'All') params.set('status', reportStatusFilter);
      const data = await apiFetch(`/api/admin/reports?${params.toString()}`);
      setReports(Array.isArray(data) ? data : []);
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setLoadingReports(false);
    }
  }, [apiFetch, reportSearch, reportStatusFilter]);

  const loadContacts = useCallback(async () => {
    setLoadingContacts(true);
    try {
      const data = await apiFetch('/api/admin/contacts');
      setContacts(Array.isArray(data) ? data : []);
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setLoadingContacts(false);
    }
  }, [apiFetch]);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const [teamData, logsData] = await Promise.all([
        apiFetch('/api/admin/team'),
        apiFetch('/api/admin/logs'),
      ]);
      setTeam(Array.isArray(teamData) ? teamData : []);
      setLogs({
        activities: logsData.activities || [],
        emails: logsData.emails || [],
      });
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setLoadingLogs(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    if (!user) return;
    loadOverview();
    loadTeam();
    loadCmsOverview();
  }, [user, loadOverview, loadTeam, loadCmsOverview]);

  useEffect(() => {
    if (!user) return;
    if (activeTab === 'audits') loadAudits();
    if (activeTab === 'scans') loadScans();
    if (activeTab === 'reports') loadReports();
    if (activeTab === 'contacts') loadContacts();
    if (activeTab === 'team_logs') loadLogs();
    if (activeTab.startsWith('cms_')) loadCmsOverview();
  }, [activeTab, user, loadAudits, loadScans, loadReports, loadContacts, loadLogs, loadCmsOverview]);

  const openAuditDetail = async (id: number) => {
    try {
      const detail = await apiFetch(`/api/admin/audits/${id}`);
      setSelectedAudit(detail);
      setAuditNoteText('');
    } catch (err: any) {
      notifyError(err.message);
    }
  };

  const updateAuditField = async (id: number, payload: { status?: string; assignedToId?: number | null }) => {
    setSavingAuditAction(true);
    try {
      const updated = await apiFetch(`/api/admin/audits/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setSelectedAudit((prev: any) => (prev ? { ...prev, ...updated } : prev));
      await Promise.all([loadAudits(), loadOverview()]);
      notifySuccess('Audit request updated.');
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setSavingAuditAction(false);
    }
  };

  const submitAuditNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAudit || !auditNoteText.trim()) return;
    setSavingAuditAction(true);
    try {
      const created = await apiFetch(`/api/admin/audits/${selectedAudit.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: auditNoteText.trim() }),
      });
      setSelectedAudit((prev: any) => ({
        ...prev,
        notes: [created, ...(prev?.notes || [])],
      }));
      setAuditNoteText('');
      notifySuccess('Internal note added.');
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setSavingAuditAction(false);
    }
  };

  const exportAuditsCsv = async () => {
    try {
      const res = await fetch('/api/admin/audits/export.csv', {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('CSV export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `marxlyte-audit-requests-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notifySuccess('Audit requests CSV exported.');
    } catch (err: any) {
      notifyError(err.message);
    }
  };

  const openScanDetail = async (id: number) => {
    try {
      const detail = await apiFetch(`/api/admin/scans/${id}`);
      setSelectedScanDetail(detail);
      setScanNoteText('');
    } catch (err: any) {
      notifyError(err.message);
    }
  };

  const submitScanComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedScanDetail?.scan?.id || !scanNoteText.trim()) return;
    try {
      const created = await apiFetch(`/api/admin/scans/${selectedScanDetail.scan.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: scanNoteText.trim() }),
      });
      setSelectedScanDetail((prev: any) => ({
        ...prev,
        notes: [created, ...(prev?.notes || [])],
      }));
      setScanNoteText('');
      notifySuccess('Comment saved on scan record.');
    } catch (err: any) {
      notifyError(err.message);
    }
  };

  const regenerateScanReport = async (scanId: number) => {
    setRegeneratingScanId(scanId);
    try {
      const newRep = await apiFetch(`/api/admin/scans/${scanId}/regenerate`, {
        method: 'POST',
      });
      notifySuccess(`Regenerated report ${newRep.reportCode}.`);
      await Promise.all([loadScans(), loadReports(), loadOverview()]);
      if (selectedScanDetail?.scan?.id === scanId) {
        await openScanDetail(scanId);
      }
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setRegeneratingScanId(null);
    }
  };

  const openReportModal = async (report: any) => {
    setSelectedReport(report);
    setResendEmailOverride(report.recipientEmail || '');
    setReportNoteText('');
    try {
      const notes = await apiFetch(`/api/admin/reports/${report.id}/notes`);
      setReportNotes(Array.isArray(notes) ? notes : []);
    } catch {
      setReportNotes([]);
    }
  };

  const updateReportStatus = async (reportId: number, status: string) => {
    try {
      const updated = await apiFetch(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      setSelectedReport(updated);
      await loadReports();
      notifySuccess('Report status updated.');
    } catch (err: any) {
      notifyError(err.message);
    }
  };

  const resendReportEmail = async (reportId: number, recipientEmail?: string) => {
    setResendingReportId(reportId);
    try {
      const res = await apiFetch(`/api/admin/reports/${reportId}/resend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipientEmail }),
      });
      const emailStatus = res.emailResult?.status;
      if (emailStatus === 'sent') {
        notifySuccess(`Report emailed to ${recipientEmail || res.report?.recipientEmail}.`);
      } else if (emailStatus === 'not_configured') {
        notifyError('Email delivery skipped: EMAIL_API_KEY / EMAIL_FROM are not configured on the server.');
      } else {
        notifyError(`Email delivery failed: ${res.emailResult?.error || 'Unknown provider error'}`);
      }
      if (selectedReport?.id === reportId && res.report) {
        setSelectedReport(res.report);
      }
      await Promise.all([loadReports(), loadOverview()]);
    } catch (err: any) {
      notifyError(err.message);
    } finally {
      setResendingReportId(null);
    }
  };

  const addReportNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !reportNoteText.trim()) return;
    try {
      const created = await apiFetch(`/api/admin/reports/${selectedReport.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: reportNoteText.trim() }),
      });
      setReportNotes((prev) => [created, ...prev]);
      setReportNoteText('');
      notifySuccess('Assessment note saved.');
    } catch (err: any) {
      notifyError(err.message);
    }
  };

  const updateContactStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/api/admin/contacts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      await Promise.all([loadContacts(), loadOverview()]);
      notifySuccess('Inquiry status updated.');
    } catch (err: any) {
      notifyError(err.message);
    }
  };

  const addTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;
    try {
      await apiFetch('/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newMemberName.trim(),
          email: newMemberEmail.trim(),
          role: newMemberRole.trim() || 'Growth Strategist',
        }),
      });
      setNewMemberName('');
      setNewMemberEmail('');
      await loadLogs();
      notifySuccess('Team member saved.');
    } catch (err: any) {
      notifyError(err.message);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#050D1E] pt-32 pb-24 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-[#C6972C]" />
          <span>Verifying admin session...</span>
        </div>
      </div>
    );
  }

  const canAdminOnly = String(user.role || 'admin').toLowerCase() === 'admin';

  const navItems: {
    key: TabKey;
    label: string;
    icon: React.ComponentType<any>;
    badge?: number;
    section?: string;
  }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard, section: 'Operations' },
    {
      key: 'audits',
      label: 'Audit Requests',
      icon: ClipboardList,
      badge: overview?.kpis?.totalAuditRequests,
    },
    {
      key: 'scans',
      label: 'Business Scans',
      icon: ScanLine,
      badge: overview?.kpis?.totalBusinessScans,
    },
    {
      key: 'reports',
      label: 'Report Library',
      icon: FileText,
      badge: overview?.kpis?.reportsGenerated,
    },
    {
      key: 'contacts',
      label: 'Contact Inquiries',
      icon: MessageSquare,
      badge: overview?.kpis?.contactInquiries,
    },
    {
      key: 'cms_use_cases',
      label: 'Use Cases CMS',
      icon: Layers,
      badge: cmsOverview.useCases.length,
      section: 'Website CMS',
    },
    {
      key: 'cms_projects',
      label: 'Projects CMS',
      icon: FolderKanban,
      badge: cmsOverview.projects.length,
    },
    {
      key: 'cms_content',
      label: 'Site Content & Services',
      icon: Settings,
    },
    { key: 'team_logs', label: 'Team & Logs', icon: Users, section: 'Governance' },
  ];

  const kpis = overview?.kpis || {};
  const emailConfigured = Boolean(overview?.integrations?.email?.configured);
  const pageSpeedConfigured = Boolean(overview?.integrations?.pageSpeedConfigured);

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#050D1E] text-[#0A1D3B] dark:text-[#F8FAFC] pt-[68px] flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-[68px] left-0 z-40 h-[calc(100vh-68px)] w-[270px] shrink-0 bg-white dark:bg-[#0A1733] border-r border-[#E5E0D5] dark:border-[#1E3563] flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-5 overflow-y-auto">
          <div className="px-3.5 py-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Console
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#0A1D3B] text-[#E2B84B] text-[10px]">
                {user.role}
              </span>
            </div>
            <p className="text-sm font-bold text-[#0A1D3B] dark:text-white truncate">
              {user.name || user.email}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <React.Fragment key={item.key}>
                  {item.section && (
                    <div className="px-3 pt-3 pb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                      {item.section}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0A1D3B] dark:bg-[#C6972C] text-white dark:text-[#050D1E] shadow-md'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-[#FAF7F2] dark:hover:bg-[#0F2144] hover:text-[#0A1D3B] dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`text-xs font-mono tabular-nums px-2 py-0.5 rounded-md ${
                          active
                            ? 'bg-white/15 dark:bg-black/20 text-white dark:text-[#050D1E]'
                            : 'bg-[#FAF7F2] dark:bg-[#050D1E] text-slate-600 dark:text-slate-300 border border-[#E5E0D5] dark:border-[#1E3563]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                </React.Fragment>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#E5E0D5] dark:border-[#1E3563] space-y-2">
          <Link
            to="/"
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C] text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-white transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-[#9E7416] dark:text-[#E2B84B]" />
            View Live Website
          </Link>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] hover:border-red-500/40 hover:bg-red-500/10 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-300 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 p-5 sm:p-6 lg:p-10 space-y-7">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5E0D5] dark:border-[#1E3563]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] text-[#0A1D3B] dark:text-white"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#9E7416] dark:text-[#E2B84B]">
                Marxlyte Operations / {navItems.find((n) => n.key === activeTab)?.label}
              </p>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#0A1D3B] dark:text-white">
                {navItems.find((n) => n.key === activeTab)?.label}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] text-xs">
              <span className={`w-2 h-2 rounded-full ${emailConfigured ? 'bg-emerald-500' : 'bg-amber-400'}`} />
              <span className="text-slate-600 dark:text-slate-300">
                Email:{' '}
                <strong className="text-[#0A1D3B] dark:text-white">
                  {emailConfigured ? overview.integrations.email.provider : 'Unconfigured'}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] text-xs">
              <span className={`w-2 h-2 rounded-full ${pageSpeedConfigured ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              <span className="text-slate-600 dark:text-slate-300">
                PageSpeed:{' '}
                <strong className="text-[#0A1D3B] dark:text-white">
                  {pageSpeedConfigured ? 'Connected' : 'Optional Key Unset'}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                loadOverview();
                loadCmsOverview();
                if (activeTab === 'audits') loadAudits();
                if (activeTab === 'scans') loadScans();
                if (activeTab === 'reports') loadReports();
                if (activeTab === 'contacts') loadContacts();
                if (activeTab === 'team_logs') loadLogs();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C] text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-white transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#9E7416] dark:text-[#E2B84B]" />
              Refresh
            </button>
          </div>
        </header>

        {bannerError && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 flex items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{bannerError}</span>
            </div>
            <button type="button" onClick={() => setBannerError(null)} aria-label="Dismiss error">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {bannerSuccess && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{bannerSuccess}</span>
            </div>
            <button type="button" onClick={() => setBannerSuccess(null)} aria-label="Dismiss message">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ==================== OVERVIEW TAB ==================== */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                { label: 'Total Audit Requests', value: kpis.totalAuditRequests ?? 0, sub: `${kpis.newLeads ?? 0} New Leads` },
                { label: 'Total Business Scans', value: kpis.totalBusinessScans ?? 0, sub: `${kpis.failedScans ?? 0} Failed Scans` },
                { label: 'Published CMS Items', value: `${cmsOverview.useCases.length + cmsOverview.projects.length}`, sub: `${cmsOverview.services.length} Services · ${cmsOverview.testimonials.length} Reviews` },
                { label: 'Reports & Conversion', value: `${kpis.reportsGenerated ?? 0}`, sub: `${kpis.conversionRate ?? 0}% Audit Conversion` },
              ].map((stat, i) => (
                <div key={i} className="surface-card p-6 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                  <p className="text-3xl font-extrabold text-[#0A1D3B] dark:text-white tabular-nums">
                    {loadingOverview ? '—' : stat.value}
                  </p>
                  <p className="text-xs text-[#9E7416] dark:text-[#E2B84B] font-semibold">{stat.sub}</p>
                </div>
              ))}
            </div>

            {!emailConfigured && (
              <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-4 text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-[#0A1D3B] dark:text-white">
                    Transactional Email Provider Not Configured
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    All audit submissions, automated scans, PDFs, CMS items, and inquiries are persisted in Cloud SQL PostgreSQL. Configure <code>EMAIL_API_KEY</code> and <code>EMAIL_FROM</code> in server secrets to enable live outbound emails.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Recent Audit Requests */}
              <div className="surface-card overflow-hidden">
                <div className="p-5 border-b border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between">
                  <h2 className="font-bold text-[#0A1D3B] dark:text-white flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                    Recent Audit Requests
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('audits')}
                    className="text-xs font-bold text-[#9E7416] dark:text-[#E2B84B] hover:underline cursor-pointer"
                  >
                    View All
                  </button>
                </div>
                <div className="divide-y divide-[#E5E0D5] dark:divide-[#1E3563]">
                  {(overview?.recentAudits || []).length === 0 ? (
                    <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
                      No audit requests recorded yet.
                    </p>
                  ) : (
                    (overview?.recentAudits || []).map((a: any) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setActiveTab('audits');
                          openAuditDetail(a.id);
                        }}
                        className="w-full text-left p-4 hover:bg-[#FAF7F2] dark:hover:bg-[#0A1733] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#0A1D3B] dark:text-white truncate">{a.businessName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {a.requestCode} • {a.fullName} ({a.email})
                          </p>
                        </div>
                        <StatusBadge label={a.status} />
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Recent Business Scans */}
              <div className="surface-card overflow-hidden">
                <div className="p-5 border-b border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between">
                  <h2 className="font-bold text-[#0A1D3B] dark:text-white flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                    Recent Automated Scans
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('scans')}
                    className="text-xs font-bold text-[#9E7416] dark:text-[#E2B84B] hover:underline cursor-pointer"
                  >
                    View All
                  </button>
                </div>
                <div className="divide-y divide-[#E5E0D5] dark:divide-[#1E3563]">
                  {(overview?.recentScans || []).length === 0 ? (
                    <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
                      No automated scans executed yet.
                    </p>
                  ) : (
                    (overview?.recentScans || []).map((s: any) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setActiveTab('scans');
                          openScanDetail(s.id);
                        }}
                        className="w-full text-left p-4 hover:bg-[#FAF7F2] dark:hover:bg-[#0A1733] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#0A1D3B] dark:text-white truncate">{s.businessName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {s.scanCode} • {s.websiteUrl}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {typeof s.overallScore === 'number' && (
                            <span className="text-sm font-black tabular-nums text-[#9E7416] dark:text-[#E2B84B]">
                              {s.overallScore}/100
                            </span>
                          )}
                          <StatusBadge label={s.status} />
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== CMS TABS ==================== */}
        {activeTab === 'cms_use_cases' && (
          <UseCasesCmsPanel
            items={cmsOverview.useCases}
            loading={loadingCms}
            reload={loadCmsOverview}
            apiFetch={apiFetch}
            getAuthHeaders={getAuthHeaders}
            onSuccess={notifySuccess}
            onError={notifyError}
            onCmsMutated={refreshCms}
            canAdminOnly={canAdminOnly}
          />
        )}

        {activeTab === 'cms_projects' && (
          <ProjectsCmsPanel
            items={cmsOverview.projects}
            loading={loadingCms}
            reload={loadCmsOverview}
            apiFetch={apiFetch}
            getAuthHeaders={getAuthHeaders}
            onSuccess={notifySuccess}
            onError={notifyError}
            onCmsMutated={refreshCms}
            canAdminOnly={canAdminOnly}
          />
        )}

        {activeTab === 'cms_content' && (
          <SiteContentCmsPanel
            settings={cmsOverview.settings}
            services={cmsOverview.services}
            testimonials={cmsOverview.testimonials}
            reload={loadCmsOverview}
            apiFetch={apiFetch}
            getAuthHeaders={getAuthHeaders}
            onSuccess={notifySuccess}
            onError={notifyError}
            onCmsMutated={refreshCms}
            canAdminOnly={canAdminOnly}
          />
        )}

        {/* ==================== AUDIT REQUESTS TAB ==================== */}
        {activeTab === 'audits' && (
          <div className="space-y-6">
            <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Search business, email, contact, or AUD ID..."
                    className={`${inputBoxCls} w-full pl-10`}
                  />
                </div>
                <select
                  value={auditStatusFilter}
                  onChange={(e) => setAuditStatusFilter(e.target.value)}
                  className={inputBoxCls}
                >
                  <option value="All">All Statuses</option>
                  {AUDIT_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={auditIndustryFilter}
                  onChange={(e) => setAuditIndustryFilter(e.target.value)}
                  placeholder="Industry filter..."
                  className={`${inputBoxCls} w-44`}
                />
                <button
                  type="button"
                  onClick={loadAudits}
                  className="btn-primary text-xs uppercase tracking-wider px-4 py-2.5"
                >
                  Apply
                </button>
              </div>
              <button
                type="button"
                onClick={exportAuditsCsv}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C] text-xs font-bold uppercase tracking-wider text-[#0A1D3B] dark:text-white transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                Export CSV
              </button>
            </div>

            <div className="surface-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5E0D5] dark:border-[#1E3563] text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-[#FAF7F2] dark:bg-[#0A1733]">
                  <tr>
                    <th className="py-3.5 px-4">Request ID</th>
                    <th className="py-3.5 px-4">Business</th>
                    <th className="py-3.5 px-4">Applicant</th>
                    <th className="py-3.5 px-4">Industry / Location</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Assignee</th>
                    <th className="py-3.5 px-4">Submitted</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D5] dark:divide-[#1E3563]">
                  {loadingAudits ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        Loading audit requests...
                      </td>
                    </tr>
                  ) : audits.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        No matching audit requests found.
                      </td>
                    </tr>
                  ) : (
                    audits.map((row) => (
                      <tr key={row.id} className="hover:bg-[#FAF7F2] dark:hover:bg-[#0A1733]/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-[#9E7416] dark:text-[#E2B84B]">
                          {row.requestCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-[#0A1D3B] dark:text-white">{row.businessName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {row.businessSize} • {row.businessStage}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-[#0A1D3B] dark:text-white font-medium">{row.fullName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{row.email}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                          <p className="text-[#0A1D3B] dark:text-white">{row.industry}</p>
                          <p>
                            {row.city}, {row.country}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge label={row.status} />
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                          {row.assigneeName || 'Unassigned'}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatDate(row.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openAuditDetail(row.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#0A1D3B] dark:bg-[#C6972C] text-white dark:text-[#050D1E] text-xs font-bold transition-colors cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== BUSINESS SCANS TAB ==================== */}
        {activeTab === 'scans' && (
          <div className="space-y-6">
            <div className="surface-card p-5 grid grid-cols-1 md:grid-cols-6 gap-3">
              <div className="md:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={scanSearch}
                  onChange={(e) => setScanSearch(e.target.value)}
                  placeholder="Search business, email, URL, or SCN..."
                  className={`${inputBoxCls} w-full pl-10`}
                />
              </div>
              <select
                value={scanStatusFilter}
                onChange={(e) => setScanStatusFilter(e.target.value)}
                className={inputBoxCls}
              >
                <option value="All">All Statuses</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
                <option value="Scanning">Scanning</option>
                <option value="Queued">Queued</option>
              </select>
              <input
                type="text"
                value={scanIndustryFilter}
                onChange={(e) => setScanIndustryFilter(e.target.value)}
                placeholder="Industry..."
                className={inputBoxCls}
              />
              <input
                type="date"
                value={scanDateFrom}
                onChange={(e) => setScanDateFrom(e.target.value)}
                aria-label="Scan date from"
                className={`${inputBoxCls} text-xs`}
              />
              <div className="flex gap-2">
                <input
                  type="date"
                  value={scanDateTo}
                  onChange={(e) => setScanDateTo(e.target.value)}
                  aria-label="Scan date to"
                  className={`${inputBoxCls} w-full text-xs`}
                />
                <button
                  type="button"
                  onClick={loadScans}
                  className="btn-primary text-xs uppercase shrink-0 px-4 py-2.5"
                >
                  Filter
                </button>
              </div>
            </div>

            <div className="surface-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5E0D5] dark:border-[#1E3563] text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-[#FAF7F2] dark:bg-[#0A1733]">
                  <tr>
                    <th className="py-3.5 px-4">Scan ID</th>
                    <th className="py-3.5 px-4">Business &amp; URL</th>
                    <th className="py-3.5 px-4">Email</th>
                    <th className="py-3.5 px-4">Score</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Latest Report</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D5] dark:divide-[#1E3563]">
                  {loadingScans ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        Loading business scans...
                      </td>
                    </tr>
                  ) : scans.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        No matching scans found.
                      </td>
                    </tr>
                  ) : (
                    scans.map((s) => (
                      <tr key={s.id} className="hover:bg-[#FAF7F2] dark:hover:bg-[#0A1733]/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-[#9E7416] dark:text-[#E2B84B]">
                          {s.scanCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-[#0A1D3B] dark:text-white">{s.businessName}</p>
                          <a
                            href={s.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-[#9E7416] dark:text-[#E2B84B] hover:underline inline-flex items-center gap-1"
                          >
                            {s.websiteUrl} <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">{s.email}</td>
                        <td className="py-3.5 px-4">
                          {typeof s.overallScore === 'number' ? (
                            <div>
                              <span className="font-black text-[#0A1D3B] dark:text-white tabular-nums">
                                {s.overallScore}/100
                              </span>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">{s.ratingLabel}</p>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge label={s.status} />
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          {s.latestReport ? (
                            <Link
                              to={`/reports/${s.latestReport.reportCode}`}
                              target="_blank"
                              className="text-[#9E7416] dark:text-[#E2B84B] font-mono hover:underline"
                            >
                              {s.latestReport.reportCode}
                            </Link>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => openScanDetail(s.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#0A1D3B] dark:bg-[#C6972C] text-white dark:text-[#050D1E] text-xs font-bold cursor-pointer"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            disabled={regeneratingScanId === s.id}
                            onClick={() => regenerateScanReport(s.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C] text-xs font-bold text-[#0A1D3B] dark:text-white disabled:opacity-50 cursor-pointer"
                          >
                            {regeneratingScanId === s.id ? 'Scanning...' : 'Re-Scan'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== REPORT LIBRARY TAB ==================== */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="surface-card p-5 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={reportSearch}
                  onChange={(e) => setReportSearch(e.target.value)}
                  placeholder="Search by report ID, business, or recipient email..."
                  className={`${inputBoxCls} w-full pl-10`}
                />
              </div>
              <select
                value={reportStatusFilter}
                onChange={(e) => setReportStatusFilter(e.target.value)}
                className={inputBoxCls}
              >
                <option value="All">All Statuses</option>
                {REPORT_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={loadReports}
                className="btn-primary text-xs uppercase tracking-wider px-4 py-2.5"
              >
                Apply
              </button>
            </div>

            <div className="surface-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5E0D5] dark:border-[#1E3563] text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-[#FAF7F2] dark:bg-[#0A1733]">
                  <tr>
                    <th className="py-3.5 px-4">Report ID</th>
                    <th className="py-3.5 px-4">Business</th>
                    <th className="py-3.5 px-4">Recipient</th>
                    <th className="py-3.5 px-4">Score / Coverage</th>
                    <th className="py-3.5 px-4">Report Status</th>
                    <th className="py-3.5 px-4">Email Delivery</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D5] dark:divide-[#1E3563]">
                  {loadingReports ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        Loading report library...
                      </td>
                    </tr>
                  ) : reports.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        No reports generated yet.
                      </td>
                    </tr>
                  ) : (
                    reports.map((rep) => (
                      <tr key={rep.id} className="hover:bg-[#FAF7F2] dark:hover:bg-[#0A1733]/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-[#9E7416] dark:text-[#E2B84B]">
                          {rep.reportCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-[#0A1D3B] dark:text-white">{rep.businessName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{formatDate(rep.createdAt)}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                          {rep.recipientEmail}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-black text-[#0A1D3B] dark:text-white tabular-nums">
                            {rep.overallScore}/100
                          </span>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {rep.coveragePercent}% measured
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge label={rep.status} />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge label={rep.deliveryStatus} />
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                          <Link
                            to={`/reports/${rep.reportCode}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-xs font-bold text-[#0A1D3B] dark:text-white"
                          >
                            View
                          </Link>
                          <a
                            href={`/api/reports/${rep.reportCode}/pdf`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-xs font-bold text-[#0A1D3B] dark:text-white"
                          >
                            PDF
                          </a>
                          <button
                            type="button"
                            onClick={() => openReportModal(rep)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0A1D3B] dark:bg-[#C6972C] text-white dark:text-[#050D1E] text-xs font-bold cursor-pointer"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== CONTACT INQUIRIES TAB ==================== */}
        {activeTab === 'contacts' && (
          <div className="surface-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E0D5] dark:border-[#1E3563] text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-[#FAF7F2] dark:bg-[#0A1733]">
                <tr>
                  <th className="py-3.5 px-4">Ref ID</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Service Needed</th>
                  <th className="py-3.5 px-4">Message</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E0D5] dark:divide-[#1E3563]">
                {loadingContacts ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                      Loading contact inquiries...
                    </td>
                  </tr>
                ) : contacts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                      No contact inquiries submitted yet.
                    </td>
                  </tr>
                ) : (
                  contacts.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF7F2] dark:hover:bg-[#0A1733]/60 transition-colors align-top">
                      <td className="py-3.5 px-4 font-mono text-xs text-[#9E7416] dark:text-[#E2B84B]">
                        {c.inquiryCode}
                      </td>
                      <td className="py-3.5 px-4 space-y-1">
                        <p className="font-bold text-[#0A1D3B] dark:text-white">{c.fullName}</p>
                        <a
                          href={`mailto:${c.email}`}
                          className="block text-xs text-[#9E7416] dark:text-[#E2B84B] hover:underline"
                        >
                          {c.email}
                        </a>
                        {c.phone && (
                          <a href={`tel:${c.phone}`} className="block text-xs text-slate-500 dark:text-slate-400">
                            {c.phone}
                          </a>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#0A1D3B] dark:text-white font-semibold">
                        {c.serviceNeeded}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 max-w-md">
                        {c.message || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={c.status}
                          onChange={(e) => updateContactStatus(c.id, e.target.value)}
                          className={`${inputBoxCls} py-1.5 text-xs`}
                        >
                          {CONTACT_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatDate(c.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ==================== TEAM & LOGS TAB ==================== */}
        {activeTab === 'team_logs' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form onSubmit={addTeamMember} className="surface-card p-6 space-y-4">
                <h2 className="font-bold text-[#0A1D3B] dark:text-white flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                  Add Assignable Team Member
                </h2>
                <input
                  type="text"
                  required
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="Full Name"
                  className={`${inputBoxCls} w-full`}
                />
                <input
                  type="email"
                  required
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="member@marxlyte.com"
                  className={`${inputBoxCls} w-full`}
                />
                <input
                  type="text"
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  placeholder="Role (e.g., Growth Strategist)"
                  className={`${inputBoxCls} w-full`}
                />
                <button type="submit" className="btn-primary w-full py-2.5 text-xs uppercase tracking-wider">
                  Save Team Member
                </button>
              </form>

              <div className="lg:col-span-2 surface-card p-6 space-y-4">
                <h2 className="font-bold text-[#0A1D3B] dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                  Audit Team Roster ({team.length})
                </h2>
                {team.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No team members added yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {team.map((m) => (
                      <div
                        key={m.id}
                        className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563]"
                      >
                        <p className="font-bold text-[#0A1D3B] dark:text-white">{m.name}</p>
                        <p className="text-xs text-[#9E7416] dark:text-[#E2B84B]">{m.role}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{m.email}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="surface-card overflow-hidden">
                <div className="p-5 border-b border-[#E5E0D5] dark:border-[#1E3563]">
                  <h2 className="font-bold text-[#0A1D3B] dark:text-white flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                    Email Delivery Logs
                  </h2>
                </div>
                <div className="max-h-96 overflow-y-auto divide-y divide-[#E5E0D5] dark:divide-[#1E3563]">
                  {loadingLogs ? (
                    <p className="p-6 text-sm text-slate-500 dark:text-slate-400">Loading email logs...</p>
                  ) : logs.emails.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500 dark:text-slate-400">No email logs recorded yet.</p>
                  ) : (
                    logs.emails.map((em) => (
                      <div key={em.id} className="p-4 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0A1D3B] dark:text-white truncate">
                            {em.recipientEmail}
                          </span>
                          <StatusBadge label={em.status} />
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">{em.subject}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {em.emailType} • {em.provider} • {formatDate(em.createdAt)}
                        </p>
                        {em.errorMessage && <p className="text-red-500">{em.errorMessage}</p>}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="surface-card overflow-hidden">
                <div className="p-5 border-b border-[#E5E0D5] dark:border-[#1E3563]">
                  <h2 className="font-bold text-[#0A1D3B] dark:text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#9E7416] dark:text-[#E2B84B]" />
                    Admin Activity Audit Trail
                  </h2>
                </div>
                <div className="max-h-96 overflow-y-auto divide-y divide-[#E5E0D5] dark:divide-[#1E3563]">
                  {loadingLogs ? (
                    <p className="p-6 text-sm text-slate-500 dark:text-slate-400">Loading activity logs...</p>
                  ) : logs.activities.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500 dark:text-slate-400">No admin activity logged yet.</p>
                  ) : (
                    logs.activities.map((act) => (
                      <div key={act.id} className="p-4 text-xs flex items-center justify-between gap-3">
                        <div>
                          <p className="font-bold text-[#0A1D3B] dark:text-white">{act.action}</p>
                          <p className="text-slate-500 dark:text-slate-400">{act.actorEmail}</p>
                        </div>
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatDate(act.createdAt)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ==================== AUDIT DETAIL MODAL ==================== */}
      {selectedAudit && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] rounded-2xl shadow-2xl overflow-hidden my-8">
            <div className="p-6 border-b border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#9E7416] dark:text-[#E2B84B]">
                  {selectedAudit.requestCode}
                </p>
                <h3 className="text-2xl font-extrabold text-[#0A1D3B] dark:text-white">
                  {selectedAudit.businessName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Submitted {formatDate(selectedAudit.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAudit(null)}
                className="p-2 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-[#0A1D3B] dark:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6 text-sm">
              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Status
                    </label>
                    <select
                      disabled={savingAuditAction}
                      value={selectedAudit.status}
                      onChange={(e) => updateAuditField(selectedAudit.id, { status: e.target.value })}
                      className={`${inputBoxCls} py-2 text-xs font-bold`}
                    >
                      {AUDIT_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Assigned Strategist
                    </label>
                    <select
                      disabled={savingAuditAction}
                      value={selectedAudit.assignedToId || ''}
                      onChange={(e) =>
                        updateAuditField(selectedAudit.id, {
                          assignedToId: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className={`${inputBoxCls} py-2 text-xs font-bold`}
                    >
                      <option value="">Unassigned</option>
                      {team.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${selectedAudit.email}`}
                    className="btn-primary text-xs px-3 py-2 gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Email Applicant
                  </a>
                  <a
                    href={`tel:${selectedAudit.phone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] text-[#0A1D3B] dark:text-white text-xs font-bold"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call
                  </a>
                  {(selectedAudit.whatsapp || selectedAudit.phone) && (
                    <a
                      href={`https://wa.me/${cleanPhoneForWhatsApp(selectedAudit.whatsapp || selectedAudit.phone)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                    Step 1: Business Profile
                  </h4>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Website:</span>{' '}
                    {selectedAudit.websiteUrl || 'Not provided'}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Industry:</span> {selectedAudit.industry}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Location:</span> {selectedAudit.city},{' '}
                    {selectedAudit.country}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Size / Stage:</span>{' '}
                    {selectedAudit.businessSize} • {selectedAudit.businessStage}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Description:</span>{' '}
                    {selectedAudit.businessDescription}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Offerings:</span>{' '}
                    {selectedAudit.primaryOfferings}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                    Step 2: Objectives &amp; Audience
                  </h4>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Goals:</span>{' '}
                    {(selectedAudit.primaryGoals || []).join(', ')}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Outcomes:</span>{' '}
                    {(selectedAudit.marketingOutcomes || []).join(', ')}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Audience:</span>{' '}
                    {selectedAudit.targetAudience}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Challenges:</span>{' '}
                    {(selectedAudit.marketingChallenges || []).join(', ') || '—'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                    Step 3: Digital Marketing Stack
                  </h4>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Budget:</span>{' '}
                    {selectedAudit.monthlyBudget || 'Not disclosed'}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Paid Ads:</span> {selectedAudit.runsPaidAds} |{' '}
                    <span className="text-slate-500 dark:text-slate-400">SEO:</span> {selectedAudit.usesSeo}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Analytics:</span>{' '}
                    {selectedAudit.hasAnalytics} | <span className="text-slate-500 dark:text-slate-400">CRM:</span>{' '}
                    {selectedAudit.hasCrm}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Lead Gen:</span>{' '}
                    {selectedAudit.leadGenStrategy || '—'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                    Step 4: Contact Information
                  </h4>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Name:</span> {selectedAudit.fullName} (
                    {selectedAudit.jobTitle || '—'})
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Email:</span> {selectedAudit.email}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Phone:</span> {selectedAudit.phone}
                  </p>
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Preferred:</span>{' '}
                    {selectedAudit.preferredContactMethod}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                  Internal Strategy Notes
                </h4>
                <form onSubmit={submitAuditNote} className="flex gap-2">
                  <input
                    type="text"
                    value={auditNoteText}
                    onChange={(e) => setAuditNoteText(e.target.value)}
                    placeholder="Add internal follow-up or audit note..."
                    className={`${inputBoxCls} flex-1`}
                  />
                  <button
                    type="submit"
                    disabled={savingAuditAction || !auditNoteText.trim()}
                    className="btn-primary text-xs uppercase px-4 py-2 disabled:opacity-50"
                  >
                    Add Note
                  </button>
                </form>
                <div className="space-y-2">
                  {(selectedAudit.notes || []).length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">No internal notes added yet.</p>
                  ) : (
                    (selectedAudit.notes || []).map((n: any) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-lg bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] text-xs"
                      >
                        <div className="flex justify-between text-slate-500 dark:text-slate-400 mb-1">
                          <span className="font-semibold text-[#9E7416] dark:text-[#E2B84B]">{n.authorEmail}</span>
                          <span>{formatDate(n.createdAt)}</span>
                        </div>
                        <p className="text-[#0A1D3B] dark:text-white">{n.note}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SCAN DETAIL MODAL ==================== */}
      {selectedScanDetail && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] rounded-2xl shadow-2xl overflow-hidden my-8">
            <div className="p-6 border-b border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#9E7416] dark:text-[#E2B84B]">
                  {selectedScanDetail.scan.scanCode}
                </p>
                <h3 className="text-2xl font-extrabold text-[#0A1D3B] dark:text-white">
                  {selectedScanDetail.scan.businessName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedScanDetail.scan.websiteUrl} • {selectedScanDetail.scan.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedScanDetail(null)}
                className="p-2 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-[#0A1D3B] dark:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6 text-sm">
              {selectedScanDetail.scan.errorMessage && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs">
                  Scan Error: {selectedScanDetail.scan.errorMessage}
                </div>
              )}

              {selectedScanDetail.scanResult && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-1.5 text-xs">
                    <h4 className="font-bold text-[#9E7416] dark:text-[#E2B84B] uppercase">
                      Live HTTP &amp; Performance
                    </h4>
                    <p>
                      Score: <strong>{selectedScanDetail.scanResult.overallScore}/100</strong> (
                      {selectedScanDetail.scanResult.ratingLabel})
                    </p>
                    <p>Coverage: {selectedScanDetail.scanResult.coveragePercent}%</p>
                    <p>HTTP Status: {selectedScanDetail.scanResult.httpStatus}</p>
                    <p>TTFB: {selectedScanDetail.scanResult.responseTimeMs} ms</p>
                    <p>HTTPS: {selectedScanDetail.scanResult.httpsEnabled ? 'Yes' : 'No'}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-1.5 text-xs">
                    <h4 className="font-bold text-[#9E7416] dark:text-[#E2B84B] uppercase">
                      SEO &amp; Crawlability
                    </h4>
                    <p>Title: {selectedScanDetail.scanResult.pageTitle || 'Missing'}</p>
                    <p>
                      H1: {selectedScanDetail.scanResult.h1Count} | H2: {selectedScanDetail.scanResult.h2Count}
                    </p>
                    <p>
                      robots.txt: {selectedScanDetail.scanResult.hasRobotsTxt ? 'Present' : 'Missing'} | sitemap:{' '}
                      {selectedScanDetail.scanResult.hasSitemapXml ? 'Present' : 'Missing'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-1.5 text-xs">
                    <h4 className="font-bold text-[#9E7416] dark:text-[#E2B84B] uppercase">
                      Conversion &amp; Tracking
                    </h4>
                    <p>Lead Form: {selectedScanDetail.scanResult.hasLeadForm ? 'Detected' : 'Not Detected'}</p>
                    <p>WhatsApp Link: {selectedScanDetail.scanResult.hasWhatsappLink ? 'Detected' : 'Not Detected'}</p>
                    <p>Analytics: {(selectedScanDetail.scanResult.detectedAnalytics || []).join(', ') || 'None'}</p>
                    <p>Ad Pixels: {(selectedScanDetail.scanResult.detectedPixels || []).join(', ') || 'None'}</p>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                    Generated Audit Reports ({(selectedScanDetail.reports || []).length})
                  </h4>
                  <button
                    type="button"
                    disabled={regeneratingScanId === selectedScanDetail.scan.id}
                    onClick={() => regenerateScanReport(selectedScanDetail.scan.id)}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    {regeneratingScanId === selectedScanDetail.scan.id ? 'Re-scanning...' : 'Regenerate Report'}
                  </button>
                </div>
                {(selectedScanDetail.reports || []).map((rep: any) => (
                  <div
                    key={rep.id}
                    className="p-3 rounded-lg bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-mono text-xs text-[#0A1D3B] dark:text-white font-bold">
                        {rep.reportCode} • {rep.overallScore}/100 ({rep.deliveryStatus})
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{formatDate(rep.createdAt)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/reports/${rep.reportCode}`}
                        target="_blank"
                        className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-xs font-bold"
                      >
                        Web Report
                      </Link>
                      <a
                        href={`/api/reports/${rep.reportCode}/pdf`}
                        className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-xs font-bold"
                      >
                        PDF
                      </a>
                      <button
                        type="button"
                        disabled={resendingReportId === rep.id}
                        onClick={() => resendReportEmail(rep.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#0A1D3B] dark:bg-[#C6972C] text-white dark:text-[#050D1E] text-xs font-bold cursor-pointer"
                      >
                        Resend Email
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                  Admin Comments
                </h4>
                <form onSubmit={submitScanComment} className="flex gap-2">
                  <input
                    type="text"
                    value={scanNoteText}
                    onChange={(e) => setScanNoteText(e.target.value)}
                    placeholder="Add internal comment about this scan..."
                    className={`${inputBoxCls} flex-1`}
                  />
                  <button type="submit" className="btn-primary px-4 py-2 text-xs">
                    Comment
                  </button>
                </form>
                {(selectedScanDetail.notes || []).map((n: any) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-lg bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] text-xs"
                  >
                    <div className="flex justify-between text-slate-500 dark:text-slate-400 mb-1">
                      <span className="font-semibold text-[#9E7416] dark:text-[#E2B84B]">{n.authorEmail}</span>
                      <span>{formatDate(n.createdAt)}</span>
                    </div>
                    <p className="text-[#0A1D3B] dark:text-white">{n.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== REPORT MANAGEMENT MODAL ==================== */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] rounded-2xl shadow-2xl overflow-hidden my-8">
            <div className="p-6 border-b border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-[#9E7416] dark:text-[#E2B84B]">{selectedReport.reportCode}</p>
                <h3 className="text-xl font-extrabold text-[#0A1D3B] dark:text-white">
                  {selectedReport.businessName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="p-2 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={`/reports/${selectedReport.reportCode}`}
                  target="_blank"
                  className="btn-primary text-xs px-4 py-2"
                >
                  Open Web Report
                </Link>
                <a
                  href={`/api/reports/${selectedReport.reportCode}/pdf`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5 text-[#9E7416] dark:text-[#E2B84B]" />
                  Download PDF
                </a>
                <select
                  value={selectedReport.status}
                  onChange={(e) => updateReportStatus(selectedReport.id, e.target.value)}
                  className={`${inputBoxCls} py-2 text-xs`}
                >
                  {REPORT_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                  Resend Report to Client
                </h4>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={resendEmailOverride}
                    onChange={(e) => setResendEmailOverride(e.target.value)}
                    className={`${inputBoxCls} flex-1`}
                  />
                  <button
                    type="button"
                    disabled={resendingReportId === selectedReport.id}
                    onClick={() => resendReportEmail(selectedReport.id, resendEmailOverride)}
                    className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {resendingReportId === selectedReport.id ? 'Sending...' : 'Send Email'}
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                  Assessment Notes
                </h4>
                <form onSubmit={addReportNote} className="flex gap-2">
                  <input
                    type="text"
                    value={reportNoteText}
                    onChange={(e) => setReportNoteText(e.target.value)}
                    placeholder="Add assessment note..."
                    className={`${inputBoxCls} flex-1`}
                  />
                  <button type="submit" className="btn-primary px-4 py-2 text-xs">
                    Save
                  </button>
                </form>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {reportNotes.map((n) => (
                    <div
                      key={n.id}
                      className="p-3 rounded-lg bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] text-xs"
                    >
                      <div className="flex justify-between text-slate-500 dark:text-slate-400 mb-1">
                        <span className="text-[#9E7416] dark:text-[#E2B84B] font-semibold">{n.authorEmail}</span>
                        <span>{formatDate(n.createdAt)}</span>
                      </div>
                      <p className="text-[#0A1D3B] dark:text-white">{n.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
