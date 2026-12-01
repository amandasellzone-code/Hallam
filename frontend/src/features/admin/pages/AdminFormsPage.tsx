import { usePendingCount } from '../usePendingCount';
import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, Download, Headphones, Plus, RefreshCw, Save, Search, Settings, Trash2, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { AdminCareersPanel, ResumeDownload } from '@/features/careers/AdminCareersPanel';
import { AdminSiteContent } from '@/features/careers/AdminSiteContent';

const STATUS_OPTIONS = ['new', 'pending_payment', 'paid', 'reviewed', 'approved', 'rejected'];

export function AdminFormsPage() {
  const pendingCount = usePendingCount('forms');
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [formType, setFormType] = useState('all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<any | null>(null);
  const [tab, setTab] = useState<'submissions' | 'careers' | 'site-content' | 'agents' | 'receptionists' | 'training-groups' | 'settings'>('submissions');
  const [payslipConfig, setPayslipConfig] = useState<any>({ settings: {}, guideAgents: [], receptionists: [] });
  const [candidateConfig, setCandidateConfig] = useState<any>({ trainingGroups: [] });

  const loadSubmissions = async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await api.getFormSubmissions({ formType, status });
      setSubmissions(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load form submissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSubmissions();
    void loadPayslipConfig();
    void loadCandidateConfig();
  }, [formType, status]);

  const loadPayslipConfig = async () => {
    try {
      const config = await api.getPayslipAdminConfig();
      setPayslipConfig(config || { settings: {}, guideAgents: [], receptionists: [] });
    } catch {
      setPayslipConfig({ settings: {}, guideAgents: [], receptionists: [] });
    }
  };

  const loadCandidateConfig = async () => {
    try {
      const config = await api.getCandidateAdminConfig();
      setCandidateConfig(config || { trainingGroups: [] });
    } catch {
      setCandidateConfig({ trainingGroups: [] });
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return submissions;
    return submissions.filter((item) => [
      item.fullName,
      item.email,
      item.phone,
      item.country,
      item.formType,
      item.status,
      item.payload?.jobTitle,
    ].join(' ').toLowerCase().includes(q));
  }, [search, submissions]);

  const updateStatus = async (item: any, nextStatus: string) => {
    const updated = await api.updateFormSubmission(item.id, {
      status: nextStatus,
      adminNotes: item.adminNotes || '',
      trainingGroupId: item.payload?.trainingGroupId || '',
    });
    window.dispatchEvent(new Event('marketflow:admin-transactions-refresh'));
    setSubmissions((prev) => prev.map((row) => row.id === item.id ? updated : row));
    setSelected((prev: any) => prev?.id === item.id ? updated : prev);
  };

  const exportCsv = () => {
    const headers = ['Date', 'Form', 'Status', 'Name', 'Email', 'Phone', 'Country', 'Payload', 'Admin Notes'];
    const lines = filtered.map((item) => [
      item.createdAt,
      item.formType,
      item.status,
      item.fullName,
      item.email,
      item.phone,
      item.country,
      JSON.stringify(item.payload || {}),
      item.adminNotes || '',
    ].map(csvCell).join(','));
    const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `marketflow-form-submissions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9130ff]">Forms</p>
          <h1 className="mt-1 text-2xl font-black">Form submissions <span className="ml-2 rounded-full bg-[#ffd700]/15 px-3 py-1 text-sm text-[#ffd700]/90">{pendingCount ?? "—"} awaiting review</span></h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Review Payslip Partners and Candidate Rater submissions from Hallam Station forms.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => void loadSubmissions()} className="admin-btn bg-white/5 text-white hover:bg-white/10">
            <RefreshCw size={14} /> Refresh
          </button>
          <button onClick={exportCsv} className="admin-btn bg-[#9130ff]/15 text-[#9130ff]/90 hover:bg-[#9130ff]/25">
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-white/[0.06] bg-[#221d21] p-2">
        {[
          ['submissions', 'Submissions', ClipboardList],
          ['careers', 'Careers & offers', ClipboardList],
          ['site-content', 'Site public', ClipboardList],
          ['agents', 'Guide agents', Users],
          ['receptionists', 'Receptionists', Headphones],
          ['training-groups', 'Training groups', Users],
          ['settings', 'Settings', Settings],
        ].map(([id, label, Icon]) => (
          <button
            key={String(id)}
            onClick={() => setTab(id as any)}
            className={`admin-btn ${tab === id ? 'bg-[#9130ff]/20 text-[#9130ff]/80' : 'bg-white/5 text-[var(--text-secondary)] hover:bg-white/10'}`}
          >
            <Icon size={14} /> {String(label)}
          </button>
        ))}
      </div>

      {tab === 'careers' && <AdminCareersPanel />}
      {tab === 'site-content' && <AdminSiteContent />}

      {tab === 'agents' && (
        <ResourceManager
          title="Guide agents"
          resourceType="guide-agent"
          items={payslipConfig.guideAgents || []}
          onRefresh={loadPayslipConfig}
        />
      )}

      {tab === 'receptionists' && (
        <ResourceManager
          title="Receptionists"
          resourceType="receptionist"
          items={payslipConfig.receptionists || []}
          onRefresh={loadPayslipConfig}
        />
      )}

      {tab === 'settings' && (
        <PayslipSettingsPanel
          settings={payslipConfig.settings || {}}
          onSaved={loadPayslipConfig}
        />
      )}

      {tab === 'training-groups' && (
        <TrainingGroupManager
          items={candidateConfig.trainingGroups || []}
          onRefresh={loadCandidateConfig}
        />
      )}

      {tab === 'submissions' && (
        <>

      <div className="grid gap-3 rounded-xl border border-white/[0.06] bg-[#221d21] p-4 md:grid-cols-[1fr_180px_160px]">
        <label className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, country..." className="w-full rounded-lg border border-white/[0.06] bg-[#1c181b] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#9130ff]/60" />
        </label>
        <select value={formType} onChange={(e) => setFormType(e.target.value)} className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none">
          <option value="all">All forms</option>
          <option value="candidate-rater">Recruitment / Candidate Rater</option>
          <option value="payslip-cars">Payslip Partners</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none">
          <option value="all">All status</option>
          {STATUS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>

      {error && <div className="rounded-xl border border-[#ff4c56]/20 bg-[#ff4c56]/10 p-3 text-sm text-[#ff4c56]/90">{error}</div>}

      <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-[#221d21]">
        <div className="grid grid-cols-[1.1fr_1fr_120px_130px] gap-3 border-b border-white/[0.06] px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          <span>Submission</span>
          <span>Contact</span>
          <span>Status</span>
          <span>Date</span>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">Loading submissions...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center">
            <ClipboardList className="mx-auto mb-3 text-[var(--text-muted)]" />
            <p className="text-sm font-bold">No submissions yet</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">New form submissions will appear here.</p>
          </div>
        ) : filtered.map((item) => (
          <button key={item.id} onClick={() => setSelected(item)} className="grid w-full grid-cols-[1.1fr_1fr_120px_130px] gap-3 border-b border-white/[0.04] px-4 py-3 text-left text-sm hover:bg-white/[0.03]">
            <span>
              <span className="block font-bold">{item.payload?.jobTitle || labelForm(item.formType)}</span>
              <span className="text-xs text-[var(--text-muted)]">{item.fullName || 'No name'}</span>
            </span>
            <span>
              <span className="block">{item.email || 'No email'}</span>
              <span className="text-xs text-[var(--text-muted)]">{item.phone || item.country || '-'}</span>
            </span>
            <span><StatusPill status={item.status} /></span>
            <span className="text-xs text-[var(--text-muted)]">{formatDate(item.createdAt)}</span>
          </button>
        ))}
      </div>
        </>
      )}

      {selected && (
        <SubmissionModal
          item={selected}
          onClose={() => setSelected(null)}
          onStatus={updateStatus}
          onNotes={async (notes) => {
            const updated = await api.updateFormSubmission(selected.id, { adminNotes: notes });
            window.dispatchEvent(new Event('marketflow:admin-transactions-refresh'));
            setSubmissions((prev) => prev.map((row) => row.id === selected.id ? updated : row));
            setSelected(updated);
          }}
          trainingGroups={candidateConfig.trainingGroups || []}
          onGroup={async (trainingGroupId) => {
            const updated = await api.updateFormSubmission(selected.id, { trainingGroupId });
            window.dispatchEvent(new Event('marketflow:admin-transactions-refresh'));
            setSubmissions((prev) => prev.map((row) => row.id === selected.id ? updated : row));
            setSelected(updated);
          }}
        />
      )}
    </div>
  );
}

function TrainingGroupManager({ items, onRefresh }: { items: any[]; onRefresh: () => Promise<void> }) {
  const [form, setForm] = useState({ name: '', telegramUrl: '', description: '', active: true });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name.trim() || !form.telegramUrl.trim()) return;
    setSaving(true);
    try {
      await api.createCandidateTrainingGroup(form);
      setForm({ name: '', telegramUrl: '', description: '', active: true });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item: any) => {
    await api.updateCandidateTrainingGroup(item.id, {
      name: item.name,
      telegramUrl: item.metadata?.telegramUrl || '',
      description: item.metadata?.description || '',
      active: !item.active,
    });
    await onRefresh();
  };

  const remove = async (item: any) => {
    if (!confirm(`Delete ${item.name}?`)) return;
    await api.deleteCandidateTrainingGroup(item.id);
    await onRefresh();
  };

  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#221d21] p-4">
      <h2 className="text-lg font-black">Candidate training groups</h2>
      <p className="mb-4 mt-1 text-sm text-[var(--text-muted)]">Approved candidates see the assigned group name and Telegram link when checking their application code.</p>
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_1fr_1fr_120px]">
        <input value={form.name} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} placeholder="Group name" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        <input value={form.telegramUrl} onChange={(e) => setForm(prev => ({ ...prev, telegramUrl: e.target.value }))} placeholder="Telegram link" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        <input value={form.description} onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))} placeholder="Description optional" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        <button disabled={saving} onClick={save} className="admin-btn bg-[#9130ff]/15 text-[#9130ff]/90 hover:bg-[#9130ff]/25"><Plus size={14} /> Add</button>
      </div>
      <div className="divide-y divide-white/[0.05] overflow-hidden rounded-xl border border-white/[0.06]">
        {items.length === 0 ? <p className="p-5 text-sm text-[var(--text-muted)]">No training groups yet.</p> : items.map((item) => (
          <div key={item.id} className="grid gap-3 p-3 text-sm md:grid-cols-[1fr_1.5fr_120px_160px] md:items-center">
            <div className="font-bold">{item.name}</div>
            <div className="truncate text-[var(--text-muted)]">{item.metadata?.telegramUrl || '-'}</div>
            <div className="text-[var(--text-muted)]">{item.active ? 'Active' : 'Inactive'}</div>
            <div className="flex gap-2">
              <button onClick={() => void toggle(item)} className={`admin-btn ${item.active ? 'bg-[#00f5be]/10 text-[#00f5be]' : 'bg-white/5 text-[var(--text-muted)]'}`}>{item.active ? 'Active' : 'Inactive'}</button>
              <button onClick={() => void remove(item)} className="admin-btn bg-[#ff4c56]/10 text-[#ff4c56]"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResourceManager({ title, resourceType, items, onRefresh }: { title: string; resourceType: 'guide-agent' | 'receptionist'; items: any[]; onRefresh: () => Promise<void> }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', active: true });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await api.createPayslipResource(resourceType, form);
      setForm({ name: '', email: '', phone: '', active: true });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item: any) => {
    await api.updatePayslipResource(resourceType, item.id, { ...item, active: !item.active });
    await onRefresh();
  };

  const remove = async (item: any) => {
    if (!confirm(`Delete ${item.name}?`)) return;
    await api.deletePayslipResource(resourceType, item.id);
    await onRefresh();
  };

  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#221d21] p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black">{title}</h2>
          <p className="text-sm text-[var(--text-muted)]">These names feed the Payslip Partners public form.</p>
        </div>
      </div>
      <div className="mb-4 grid gap-3 md:grid-cols-[1fr_1fr_1fr_120px]">
        <input value={form.name} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} placeholder="Name" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        <input value={form.email} onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))} placeholder="Email optional" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        <input value={form.phone} onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))} placeholder="Phone optional" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        <button disabled={saving} onClick={save} className="admin-btn bg-[#9130ff]/15 text-[#9130ff]/90 hover:bg-[#9130ff]/25"><Plus size={14} /> Add</button>
      </div>
      <div className="divide-y divide-white/[0.05] overflow-hidden rounded-xl border border-white/[0.06]">
        {items.length === 0 ? <p className="p-5 text-sm text-[var(--text-muted)]">No records yet.</p> : items.map((item) => (
          <div key={item.id} className="grid gap-3 p-3 text-sm md:grid-cols-[1fr_1fr_1fr_160px] md:items-center">
            <div className="font-bold">{item.name}</div>
            <div className="text-[var(--text-muted)]">{item.email || '-'}</div>
            <div className="text-[var(--text-muted)]">{item.phone || '-'}</div>
            <div className="flex gap-2">
              <button onClick={() => void toggle(item)} className={`admin-btn ${item.active ? 'bg-[#00f5be]/10 text-[#00f5be]' : 'bg-white/5 text-[var(--text-muted)]'}`}>{item.active ? 'Active' : 'Inactive'}</button>
              <button onClick={() => void remove(item)} className="admin-btn bg-[#ff4c56]/10 text-[#ff4c56]"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PayslipSettingsPanel({ settings, onSaved }: { settings: any; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState({
    ratePerReview: String(settings.ratePerReview || 10),
    defaultReviewCount: String(settings.defaultReviewCount || 2),
    reviewLinks: Array.isArray(settings.reviewLinks) ? settings.reviewLinks.join('\n') : '',
    paymentMethods: Array.isArray(settings.paymentMethods) ? settings.paymentMethods.join(', ') : 'Crypto, CashApp, Newton, Others',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      ratePerReview: String(settings.ratePerReview || 10),
      defaultReviewCount: String(settings.defaultReviewCount || 2),
      reviewLinks: Array.isArray(settings.reviewLinks) ? settings.reviewLinks.join('\n') : '',
      paymentMethods: Array.isArray(settings.paymentMethods) ? settings.paymentMethods.join(', ') : 'Crypto, CashApp, Newton, Others',
    });
  }, [settings]);

  const save = async () => {
    setSaving(true);
    try {
      await api.updatePayslipSettings({
        ratePerReview: Number(form.ratePerReview) || 10,
        defaultReviewCount: Number(form.defaultReviewCount) || 2,
        reviewLinks: form.reviewLinks.split('\n').map(item => item.trim()).filter(Boolean),
        paymentMethods: form.paymentMethods.split(',').map(item => item.trim()).filter(Boolean),
      });
      await onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#221d21] p-4">
      <h2 className="text-lg font-black">Payslip Partners settings</h2>
      <p className="mb-4 mt-1 text-sm text-[var(--text-muted)]">Controls amount calculation, public review links, and payment choices.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <label>
          <span className="mb-1 block text-xs text-[var(--text-muted)]">Rate per review</span>
          <input type="number" value={form.ratePerReview} onChange={(e) => setForm(prev => ({ ...prev, ratePerReview: e.target.value }))} className="w-full rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        </label>
        <label>
          <span className="mb-1 block text-xs text-[var(--text-muted)]">Default review count</span>
          <input type="number" value={form.defaultReviewCount} onChange={(e) => setForm(prev => ({ ...prev, defaultReviewCount: e.target.value }))} className="w-full rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        </label>
        <label className="md:col-span-2">
          <span className="mb-1 block text-xs text-[var(--text-muted)]">Review links, one per line</span>
          <textarea value={form.reviewLinks} onChange={(e) => setForm(prev => ({ ...prev, reviewLinks: e.target.value }))} className="min-h-[130px] w-full rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        </label>
        <label className="md:col-span-2">
          <span className="mb-1 block text-xs text-[var(--text-muted)]">Payment methods, comma separated</span>
          <input value={form.paymentMethods} onChange={(e) => setForm(prev => ({ ...prev, paymentMethods: e.target.value }))} className="w-full rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
        </label>
      </div>
      <button disabled={saving} onClick={save} className="admin-btn mt-4 bg-[#9130ff]/15 text-[#9130ff]/90 hover:bg-[#9130ff]/25"><Save size={14} /> Save settings</button>
    </div>
  );
}

function SubmissionModal({
  item,
  onClose,
  onStatus,
  onNotes,
  trainingGroups = [],
  onGroup,
}: {
  item: any;
  onClose: () => void;
  onStatus: (item: any, status: string) => Promise<void>;
  onNotes: (notes: string) => Promise<void>;
  trainingGroups?: any[];
  onGroup?: (trainingGroupId: string) => Promise<void>;
}) {
  const [notes, setNotes] = useState(item.adminNotes || '');
  const fields = Object.entries(item.payload || {}).filter(([key]) => key !== 'questionAnswers');

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#262124] p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9130ff]">{labelForm(item.formType)}</p>
            <h2 className="mt-1 text-xl font-black">{item.fullName || 'Submission details'}</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">{formatDate(item.createdAt)}</p>
          </div>
          <button onClick={onClose} className="rounded-lg bg-white/5 px-3 py-2 text-sm hover:bg-white/10">Close</button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {Array.isArray(item.payload?.questionAnswers) && item.payload.questionAnswers.map((question: any) => (
            <div key={`answer-${question.id}`} className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3">
              <p className="text-xs font-bold text-[var(--text-muted)]">{question.label}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">{question.answer || '—'}</p>
            </div>
          ))}
          {fields.filter(([key]) => !Array.isArray(item.payload?.questionAnswers) || !['country', 'phone', 'availability', 'experience'].includes(key)).map(([key, value]) => (
            <div key={key} className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{humanize(key)}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm font-medium">{value && typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value || '-')}</p>
            </div>
          ))}
        </div>

        {item.payload?.source === 'careers' && item.payload?.resumeName && <ResumeDownload submissionId={item.id} />}

        <div className="mt-4">
          <label className="mb-1 block text-xs font-bold text-[var(--text-muted)]">Admin notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[100px] w-full rounded-xl border border-white/[0.06] bg-[#1c181b] p-3 text-sm outline-none focus:border-[#9130ff]/60" />
          <button onClick={() => void onNotes(notes)} className="admin-btn mt-2 bg-white/5 text-white hover:bg-white/10">Save notes</button>
        </div>

        {item.formType === 'candidate-rater' && (
          <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
            <div className="mb-3 flex flex-col gap-1">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9130ff]">Candidate approval setup</p>
              <p className="text-sm text-[var(--text-muted)]">Application code: <span className="font-bold text-white">{item.payload?.applicationCode || '-'}</span></p>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs text-[var(--text-muted)]">Training group shown after approval</span>
              <select
                value={item.payload?.trainingGroupId || ''}
                onChange={(event) => onGroup?.(event.target.value)}
                className="w-full rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none"
              >
                <option value="">No group assigned</option>
                {trainingGroups.filter(group => group.active !== false).map((group) => (
                  <option key={group.id} value={group.id}>{group.name}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((status) => (
            <button key={status} onClick={() => void onStatus(item, status)} className="admin-btn bg-[#9130ff]/15 text-[#9130ff]/90 hover:bg-[#9130ff]/25">
              Set {status}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const color = status === 'approved' ? 'bg-[#00f5be]/10 text-[#00f5be]'
    : status === 'rejected' ? 'bg-[#ff4c56]/10 text-[#ff4c56]'
      : status === 'reviewed' ? 'bg-[#0066ff]/10 text-[#0066ff]'
        : 'bg-[#ffd700]/10 text-[#ffd700]';
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${color}`}>{status}</span>;
}

function labelForm(value: string) {
  return value === 'payslip-cars' ? 'Payslip Partners' : 'Candidate Rater';
}

function formatDate(value: string) {
  return value ? new Date(value).toLocaleString() : '-';
}

function humanize(value: string) {
  return value.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase());
}

function csvCell(value: any) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}
