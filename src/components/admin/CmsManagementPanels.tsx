import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Edit2,
  Eye,
  FolderKanban,
  Globe,
  ImagePlus,
  Layers,
  Loader2,
  MessageSquareQuote,
  Plus,
  Save,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { LOCAL_FALLBACK_IMAGES } from '../../constants';
import type {
  CmsKeyStat,
  CmsProject,
  CmsService,
  CmsSiteSettings,
  CmsTestimonial,
  CmsUseCase,
} from '../../context/CmsContext';
import { cn } from '../../lib/utils';

type ApiFetchFn = (url: string, init?: RequestInit) => Promise<any>;

interface SharedCmsProps {
  apiFetch: ApiFetchFn;
  getAuthHeaders: () => Record<string, string>;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  onCmsMutated: () => Promise<void>;
  canAdminOnly: boolean;
}

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] focus:border-[#C6972C] focus:outline-none text-[#0A1D3B] dark:text-white text-sm';

// ------------------------------------------------------------
// Confirmation Dialog before Destructive Actions
// ------------------------------------------------------------
function ConfirmDeleteDialog({
  title,
  message,
  deleting,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-extrabold text-[#0A1D3B] dark:text-white">{title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
            Confirm Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// Secure Image Uploader & Asset Picker
// ------------------------------------------------------------
function ImageUploaderField({
  label,
  value,
  onChange,
  getAuthHeaders,
  onError,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  getAuthHeaders: () => Record<string, string>;
  onError: (msg: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) {
      onError('Please upload a JPEG, PNG, WebP, or AVIF image.');
      return;
    }
    if (file.size > 4.2 * 1024 * 1024) {
      onError('Image must be under 4.2 MB.');
      return;
    }

    setUploading(true);
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          mimeType: file.type,
          dataBase64: dataUrl,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'Image upload failed');
      }
      onChange(json.url);
    } catch (err: any) {
      onError(err?.message || 'Unable to upload image');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
        {label}
      </label>
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/assets/images/... or https://..."
          className={inputCls}
        />
        <label className="px-4 py-2.5 rounded-xl bg-[#0A1D3B] dark:bg-[#C6972C] text-white dark:text-[#050D1E] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer shrink-0 whitespace-nowrap">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      {/* Studio library quick-pick */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {LOCAL_FALLBACK_IMAGES.map((imgUrl) => {
          const selected = value === imgUrl;
          return (
            <button
              key={imgUrl}
              type="button"
              onClick={() => onChange(imgUrl)}
              className={cn(
                'w-14 h-10 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-all',
                selected ? 'border-[#C6972C] scale-105' : 'border-transparent opacity-70 hover:opacity-100'
              )}
              title="Use studio image"
            >
              <img src={imgUrl} alt="" className="w-full h-full object-cover" />
            </button>
          );
        })}
      </div>

      {value && (
        <div className="aspect-[16/9] max-w-xs rounded-xl overflow-hidden border border-[#E5E0D5] dark:border-[#1E3563] bg-[#0A1D3B]">
          <img src={value} alt="Preview" className="w-full h-full object-cover" />
        </div>
      )}
    </div>
  );
}

// ============================================================
// 1. USE CASES CMS PANEL
// ============================================================
export function UseCasesCmsPanel({
  items,
  loading,
  reload,
  apiFetch,
  getAuthHeaders,
  onSuccess,
  onError,
  onCmsMutated,
  canAdminOnly,
}: SharedCmsProps & { items: CmsUseCase[]; loading: boolean; reload: () => Promise<void> }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all');
  const [editing, setEditing] = useState<Partial<CmsUseCase> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CmsUseCase | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = items.filter((item) => {
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.industry.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const openNew = () => {
    setEditing({
      title: '',
      category: 'Lead Generation',
      industry: 'Technology & Services',
      status: 'published',
      featured: false,
      summary: '',
      problem: '',
      approach: '',
      outcome: '',
      imageUrl: '/assets/images/usecase_growth_strategy_1796322445165.jpg',
      sortOrder: items.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        title: String(editing.title || '').trim(),
        category: String(editing.category || '').trim(),
        industry: String(editing.industry || '').trim(),
        status: editing.status || 'published',
        featured: Boolean(editing.featured),
        summary: String(editing.summary || '').trim(),
        problem: String(editing.problem || '').trim(),
        approach: String(editing.approach || '').trim(),
        outcome: String(editing.outcome || '').trim(),
        imageUrl: String(editing.imageUrl || '').trim(),
        sortOrder: Number(editing.sortOrder || 0),
      };

      if (editing.id) {
        await apiFetch(`/api/admin/cms/use-cases/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        onSuccess('Use case updated and synced to website.');
      } else {
        await apiFetch('/api/admin/cms/use-cases', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        onSuccess('New use case created.');
      }
      setEditing(null);
      await Promise.all([reload(), onCmsMutated()]);
    } catch (err: any) {
      onError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const quickStatusChange = async (item: CmsUseCase, nextStatus: 'published' | 'draft' | 'archived') => {
    try {
      await apiFetch(`/api/admin/cms/use-cases/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      await Promise.all([reload(), onCmsMutated()]);
      onSuccess(`"${item.title}" moved to ${nextStatus}.`);
    } catch (err: any) {
      onError(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/cms/use-cases/${deleteTarget.id}`, { method: 'DELETE' });
      onSuccess(`Deleted use case "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await Promise.all([reload(), onCmsMutated()]);
    } catch (err: any) {
      onError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search use cases by title, category, or industry..."
              className={`${inputCls} pl-10`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className={`${inputCls} w-auto`}
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <button type="button" onClick={openNew} className="btn-primary text-xs uppercase tracking-wider gap-2">
          <Plus className="w-4 h-4" />
          Add Use Case
        </button>
      </div>

      {loading ? (
        <div className="surface-card p-10 text-center text-slate-500 dark:text-slate-400">
          Loading use cases...
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card p-10 text-center text-slate-500 dark:text-slate-400">
          No matching use cases found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div key={item.id} className="surface-card overflow-hidden flex flex-col justify-between">
              <div>
                <div className="aspect-[16/9] bg-[#0A1D3B] relative overflow-hidden">
                  <img
                    src={item.imageUrl || '/assets/images/usecase_growth_strategy_1796322445165.jpg'}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span
                      className={cn(
                        'px-2.5 py-1 rounded-md text-[11px] font-bold uppercase',
                        item.status === 'published'
                          ? 'bg-emerald-600 text-white'
                          : item.status === 'draft'
                            ? 'bg-amber-500 text-black'
                            : 'bg-slate-700 text-white'
                      )}
                    >
                      {item.status}
                    </span>
                    {item.featured && (
                      <span className="px-2 py-1 rounded-md bg-[#0A1D3B]/90 border border-[#C6972C] text-[#E2B84B] text-[11px] font-bold inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-current" /> Featured
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-5 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                    {item.category} · {item.industry}
                  </p>
                  <h3 className="font-bold text-lg text-[#0A1D3B] dark:text-white leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{item.summary}</p>
                </div>
              </div>

              <div className="p-4 border-t border-[#E5E0D5] dark:border-[#1E3563] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...item })}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C] text-xs font-bold text-[#0A1D3B] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      quickStatusChange(item, item.status === 'published' ? 'archived' : 'published')
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-[#C6972C] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {item.status === 'published' ? (
                      <>
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Publish
                      </>
                    )}
                  </button>
                </div>

                {canAdminOnly && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Use Case Create/Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl rounded-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] shadow-2xl overflow-hidden my-8"
          >
            <div className="p-5 border-b border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-[#0A1D3B] dark:text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#C6972C]" />
                {editing.id ? 'Edit Use Case' : 'Create New Use Case'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-lg text-slate-500 hover:text-[#0A1D3B] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[76vh] overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={editing.title || ''}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                    Category *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.category || ''}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                    Industry *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.industry || ''}
                    onChange={(e) => setEditing({ ...editing, industry: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                      Status
                    </label>
                    <select
                      value={editing.status || 'published'}
                      onChange={(e) => setEditing({ ...editing, status: e.target.value as any })}
                      className={inputCls}
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editing.sortOrder ?? 0}
                      onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-semibold text-[#0A1D3B] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.featured)}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  className="w-4 h-4 accent-[#C6972C]"
                />
                Feature this use case on the homepage
              </label>

              <ImageUploaderField
                label="Use Case Cover Visual"
                value={editing.imageUrl || ''}
                onChange={(url) => setEditing({ ...editing, imageUrl: url })}
                getAuthHeaders={getAuthHeaders}
                onError={onError}
              />

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                  Brief Summary *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  value={editing.summary || ''}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                  Problem Solved *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  value={editing.problem || ''}
                  onChange={(e) => setEditing({ ...editing, problem: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                  Our Approach &amp; Solution *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  value={editing.approach || ''}
                  onChange={(e) => setEditing({ ...editing, approach: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                  Measurable Outcome
                </label>
                <textarea
                  rows={2}
                  value={editing.outcome || ''}
                  onChange={(e) => setEditing({ ...editing, outcome: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="p-5 border-t border-[#E5E0D5] dark:border-[#1E3563] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2.5 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary text-xs uppercase tracking-wider gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Use Case
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDeleteDialog
          title="Delete Use Case?"
          message={`Are you sure you want to permanently remove "${deleteTarget.title}"? This action cannot be undone.`}
          deleting={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}

// ============================================================
// 2. PROJECTS & PORTFOLIO CMS PANEL
// ============================================================
export function ProjectsCmsPanel({
  items,
  loading,
  reload,
  apiFetch,
  getAuthHeaders,
  onSuccess,
  onError,
  onCmsMutated,
  canAdminOnly,
}: SharedCmsProps & { items: CmsProject[]; loading: boolean; reload: () => Promise<void> }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all');
  const [editing, setEditing] = useState<(Partial<CmsProject> & { tagsRaw?: string }) | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CmsProject | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = items.filter((item) => {
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.clientName.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const openNew = () => {
    setEditing({
      title: '',
      clientName: '',
      category: 'Digital Engineering',
      tags: [],
      tagsRaw: 'TypeScript, Conversion UX, Analytics',
      status: 'published',
      featured: true,
      summary: '',
      problem: '',
      approach: '',
      outcome: '',
      metricsBadge: '',
      imageUrl: '/assets/images/project_digital_platform_1796322445939.jpg',
      projectUrl: '',
      sortOrder: items.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const tags = (editing.tagsRaw || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: String(editing.title || '').trim(),
        clientName: String(editing.clientName || '').trim(),
        category: String(editing.category || '').trim(),
        tags,
        status: editing.status || 'published',
        featured: Boolean(editing.featured),
        summary: String(editing.summary || '').trim(),
        problem: String(editing.problem || '').trim(),
        approach: String(editing.approach || '').trim(),
        outcome: String(editing.outcome || '').trim(),
        metricsBadge: String(editing.metricsBadge || '').trim(),
        imageUrl: String(editing.imageUrl || '').trim(),
        projectUrl: String(editing.projectUrl || '').trim(),
        sortOrder: Number(editing.sortOrder || 0),
      };

      if (editing.id) {
        await apiFetch(`/api/admin/cms/projects/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        onSuccess('Project updated and synced to website.');
      } else {
        await apiFetch('/api/admin/cms/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        onSuccess('New project published to portfolio.');
      }
      setEditing(null);
      await Promise.all([reload(), onCmsMutated()]);
    } catch (err: any) {
      onError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleFeatured = async (proj: CmsProject) => {
    try {
      await apiFetch(`/api/admin/cms/projects/${proj.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: !proj.featured }),
      });
      await Promise.all([reload(), onCmsMutated()]);
      onSuccess(
        !proj.featured
          ? `"${proj.title}" featured on homepage.`
          : `"${proj.title}" removed from homepage spotlight.`
      );
    } catch (err: any) {
      onError(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/cms/projects/${deleteTarget.id}`, { method: 'DELETE' });
      onSuccess(`Deleted project "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await Promise.all([reload(), onCmsMutated()]);
    } catch (err: any) {
      onError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects by title, client, or category..."
              className={`${inputCls} pl-10`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className={`${inputCls} w-auto`}
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <button type="button" onClick={openNew} className="btn-primary text-xs uppercase tracking-wider gap-2">
          <Plus className="w-4 h-4" />
          Add Project
        </button>
      </div>

      {loading ? (
        <div className="surface-card p-10 text-center text-slate-500 dark:text-slate-400">
          Loading portfolio projects...
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card p-10 text-center text-slate-500 dark:text-slate-400">
          No matching portfolio projects found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((proj) => (
            <div key={proj.id} className="surface-card overflow-hidden flex flex-col justify-between">
              <div>
                <div className="aspect-[16/9] bg-[#0A1D3B] relative overflow-hidden">
                  <img
                    src={proj.imageUrl || '/assets/images/project_digital_platform_1796322445939.jpg'}
                    alt={proj.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span
                      className={cn(
                        'px-2.5 py-1 rounded-md text-[11px] font-bold uppercase',
                        proj.status === 'published'
                          ? 'bg-emerald-600 text-white'
                          : proj.status === 'draft'
                            ? 'bg-amber-500 text-black'
                            : 'bg-slate-700 text-white'
                      )}
                    >
                      {proj.status}
                    </span>
                    {proj.metricsBadge && (
                      <span className="px-2.5 py-1 rounded-md bg-[#0A1D3B]/90 text-[#E2B84B] text-[11px] font-bold">
                        {proj.metricsBadge}
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-5 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9E7416] dark:text-[#E2B84B]">
                    {proj.category}
                    {proj.clientName ? ` · ${proj.clientName}` : ''}
                  </p>
                  <h3 className="font-bold text-lg text-[#0A1D3B] dark:text-white leading-snug">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{proj.summary}</p>
                  {Array.isArray(proj.tags) && proj.tags.length > 0 && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {proj.tags.join(' · ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 border-t border-[#E5E0D5] dark:border-[#1E3563] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...proj, tagsRaw: (proj.tags || []).join(', ') })}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] hover:border-[#C6972C] text-xs font-bold text-[#0A1D3B] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFeatured(proj)}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer',
                      proj.featured
                        ? 'bg-[#0A1D3B] dark:bg-[#C6972C] border-[#C6972C] text-[#E2B84B] dark:text-[#050D1E]'
                        : 'bg-[#FAF7F2] dark:bg-[#0A1733] border-[#E5E0D5] dark:border-[#1E3563] text-slate-600 dark:text-slate-300'
                    )}
                  >
                    <Star className={cn('w-3.5 h-3.5', proj.featured && 'fill-current')} />
                    {proj.featured ? 'Featured' : 'Feature'}
                  </button>
                </div>

                {canAdminOnly && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(proj)}
                    className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    aria-label={`Delete ${proj.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl rounded-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] shadow-2xl overflow-hidden my-8"
          >
            <div className="p-5 border-b border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-[#0A1D3B] dark:text-white flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-[#C6972C]" />
                {editing.id ? 'Edit Project' : 'Add Portfolio Project'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-lg text-slate-500 hover:text-[#0A1D3B] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[76vh] overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={editing.title || ''}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                    Client / Sector Name
                  </label>
                  <input
                    type="text"
                    value={editing.clientName || ''}
                    onChange={(e) => setEditing({ ...editing, clientName: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                    Category *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.category || ''}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                    Outcome Highlight Badge
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 9-Pillar Live Diagnostic"
                    value={editing.metricsBadge || ''}
                    onChange={(e) => setEditing({ ...editing, metricsBadge: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={editing.tagsRaw || ''}
                    onChange={(e) => setEditing({ ...editing, tagsRaw: e.target.value })}
                    placeholder="TypeScript, Paid Media, Funnel UX"
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                      Status
                    </label>
                    <select
                      value={editing.status || 'published'}
                      onChange={(e) => setEditing({ ...editing, status: e.target.value as any })}
                      className={inputCls}
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editing.sortOrder ?? 0}
                      onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 text-sm font-semibold text-[#0A1D3B] dark:text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featured)}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    className="w-4 h-4 accent-[#C6972C]"
                  />
                  Feature on Homepage
                </label>
                <div className="flex-1 min-w-[200px]">
                  <input
                    type="url"
                    value={editing.projectUrl || ''}
                    onChange={(e) => setEditing({ ...editing, projectUrl: e.target.value })}
                    placeholder="Optional live project URL (https://...)"
                    className={inputCls}
                  />
                </div>
              </div>

              <ImageUploaderField
                label="Project Image"
                value={editing.imageUrl || ''}
                onChange={(url) => setEditing({ ...editing, imageUrl: url })}
                getAuthHeaders={getAuthHeaders}
                onError={onError}
              />

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                  Summary *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  value={editing.summary || ''}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                  Problem Solved *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  value={editing.problem || ''}
                  onChange={(e) => setEditing({ ...editing, problem: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                  Approach &amp; Solution *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  value={editing.approach || ''}
                  onChange={(e) => setEditing({ ...editing, approach: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                  Measurable Outcome
                </label>
                <textarea
                  rows={2}
                  value={editing.outcome || ''}
                  onChange={(e) => setEditing({ ...editing, outcome: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="p-5 border-t border-[#E5E0D5] dark:border-[#1E3563] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2.5 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary text-xs uppercase tracking-wider gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Project
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDeleteDialog
          title="Delete Project?"
          message={`Are you sure you want to remove "${deleteTarget.title}" from your portfolio? This cannot be undone.`}
          deleting={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}

// ============================================================
// 3. SITE CONTENT, SERVICES & TESTIMONIALS CMS PANEL
// ============================================================
export function SiteContentCmsPanel({
  settings,
  services,
  testimonials,
  reload,
  apiFetch,
  getAuthHeaders,
  onSuccess,
  onError,
  onCmsMutated,
  canAdminOnly,
}: SharedCmsProps & {
  settings: CmsSiteSettings | null;
  services: CmsService[];
  testimonials: CmsTestimonial[];
  reload: () => Promise<void>;
}) {
  const [subTab, setSubTab] = useState<'general' | 'services' | 'testimonials'>('general');

  // General Settings Form State
  const [siteForm, setSiteForm] = useState<CmsSiteSettings | null>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Service Form State
  const [editingService, setEditingService] = useState<(Partial<CmsService> & { deliverablesRaw?: string }) | null>(
    null
  );
  const [savingService, setSavingService] = useState(false);
  const [deleteServiceTarget, setDeleteServiceTarget] = useState<CmsService | null>(null);
  const [deletingService, setDeletingService] = useState(false);

  // Testimonial Form State
  const [editingTestimonial, setEditingTestimonial] = useState<Partial<CmsTestimonial> | null>(null);
  const [savingTestimonial, setSavingTestimonial] = useState(false);
  const [deleteTestimonialTarget, setDeleteTestimonialTarget] = useState<CmsTestimonial | null>(null);
  const [deletingTestimonial, setDeletingTestimonial] = useState(false);

  useEffect(() => {
    if (settings) setSiteForm(settings);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteForm) return;
    setSavingSettings(true);
    try {
      await apiFetch('/api/admin/cms/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandTagline: siteForm.brandTagline,
          heroEyebrow: siteForm.heroEyebrow,
          heroTitle: siteForm.heroTitle,
          heroSubtitle: siteForm.heroSubtitle,
          whatWeDoTitle: siteForm.whatWeDoTitle,
          whatWeDoDescription: siteForm.whatWeDoDescription,
          ctaTitle: siteForm.ctaTitle,
          ctaSubtitle: siteForm.ctaSubtitle,
          contactEmail: siteForm.contactEmail,
          contactPhone: siteForm.contactPhone,
          whatsappNumber: siteForm.whatsappNumber,
          officeAddress: siteForm.officeAddress,
          socialLinks: siteForm.socialLinks || {},
          keyStats: siteForm.keyStats || [],
        }),
      });
      await Promise.all([reload(), onCmsMutated()]);
      onSuccess('Website copy, social links, and contact settings updated live.');
    } catch (err: any) {
      onError(err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    setSavingService(true);
    try {
      const deliverables = (editingService.deliverablesRaw || '')
        .split(',')
        .map((d) => d.trim())
        .filter(Boolean);

      const payload = {
        title: String(editingService.title || '').trim(),
        description: String(editingService.description || '').trim(),
        icon: String(editingService.icon || 'Zap').trim(),
        deliverables,
        featured: Boolean(editingService.featured),
        isPublished: editingService.isPublished !== false,
        sortOrder: Number(editingService.sortOrder || 0),
      };

      if (editingService.id) {
        await apiFetch(`/api/admin/cms/services/${editingService.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        onSuccess('Service updated.');
      } else {
        await apiFetch('/api/admin/cms/services', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        onSuccess('Service created.');
      }
      setEditingService(null);
      await Promise.all([reload(), onCmsMutated()]);
    } catch (err: any) {
      onError(err.message);
    } finally {
      setSavingService(false);
    }
  };

  const confirmDeleteService = async () => {
    if (!deleteServiceTarget) return;
    setDeletingService(true);
    try {
      await apiFetch(`/api/admin/cms/services/${deleteServiceTarget.id}`, { method: 'DELETE' });
      onSuccess(`Deleted service "${deleteServiceTarget.title}".`);
      setDeleteServiceTarget(null);
      await Promise.all([reload(), onCmsMutated()]);
    } catch (err: any) {
      onError(err.message);
    } finally {
      setDeletingService(false);
    }
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial) return;
    setSavingTestimonial(true);
    try {
      const payload = {
        authorName: String(editingTestimonial.authorName || '').trim(),
        authorRole: String(editingTestimonial.authorRole || '').trim(),
        companyName: String(editingTestimonial.companyName || '').trim(),
        quote: String(editingTestimonial.quote || '').trim(),
        outcome: String(editingTestimonial.outcome || '').trim(),
        avatarUrl: String(editingTestimonial.avatarUrl || '').trim(),
        isPublished: editingTestimonial.isPublished !== false,
        sortOrder: Number(editingTestimonial.sortOrder || 0),
      };
      if (editingTestimonial.id) {
        await apiFetch(`/api/admin/cms/testimonials/${editingTestimonial.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        onSuccess('Testimonial updated.');
      } else {
        await apiFetch('/api/admin/cms/testimonials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        onSuccess('Testimonial added.');
      }
      setEditingTestimonial(null);
      await Promise.all([reload(), onCmsMutated()]);
    } catch (err: any) {
      onError(err.message);
    } finally {
      setSavingTestimonial(false);
    }
  };

  const confirmDeleteTestimonial = async () => {
    if (!deleteTestimonialTarget) return;
    setDeletingTestimonial(true);
    try {
      await apiFetch(`/api/admin/cms/testimonials/${deleteTestimonialTarget.id}`, { method: 'DELETE' });
      onSuccess('Testimonial removed.');
      setDeleteTestimonialTarget(null);
      await Promise.all([reload(), onCmsMutated()]);
    } catch (err: any) {
      onError(err.message);
    } finally {
      setDeletingTestimonial(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'general', label: 'Headings, Contact & Socials', icon: Globe },
          { key: 'services', label: `Services (${services.length})`, icon: Sparkles },
          { key: 'testimonials', label: `Testimonials (${testimonials.length})`, icon: MessageSquareQuote },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key as any)}
              className={cn(
                'px-4 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors',
                active
                  ? 'bg-[#0A1D3B] dark:bg-[#C6972C] border-[#C6972C] text-white dark:text-[#050D1E]'
                  : 'bg-white dark:bg-[#0F2144] border-[#E5E0D5] dark:border-[#1E3563] text-slate-700 dark:text-slate-200 hover:border-[#C6972C]'
              )}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* GENERAL SETTINGS */}
      {subTab === 'general' && siteForm && (
        <form onSubmit={handleSaveSettings} className="surface-card p-6 md:p-8 space-y-6">
          {!canAdminOnly && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs">
              Note: General Site Settings require primary Administrator (`admin`) privileges to save.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                Hero Eyebrow
              </label>
              <input
                type="text"
                value={siteForm.heroEyebrow}
                onChange={(e) => setSiteForm({ ...siteForm, heroEyebrow: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                Brand Tagline (Footer)
              </label>
              <input
                type="text"
                value={siteForm.brandTagline}
                onChange={(e) => setSiteForm({ ...siteForm, brandTagline: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
              Hero Headline *
            </label>
            <input
              type="text"
              required
              value={siteForm.heroTitle}
              onChange={(e) => setSiteForm({ ...siteForm, heroTitle: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
              Hero Subtitle *
            </label>
            <textarea
              rows={2}
              required
              value={siteForm.heroSubtitle}
              onChange={(e) => setSiteForm({ ...siteForm, heroSubtitle: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#E5E0D5] dark:border-[#1E3563]">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                What We Do Heading *
              </label>
              <input
                type="text"
                required
                value={siteForm.whatWeDoTitle}
                onChange={(e) => setSiteForm({ ...siteForm, whatWeDoTitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                Bottom CTA Heading *
              </label>
              <input
                type="text"
                required
                value={siteForm.ctaTitle}
                onChange={(e) => setSiteForm({ ...siteForm, ctaTitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                What We Do Description *
              </label>
              <textarea
                rows={3}
                required
                value={siteForm.whatWeDoDescription}
                onChange={(e) => setSiteForm({ ...siteForm, whatWeDoDescription: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block mb-1">
                Bottom CTA Description *
              </label>
              <textarea
                rows={3}
                required
                value={siteForm.ctaSubtitle}
                onChange={(e) => setSiteForm({ ...siteForm, ctaSubtitle: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          {/* Contact & Social Media Links */}
          <div className="pt-4 border-t border-[#E5E0D5] dark:border-[#1E3563] space-y-4">
            <h3 className="font-bold text-[#0A1D3B] dark:text-white">
              Contact Channels &amp; Floating Social Links
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Contact Email *
                </label>
                <input
                  type="email"
                  required
                  value={siteForm.contactEmail}
                  onChange={(e) => setSiteForm({ ...siteForm, contactEmail: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={siteForm.contactPhone}
                  onChange={(e) => setSiteForm({ ...siteForm, contactPhone: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  WhatsApp Digits *
                </label>
                <input
                  type="text"
                  required
                  value={siteForm.whatsappNumber}
                  onChange={(e) => setSiteForm({ ...siteForm, whatsappNumber: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Office Address
                </label>
                <input
                  type="text"
                  value={siteForm.officeAddress}
                  onChange={(e) => setSiteForm({ ...siteForm, officeAddress: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              {(['linkedin', 'instagram', 'facebook', 'x', 'youtube'] as const).map((plat) => (
                <div key={plat}>
                  <label className="text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 block mb-1">
                    {plat} URL
                  </label>
                  <input
                    type="text"
                    value={siteForm.socialLinks?.[plat] || ''}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        socialLinks: { ...(siteForm.socialLinks || {}), [plat]: e.target.value },
                      })
                    }
                    placeholder={`https://${plat}.com/...`}
                    className={inputCls}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Key Statistics */}
          <div className="pt-4 border-t border-[#E5E0D5] dark:border-[#1E3563] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#0A1D3B] dark:text-white">Homepage Key Statistics</h3>
              <button
                type="button"
                onClick={() =>
                  setSiteForm({
                    ...siteForm,
                    keyStats: [...(siteForm.keyStats || []), { label: 'Metric', value: '100%', note: '' }],
                  })
                }
                className="text-xs font-bold text-[#9E7416] dark:text-[#E2B84B] cursor-pointer"
              >
                + Add Stat
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(siteForm.keyStats || []).map((st: CmsKeyStat, i: number) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] grid grid-cols-1 sm:grid-cols-3 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={st.value}
                    onChange={(e) => {
                      const next = [...siteForm.keyStats];
                      next[i] = { ...next[i], value: e.target.value };
                      setSiteForm({ ...siteForm, keyStats: next });
                    }}
                    placeholder="Value (e.g. 9 Pillars)"
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={st.label}
                    onChange={(e) => {
                      const next = [...siteForm.keyStats];
                      next[i] = { ...next[i], label: e.target.value };
                      setSiteForm({ ...siteForm, keyStats: next });
                    }}
                    placeholder="Label"
                    className={inputCls}
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={st.note || ''}
                      onChange={(e) => {
                        const next = [...siteForm.keyStats];
                        next[i] = { ...next[i], note: e.target.value };
                        setSiteForm({ ...siteForm, keyStats: next });
                      }}
                      placeholder="Short note"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = siteForm.keyStats.filter((_, idx) => idx !== i);
                        setSiteForm({ ...siteForm, keyStats: next });
                      }}
                      className="p-2 text-red-500 cursor-pointer"
                      aria-label="Remove stat"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingSettings || !canAdminOnly}
              className="btn-primary text-xs uppercase tracking-wider gap-2 disabled:opacity-50"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Publish Website Settings
            </button>
          </div>
        </form>
      )}

      {/* SERVICES CRUD */}
      {subTab === 'services' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setEditingService({
                  title: '',
                  description: '',
                  icon: 'Layout',
                  deliverablesRaw: '',
                  featured: false,
                  isPublished: true,
                  sortOrder: services.length + 1,
                })
              }
              className="btn-primary text-xs uppercase tracking-wider gap-2"
            >
              <Plus className="w-4 h-4" /> Add Service
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((svc) => (
              <div key={svc.id} className="surface-card p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#9E7416] dark:text-[#E2B84B]">{svc.icon}</span>
                    <span className={svc.isPublished ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                      {svc.isPublished ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg text-[#0A1D3B] dark:text-white">{svc.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{svc.description}</p>
                </div>

                <div className="pt-3 border-t border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingService({ ...svc, deliverablesRaw: (svc.deliverables || []).join(', ') })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-xs font-bold text-[#0A1D3B] dark:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  {canAdminOnly && (
                    <button
                      type="button"
                      onClick={() => setDeleteServiceTarget(svc)}
                      className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {editingService && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <form
                onSubmit={handleSaveService}
                className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] p-6 space-y-4 shadow-2xl"
              >
                <h3 className="text-lg font-extrabold text-[#0A1D3B] dark:text-white">
                  {editingService.id ? 'Edit Service' : 'Add Service'}
                </h3>
                <input
                  type="text"
                  required
                  value={editingService.title || ''}
                  onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                  placeholder="Service Title"
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  required
                  value={editingService.description || ''}
                  onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                  placeholder="Service Description"
                  className={inputCls}
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={editingService.icon || 'Layout'}
                    onChange={(e) => setEditingService({ ...editingService, icon: e.target.value })}
                    className={inputCls}
                  >
                    {['Layout', 'ScanLine', 'Target', 'Search', 'Palette', 'TrendingUp', 'Megaphone', 'Users', 'Zap'].map(
                      (ic) => (
                        <option key={ic} value={ic}>
                          Icon: {ic}
                        </option>
                      )
                    )}
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={editingService.sortOrder ?? 0}
                    onChange={(e) => setEditingService({ ...editingService, sortOrder: Number(e.target.value) })}
                    placeholder="Sort order"
                    className={inputCls}
                  />
                </div>
                <input
                  type="text"
                  value={editingService.deliverablesRaw || ''}
                  onChange={(e) => setEditingService({ ...editingService, deliverablesRaw: e.target.value })}
                  placeholder="Deliverables (comma separated)"
                  className={inputCls}
                />
                <div className="flex items-center gap-6 text-sm text-[#0A1D3B] dark:text-white">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingService.isPublished !== false}
                      onChange={(e) => setEditingService({ ...editingService, isPublished: e.target.checked })}
                      className="accent-[#C6972C]"
                    />
                    Published
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingService.featured)}
                      onChange={(e) => setEditingService({ ...editingService, featured: e.target.checked })}
                      className="accent-[#C6972C]"
                    />
                    Featured
                  </label>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingService(null)}
                    className="px-4 py-2 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={savingService} className="btn-primary text-xs">
                    {savingService ? 'Saving...' : 'Save Service'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {deleteServiceTarget && (
            <ConfirmDeleteDialog
              title="Delete Service?"
              message={`Remove "${deleteServiceTarget.title}" permanently?`}
              deleting={deletingService}
              onCancel={() => setDeleteServiceTarget(null)}
              onConfirm={confirmDeleteService}
            />
          )}
        </div>
      )}

      {/* TESTIMONIALS CRUD */}
      {subTab === 'testimonials' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setEditingTestimonial({
                  authorName: '',
                  authorRole: '',
                  companyName: '',
                  quote: '',
                  outcome: '',
                  avatarUrl: '',
                  isPublished: true,
                  sortOrder: testimonials.length + 1,
                })
              }
              className="btn-primary text-xs uppercase tracking-wider gap-2"
            >
              <Plus className="w-4 h-4" /> Add Testimonial
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {testimonials.map((t) => (
              <div key={t.id} className="surface-card p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#9E7416] dark:text-[#E2B84B]">{t.outcome}</span>
                    <span className={t.isPublished ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                      {t.isPublished ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-sm text-[#0A1D3B] dark:text-slate-100">"{t.quote}"</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold">
                    {t.authorName} · {t.authorRole} ({t.companyName})
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E5E0D5] dark:border-[#1E3563] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setEditingTestimonial({ ...t })}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#0A1733] border border-[#E5E0D5] dark:border-[#1E3563] text-xs font-bold text-[#0A1D3B] dark:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  {canAdminOnly && (
                    <button
                      type="button"
                      onClick={() => setDeleteTestimonialTarget(t)}
                      className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {editingTestimonial && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
              <form
                onSubmit={handleSaveTestimonial}
                className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0F2144] border border-[#E5E0D5] dark:border-[#1E3563] p-6 space-y-4 shadow-2xl my-8"
              >
                <h3 className="text-lg font-extrabold text-[#0A1D3B] dark:text-white">
                  {editingTestimonial.id ? 'Edit Testimonial' : 'Add Testimonial'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={editingTestimonial.authorName || ''}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, authorName: e.target.value })}
                    placeholder="Client / Author Name"
                    className={inputCls}
                  />
                  <input
                    type="text"
                    required
                    value={editingTestimonial.authorRole || ''}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, authorRole: e.target.value })}
                    placeholder="Role / Title"
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={editingTestimonial.companyName || ''}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, companyName: e.target.value })}
                    placeholder="Company Name"
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={editingTestimonial.outcome || ''}
                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, outcome: e.target.value })}
                    placeholder="Outcome Highlight"
                    className={inputCls}
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  value={editingTestimonial.quote || ''}
                  onChange={(e) => setEditingTestimonial({ ...editingTestimonial, quote: e.target.value })}
                  placeholder="Quote text..."
                  className={inputCls}
                />
                <ImageUploaderField
                  label="Optional Avatar Photo"
                  value={editingTestimonial.avatarUrl || ''}
                  onChange={(url) => setEditingTestimonial({ ...editingTestimonial, avatarUrl: url })}
                  getAuthHeaders={getAuthHeaders}
                  onError={onError}
                />
                <label className="flex items-center gap-2 text-sm text-[#0A1D3B] dark:text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTestimonial.isPublished !== false}
                    onChange={(e) =>
                      setEditingTestimonial({ ...editingTestimonial, isPublished: e.target.checked })
                    }
                    className="accent-[#C6972C]"
                  />
                  Published on public site
                </label>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingTestimonial(null)}
                    className="px-4 py-2 rounded-xl border border-[#E5E0D5] dark:border-[#1E3563] text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={savingTestimonial} className="btn-primary text-xs">
                    {savingTestimonial ? 'Saving...' : 'Save Testimonial'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {deleteTestimonialTarget && (
            <ConfirmDeleteDialog
              title="Delete Testimonial?"
              message={`Remove review from "${deleteTestimonialTarget.authorName}" permanently?`}
              deleting={deletingTestimonial}
              onCancel={() => setDeleteTestimonialTarget(null)}
              onConfirm={confirmDeleteTestimonial}
            />
          )}
        </div>
      )}
    </div>
  );
}
