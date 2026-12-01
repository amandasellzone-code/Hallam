import { useEffect, useMemo, useState } from 'react';
import { Copy, KeyRound, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';

type ReceiptLicense = {
  id: string;
  key: string;
  status: string;
  assignedEmail: string;
  usedBy: string;
  notes: string;
  expiresAt: string;
  createdAt: string;
};

type ReceiptLabUser = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  lastLoginAt?: string;
  license?: {
    key: string;
    status: string;
    expiresAt: string;
  } | null;
};

const STATUS_OPTIONS = ['active', 'used', 'suspended', 'revoked'];

function defaultExpiry() {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

export function AdminReceiptsPage() {
  const [licenses, setLicenses] = useState<ReceiptLicense[]>([]);
  const [users, setUsers] = useState<ReceiptLabUser[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({ expiresAt: defaultExpiry(), assignedEmail: '', notes: '' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [licenseRows, nextStats, receiptUsers] = await Promise.all([
        api.getReceiptLicenses(),
        api.getReceiptLicenseStats(),
        api.getReceiptLabUsers(),
      ]);
      setLicenses(Array.isArray(licenseRows) ? licenseRows : []);
      setStats(nextStats || {});
      setUsers(Array.isArray(receiptUsers) ? receiptUsers : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load ReceiptLab licenses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const createLicense = async () => {
    setMessage('');
    setError('');
    try {
      const created = await api.createReceiptLicense(form);
      setLicenses((prev) => [created, ...prev]);
      setForm({ expiresAt: defaultExpiry(), assignedEmail: '', notes: '' });
      setMessage(`License generated: ${created.key}`);
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate license.');
    }
  };

  const updateLicense = async (license: ReceiptLicense, patch: Partial<ReceiptLicense>) => {
    setError('');
    const updated = await api.updateReceiptLicense(license.id, {
      status: patch.status ?? license.status,
      assignedEmail: patch.assignedEmail ?? license.assignedEmail,
      expiresAt: patch.expiresAt ?? license.expiresAt,
      notes: patch.notes ?? license.notes,
    });
    setLicenses((prev) => prev.map((item) => item.id === license.id ? updated : item));
    void load();
  };

  const deleteLicense = async (license: ReceiptLicense) => {
    if (!window.confirm(`Delete receipt license ${license.key}?`)) return;
    await api.deleteReceiptLicense(license.id);
    setLicenses((prev) => prev.filter((item) => item.id !== license.id));
    void load();
  };

  const statCards = useMemo(() => ([
    ['Total', stats.total || 0],
    ['Active', stats.active || 0],
    ['Used', stats.used || 0],
    ['Suspended', stats.suspended || 0],
    ['Revoked', stats.revoked || 0],
  ]), [stats]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9130ff]">ReceiptLab</p>
          <h1 className="mt-1 text-2xl font-black">Receipt license management</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Generate, assign, suspend, revoke, and track ReceiptLab license keys from Hallam Station.</p>
        </div>
        <button onClick={() => void load()} className="admin-btn bg-white/5 text-white hover:bg-white/10">
          <RefreshCw size={14} /> {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-white/[0.06] bg-[#221d21] p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">{label}</p>
            <p className="mt-2 text-2xl font-black">{String(value)}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-[#221d21] p-4">
        <div className="mb-3 flex items-center gap-2">
          <KeyRound size={18} className="text-[#9130ff]" />
          <h2 className="font-black">Generate a license</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-[180px_1fr_1fr_auto]">
          <label>
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">Expires at</span>
            <input type="date" value={form.expiresAt} onChange={(e) => setForm((prev) => ({ ...prev, expiresAt: e.target.value }))} className="w-full rounded-xl border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
          </label>
          <label>
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">Assigned email</span>
            <input value={form.assignedEmail} onChange={(e) => setForm((prev) => ({ ...prev, assignedEmail: e.target.value }))} placeholder="customer@email.com" className="w-full rounded-xl border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
          </label>
          <label>
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">Notes</span>
            <input value={form.notes} onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))} placeholder="Optional internal note" className="w-full rounded-xl border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-sm outline-none" />
          </label>
          <button onClick={createLicense} className="admin-btn self-end bg-[#9130ff]/20 text-[#9130ff]/80 hover:bg-[#9130ff]/30">
            <Plus size={14} /> Generate
          </button>
        </div>
        {message && <p className="mt-3 rounded-xl bg-[#00f5be]/10 px-3 py-2 text-sm text-[#00f5be]/90">{message}</p>}
        {error && <p className="mt-3 rounded-xl bg-[#ff4c56]/10 px-3 py-2 text-sm text-[#ff4c56]/90">{error}</p>}
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#221d21]">
        <div className="grid grid-cols-[1.4fr_120px_1fr_150px_1.2fr_150px] gap-3 border-b border-white/[0.06] px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
          <span>License</span>
          <span>Status</span>
          <span>Assigned email</span>
          <span>Expires</span>
          <span>Notes</span>
          <span>Actions</span>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {licenses.map((license) => (
            <LicenseRow key={license.id} license={license} onUpdate={updateLicense} onDelete={deleteLicense} />
          ))}
          {!licenses.length && (
            <p className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">No ReceiptLab licenses yet.</p>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#221d21]">
        <div className="border-b border-white/[0.06] px-4 py-3">
          <h2 className="font-black">ReceiptLab users</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Accounts created inside ReceiptLab, including users with no active license yet.</p>
        </div>
        <div className="grid grid-cols-[1.3fr_1fr_150px_180px] gap-3 border-b border-white/[0.06] px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
          <span>User</span>
          <span>License</span>
          <span>Last login</span>
          <span>Created</span>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {users.map((user) => (
            <div key={user.id} className="grid grid-cols-[1.3fr_1fr_150px_180px] gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-black">{user.name || user.email.split('@')[0]}</p>
                <p className="text-xs text-[var(--text-muted)]">{user.email}</p>
              </div>
              <div>
                {user.license ? (
                  <>
                    <p className="font-mono text-xs font-black text-[#9130ff]/90">{user.license.key}</p>
                    <p className="mt-1 text-xs text-[#00f5be]">{user.license.status} until {new Date(user.license.expiresAt).toLocaleDateString()}</p>
                  </>
                ) : (
                  <p className="text-xs text-[#ffd700]/90">No active license</p>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)]">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never'}</p>
              <p className="text-xs text-[var(--text-muted)]">{new Date(user.createdAt).toLocaleString()}</p>
            </div>
          ))}
          {!users.length && (
            <p className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">No ReceiptLab users yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function LicenseRow({
  license,
  onUpdate,
  onDelete,
}: {
  license: ReceiptLicense;
  onUpdate: (license: ReceiptLicense, patch: Partial<ReceiptLicense>) => Promise<void>;
  onDelete: (license: ReceiptLicense) => Promise<void>;
}) {
  const [draft, setDraft] = useState({
    status: license.status,
    assignedEmail: license.assignedEmail || '',
    expiresAt: license.expiresAt ? new Date(license.expiresAt).toISOString().slice(0, 10) : '',
    notes: license.notes || '',
  });

  useEffect(() => {
    setDraft({
      status: license.status,
      assignedEmail: license.assignedEmail || '',
      expiresAt: license.expiresAt ? new Date(license.expiresAt).toISOString().slice(0, 10) : '',
      notes: license.notes || '',
    });
  }, [license]);

  return (
    <div className="grid grid-cols-[1.4fr_120px_1fr_150px_1.2fr_150px] gap-3 px-4 py-3 text-sm">
      <div>
        <button onClick={() => navigator.clipboard?.writeText(license.key)} className="inline-flex items-center gap-2 font-mono font-black text-[#9130ff]/90 hover:text-[#9130ff]/80">
          {license.key} <Copy size={13} />
        </button>
        {license.usedBy && <p className="mt-1 text-xs text-[var(--text-muted)]">Used by {license.usedBy}</p>}
      </div>
      <select value={draft.status} onChange={(e) => setDraft((prev) => ({ ...prev, status: e.target.value }))} className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-2 py-2 text-xs outline-none">
        {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
      </select>
      <input value={draft.assignedEmail} onChange={(e) => setDraft((prev) => ({ ...prev, assignedEmail: e.target.value }))} className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-2 py-2 text-xs outline-none" />
      <input type="date" value={draft.expiresAt} onChange={(e) => setDraft((prev) => ({ ...prev, expiresAt: e.target.value }))} className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-2 py-2 text-xs outline-none" />
      <input value={draft.notes} onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))} className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-2 py-2 text-xs outline-none" />
      <div className="flex gap-2">
        <button onClick={() => void onUpdate(license, draft)} className="admin-btn bg-[#0066ff]/15 text-[#0066ff]/90 hover:bg-[#0066ff]/25">
          <Save size={13} /> Save
        </button>
        <button onClick={() => void onDelete(license)} className="admin-btn bg-[#ff4c56]/10 text-[#ff4c56]/90 hover:bg-[#ff4c56]/20">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}
