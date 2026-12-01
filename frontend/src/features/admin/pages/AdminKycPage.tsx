import { useState } from 'react';
import { AlertTriangle, CheckCircle, FileText, MapPin, Search, Shield, User as UserIcon, X } from 'lucide-react';
import { api } from '@/lib/api';

const isRenderableImage = (value: unknown): value is string =>
  typeof value === 'string' && (value.startsWith('data:') || value.startsWith('http'));

export function AdminKycPage({ kycRequests, error = '', onApprove, onReject, onRevoke }: { kycRequests: any[]; error?: string; onApprove: (id: string) => void; onReject: (id: string) => void; onRevoke?: (id: string) => void }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState({ open: false, id: '', action: '' as 'approve' | 'reject' | 'revoke', title: '' });
  // The KYC list carries metadata only; documents are fetched per request.
  const [documents, setDocuments] = useState<Record<string, { doc1: string; doc2: string; selfie: string }>>({});
  const [loadingDocuments, setLoadingDocuments] = useState<Record<string, boolean>>({});
  const [documentErrors, setDocumentErrors] = useState<Record<string, string>>({});
  const filtered = statusFilter === 'all' ? kycRequests : kycRequests.filter((k: any) => k.status === statusFilter);

  const loadDocuments = async (id: string) => {
    if (!id || loadingDocuments[id]) return;
    setLoadingDocuments(prev => ({ ...prev, [id]: true }));
    setDocumentErrors(prev => ({ ...prev, [id]: '' }));
    try {
      const result = await api.getKycDocuments(id);
      setDocuments(prev => ({ ...prev, [id]: result.uploads }));
    } catch (err) {
      setDocumentErrors(prev => ({
        ...prev,
        [id]: err instanceof Error ? err.message : 'Unable to load documents',
      }));
    } finally {
      setLoadingDocuments(prev => ({ ...prev, [id]: false }));
    }
  };

  const openConfirm = (id: string, action: 'approve' | 'reject' | 'revoke') => {
    const titles = { approve: 'Approve KYC', reject: 'Reject KYC', revoke: 'Revoke KYC' };
    setConfirmModal({ open: true, id, action, title: titles[action] });
  };

  const handleConfirm = () => {
    if (confirmModal.action === 'approve') onApprove(confirmModal.id);
    if (confirmModal.action === 'reject') onReject(confirmModal.id);
    if (confirmModal.action === 'revoke' && onRevoke) onRevoke(confirmModal.id);
    setConfirmModal({ open: false, id: '', action: 'approve', title: '' });
  };

  return (
    <div className="space-y-4">
      {/* Image Lightbox */}
      {previewImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10" style={{ background: 'rgba(15, 13, 14, 0.9)' }} onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-4xl max-h-[90vh] w-full flex items-center justify-center" onClick={e => e.stopPropagation()}>
            <img src={previewImage} alt="Preview" className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl" />
            <button onClick={() => setPreviewImage(null)} className="absolute -top-10 right-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal.open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15, 13, 14, 0.8)' }} onClick={() => setConfirmModal({ open: false, id: '', action: 'approve', title: '' })}>
          <div className="bg-[#262124] border border-white/[0.06] rounded-2xl p-6 w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#ffd700]/15 flex items-center justify-center">
                <AlertTriangle size={20} className="text-[#ffd700]" />
              </div>
              <h3 className="text-base font-bold">{confirmModal.title}</h3>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-6">Are you sure you want to {confirmModal.action} this KYC request? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmModal({ open: false, id: '', action: 'approve', title: '' })} className="flex-1 py-2.5 rounded-xl bg-white/5 text-white text-xs font-medium hover:bg-white/10">Cancel</button>
              <button onClick={handleConfirm} className={`flex-1 py-2.5 rounded-xl text-black text-xs font-bold ${confirmModal.action === 'approve' ? 'bg-[#00f5be] hover:bg-[#00f5be]/70' : 'bg-[#ff4c56] hover:bg-[#ff4c56]/70'}`}>Confirm {confirmModal.action}</button>
            </div>
          </div>
        </div>
      )}

      <h3 className="text-lg font-bold">KYC Verification</h3>
      <p className="text-sm text-[var(--text-secondary)]">{kycRequests.length} KYC request(s) total</p>
      {error && (
        <div className="rounded-xl border border-[#ff4c56]/20 bg-[#ff4c56]/10 px-4 py-3 text-xs text-[#ff4c56]">
          {error}
        </div>
      )}
      <div className="flex items-center gap-4">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2.5 text-sm bg-[#221d21] border border-white/[0.06] rounded-lg text-white">
          <option value="all">All ({kycRequests.length})</option>
          <option value="pending">Pending ({kycRequests.filter((k: any) => k.status === 'pending').length})</option>
          <option value="approved">Approved ({kycRequests.filter((k: any) => k.status === 'approved').length})</option>
          <option value="rejected">Rejected ({kycRequests.filter((k: any) => k.status === 'rejected').length})</option>
          <option value="revoked">Revoked ({kycRequests.filter((k: any) => k.status === 'revoked').length})</option>
        </select>
      </div>

      {filtered.length === 0 && (
        <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-8 text-center">
          <Shield size={40} className="mx-auto mb-3 text-[var(--text-muted)]" />
          <p className="text-sm text-[var(--text-secondary)]">No KYC requests found.</p>
        </div>
      )}

      {filtered.map((kyc: any) => {
        const p = kyc.personal || {};
        const a = kyc.address || {};
        const dt = kyc.docType || '';
        const up = kyc.uploads || {};
        const docLabel = dt === 'passport' ? 'Passport' : dt === 'drivers_license' ? "Driver's License" : dt === 'id_card' ? 'National ID Card' : dt;
        return (
          <div key={kyc.id} className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-full bg-[var(--accent-primary)]/15 flex items-center justify-center text-[var(--accent-primary)] font-bold text-sm">{String(kyc.userName || '?').charAt(0)}</div>
              <div className="flex-1">
                <p className="font-medium text-sm">{String(kyc.userName || 'Unknown')}</p>
                <p className="text-xs text-[var(--text-muted)]">{String(kyc.email || 'No email')}</p>
              </div>
              <span className={`text-[10px] px-2.5 py-1 rounded-full ${kyc.status === 'pending' ? 'bg-[#ffd700]/15 text-[#ffd700]' : kyc.status === 'approved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : 'bg-[#ff4c56]/15 text-[#ff4c56]'}`}>{String(kyc.status || 'unknown')}</span>
            </div>

            {documentErrors[kyc.id] && (
              <p className="mb-3 text-xs text-[#ff4c56]">{documentErrors[kyc.id]}</p>
            )}

            <div className="mb-3">
              <button
                onClick={() => loadDocuments(kyc.id)}
                disabled={loadingDocuments[kyc.id] === true}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-white transition-colors disabled:opacity-50"
              >
                <Search size={12} />
                {loadingDocuments[kyc.id] === true ? 'Loading documents…' : 'View documents'}
              </button>
            </div>

            <div className="bg-white/[0.03] rounded-xl p-4 mb-3">
              <p className="text-[10px] font-bold text-[var(--accent-primary)] uppercase tracking-wider mb-2 flex items-center gap-1"><UserIcon size={12} /> Personal Information</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                <div><span className="text-[var(--text-muted)]">Name:</span> <span className="text-white">{p.firstName || '-'} {p.lastName || '-'}</span></div>
                <div><span className="text-[var(--text-muted)]">DOB:</span> <span className="text-white">{p.dob || '-'}</span></div>
                <div><span className="text-[var(--text-muted)]">POB:</span> <span className="text-white">{p.pob || '-'}</span></div>
                <div><span className="text-[var(--text-muted)]">Nationality:</span> <span className="text-white">{p.nationality || '-'}</span></div>
                <div><span className="text-[var(--text-muted)]">Gender:</span> <span className="text-white">{p.gender || '-'}</span></div>
              </div>
            </div>

            <div className="bg-white/[0.03] rounded-xl p-4 mb-3">
              <p className="text-[10px] font-bold text-[var(--accent-primary)] uppercase tracking-wider mb-2 flex items-center gap-1"><MapPin size={12} /> Residential Address</p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                <div><span className="text-[var(--text-muted)]">Country:</span> <span className="text-white">{a.country || '-'}</span></div>
                <div><span className="text-[var(--text-muted)]">City:</span> <span className="text-white">{a.city || '-'}</span></div>
                <div><span className="text-[var(--text-muted)]">Street:</span> <span className="text-white">{a.street || '-'}</span></div>
                <div><span className="text-[var(--text-muted)]">Postal:</span> <span className="text-white">{a.postalCode || '-'}</span></div>
              </div>
            </div>

            <div className="bg-white/[0.03] rounded-xl p-3 mb-3">
              <p className="text-[10px] font-bold text-[var(--accent-primary)] uppercase tracking-wider mb-1 flex items-center gap-1"><FileText size={12} /> Document</p>
              <p className="text-xs text-white capitalize">{docLabel || 'Not specified'}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              {['doc1', 'doc2', 'selfie'].map((field, idx) => {
                const cached = documents[kyc.id]?.[field as 'doc1' | 'doc2' | 'selfie'];
                const inline = typeof up[field] === 'string' ? up[field] : '';
                const strVal = cached || inline;
                const isImage = isRenderableImage(strVal);
                // The list carries metadata only, so an empty slot means the
                // document exists on the server but has not been fetched yet.
                const notCached = kyc.documentsCached === false;
                const hasDocument = kyc.hasDocuments?.[field] !== false;
                const isLoading = loadingDocuments[kyc.id] === true;
                const labels = dt === 'passport' ? ['Cover Page', 'Data Page', 'Selfie'] : ['Front Side', 'Back Side', 'Selfie'];
                return (
                  <div key={field} className="bg-white/[0.03] rounded-lg p-2 text-center">
                    <p className="text-[10px] text-[var(--text-muted)] mb-1">{labels[idx]}</p>
                    {isImage ? (
                      <div className="relative cursor-pointer group" onClick={() => setPreviewImage(strVal)}>
                        <img src={strVal} alt={field} className="w-full h-20 object-cover rounded" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded"><Search size={20} className="text-white" /></div>
                      </div>
                    ) : (
                      <p className={`text-xs font-bold ${notCached || !hasDocument ? 'text-[var(--text-muted)]' : 'text-[#ffd700]'}`}>
                        {notCached ? 'Not cached' : !hasDocument ? 'Missing' : isLoading ? 'Loading…' : 'Not loaded'}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-[10px] text-[var(--text-muted)] mb-3">Submitted: {String(kyc.submittedAt || 'N/A')}</p>

            {kyc.status === 'pending' && (
              <div className="flex gap-2">
                <button onClick={() => openConfirm(kyc.id, 'approve')} className="flex-1 py-2 rounded-lg bg-[#00f5be]/15 text-[#00f5be] hover:bg-[#00f5be]/25 text-sm font-medium"><CheckCircle size={14} className="inline mr-1" /> Approve</button>
                <button onClick={() => openConfirm(kyc.id, 'reject')} className="flex-1 py-2 rounded-lg bg-[#ff4c56]/15 text-[#ff4c56] hover:bg-[#ff4c56]/25 text-sm font-medium"><X size={14} className="inline mr-1" /> Reject</button>
              </div>
            )}
            {kyc.status === 'approved' && onRevoke && (
              <div className="flex gap-2">
                <button onClick={() => openConfirm(kyc.id, 'revoke')} className="flex-1 py-2 rounded-lg bg-[#ffd700]/15 text-[#ffd700] hover:bg-[#ffd700]/25 text-sm font-medium"><AlertTriangle size={14} className="inline mr-1" /> Revoke KYC</button>
              </div>
            )}
            {(kyc.status === 'revoked' || kyc.status === 'rejected') && (
              <div className="flex gap-2">
                <button onClick={() => openConfirm(kyc.id, 'approve')} className="flex-1 py-2 rounded-lg bg-[#00f5be]/15 text-[#00f5be] hover:bg-[#00f5be]/25 text-sm font-medium"><CheckCircle size={14} className="inline mr-1" /> Approve Again</button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
