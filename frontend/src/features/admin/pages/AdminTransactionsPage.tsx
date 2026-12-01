import { accountLocalStorage } from '@/services/account-context';
import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { CheckCircle, ImageIcon, RefreshCw, X } from 'lucide-react';
import type { MFTransaction } from '@/data/store';
import { getTransactions, updateTransaction } from '@/data/store';
import { api } from '@/lib/api';
import { ADMIN_ACCESS_TOKEN_KEY, tokenStorage } from '@/services/token-storage.service';
import { isBackendTransactionId, mapBackendTransaction, mergeTransactionLists } from '@/features/wallet/services/transaction.service';

const hasBackendAdminSession = async () => {
  const token = await tokenStorage.get(ADMIN_ACCESS_TOKEN_KEY) || '';
  return token.split('.').length === 3;
};

const getLocalOperationalTransactions = () => (
  getTransactions().filter((tx) => tx.type === 'demand_payment')
);

const isFinancialTransaction = (tx: MFTransaction) => (
  tx.type === 'deposit' || tx.type === 'withdrawal'
);

export function AdminTransactionsPage() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<'deposits' | 'withdrawals' | 'demand_payments'>('deposits');
  const [txStatusFilter, setTxStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [txs, setTxs] = useState<MFTransaction[]>(getLocalOperationalTransactions);
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState('');
  const [approveModal, setApproveModal] = useState<{ tx: MFTransaction | null; usdAmount: string; txHash: string }>({ tx: null, usdAmount: '', txHash: '' });
  const [rejectModal, setRejectModal] = useState<{ tx: MFTransaction | null }>({ tx: null });

  useEffect(() => {
    const requestedTab = new URLSearchParams(location.search).get('type');
    if (requestedTab === 'deposits' || requestedTab === 'withdrawals' || requestedTab === 'demand_payments') {
      setActiveTab(requestedTab);
    }
  }, [location.search]);

  const refresh = useCallback(async () => {
    setTxLoading(true);
    setTxError('');
    if (!(await hasBackendAdminSession())) {
      setTxs(getLocalOperationalTransactions());
      setTxError('Admin backend login required. Deposits and withdrawals are only available from the server.');
      setTxLoading(false);
      return;
    }
    try {
      const remote = await api.getAllTransactions();
      const mappedRemote = remote.map((tx: any) => mapBackendTransaction(tx));
      setTxs(mergeTransactionLists(getLocalOperationalTransactions(), mappedRemote));
    } catch (err) {
      setTxs(getLocalOperationalTransactions());
      const message = err instanceof Error ? err.message : '';
      setTxError(`Backend transactions unavailable. No financial data was loaded locally.${message ? ` ${message}` : ''}`);
    } finally {
      setTxLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const intervalId = window.setInterval(refresh, 10000);
    window.addEventListener('marketflow:admin-transactions-refresh', refresh);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('marketflow:admin-transactions-refresh', refresh);
    };
  }, [refresh]);

  const openApproveModal = (tx: MFTransaction) => {
    setApproveModal({ tx, usdAmount: (tx.amount ?? 0).toString(), txHash: tx.txHash || '' });
  };

  const confirmApprove = async () => {
    if (!approveModal.tx) return;
    const txToApprove = approveModal.tx;
    const usdAmount = parseFloat(approveModal.usdAmount);
    if (isNaN(usdAmount) || usdAmount <= 0) return;
    const txHash = approveModal.txHash.trim();
    setTxError('');

    try {
      let approvedTx: MFTransaction;
      const hasAdminSession = await hasBackendAdminSession();
      if (isFinancialTransaction(txToApprove)) {
        if (!hasAdminSession || !isBackendTransactionId(txToApprove.id)) {
          setTxError('This financial transaction cannot be approved locally. Log in to the backend admin session and refresh.');
          return;
        }
        const remote = await api.approveTransaction(txToApprove.id, usdAmount, txHash);
        approvedTx = mapBackendTransaction(remote, {
          id: txToApprove.userId,
          name: txToApprove.userName,
          username: txToApprove.userName,
          email: txToApprove.email,
          phone: '',
          vipLevel: 0,
          balance: 0,
          totalProfit: 0,
          todayProfit: 0,
          referralCode: '',
          kycVerified: false,
          kycStatus: 'not_submitted',
          isAdmin: false,
          isActive: true,
        });
      } else if (txToApprove.type === 'demand_payment' && txToApprove.offerId && hasAdminSession) {
        await api.approveFulfillment(txToApprove.offerId);
        approvedTx = {
          ...txToApprove,
          status: 'approved',
          amount: usdAmount,
          description: `${txToApprove.description} (Approved: $${usdAmount.toLocaleString()})`,
          updatedAt: new Date().toISOString(),
        };
      } else {
        approvedTx = { ...txToApprove, status: 'approved', amount: usdAmount, description: `${txToApprove.description} (Approved: $${usdAmount.toLocaleString()})`, updatedAt: new Date().toISOString() };
        updateTransaction(txToApprove.id, approvedTx);
      }

      if (txToApprove.type === 'demand_payment' && txToApprove.offerId) {
        // Update trade status in localStorage
        try {
          const userTrades = (() => { try { return JSON.parse(accountLocalStorage.getItem('mf_user_trades') || '[]'); } catch { return []; } })();
          const trade = userTrades.find((t: any) => (t.id === txToApprove.offerId || t.opportunityId === txToApprove.offerId) && t.status === 'payment_pending');
          if (trade) {
            const updated = userTrades.map((t: any) => t.id === trade.id ? { ...t, status: 'payment_approved', paymentApprovedAt: new Date().toISOString() } : t);
            accountLocalStorage.setItem('mf_user_trades', JSON.stringify(updated));
          }
        } catch { /* ignore */ }
      }

      setTxs(prev => mergeTransactionLists([approvedTx], prev));
      setApproveModal({ tx: null, usdAmount: '', txHash: '' });
      refresh();
    } catch (err) {
      if (isFinancialTransaction(txToApprove)) {
        const message = err instanceof Error ? err.message : 'Unknown backend error';
        setTxError(`Backend approval failed. The transaction and user balance were not changed. ${message}`);
        return;
      }
      const approvedTx: MFTransaction = { ...txToApprove, status: 'approved', amount: usdAmount, description: `${txToApprove.description} (Approved: $${usdAmount.toLocaleString()})`, updatedAt: new Date().toISOString() };
      updateTransaction(txToApprove.id, approvedTx);
      if (txToApprove.type === 'demand_payment' && txToApprove.offerId) {
        try {
          const userTrades = (() => { try { return JSON.parse(accountLocalStorage.getItem('mf_user_trades') || '[]'); } catch { return []; } })();
          const trade = userTrades.find((t: any) => (t.id === txToApprove.offerId || t.opportunityId === txToApprove.offerId) && t.status === 'payment_pending');
          if (trade) {
            const updated = userTrades.map((t: any) => t.id === trade.id ? { ...t, status: 'payment_approved', paymentApprovedAt: new Date().toISOString() } : t);
            accountLocalStorage.setItem('mf_user_trades', JSON.stringify(updated));
          }
        } catch { /* ignore */ }
      }
      console.info('Backend approval skipped; transaction approved locally.', err);
      setTxs(prev => mergeTransactionLists([approvedTx], prev));
      setApproveModal({ tx: null, usdAmount: '', txHash: '' });
      refresh();
    }
  };

  const openRejectModal = (tx: MFTransaction) => {
    setRejectModal({ tx });
  };

  const confirmReject = async () => {
    if (!rejectModal.tx) return;
    const id = rejectModal.tx.id;
    const tx = txs.find(item => item.id === id);
    setTxError('');
    try {
      const hasAdminSession = await hasBackendAdminSession();
      if (tx && isFinancialTransaction(tx)) {
        if (!hasAdminSession || !isBackendTransactionId(id)) {
          setTxError('This financial transaction cannot be rejected locally. Log in to the backend admin session and refresh.');
          return;
        }
        const rejected = await api.rejectTransaction(id);
        setTxs(prev => mergeTransactionLists([mapBackendTransaction(rejected, tx ? {
          id: tx.userId,
          name: tx.userName,
          username: tx.userName,
          email: tx.email,
          phone: '',
          vipLevel: 0,
          balance: 0,
          totalProfit: 0,
          todayProfit: 0,
          referralCode: '',
          kycVerified: false,
          kycStatus: 'not_submitted',
          isAdmin: false,
          isActive: true,
        } : null)], prev));
      } else {
        updateTransaction(id, { status: 'rejected' });
        setTxs(prev => prev.map(item => item.id === id ? { ...item, status: 'rejected', updatedAt: new Date().toISOString() } : item));
      }
      setRejectModal({ tx: null });
      refresh();
    } catch (err) {
      if (tx && isFinancialTransaction(tx)) {
        const message = err instanceof Error ? err.message : 'Unknown backend error';
        setTxError(`Backend rejection failed. The transaction and user balance were not changed. ${message}`);
        return;
      }
      updateTransaction(id, { status: 'rejected' });
      console.info('Backend rejection skipped; transaction rejected locally.', err);
      setTxs(prev => prev.map(item => item.id === id ? { ...item, status: 'rejected', updatedAt: new Date().toISOString() } : item));
      setRejectModal({ tx: null });
      refresh();
    }
  };

  const deposits = txs.filter(t => t.type === 'deposit' && (txStatusFilter === 'all' || t.status === txStatusFilter));
  const withdrawals = txs.filter(t => t.type === 'withdrawal' && (txStatusFilter === 'all' || t.status === txStatusFilter));
  const demandPayments = txs.filter(t => t.type === 'demand_payment' && (txStatusFilter === 'all' || t.status === txStatusFilter));

  const tabs = [
    { id: 'deposits' as const, label: `Deposits (${deposits.length})` },
    { id: 'withdrawals' as const, label: `Withdrawals (${withdrawals.length})` },
    { id: 'demand_payments' as const, label: `Order Payments (${demandPayments.length})` },
  ];

  const renderTable = (data: MFTransaction[]) => {
    if (data.length === 0) return <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-8 text-center text-sm text-[var(--text-muted)]">No transactions found.</div>;
    return (
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.06]">
                {['User','Type','Description','Amount','Status','Payment Details','Actions'].map(h => <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.map(tx => (
                <tr key={tx.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-[var(--accent-primary)]/15 flex items-center justify-center text-[var(--accent-primary)] font-bold text-xs">{String(tx.userName || '?').charAt(0)}</div>
                      <div><p className="text-sm font-medium">{tx.userName}</p><p className="text-[10px] text-[var(--text-muted)]">{tx.email}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] capitalize">{tx.type === 'demand_payment' ? 'Order Payment' : tx.type}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">{tx.description}{tx.offerTitle && <p className="text-[10px] text-[var(--accent-primary)] mt-1">Order: {tx.offerTitle}</p>}</td>
                  <td className="px-4 py-3 text-sm font-bold">${(tx.amount ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                  <td className="px-4 py-3"><span className={`text-[10px] px-2 py-0.5 rounded-full ${tx.status === 'approved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : tx.status === 'rejected' ? 'bg-[#ff4c56]/15 text-[#ff4c56]' : 'bg-[#ffd700]/15 text-[#ffd700]'}`}>{tx.status}</span></td>
                  <td className="px-4 py-3">
                    {tx.txHash ? (
                      <div className="max-w-[180px]">
                        <p className="text-[10px] font-semibold text-[#00f5be]">TxID saved</p>
                        <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">{tx.txHash}</p>
                      </div>
                    ) : tx.proofImage ? <button onClick={() => setPreviewImage(tx.proofImage!)} className="text-xs text-[var(--accent-primary)] hover:underline flex items-center gap-1"><ImageIcon size={12} /> View Proof</button>
                    : tx.methodDetails ? <p className="text-[10px] text-[var(--text-muted)]">{tx.method}</p> : <span className="text-xs text-[var(--text-muted)]">-</span>}
                  </td>
                  <td className="px-4 py-3">
                    {tx.status === 'pending' && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => openApproveModal(tx)} className="p-1.5 rounded-lg hover:bg-[#00f5be]/15 text-[#00f5be]" title="Approve"><CheckCircle size={14} /></button>
                        <button onClick={() => openRejectModal(tx)} className="p-1.5 rounded-lg hover:bg-[#ff4c56]/15 text-[#ff4c56]" title="Reject"><X size={14} /></button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Image Lightbox */}
      {previewImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10" style={{ background: 'rgba(15, 13, 14, 0.9)' }} onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-4xl max-h-[90vh] w-full flex items-center justify-center" onClick={e => e.stopPropagation()}>
            <img src={previewImage} alt="Proof" className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl" />
            <button onClick={() => setPreviewImage(null)} className="absolute -top-10 right-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"><X size={20} /></button>
          </div>
        </div>
      )}

      {/* Reject Confirmation Modal */}
      {rejectModal.tx && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15, 13, 14, 0.8)' }} onClick={() => setRejectModal({ tx: null })}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-[#221d21] border border-white/[0.06] rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#ff4c56]/15 flex items-center justify-center"><X size={20} className="text-[#ff4c56]" /></div>
              <h3 className="text-lg font-bold">Reject Transaction</h3>
            </div>
            <div className="space-y-3">
              <div className="bg-white/[0.03] rounded-xl p-3">
                <p className="text-xs text-[var(--text-muted)]">User</p>
                <p className="text-sm font-medium">{rejectModal.tx.userName} ({rejectModal.tx.email})</p>
              </div>
              <div className="bg-white/[0.03] rounded-xl p-3">
                <p className="text-xs text-[var(--text-muted)]">Amount</p>
                <p className="text-sm font-medium">${(rejectModal.tx.amount ?? 0).toLocaleString()}</p>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">Are you sure you want to reject this transaction? This action cannot be undone.</p>
              <div className="flex gap-3">
                <button onClick={() => setRejectModal({ tx: null })} className="flex-1 py-3 rounded-xl bg-white/5 text-white font-medium hover:bg-white/10 text-sm">Cancel</button>
                <button onClick={confirmReject} className="flex-1 py-3 rounded-xl bg-[#ff4c56] text-black font-medium hover:bg-[#ff4c56]/70 text-sm">Confirm Reject</button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      <div className="flex gap-2">
        {tabs.map(t => <button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === t.id ? 'bg-[var(--accent-primary)] text-black' : 'bg-white/[0.05] text-[var(--text-secondary)] hover:bg-white/[0.08]'}`}>{t.label}</button>)}
        <button onClick={refresh} disabled={txLoading} className="ml-auto px-4 py-2 rounded-xl text-sm font-medium bg-white/[0.05] text-[var(--text-secondary)] hover:bg-white/[0.08] flex items-center gap-1 disabled:opacity-60"><RefreshCw size={14} className={txLoading ? 'animate-spin' : ''} /> {txLoading ? 'Syncing' : 'Refresh'}</button>
      </div>
      {txError && (
        <div className="rounded-xl border border-[#ffd700]/20 bg-[#ffd700]/10 px-4 py-3 text-xs text-[#ffd700]">
          {txError}
        </div>
      )}

      <div className="flex gap-1.5 my-3">
        {([
          { key: 'pending' as const, label: 'Pending', color: 'text-[#ffd700]', bg: 'bg-[#ffd700]/10', border: 'border-[#ffd700]/20' },
          { key: 'approved' as const, label: 'Approved', color: 'text-[#00f5be]', bg: 'bg-[#00f5be]/10', border: 'border-[#00f5be]/20' },
          { key: 'rejected' as const, label: 'Rejected', color: 'text-[#ff4c56]', bg: 'bg-[#ff4c56]/10', border: 'border-[#ff4c56]/20' },
          { key: 'all' as const, label: 'All', color: 'text-[var(--text-secondary)]', bg: 'bg-white/5', border: 'border-white/10' },
        ]).map(f => (
          <button key={f.key} onClick={() => setTxStatusFilter(f.key)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${txStatusFilter === f.key ? `${f.bg} ${f.color} border ${f.border}` : 'text-[var(--text-muted)] hover:text-white'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {activeTab === 'deposits' && renderTable(deposits)}
      {activeTab === 'withdrawals' && renderTable(withdrawals)}
      {activeTab === 'demand_payments' && renderTable(demandPayments)}

      {/* Approve Modal */}
      {approveModal.tx && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15, 13, 14, 0.8)' }} onClick={() => setApproveModal({ tx: null, usdAmount: '', txHash: '' })}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-[#221d21] border border-white/[0.06] rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#00f5be]/15 flex items-center justify-center"><CheckCircle size={20} className="text-[#00f5be]" /></div>
              <h3 className="text-lg font-bold">Approve {approveModal.tx.type === 'deposit' ? 'Deposit' : approveModal.tx.type === 'withdrawal' ? 'Withdrawal' : 'Order Payment'}</h3>
            </div>
            <div className="space-y-4">
              <div className="bg-white/[0.03] rounded-xl p-4">
                <p className="text-xs text-[var(--text-muted)] mb-1">User</p>
                <p className="text-sm font-medium">{approveModal.tx.userName} ({approveModal.tx.email})</p>
              </div>
              <div className="bg-white/[0.03] rounded-xl p-4">
                <p className="text-xs text-[var(--text-muted)] mb-1">Method</p>
                <p className="text-sm font-medium">{approveModal.tx.method}</p>
              </div>
              <div className="bg-white/[0.03] rounded-xl p-4">
                <p className="text-xs text-[var(--text-muted)] mb-1">Requested Amount</p>
                <p className="text-sm font-medium">{(approveModal.tx.amount ?? 0).toLocaleString()}</p>
              </div>
              <div>
                <label className="text-xs text-[var(--text-secondary)] mb-1 block">Approved USD Amount *</label>
                <input type="number" value={approveModal.usdAmount} onChange={e => setApproveModal({ ...approveModal, usdAmount: e.target.value })} placeholder="Enter USD amount" className="w-full text-sm" min="0" step="0.01" />
                <p className="text-[10px] text-[var(--text-muted)] mt-1">{approveModal.tx.type === 'withdrawal' ? "The admin-approved amount is applied. Difference versus the reserved amount is adjusted automatically." : "The admin-approved amount will be credited."}</p>
              </div>
              {isFinancialTransaction(approveModal.tx) && (
                <div>
                  <label className="text-xs text-[var(--text-secondary)] mb-1 block">Transaction Hash / TxID</label>
                  <input
                    value={approveModal.txHash}
                    onChange={e => setApproveModal({ ...approveModal, txHash: e.target.value })}
                    placeholder="Paste network transaction hash"
                    className="w-full text-sm font-mono"
                  />
                  <p className="text-[10px] text-[var(--text-muted)] mt-1">This appears on the user receipt after approval.</p>
                </div>
              )}
              <div className="flex gap-3">
                <button onClick={() => setApproveModal({ tx: null, usdAmount: '', txHash: '' })} className="flex-1 py-3 rounded-xl bg-white/5 text-white font-medium hover:bg-white/10 transition-colors text-sm">Cancel</button>
                <button onClick={confirmApprove} disabled={!approveModal.usdAmount || parseFloat(approveModal.usdAmount) <= 0} className="flex-1 py-3 rounded-xl bg-[#00f5be] text-black font-medium hover:bg-[#00f5be]/70 transition-colors text-sm disabled:opacity-50">{approveModal.tx.type === 'withdrawal' ? 'Approve Payout' : 'Approve & Credit'}</button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
