import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BadgeCheck, Briefcase, CheckCircle, ClipboardList, Layers, ShieldCheck, Star, X, Zap } from 'lucide-react';
import type { UserTrade } from '@/types';
import type { MFTransaction, ProfitBreakdown } from '@/data/store';
import { calculateBrokerageProfit, getNextTradeExecId, getUserTrades, saveTransaction, updateUserTrade } from '@/data/store';
import { useApp } from '@/hooks/useApp';
import { tpl, useTranslation } from '@/hooks/useTranslation';
import { api } from '@/lib/api';

function getSequencePositionFromTitle(title: string, fallback = 999) {
  const match = String(title || '').match(/^(\d+)\./);
  return match ? Number(match[1]) : fallback;
}

const PROMOTER_REVIEW_DRAFT_KEYS = [
  'recDraft1', 'recDraft2', 'recDraft3', 'recDraft4', 'recDraft5', 'recDraft6',
];

const CAMPAIGN_CHANNELS = [
  { label: 'Google Business', mark: 'G', color: '#0066ff' },
  { label: 'Trustpilot', mark: '★', color: '#00f5be' },
  { label: 'Hallam Agency', mark: 'H', color: '#0047b3' },
  { label: 'AutoTrader', mark: 'A', color: '#ff4c56' },
];

function getCampaignCode(trade: UserTrade) {
  const raw = String(trade.id || trade.opportunityId || trade.demandTitle || 'campaign');
  const checksum = raw.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const date = new Date(trade.createdAt || Date.now());
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `MF-CMP-${ymd}-${String(checksum).padStart(5, '0').slice(-5)}`;
}

function getPromoterReviewDraft(trade: UserTrade, t: (key: string) => string) {
  const raw = String(trade.id || trade.demandTitle || '');
  const index = Math.abs(raw.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)) % PROMOTER_REVIEW_DRAFT_KEYS.length;
  return t(PROMOTER_REVIEW_DRAFT_KEYS[index]);
}

const PENDING_RECORD_STATUSES = new Set([
  'buying',
  'payment_pending',
  'ready_to_fulfill',
  'pending',
  'active',
  'opened',
  'review_pending',
  'campaign_pending',
  'promotion_pending',
]);

const COMPLETED_RECORD_STATUSES = new Set([
  'payment_approved',
  'approved',
  'completed',
  'fulfilled',
  'review_completed',
  'campaign_completed',
  'promotion_completed',
]);

function normalizeRecordStatus(status: unknown) {
  return String(status || '').trim().toLowerCase();
}

function getRecordBucket(trade: UserTrade): 'pending' | 'completed' {
  const status = normalizeRecordStatus(trade.status);
  if (COMPLETED_RECORD_STATUSES.has(status) || Boolean((trade as any).fulfilledAt || (trade as any).approvedAt)) {
    return 'completed';
  }
  if (PENDING_RECORD_STATUSES.has(status)) {
    return 'pending';
  }
  if (Number((trade as any).netProfit || 0) > 0) {
    return 'completed';
  }
  return 'pending';
}

function mapBackendOrder(item: any, user: any, t: (key: string) => string): UserTrade {
  return {
    id: item.id,
    userId: item.userId || user.id,
    userName: user.username || user.name || user.email,
    email: user.email,
    opportunityId: item.tradeId,
    demandTitle: item.title,
    clientName: t('dashVisibilityCenter'),
    category: item.category || 'PRODUCTS',
    demandImage: item.image || '',
    demandCountry: item.supplierCountry || t('tradeVerifiedDealerSource'),
    purchases: [{
      offerId: item.tradeId,
      supplierName: item.supplierName || t('tradeVerifiedCarSource'),
      supplierCountry: item.supplierCountry || t('tradeVerifiedDealerSource'),
      lots: Number(item.lots) || 1,
      pricePerLot: Number(item.buyPrice) || Number(item.totalCost) || 0,
      totalCost: Number(item.totalCost) || 0,
      boughtAt: item.createdAt || new Date().toISOString(),
    }],
    totalLotsPurchased: Number(item.lots) || 1,
    totalInvested: Number(item.totalCost) || 0,
    demandPricePerLot: Number(item.sellPrice) || 0,
    demandLotSize: Number(item.lotSize) || 1,
    demandTotalLots: Number(item.lots) || 1,
    status: item.status || 'buying',
    createdAt: item.createdAt || new Date().toISOString(),
    grossProfit: Number(item.grossProfit) || 0,
    platformFee: Number(item.platformFee) || 0,
    logisticsFee: Number(item.logisticsFee) || 0,
    netProfit: Number(item.netProfit) || 0,
    sequencePosition: Number(item.sequencePosition) || getSequencePositionFromTitle(item.title),
    frozenBalance: Number(item.frozenBalance) || undefined,
    requiresBalanceClear: Boolean(item.requiresBalanceClear),
    minimumFulfillBalance: Number(item.minimumFulfillBalance) || 0,
    projectedNegativeBalance: Number(item.projectedNegativeBalance) || 0,
    assignedOrderId: item.assignedOrderId || undefined,
  } as any;
}

export function RecordsPage() {
  const { user, updateBalance, updateUser, refreshUser } = useApp();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [userTrades, setUserTrades] = useState<UserTrade[]>([]);
  const [selectedTrade, setSelectedTrade] = useState<UserTrade | null>(null);
  const [fulfillSubmitting, setFulfillSubmitting] = useState(false);
  const [recordError, setRecordError] = useState('');
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'completed'>('pending');

  const reloadUserTrades = useCallback(async () => {
    if (!user) {
      setUserTrades([]);
      setRecordsLoading(false);
      return;
    }
    setRecordsLoading(true);
    try {
      const items = await api.getMyTrades();
      setUserTrades(Array.isArray(items) ? items.map(item => mapBackendOrder(item, user, t)) : []);
    } catch {
      setUserTrades(getUserTrades().filter((trade: any) => trade.userId === user.id || trade.email === user.email));
    } finally {
      setRecordsLoading(false);
    }
  }, [user, t]);

  useEffect(() => {
    void reloadUserTrades();
  }, [reloadUserTrades]);

  const isFulfillableStatus = (status: string) => {
    const normalized = normalizeRecordStatus(status);
    return PENDING_RECORD_STATUSES.has(normalized) && !['cancelled', 'rejected'].includes(normalized);
  };

  const buildProfitBreakdown = (trade: UserTrade): ProfitBreakdown => {
    const avgBuyPrice = Math.round(trade.totalInvested / Math.max(trade.totalLotsPurchased, 1));
    const fallback = calculateBrokerageProfit(trade.totalLotsPurchased, trade.demandPricePerLot, avgBuyPrice, user?.vipLevel || 0);
    return {
      ...fallback,
      grossProfit: Number(trade.grossProfit || fallback.grossProfit),
      platformFee: Number(trade.platformFee || fallback.platformFee),
      logisticsFee: Number(trade.logisticsFee || fallback.logisticsFee),
      netProfit: Number(trade.netProfit || fallback.netProfit),
      platformFeeRate: Number(trade.platformFeeRate || fallback.platformFeeRate),
      logisticsFeeRate: Number(trade.logisticsFeeRate || fallback.logisticsFeeRate),
    };
  };

  const handleFulfillFromRecord = async () => {
    if (!selectedTrade || !user || fulfillSubmitting) return;
    if (!isFulfillableStatus(selectedTrade.status)) return;
    setRecordError('');

    if ((user.balance || 0) < 0) {
      setRecordError(t('recErrNegativeBalance'));
      return;
    }

    const profitBreakdown = buildProfitBreakdown(selectedTrade);
    setFulfillSubmitting(true);
    let backendResult: any = null;
    try {
      backendResult = await api.fulfillTrade(selectedTrade.id);
    } catch (error) {
      setRecordError(error instanceof Error ? error.message : t('recErrCompletionFailed'));
      setFulfillSubmitting(false);
      return;
    }
    const tradeExecId = getNextTradeExecId();
    const totalReturn = selectedTrade.totalInvested + profitBreakdown.netProfit;
    const backendBalanceAfter = Number(backendResult?.balanceAfter);
    const backendTotalProfit = Number(backendResult?.totalProfit);
    const backendTodayProfit = Number(backendResult?.todayProfit);
    const tx: MFTransaction = {
      id: tradeExecId,
      userId: user.id,
      userName: user.name,
      email: user.email,
      type: 'demand_payment',
      status: 'approved',
      amount: totalReturn,
      description: `Campaign ${tradeExecId}: "${selectedTrade.demandTitle}" - Net Result: $${profitBreakdown.netProfit.toLocaleString()}`,
      offerTitle: selectedTrade.demandTitle,
      offerId: selectedTrade.opportunityId,
      grossProfit: profitBreakdown.grossProfit,
      platformFee: profitBreakdown.platformFee,
      managementFee: profitBreakdown.logisticsFee,
      netProfit: profitBreakdown.netProfit,
      createdAt: new Date().toISOString(),
    };
    saveTransaction(tx);
    updateUserTrade(selectedTrade.id, {
      status: 'payment_approved',
      fulfilledAt: new Date().toISOString(),
      approvedAt: new Date().toISOString(),
      grossProfit: profitBreakdown.grossProfit,
      platformFee: profitBreakdown.platformFee,
      logisticsFee: profitBreakdown.logisticsFee,
      netProfit: profitBreakdown.netProfit,
      platformFeeRate: profitBreakdown.platformFeeRate,
      logisticsFeeRate: profitBreakdown.logisticsFeeRate,
      fulfillmentTxId: tradeExecId,
    });
    if (Number.isFinite(backendBalanceAfter)) {
      updateUser({
        balance: backendBalanceAfter,
        ...(Number.isFinite(backendTotalProfit) ? { totalProfit: backendTotalProfit } : {}),
        ...(Number.isFinite(backendTodayProfit) ? { todayProfit: backendTodayProfit } : {}),
      });
    } else {
      updateBalance(totalReturn);
    }
    setSelectedTrade(null);
    setFulfillSubmitting(false);
    await Promise.allSettled([refreshUser(), reloadUserTrades()]);
    window.dispatchEvent(new CustomEvent('marketflow:account-refresh'));
  };

  const statusColor = (s: string) => {
    switch (normalizeRecordStatus(s)) {
      case 'buying': return 'text-[#ffd700] bg-[#ffd700]/10';
      case 'payment_pending': return 'text-[#9130ff] bg-[#9130ff]/10';
      case 'pending': return 'text-[#9130ff] bg-[#9130ff]/10';
      case 'active': return 'text-[#0066ff] bg-[#0066ff]/10';
      case 'ready_to_fulfill': return 'text-[#0066ff] bg-[#0066ff]/10';
      case 'payment_approved': return 'text-[#00f5be] bg-[#00f5be]/10';
      case 'approved': return 'text-[#00f5be] bg-[#00f5be]/10';
      case 'completed': return 'text-[#00f5be] bg-[#00f5be]/10';
      case 'fulfilled': return 'text-[#00f5be] bg-[#00f5be]/10';
      case 'cancelled': return 'text-[#ff4c56] bg-[#ff4c56]/10';
      default: return 'text-[var(--text-secondary)] bg-[var(--bg-input)]';
    }
  };

  const statusLabel = (s: string) => {
    switch (normalizeRecordStatus(s)) {
      case 'buying': return t('recStatusReviewPending');
      case 'payment_pending': return t('recStatusReviewPending');
      case 'ready_to_fulfill': return t('recStatusReviewPending');
      case 'pending': return t('recStatusReviewPending');
      case 'active': return t('recStatusReviewPending');
      case 'opened': return t('recStatusReviewPending');
      case 'payment_approved': return t('recStatusCompleted');
      case 'approved': return t('recStatusCompleted');
      case 'completed': return t('recStatusCompleted');
      case 'fulfilled': return t('recStatusCompleted');
      case 'review_completed': return t('recStatusCompleted');
      case 'campaign_completed': return t('recStatusCompleted');
      case 'cancelled': return t('recStatusCancelled');
      default: return s;
    }
  };

  const pendingCount = userTrades.filter(t => getRecordBucket(t) === 'pending').length;
  const completedCount = userTrades.filter(t => getRecordBucket(t) === 'completed').length;
  const visibleUserTrades = userTrades
    .filter(t => getRecordBucket(t) === statusFilter)
    .sort((a, b) => new Date((b as any).updatedAt || b.createdAt || 0).getTime() - new Date((a as any).updatedAt || a.createdAt || 0).getTime());

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t('recCampaignRecords')}</h1>
        <div className="flex items-center gap-1 text-[var(--accent-primary)]"><ClipboardList size={16} /><span className="text-xs font-medium">{pendingCount + completedCount} {t('recCampaignsCountSuffix')}</span></div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-2">
        {[
          { key: 'pending' as const, label: t('pending'), count: pendingCount, color: 'text-[#9130ff]', border: 'border-[#9130ff]/30', bg: 'bg-[#9130ff]/10' },
          { key: 'completed' as const, label: t('recStatusCompleted'), count: completedCount, color: 'text-[#00f5be]', border: 'border-[#00f5be]/30', bg: 'bg-[#00f5be]/10' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setStatusFilter(f.key)}
            className={`glass-card p-2 text-center transition-all ${statusFilter === f.key ? `${f.bg} border ${f.border}` : ''}`}
          >
            <p className={`text-lg font-bold ${f.color}`}>{f.count}</p>
            <p className={`text-[9px] ${f.color} opacity-70`}>{f.label}</p>
          </button>
        ))}
      </motion.div>

      {recordsLoading && (
        <div className="glass-card p-5">
          <div className="skeleton h-5 w-36 rounded-lg mb-4" />
          <div className="space-y-3">
            <div className="skeleton h-20 rounded-2xl" />
            <div className="skeleton h-20 rounded-2xl" />
          </div>
        </div>
      )}

      {!recordsLoading && userTrades.length === 0 && (
        <div className="glass-card p-6 text-center">
          <div className="w-14 h-14 rounded-full bg-[var(--accent-primary)]/10 flex items-center justify-center mx-auto mb-3"><Briefcase size={24} className="text-[var(--accent-primary)]" /></div>
          <p className="text-sm font-semibold mb-1">{t('recNoCampaignsYet')}</p>
          <p className="text-xs text-[var(--text-secondary)] mb-3">{t('recStartByOpening')}</p>
          <button onClick={() => navigate('/orders')} className="btn-primary text-xs py-2 px-4">{t('dashOpenCampaignCenter')}</button>
        </div>
      )}

      {!recordsLoading && userTrades.length > 0 && visibleUserTrades.length === 0 && (
        <div className="glass-card p-6 text-center">
          <div className="w-14 h-14 rounded-full bg-[#9130ff]/10 flex items-center justify-center mx-auto mb-3"><ClipboardList size={24} className="text-[#9130ff]" /></div>
          <p className="text-sm font-semibold mb-1">{tpl(t('recNoStatusCampaigns'), { status: statusFilter === 'pending' ? t('pending').toLowerCase() : t('recStatusCompleted').toLowerCase() })}</p>
          <p className="text-xs text-[var(--text-secondary)]">{t('recSwitchTabsOrRefresh')}</p>
        </div>
      )}

      {!recordsLoading && <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {visibleUserTrades.map((trade, i) => (
          <motion.div
            key={trade.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.05, 0.5) }}
            className="glass-card p-4 cursor-pointer hover:bg-white/[0.02] transition-colors"
            onClick={() => setSelectedTrade(trade)}
          >
            <div className="flex items-start gap-3 mb-2">
              <div className="w-14 h-14 rounded-xl bg-[#221d21] flex-shrink-0 overflow-hidden border border-white/[0.06]">
                {trade.demandImage ? (
                  <img src={trade.demandImage} alt={trade.demandTitle} className="w-full h-full object-cover" onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#9130ff]/10 text-[#9130ff]/90">
                    <Star size={18} />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold truncate">{trade.demandTitle}</h3>
                <p className="text-xs text-[var(--text-secondary)]">{trade.clientName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${statusColor(trade.status)}`}>{statusLabel(trade.status)}</span>
                  <span className="text-[10px] text-[var(--text-muted)]">{t('recCampaignActivity')}</span>
                </div>
              </div>
              <div className="text-right flex-shrink-0 ml-2">
                <p className="text-sm font-bold">${trade.totalInvested.toLocaleString()}</p>
                <p className="text-[10px] text-[var(--text-muted)]">{t('tradeCampaignValue')}</p>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-white/[0.07] bg-black/20 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[9px] font-black uppercase tracking-[0.18em] text-[#9130ff]/90">{t('recCampaignCode')}</span>
                <span className="font-mono text-[10px] font-bold text-white/80">{getCampaignCode(trade)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white/[0.04] px-2 py-2">
                  <p className="text-[8px] uppercase tracking-wide text-[var(--text-muted)]">{t('recValueLabel')}</p>
                  <p className="mt-0.5 text-xs font-black text-white">${trade.totalInvested.toLocaleString()}</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] px-2 py-2">
                  <p className="text-[8px] uppercase tracking-wide text-[var(--text-muted)]">{t('recNetResultLabel')}</p>
                  <p className="mt-0.5 text-xs font-black text-[#00f5be]">${Number(trade.netProfit || 0).toLocaleString()}</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] px-2 py-2">
                  <p className="text-[8px] uppercase tracking-wide text-[var(--text-muted)]">{t('recReturnLabel')}</p>
                  <p className="mt-0.5 text-xs font-black text-[var(--accent-primary)]">${(trade.totalInvested + (trade.netProfit || 0)).toLocaleString()}</p>
                </div>
              </div>
            </div>

            {isFulfillableStatus(trade.status) && (
              <div className="mt-2" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => { setSelectedTrade(trade); }}
                  className="w-full py-2 rounded-xl bg-[#0066ff]/15 text-[#0066ff] text-xs font-bold hover:bg-[#0066ff]/25 transition-colors"
                >
                  <Zap size={12} className="inline mr-1" /> {t('tradeCompleteCampaignBtn')}
                </button>
              </div>
            )}

            {getRecordBucket(trade) === 'pending' && normalizeRecordStatus(trade.status) !== 'buying' && (
              <div className="mt-2 rounded-xl border border-[#9130ff]/15 bg-[#9130ff]/10 px-3 py-2 text-center">
                <span className="text-[10px] font-bold text-[#9130ff]">{t('recCampaignPendingCompletion')}</span>
              </div>
            )}
            {getRecordBucket(trade) === 'completed' && (
              <div className="mt-2 rounded-xl border border-[#00f5be]/15 bg-[#00f5be]/10 px-3 py-2 text-center">
                <span className="text-[10px] text-[#00f5be] flex items-center justify-center gap-1"><CheckCircle size={10} /> {tpl(t('recCampaignCredited'), { value: `$${(trade.totalInvested + (trade.netProfit || 0)).toLocaleString()}` })}</span>
              </div>
            )}

            <div className="mt-2 pt-2 border-t border-white/5 flex justify-between text-[10px] text-[var(--text-muted)]">
              <span>{new Date(trade.createdAt).toLocaleDateString()}</span>
              {trade.fulfilledAt && <span>{tpl(t('recCompletedDatePrefix'), { date: new Date(trade.fulfilledAt).toLocaleDateString() })}</span>}
            </div>
          </motion.div>
        ))}
      </div>}

      {/* Campaign detail modal */}
      {selectedTrade && (
        <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4" onClick={() => { setSelectedTrade(null); setRecordError(''); }}>
          <div className="bg-[#262124] border border-white/[0.06] rounded-xl w-full max-w-md max-h-[85vh] overflow-y-auto p-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">{t('recReviewDetails')}</h3>
              <button onClick={() => setSelectedTrade(null)} className="p-1.5 rounded-lg hover:bg-white/5"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              {/* Compact header: title + status + image inline */}
              <div className="flex gap-3">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-white/[0.06] flex-shrink-0 bg-[#221d21]">
                  {selectedTrade.demandImage ? (
                    <img src={selectedTrade.demandImage} alt={selectedTrade.demandTitle} className="w-full h-full object-cover" onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#9130ff]/10 text-[#9130ff]/90">
                      <Star size={22} />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Star size={12} className="text-[var(--accent-primary)]" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">{t('recPromoterReview')}</span>
                  </div>
                  <h2 className="text-sm font-bold leading-tight mb-0.5">{selectedTrade.demandTitle}</h2>
                  <p className="text-[10px] text-[var(--text-secondary)]">{selectedTrade.clientName}</p>
                  <p className="text-[10px] text-[var(--accent-primary)] mb-1">{selectedTrade.demandCountry}</p>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${statusColor(selectedTrade.status)}`}>{statusLabel(selectedTrade.status)}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-[#9130ff]/15 bg-[#9130ff]/[0.08] p-3">
                <div className="mb-2 flex items-center gap-2">
                  <ShieldCheck size={15} className="text-[#9130ff]/90" />
                  <div>
                    <p className="text-xs font-black text-white">{t('recHallamStationCampaignRecord')}</p>
                    <p className="text-[9px] text-[var(--text-muted)]">{t('recStructuredPromoterActivity')}</p>
                  </div>
                </div>
                <div className="rounded-xl bg-black/25 px-3 py-2">
                  <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#9130ff]/90">{t('recCampaignCode')}</p>
                  <p className="mt-1 break-all font-mono text-xs font-bold text-white">{getCampaignCode(selectedTrade)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-[#221d21] rounded-lg p-2.5">
                  <p className="text-[10px] text-[var(--text-muted)] mb-0.5">{t('recCategory')}</p>
                  <p className="font-medium">{selectedTrade.category}</p>
                </div>
                <div className="bg-[#221d21] rounded-lg p-2.5">
                  <p className="text-[10px] text-[var(--text-muted)] mb-0.5">{t('recCampaignStatus')}</p>
                  <p className="font-medium">{statusLabel(selectedTrade.status)}</p>
                </div>
                <div className="bg-[#221d21] rounded-lg p-2.5">
                  <p className="text-[10px] text-[var(--text-muted)] mb-0.5">{t('recCampaignValueTitle')}</p>
                  <p className="font-medium text-[var(--accent-primary)]">${selectedTrade.totalInvested.toLocaleString()}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#221d21] p-3">
                <div className="mb-2 flex items-center gap-2">
                  <BadgeCheck size={15} className="text-[#06daf6]" />
                  <p className="text-xs font-black text-white">{t('recPromoterEvaluation')}</p>
                </div>
                <div className="mb-2 flex items-center justify-between rounded-xl bg-black/25 px-3 py-2">
                  <span className="text-[10px] font-bold text-[var(--text-muted)]">{t('recRatingStandard')}</span>
                  <span className="flex gap-0.5 text-[var(--accent-primary)]">
                    {[0, 1, 2, 3, 4].map(star => <Star key={star} size={14} className="fill-current" />)}
                  </span>
                </div>
                <div className="rounded-xl bg-black/25 px-3 py-2">
                  <p className="mb-1 text-[9px] font-black uppercase tracking-[0.18em] text-white/45">{t('recSelectedReview')}</p>
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">{getPromoterReviewDraft(selectedTrade, t)}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-[#221d21] p-3">
                <div className="mb-2 flex items-center gap-2">
                  <Layers size={15} className="text-[#00f5be]" />
                  <p className="text-xs font-black text-white">{t('recVisibilityCoverage')}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {CAMPAIGN_CHANNELS.map(channel => (
                    <div key={channel.label} className="flex items-center gap-2 rounded-xl bg-black/25 px-2 py-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black text-white" style={{ backgroundColor: channel.color }}>{channel.mark}</span>
                      <span className="min-w-0 flex-1 truncate text-[10px] font-bold text-white">{channel.label}</span>
                      <CheckCircle size={12} className="shrink-0 text-[#00f5be]" />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold mb-2">{t('recCampaignSource')}</p>
                <div className="space-y-2">
                  {selectedTrade.purchases.map((p, idx) => (
                    <div key={idx} className="bg-[#221d21] rounded-lg p-3 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium">{p.supplierName}</span>
                        <span className="text-[var(--text-muted)]">{p.supplierCountry}</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                        <span>{t('tradeCampaignValue')} ${p.pricePerLot.toLocaleString()}</span>
                        <span className="text-[var(--accent-primary)]">${p.totalCost.toLocaleString()}</span>
                      </div>
                      <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{new Date(p.boughtAt).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              </div>
              {/* Profit Breakdown */}
              {selectedTrade.grossProfit !== undefined && (
                <div className="bg-[#221d21] rounded-lg p-3 space-y-1.5">
                  <p className="text-xs font-semibold mb-1">{t('recCampaignResult')}</p>
                  <div className="flex justify-between text-xs"><span className="text-[var(--text-secondary)]">{t('recCampaignValueColon')}</span><span>${selectedTrade.demandPricePerLot.toLocaleString()}</span></div>
                  <div className="flex justify-between text-xs font-bold pt-1.5 border-t border-white/10"><span>{t('recNetResultColonCaps')}</span><span className="text-[#00f5be]">${selectedTrade.netProfit?.toLocaleString()}</span></div>
                  <div className="flex justify-between text-xs pt-0.5 border-t border-white/5"><span className="text-[var(--text-secondary)]">{t('recTotalReturnColon')}</span><span className="text-[var(--accent-primary)] font-bold">${(selectedTrade.totalInvested + (selectedTrade.netProfit || 0)).toLocaleString()}</span></div>
                </div>
              )}

              {recordError && (
                <div className="rounded-lg border border-[#ff4c56]/20 bg-[#ff4c56]/10 p-3 text-xs font-semibold text-[#ff4c56]">
                  {recordError}
                </div>
              )}

              {isFulfillableStatus(selectedTrade.status) && (
                <div className="glass-card p-4 border border-[#0066ff]/30 bg-[#0066ff]/5">
                  <div className="flex items-center gap-2 mb-2"><Briefcase size={18} className="text-[#0066ff]" /><h3 className="text-sm font-bold text-[#0066ff]">{t('tradeCompleteCampaignBtn')}</h3></div>
                  <p className="text-xs text-[var(--text-secondary)] mb-2">{t('recActiveCompleteNowDesc')}</p>
                  <div className="text-xs space-y-1 mb-3 bg-[var(--bg-input)] rounded-lg p-2">
                    <div className="flex justify-between"><span className="text-[var(--text-secondary)]">{t('tradeCampaignValue')}:</span><span className="font-bold">${selectedTrade.totalInvested.toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="text-[var(--text-secondary)]">{t('recCurrentBalanceColon')}</span><span className={`font-bold ${(user?.balance || 0) < 0 ? 'text-[#ff4c56]' : 'text-[#00f5be]'}`}>${Number(user?.balance || 0).toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="text-[var(--text-secondary)]">{t('recReservedBalanceColon')}</span><span className="font-bold text-[#ffd700]">${Number((selectedTrade as any).frozenBalance || 0).toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="text-[var(--text-secondary)]">{t('recNetResultColon')}</span><span className="font-bold text-[#00f5be]">${buildProfitBreakdown(selectedTrade).netProfit.toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="text-[var(--text-secondary)]">{t('recSourceColon')}</span><span>{selectedTrade.purchases[0]?.supplierName}</span></div>
                  </div>
                  <button
                    onClick={handleFulfillFromRecord}
                    disabled={fulfillSubmitting}
                    className="btn-primary w-full py-3 bg-[#0066ff] hover:bg-[#0058db] text-sm disabled:opacity-60"
                  >
                    <Zap size={16} className="inline mr-1" /> {fulfillSubmitting ? t('tradeCompletingCampaign') : t('tradeCompleteCampaignBtn')}
                  </button>
                </div>
              )}

              {/* Status-specific info */}
              {selectedTrade.status === 'payment_pending' && (
                <div className="bg-[#ffd700]/5 border border-[#ffd700]/10 rounded-lg p-3 text-center">
                  <p className="text-xs text-[#ffd700]">{t('recCampaignStillPending')}</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{tpl(t('recExpectedPrefix'), { value: `$${(selectedTrade.totalInvested + (selectedTrade.netProfit || 0)).toLocaleString()}` })}</p>
                </div>
              )}
              {selectedTrade.status === 'payment_approved' && (
                <div className="bg-[#00f5be]/5 border border-[#00f5be]/10 rounded-lg p-3 text-center">
                  <p className="text-xs text-[#00f5be] flex items-center justify-center gap-1"><CheckCircle size={12} /> {t('recCampaignCreditedHeading')}</p>
                  <p className="text-sm font-bold text-[#00f5be] mt-1">${(selectedTrade.totalInvested + (selectedTrade.netProfit || 0)).toLocaleString()}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">{t('recCreditedToBalance')}</p>
                </div>
              )}

              {/* Timeline */}
              <div className="text-[10px] text-[var(--text-muted)] space-y-1">
                <div className="flex justify-between"><span>{t('recCreatedColon')}</span><span>{new Date(selectedTrade.createdAt).toLocaleString()}</span></div>
                {selectedTrade.fulfilledAt && <div className="flex justify-between"><span>{t('recCompletedColon')}</span><span>{new Date(selectedTrade.fulfilledAt).toLocaleString()}</span></div>}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="h-4" />
    </div>
  );
}


