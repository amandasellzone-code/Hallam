import { accountLocalStorage } from '@/services/account-context';
﻿import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle, Briefcase, CheckCircle, CheckCircle2,
  Clock, Crown, DollarSign, Download, ExternalLink, FileText, Globe, Lock,
  MapPin, Shield, ShoppingCart, Star, TrendingDown, TrendingUp, Zap,
} from 'lucide-react';
import type { MFTransaction, ProfitBreakdown } from '@/data/store';
import type { SupplyOffer, TradeOpportunity, TradePurchase, UserTrade } from '@/types';
import {
  calculateBrokerageProfit, getDailyBuyCount,
  getNextTradeExecId, getUserTrades,
  getStoredVipLevels, isKYCVerified, saveTransaction, saveUserTrade, updateUserTrade,
} from '@/data/store';
import { api } from '@/lib/api';
import { useApp } from '@/hooks/useApp';
import { getTodayDueDate, getProductOrderSequence, getProductSequenceVersion } from '@/data/product-lot-catalog';
import { calculateProductOrderProfit } from '@/data/product-lot-program';
import { useLotPriceFluctuation } from '@/features/trades/hooks/useLotPriceFluctuation';
import { tpl, useTranslation } from '@/hooks/useTranslation';

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Remainingâ€‘lots overrides â€” moduleâ€‘level so they survive reâ€‘renders without
// polluting state and causing infinite render loops.
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const remainingOverrides: Record<string, number> = {};
const DISPLAY_LIQUIDITY_LOTS = 250_000; // internal liquidity reserve, never shown to users
const CAR_PHOTO_FALLBACKS = [
  'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1200&q=86',
  'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=86',
  'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1200&q=86',
  'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=86',
  'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1200&q=86',
  'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1200&q=86',
];

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Notification engine types
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Helpers
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function extractSequencePosition(title: string, fallback?: number): number {
  if (Number.isFinite(Number(fallback)) && Number(fallback) > 0) return Number(fallback);
  const match = String(title || '').match(/^(\d+)\./);
  return match ? Number(match[1]) : 999;
}

function getTradeSequencePosition(trade: TradeOpportunity | UserTrade | null | undefined): number {
  if (!trade) return 999;
  const explicit = Number((trade as any).sequencePosition ?? (trade as any).demand?.sequencePosition);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  return extractSequencePosition((trade as any).demand?.title || (trade as any).demandTitle || '');
}

function getTradeAssignedOrderId(trade: TradeOpportunity | null | undefined): string {
  if (!trade) return '';
  const explicit = String((trade as any).assignedOrderId || (trade as any).demand?.assignedOrderId || '');
  if (explicit) return explicit;
  return trade.id.startsWith('assigned-') ? trade.id.replace(/^assigned-/, '') : '';
}

function getCarPhotoFallback(seed: string) {
  const index = Math.abs(String(seed || '').split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)) % CAR_PHOTO_FALLBACKS.length;
  return CAR_PHOTO_FALLBACKS[index];
}

function getOrderImage(trade: TradeOpportunity) {
  return trade.demand.image || trade.profileImage || trade.supplyOffers[0]?.image || getCarPhotoFallback(trade.id);
}

const ACTIVE_ORDER_STATUSES = new Set(['buying', 'payment_pending']);
const COMPLETED_ORDER_STATUSES = new Set(['fulfilled', 'payment_approved']);

function getReputationChannels(t: (key: string) => string) {
  return [
    { id: 'collector-clubs', label: t('tradeChannelCollectorClubs'), mark: 'PC', color: '#9130ff' },
    { id: 'concierge-circles', label: t('tradeChannelConciergeCircles'), mark: 'LC', color: '#0066ff' },
    { id: 'international-buyers', label: t('tradeChannelInternationalBuyers'), mark: 'IB', color: '#06daf6' },
    { id: 'celebrity-network', label: t('tradeChannelCelebrityNetwork'), mark: 'CA', color: '#ffd700' },
    { id: 'dupont-live', label: t('tradeChannelDupontLive'), mark: 'DR', color: '#ff4c56' },
    { id: 'fast-lane', label: t('tradeChannelFastLane'), mark: 'FL', color: '#00f5be' },
  ] as const;
}

const DEALER_EVALUATION_DRAFT_KEYS = [
  'tradeDraft1', 'tradeDraft2', 'tradeDraft3', 'tradeDraft4', 'tradeDraft5', 'tradeDraft6',
  'tradeDraft7', 'tradeDraft8', 'tradeDraft9', 'tradeDraft10', 'tradeDraft11', 'tradeDraft12',
];

function getEvaluationDraft(tradeId: string, t: (key: string) => string) {
  const index = Math.abs(String(tradeId).split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)) % DEALER_EVALUATION_DRAFT_KEYS.length;
  return t(DEALER_EVALUATION_DRAFT_KEYS[index]);
}

function CampaignLaunchProgress({
  progress,
  trade,
  user,
  userTrade,
}: {
  progress: number;
  trade: TradeOpportunity;
  user: any;
  userTrade?: UserTrade;
}) {
  const { t } = useTranslation();
  const listingValue = Number(userTrade?.totalInvested || trade.supplyOffers[0]?.pricePerLot || 0);
  const currentBalance = Number(user?.balance || 0);
  const frozenAmount = Number((userTrade as any)?.frozenBalance || 0);
  const reserved = currentBalance < 0 || frozenAmount > 0 || Boolean((userTrade as any)?.requiresBalanceClear);
  const shownTransfer = userTrade
    ? Math.min(listingValue, Math.max(0, Math.round((listingValue * Math.min(progress, 58) / 58) * 100) / 100))
    : Math.max(0, Math.round((listingValue * Math.min(progress, 58) / 58) * 100) / 100);
  const balanceAfterLaunch = userTrade
    ? currentBalance
    : Math.round((currentBalance - listingValue) * 100) / 100;
  const steps = reserved
    ? [
        { label: t('tradeStepOpeningChannel'), doneAt: 12 },
        { label: t('tradeStepAllocation'), doneAt: 28 },
        { label: t('tradeStepProcessingBalance'), doneAt: 44 },
        { label: t('tradeStepReservedClearance'), doneAt: 64 },
      ]
    : [
        { label: t('tradeStepConnecting'), doneAt: 12 },
        { label: t('tradeStepAllocation'), doneAt: 30 },
        { label: t('tradeStepProcessingBalance'), doneAt: 50 },
        { label: t('tradeStepLaunched'), doneAt: 78 },
      ];

  return (
    <div className={`mb-4 overflow-hidden rounded-2xl border ${
      reserved
        ? 'border-[#ffd700]/40 bg-[radial-gradient(circle_at_top_right,rgba(255, 215, 0, 0.20),transparent_34%),linear-gradient(145deg,rgba(255, 76, 86, 0.28),rgba(255, 76, 86, 0.88))]'
        : 'border-[#9130ff]/35 bg-[radial-gradient(circle_at_top_right,rgba(0, 102, 255, 0.20),transparent_32%),linear-gradient(145deg,rgba(35, 30, 34, 0.92),rgba(0, 102, 255, 0.96))]'
    }`}>
      <div className="border-b border-white/[0.08] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-white/60">
              {reserved ? t('tradeReservedRouting') : t('tradeLaunchSequence')}
            </p>
            <h3 className="mt-1 text-base font-black text-white">
              {reserved ? t('tradePremiumAccessVerification') : t('tradeLaunchingVisibility')}
            </h3>
          </div>
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.06]">
            <div className="absolute inset-0 rounded-2xl border border-white/10" />
            <span className="text-sm font-black text-white">{Math.min(99, Math.max(1, progress))}%</span>
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/35">
          <motion.div
            className={`h-full rounded-full ${reserved ? 'bg-gradient-to-r from-[#ffd700] to-[#ffd700]' : 'bg-gradient-to-r from-[#9130ff] to-[#06daf6]'}`}
            animate={{ width: `${Math.min(progress, reserved ? 72 : 100)}%` }}
            transition={{ duration: 0.18 }}
          />
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/45">{t('tradeCampaignValue')}</p>
            <p className="mt-1 text-lg font-black text-white">${listingValue.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-3">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/45">{t('tradeBalanceFlow')}</p>
            <p className={`mt-1 text-lg font-black ${reserved || balanceAfterLaunch < 0 ? 'text-[#ffd700]/90' : 'text-[#00f5be]'}`}>
              ${shownTransfer.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-3">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-bold text-white/55">{t('tradeBalanceAfterLaunch')}</span>
            <span className={`font-black ${balanceAfterLaunch < 0 ? 'text-[#ff4c56]' : 'text-[#00f5be]'}`}>${balanceAfterLaunch.toLocaleString()}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px]">
            <span className="font-bold text-white/55">{t('tradeReservedAmount')}</span>
            <span className={`font-black ${frozenAmount > 0 ? 'text-[#ffd700]/90' : 'text-white'}`}>${frozenAmount.toLocaleString()}</span>
          </div>
        </div>

        <div className="space-y-2">
          {steps.map(step => {
            const done = progress >= step.doneAt;
            const active = progress >= step.doneAt - 14 && !done;
            return (
              <div key={step.label} className="flex items-center gap-2 rounded-xl bg-white/[0.035] px-3 py-2">
                {done ? (
                  <CheckCircle2 size={15} className={reserved && step.doneAt >= 64 ? 'text-[#ffd700]/90' : 'text-[#00f5be]'} />
                ) : (
                  <span className={`h-3.5 w-3.5 rounded-full border ${active ? 'animate-spin border-[#06daf6]/60 border-t-transparent' : 'border-white/20'}`} />
                )}
                <span className={`text-[11px] font-bold ${done || active ? 'text-white' : 'text-white/45'}`}>{step.label}</span>
              </div>
            );
          })}
        </div>

        {reserved && progress >= 64 ? (
          <div className="rounded-2xl border border-[#ffd700]/30 bg-[#ffd700]/70/[0.08] p-3">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#ffd700]/90">{t('tradeExclusiveReserved')}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-[#ffd700]/80">
              {t('tradeExclusiveReservedDesc')}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function applyPriorityListingProfit(profit: ProfitBreakdown, multiplier: number): ProfitBreakdown {
  if (multiplier <= 1) return profit;
  const round = (value: number) => Math.round((Number(value) || 0) * 100) / 100;
  return {
    ...profit,
    grossProfit: round(profit.grossProfit * multiplier),
    platformFee: round(profit.platformFee * multiplier),
    logisticsFee: round(profit.logisticsFee * multiplier),
    netProfit: round(profit.netProfit * multiplier),
    revenue: round(profit.invested + (profit.netProfit * multiplier)),
  };
}

function getCompletedOrderPositions(userTrades: UserTrade[]): Set<number> {
  return new Set(
    userTrades
      .filter(t => COMPLETED_ORDER_STATUSES.has(String(t.status)))
      .map(t => getTradeSequencePosition(t))
      .filter(pos => Number.isFinite(pos) && pos !== 999),
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// TradesPage
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function TradesPage() {
  const { t } = useTranslation();
  const [selectedTrade, setSelectedTrade]           = useState<TradeOpportunity | null>(null);
  const [userTrades, setUserTrades]                 = useState<UserTrade[]>([]);
  const [selectedSupplier, setSelectedSupplier]     = useState<SupplyOffer | null>(null);
  const [buyLotCount, setBuyLotCount]               = useState(1);
  const [kycModal, setKycModal]                     = useState(false);
  const [insufficientBalanceModal, setInsufficientBalanceModal] = useState(false);
  const [insufficientAmount, setInsufficientAmount] = useState(0);
  const [trades, setTrades]                         = useState<TradeOpportunity[]>([]);
  const [assignedOrders, setAssignedOrders]         = useState<any[]>([]);
  const [selectedAssignedOrderId, setSelectedAssignedOrderId] = useState<string | null>(null);
  const [loading, setLoading]                       = useState(true);
  const [tradeError, setTradeError]                 = useState('');
  const [buySubmitting, setBuySubmitting]           = useState(false);
  const [fulfillSubmitting, setFulfillSubmitting]   = useState(false);
  const [evaluationPreparingId, setEvaluationPreparingId] = useState<string | null>(null);
  const [evaluationProgress, setEvaluationProgress] = useState(100);
  const [vipLevels, setVipLevels] = useState(() => getStoredVipLevels());

  // â”€â”€ Remaining lots (live drain) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const remainingRef  = useRef<Record<string, number>>(remainingOverrides);
  const [remainingV, setRemainingV] = useState(0); // bumped to trigger re-render

  // â”€â”€ Toast queue â€” one shown at a time, FIFO â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const tradesRef                       = useRef<TradeOpportunity[]>([]);

  const { user, updateBalance, updateUser, refreshUser } = useApp();
  const sequenceUserKey = user?.id || user?.email || 'guest';
  const [sequenceVersion, setSequenceVersion] = useState(() => getProductSequenceVersion(sequenceUserKey));
  const [campaignPreviewPositions, setCampaignPreviewPositions] = useState<{ sequencePosition: number; orderPrice: number }[]>([]);
  const isCaptureMode = String(user?.id || '').startsWith('capture-');
  const navigate     = useNavigate();
  const { getLotPriceDelta, getLotPriceDirection } = useLotPriceFluctuation();
  const isKycPending = user?.kycStatus === 'pending';

  useEffect(() => {
    const refreshVipLevels = () => setVipLevels(getStoredVipLevels());
    window.addEventListener('storage', refreshVipLevels);
    return () => window.removeEventListener('storage', refreshVipLevels);
  }, []);

  useEffect(() => {
    setSequenceVersion(getProductSequenceVersion(sequenceUserKey));
  }, [sequenceUserKey]);

  const beginEvaluationDraft = useCallback((tradeId: string) => {
    setEvaluationPreparingId(tradeId);
    setEvaluationProgress(0);
  }, []);

  useEffect(() => {
    if (!evaluationPreparingId) return;
    const startedAt = Date.now();
    const durationMs = 6400;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const next = Math.max(0, Math.min(100, Math.round((elapsed / durationMs) * 100)));
      setEvaluationProgress(next);
      if (next >= 100) {
        window.clearInterval(timer);
      }
    }, 80);
    const fallback = window.setTimeout(() => {
      setEvaluationProgress(100);
      setEvaluationPreparingId(null);
    }, durationMs + 450);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(fallback);
    };
  }, [evaluationPreparingId]);

  const mapBackendTrades = useCallback((items: any[]): UserTrade[] => {
    if (!user || !Array.isArray(items)) return [];
    return items.map((item: any): UserTrade => ({
      id: item.id,
      userId: item.userId || user.id,
      userName: user.name,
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
      frozenBalance: Number(item.frozenBalance) || undefined,
      requiresBalanceClear: Boolean(item.requiresBalanceClear),
      minimumFulfillBalance: Number(item.minimumFulfillBalance) || 0,
      projectedNegativeBalance: Number(item.projectedNegativeBalance) || 0,
      sequencePosition: Number(item.sequencePosition) || extractSequencePosition(item.title),
      assignedOrderId: item.assignedOrderId || undefined,
      priorityListing: Boolean(item.priorityListing),
      profitMultiplier: Number(item.profitMultiplier) || (item.priorityListing ? 5 : 1),
      baseNetProfit: Number(item.baseNetProfit) || 0,
    } as any));
  }, [user, t]);

  const reloadBackendState = useCallback(async (options?: { closeSelection?: boolean }) => {
    if (!user) return;
    if (isCaptureMode) {
      setUserTrades(getUserTrades().filter(t => t.userId === user.id || t.email === user.email));
      if (options?.closeSelection) {
        setSelectedTrade(null);
        setSelectedSupplier(null);
        setSelectedAssignedOrderId(null);
      }
      return;
    }
    const [tradeItems, assignedItems] = await Promise.all([
      api.getMyTrades().catch(() => null),
      api.getMyAssignedProductOrders().catch(() => null),
      refreshUser().catch(() => null),
    ]);

    if (Array.isArray(tradeItems)) {
      const backendTrades = mapBackendTrades(tradeItems);
      const otherUsers = getUserTrades().filter(t => t.userId !== user.id && t.email !== user.email);
      accountLocalStorage.setItem('mf_user_trades', JSON.stringify([...otherUsers, ...backendTrades]));
      setUserTrades(backendTrades);
    }
    if (Array.isArray(assignedItems)) {
      setAssignedOrders(assignedItems);
    }
    if (options?.closeSelection) {
      setSelectedTrade(null);
      setSelectedSupplier(null);
      setSelectedAssignedOrderId(null);
    }
  }, [isCaptureMode, mapBackendTrades, refreshUser, user]);

  useEffect(() => {
    const localTrades = getUserTrades();
    setUserTrades(localTrades);
    if (!user) return;
    if (isCaptureMode) {
      setUserTrades(localTrades.filter(t => t.userId === user.id || t.email === user.email));
      return;
    }

    let cancelled = false;
    api.getMyTrades()
      .then((items: any[]) => {
        if (cancelled || !Array.isArray(items)) return;
        const backendTrades = mapBackendTrades(items);
        const otherUsers = getUserTrades().filter(t => t.userId !== user.id && t.email !== user.email);
        accountLocalStorage.setItem('mf_user_trades', JSON.stringify([...otherUsers, ...backendTrades]));
        setUserTrades(backendTrades);
      })
      .catch(() => {
        if (!cancelled) setUserTrades(getUserTrades());
      });
    return () => { cancelled = true; };
  }, [isCaptureMode, mapBackendTrades, user?.id, user?.email]);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setAssignedOrders([]);
      return;
    }
    if (isCaptureMode) {
      setAssignedOrders([]);
      return;
    }
    api.getMyAssignedProductOrders()
      .then((items: any[]) => {
        if (!cancelled) setAssignedOrders(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (!cancelled) setAssignedOrders([]);
      });
    return () => { cancelled = true; };
  }, [isCaptureMode, user?.id]);

  // Load campaign sequence
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      let projectedPrices: { sequencePosition: number; orderPrice: number }[] = [];
      if (user?.id && !isCaptureMode) {
        try {
          const preview = await api.getMyCampaignSequencePreview();
          projectedPrices = Array.isArray(preview?.positions) ? preview.positions : [];
        } catch { /* Keep the existing local sequence available while offline. */ }
      }
      const visible = getProductOrderSequence(sequenceUserKey, user?.vipLevel || 0, user?.balance || 0, projectedPrices);
      if (!cancelled) {
        setCampaignPreviewPositions(projectedPrices);
        visible.forEach(t => {
          if (remainingRef.current[t.id] === undefined)
            remainingRef.current[t.id] = t.demand.quantityRemaining;
        });
        tradesRef.current = visible;
        setTrades(visible);
        setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [sequenceUserKey, sequenceVersion, user?.balance, user?.vipLevel, isCaptureMode, assignedOrders, userTrades]);

  // â”€â”€ Hourly drain: 5â€“15% every hour â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    const iv = setInterval(() => {
      let changed = false;
      Object.keys(remainingRef.current).forEach(id => {
        if (remainingRef.current[id] > 0) {
          const pct = 0.05 + Math.random() * 0.10;
          const cut = Math.max(1, Math.round(remainingRef.current[id] * pct));
          remainingRef.current[id] = Math.max(0, remainingRef.current[id] - cut);
          changed = true;
        }
      });
      if (changed) setRemainingV(v => v + 1);
    }, 60 * 60 * 1000);
    return () => clearInterval(iv);
  }, []);

  // â”€â”€ Toast dequeue: show one, wait for it to dismiss, then show next â”€â”€â”€â”€â”€â”€â”€
  // â”€â”€ Notification scheduler: 2â€“3 per minute, 3-min pause every 10 min â”€â”€â”€â”€â”€
  // â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const getRemaining  = (trade: TradeOpportunity): number =>
    remainingRef.current[trade.id] !== undefined
      ? remainingRef.current[trade.id]
      : trade.demand.quantityRemaining;

  const isTradeClosed = (trade: TradeOpportunity): boolean => getRemaining(trade) <= 0;

  void remainingV; // consumed to trigger re-renders

  // â”€â”€ Filters â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  let filteredTrades = trades.filter(t => !isTradeClosed(t));

  if (user) {
    filteredTrades = filteredTrades.sort((a, b) => getTradeSequencePosition(a) - getTradeSequencePosition(b));
  }

  const captureReviewTotal = isCaptureMode ? Math.max(0, Math.floor(Number(user?.captureReviewTotal || 0))) : 0;
  const captureReviewCompleted = isCaptureMode ? Math.max(0, Math.floor(Number(user?.captureReviewCompleted || 0))) : 0;
  if (captureReviewTotal > 0) {
    filteredTrades = filteredTrades.slice(0, captureReviewTotal);
  }

  const buildAssignedTrade = (order: any): TradeOpportunity => {
    const desiredNegativeAmount = Number(order.desiredNegativeAmount) || 0;
    const price = desiredNegativeAmount > 0
      ? Math.max(40, Math.round(((Number(user?.balance) || 0) + desiredNegativeAmount) * 100) / 100)
      : Number(order.overridePrice) || 0;
    const title = order.title || t('tradeReservedCampaignFallback');
    return {
      id: `assigned-${order.id}`,
      assignedOrderId: order.id,
      sequencePosition: Number(order.sequencePosition) || 999,
      demand: {
        id: `assigned-demand-${order.id}`,
        title: `${Number(order.sequencePosition) || 999}. ${title.replace(/^\d+\.\s*/, '')}`,
        assignedOrderId: order.id,
        sequencePosition: Number(order.sequencePosition) || 999,
        clientName: t('dashVisibilityCenter'),
        description: t('tradeCompleteEvalDesc'),
        category: order.category || 'PRODUCTS',
        country: t('tradeVerifiedDealerSource'),
        specifications: title,
        quantityNeeded: DISPLAY_LIQUIDITY_LOTS,
        quantityFilled: 0,
        quantityRemaining: DISPLAY_LIQUIDITY_LOTS,
        pricePerUnit: Math.round(price * 1.01),
        totalBudget: Math.round(price * 1.01),
        lotSize: 1,
        totalLots: DISPLAY_LIQUIDITY_LOTS,
        minLots: 1,
        maxLots: 1,
        pricePerLot: Math.round(price * 1.01),
        deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        urgency: 'High',
        image: order.image || '/images/login-showroom.jpg',
        vipRequired: user?.vipLevel || 0,
        companyRefs: {
          taxId: 'verified-source',
          businessReg: t('tradeAssignedBusinessReg'),
          website: order.sourceUrl || 'https://www.hallam.services',
          rating: 4.9,
          yearsActive: 5,
          completedOrders: 1000,
        },
        contactEmail: 'official@hallam.services',
        sourceUrl: order.sourceUrl || '',
      },
      supplyOffers: [{
        id: `assigned-source-${order.id}`,
        supplierName: t('tradeVerifiedCarSource'),
        supplierCountry: t('tradeVerifiedDealerSource'),
        description: t('tradeVerifiedSourceDesc'),
        pricePerUnit: price,
        pricePerLot: price,
        lotSize: 1,
        totalLots: DISPLAY_LIQUIDITY_LOTS,
        minLots: 1,
        maxLots: 1,
        stock: DISPLAY_LIQUIDITY_LOTS,
        roi: 0,
        deliveryTime: t('tradeInstantAssignment'),
        image: order.image || '/images/login-showroom.jpg',
        vipRequired: user?.vipLevel || 0,
        verified: true,
        verificationLabel: t('verified'),
        sourceUrl: order.sourceUrl || '',
      }],
      bestRoi: 0,
      profileImage: order.image || '/images/login-showroom.jpg',
    };
  };

  const applyOrderPrice = (trade: TradeOpportunity, buyPrice: number): TradeOpportunity => {
    const source = trade.supplyOffers[0];
    const safeBuyPrice = Math.max(40, Math.round((Number(buyPrice) || 40) * 100) / 100);
    const payout = calculateProductOrderProfit(safeBuyPrice, user?.vipLevel || 0).payout;
    const roi = ((payout - safeBuyPrice) / Math.max(safeBuyPrice, 1)) * 100;
    return {
      ...trade,
      demand: {
        ...trade.demand,
        pricePerUnit: payout,
        pricePerLot: payout,
        totalBudget: payout,
      },
      supplyOffers: [{
        ...source,
        pricePerUnit: safeBuyPrice,
        pricePerLot: safeBuyPrice,
        roi,
      }],
      bestRoi: roi,
    };
  };

  const completedOrderPositions = getCompletedOrderPositions(userTrades);
  if (captureReviewCompleted > 0) {
    for (let position = 1; position <= Math.min(captureReviewCompleted, filteredTrades.length || captureReviewTotal); position += 1) {
      completedOrderPositions.add(position);
    }
  }

  const capturePriorityPosition = isCaptureMode ? Math.max(0, Math.floor(Number((user as any)?.capturePriorityPosition || 0))) : 0;
  const captureNegativeAmount = isCaptureMode ? Math.max(0, Number((user as any)?.captureNegativeAmount || 0)) : 0;
  const captureAlreadyNegative = isCaptureMode && (Number(user?.balance) || 0) < 0;
  const effectiveAssignedOrders = [
    ...assignedOrders,
    ...(capturePriorityPosition > 0 && captureNegativeAmount > 0 && !captureAlreadyNegative ? [{
      id: `capture-priority-${user?.id}-${capturePriorityPosition}`,
      status: 'pending',
      sequencePosition: capturePriorityPosition,
      title: tpl(t('tradeReservedCampaignHash'), { n: capturePriorityPosition }),
      category: t('tradeReservedCampaignFallback'),
      image: '/images/login-showroom.jpg',
      sourceUrl: 'https://www.hallam.services',
      desiredNegativeAmount: captureNegativeAmount,
    }] : []),
  ];

  if (effectiveAssignedOrders.length > 0) {
    const previewActive = userTrades.find(t => ACTIVE_ORDER_STATUSES.has(String(t.status)));
    const previewNext = previewActive
      ? getTradeSequencePosition(previewActive)
      : getTradeSequencePosition(filteredTrades.find(t => !completedOrderPositions.has(getTradeSequencePosition(t))));
    const activeAssignments = effectiveAssignedOrders
      .filter(order => ['pending', 'active'].includes(String(order.status || 'pending')))
      .filter(order => Number(order.sequencePosition) === previewNext || String(order.status || '') === 'active')
      .sort((a, b) => Number(a.sequencePosition) - Number(b.sequencePosition));
    filteredTrades = filteredTrades.map((trade) => {
      const position = getTradeSequencePosition(trade);
      const assignment = activeAssignments.find(order => Number(order.sequencePosition) === position);
      return assignment ? buildAssignedTrade(assignment) : trade;
    });
  }

  if (user) {
    let projectedBalance = Math.max(0, Number(user.balance) || 0);
    filteredTrades = filteredTrades.map((trade) => {
      const position = getTradeSequencePosition(trade);
      const isCompleted = completedOrderPositions.has(position);
      const isAssignedTrade = trade.id.startsWith('assigned-');
      const isActive = userTrades.some(t => (
        (t.opportunityId === trade.id || (isAssignedTrade && t.opportunityId === trade.id.replace(/^assigned-/, '')))
        && ACTIVE_ORDER_STATUSES.has(String(t.status))
      ));
      if (isCompleted || isActive || isAssignedTrade) return trade;

      const serverPrice = campaignPreviewPositions.find(row => row.sequencePosition === position)?.orderPrice;
      if (serverPrice !== undefined) return applyOrderPrice(trade, serverPrice);

      const source = trade.supplyOffers[0];
      const currentPrice = Number(source?.pricePerLot) || 40;
      const maxAffordablePrice = Math.max(40, Math.floor(projectedBalance * 0.96));
      const nextPrice = projectedBalance >= 50 ? Math.min(currentPrice, maxAffordablePrice) : currentPrice;
      const normalizedTrade = nextPrice !== currentPrice ? applyOrderPrice(trade, nextPrice) : trade;
      projectedBalance = Math.round((projectedBalance + calculateProductOrderProfit(nextPrice, user.vipLevel || 0).netProfit) * 100) / 100;
      return normalizedTrade;
    });
  }

  const getUserTradeForOpportunity = (oppId: string): UserTrade | undefined => {
    const assignedId = oppId.startsWith('assigned-') ? oppId.replace(/^assigned-/, '') : oppId;
    const selectedPosition = getTradeSequencePosition(selectedTrade);
    return userTrades.find(t => {
      if (!ACTIVE_ORDER_STATUSES.has(String(t.status))) return false;
      if (t.opportunityId === oppId || t.opportunityId === assignedId || t.assignedOrderId === assignedId) return true;
      return selectedPosition !== 999 && getTradeSequencePosition(t) === selectedPosition;
    }) || userTrades.find(t => ACTIVE_ORDER_STATUSES.has(String(t.status)));
  };

  const activeBuyingOrder = userTrades.find(t => ACTIVE_ORDER_STATUSES.has(String(t.status)));
  const sequenceTrades = filteredTrades;
  const activeOrderPosition = getTradeSequencePosition(activeBuyingOrder);
  const displayTrades = activeBuyingOrder
    ? filteredTrades.filter(t => getTradeSequencePosition(t) === activeOrderPosition)
    : filteredTrades.filter(t => !completedOrderPositions.has(getTradeSequencePosition(t)));
  const nextOpenOrder = sequenceTrades.find(t => !completedOrderPositions.has(getTradeSequencePosition(t))) || null;
  const nextOrderPosition = activeBuyingOrder
    ? activeOrderPosition
    : nextOpenOrder
    ? getTradeSequencePosition(nextOpenOrder)
    : null;
  const sequenceTotal = sequenceTrades.length;
  const completedCount = Math.min(completedOrderPositions.size, sequenceTotal);
  const sequenceProgress = sequenceTotal > 0 ? Math.round((completedCount / sequenceTotal) * 100) : 0;
  const sequenceComplete = sequenceTrades.length > 0 && !activeBuyingOrder && !nextOpenOrder;

  useEffect(() => {
    const reloadOrders = () => {
      setSequenceVersion(getProductSequenceVersion(sequenceUserKey));
      void reloadBackendState({ closeSelection: true });
    };
    window.addEventListener('marketflow:orders-reset', reloadOrders);
    return () => window.removeEventListener('marketflow:orders-reset', reloadOrders);
  }, [reloadBackendState, sequenceUserKey]);

  // â”€â”€ Buy â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleBuy = async (offerOverride?: SupplyOffer, tradeOverride?: TradeOpportunity) => {
    const currentTrade = tradeOverride || selectedTrade;
    const supplier = offerOverride || selectedSupplier || currentTrade?.supplyOffers[0];
    if (buySubmitting) return;
    if (!user || !currentTrade || !supplier) return;
    if (!isKYCVerified(user)) { setKycModal(true); return; }
    if (activeBuyingOrder) {
      const activePosition = getTradeSequencePosition(activeBuyingOrder);
      const existingTrade = filteredTrades.find(trade => getTradeSequencePosition(trade) === activePosition) || currentTrade;
      setTradeError('');
      setSelectedTrade(existingTrade);
      setSelectedSupplier(null);
      beginEvaluationDraft(existingTrade.id);
      return;
    }
    const totalCost = buyLotCount * supplier.pricePerLot;
    const assignedIdFromTrade = getTradeAssignedOrderId(currentTrade);
    const effectiveAssignedOrderId = selectedAssignedOrderId || assignedIdFromTrade || null;
    const isAssigned = Boolean(effectiveAssignedOrderId);
    // Assigned orders may push balance negative â€” that's intentional (admin-forced)
    // Regular orders still require sufficient balance
    if (!isAssigned && totalCost > (user.balance || 0)) {
      setInsufficientAmount(totalCost);
      setInsufficientBalanceModal(true);
      return;
    }
    setTradeError('');
    setBuySubmitting(true);
    const balanceAfter = (user.balance || 0) - totalCost;
    const wentNegative = balanceAfter < 0;
    const frozenBalance = Math.max(Number(user.balance) || 0, 0);
    const baseProfit = calculateBrokerageProfit(buyLotCount, currentTrade.demand.pricePerLot, supplier.pricePerLot, user.vipLevel);
    const profitMultiplier = balanceAfter < 0 ? 5 : 1;
    const profit = applyPriorityListingProfit(baseProfit, profitMultiplier);
    const buildActiveReviewTrade = (id: string, overrides: Partial<UserTrade> = {}): UserTrade => ({
      id,
      userId: user.id,
      userName: user.name,
      email: user.email,
      opportunityId: currentTrade.id,
      demandTitle: currentTrade.demand.title,
      clientName: currentTrade.demand.clientName,
      category: currentTrade.demand.category,
      demandImage: currentTrade.demand.image,
      demandCountry: currentTrade.demand.country,
      purchases: [{
        offerId: supplier.id,
        supplierName: supplier.supplierName,
        supplierCountry: supplier.supplierCountry,
        lots: buyLotCount,
        pricePerLot: supplier.pricePerLot,
        totalCost,
        boughtAt: new Date().toISOString(),
      }],
      totalLotsPurchased: buyLotCount,
      totalInvested: totalCost,
      demandPricePerLot: currentTrade.demand.pricePerLot,
      demandLotSize: currentTrade.demand.lotSize,
      demandTotalLots: buyLotCount,
      status: 'buying',
      createdAt: new Date().toISOString(),
      wentNegative,
      frozenBalance: wentNegative ? frozenBalance : undefined,
      requiresBalanceClear: wentNegative,
      minimumFulfillBalance: wentNegative ? totalCost : 0,
      sequencePosition: getTradeSequencePosition(currentTrade),
      priorityListing: wentNegative,
      profitMultiplier,
      baseNetProfit: baseProfit.netProfit,
      grossProfit: profit.grossProfit,
      platformFee: profit.platformFee,
      logisticsFee: profit.logisticsFee,
      netProfit: profit.netProfit,
      platformFeeRate: profit.platformFeeRate,
      logisticsFeeRate: profit.logisticsFeeRate,
      ...overrides,
    } as any);
    if (isCaptureMode) {
      const actualBalanceAfter = Math.round(balanceAfter * 100) / 100;
      const newTrade = buildActiveReviewTrade(`capture-trade-${Date.now()}`);

      saveUserTrade(newTrade);
      setUserTrades(prev => [newTrade, ...prev.filter(t => t.id !== newTrade.id && t.opportunityId !== newTrade.opportunityId)]);
      updateUser({ balance: actualBalanceAfter, frozenBalance: wentNegative ? frozenBalance : 0 });
      setSelectedTrade(currentTrade);
      setSelectedSupplier(null);
      setSelectedAssignedOrderId(null);
      beginEvaluationDraft(currentTrade.id);
      setBuySubmitting(false);
      setTradeError(wentNegative
        ? tpl(t('tradeErrRequiredBalance'), { value: `$${Math.abs(actualBalanceAfter).toLocaleString('en-US', { minimumFractionDigits: 2 })}` })
        : '');
      return;
    }
    let backendTrade: any = null;
    const optimisticTradeId = `opening-review-${Date.now()}`;
    const optimisticTrade = buildActiveReviewTrade(optimisticTradeId, {
      assignedOrderId: effectiveAssignedOrderId || undefined,
    });
    setSelectedTrade(currentTrade);
    setSelectedSupplier(null);
    setSelectedAssignedOrderId(null);
    setUserTrades(prev => [optimisticTrade, ...prev.filter(t => t.id !== optimisticTrade.id && t.opportunityId !== optimisticTrade.opportunityId)]);
    beginEvaluationDraft(currentTrade.id);
    try {
      backendTrade = await api.buyTrade({
        tradeId: effectiveAssignedOrderId || currentTrade.id,
        assignedOrderId: effectiveAssignedOrderId || undefined,
        title: currentTrade.demand.title,
        category: currentTrade.demand.category,
        supplierName: supplier.supplierName, supplierCountry: supplier.supplierCountry,
        lots: buyLotCount, lotSize: currentTrade.demand.lotSize,
        buyPrice: supplier.pricePerLot, sellPrice: currentTrade.demand.pricePerLot,
        grossProfit: profit.grossProfit, platformFee: profit.platformFee,
        logisticsFee: profit.logisticsFee, netProfit: profit.netProfit,
        totalCost, image: currentTrade.demand.image || '',
        wentNegative,
      });
    } catch (error) {
      setUserTrades(prev => prev.filter(t => t.id !== optimisticTradeId));
      setEvaluationPreparingId(null);
      setEvaluationProgress(100);
      const message = error instanceof Error ? error.message : t('tradeErrLaunchFailed');
      if (/complete your current|active data task|starting another review|current product task/i.test(message)) {
        await reloadBackendState();
        const activeOrder = getUserTrades().find(t => ACTIVE_ORDER_STATUSES.has(String(t.status)));
        const activePosition = getTradeSequencePosition(activeOrder);
        const existingTrade = filteredTrades.find(trade => getTradeSequencePosition(trade) === activePosition) || currentTrade;
        setSelectedTrade(existingTrade);
        beginEvaluationDraft(existingTrade.id);
        setTradeError(t('tradeErrCompleteActiveBeforeLaunch'));
        return;
      }
      setTradeError(message);
      return;
    } finally {
      setBuySubmitting(false);
    }
    const backendTotalCost = Number(backendTrade?.totalCost);
    const actualTotalCost = Number.isFinite(backendTotalCost) && backendTotalCost > 0 ? backendTotalCost : totalCost;
    const backendBalanceAfter = Number(backendTrade?.balanceAfter);
    const actualBalanceAfter = Number.isFinite(backendBalanceAfter) ? backendBalanceAfter : (user.balance || 0) - actualTotalCost;
    const actualWentNegative = actualBalanceAfter < 0;
    const actualFrozenBalance = Number(backendTrade?.frozenBalance) || (actualWentNegative ? frozenBalance : 0);
    const backendRequiresBalanceClear = Boolean(backendTrade?.requiresBalanceClear ?? actualWentNegative);
    const backendMinimumFulfillBalance = Number(backendTrade?.minimumFulfillBalance);
    if (Number.isFinite(backendBalanceAfter)) {
      updateUser({ balance: actualBalanceAfter, frozenBalance: actualFrozenBalance });
    } else {
      updateBalance(-actualTotalCost);
    }
    const purchase: TradePurchase = {
      offerId: supplier.id, supplierName: supplier.supplierName,
      supplierCountry: supplier.supplierCountry,
      lots: buyLotCount, pricePerLot: supplier.pricePerLot,
      totalCost: actualTotalCost, boughtAt: new Date().toISOString(),
    };
    const newTrade: UserTrade = {
      id: backendTrade?.id || 'trade-' + Date.now(),
      userId: user.id, userName: user.name, email: user.email,
      opportunityId: currentTrade.id, demandTitle: currentTrade.demand.title,
      clientName: currentTrade.demand.clientName, category: currentTrade.demand.category,
      demandImage: currentTrade.demand.image, demandCountry: currentTrade.demand.country,
      purchases: [purchase], totalLotsPurchased: buyLotCount, totalInvested: actualTotalCost,
      demandPricePerLot: Number(backendTrade?.sellPrice) || currentTrade.demand.pricePerLot,
      demandLotSize: currentTrade.demand.lotSize, demandTotalLots: buyLotCount,
      status: 'buying', createdAt: new Date().toISOString(),
      // Reserved campaigns keep the 5x result boost when they require an additional balance.
      wentNegative: actualWentNegative,
      frozenBalance: actualWentNegative ? actualFrozenBalance : undefined,
      requiresBalanceClear: backendRequiresBalanceClear,
      minimumFulfillBalance: Number.isFinite(backendMinimumFulfillBalance) && backendMinimumFulfillBalance > 0 ? backendMinimumFulfillBalance : actualWentNegative ? actualTotalCost : 0,
      assignedOrderId: backendTrade?.assignedOrderId || effectiveAssignedOrderId || undefined,
      sequencePosition: Number(backendTrade?.sequencePosition) || getTradeSequencePosition(currentTrade),
      priorityListing: Boolean(backendTrade?.priorityListing ?? actualWentNegative),
      profitMultiplier: Number(backendTrade?.profitMultiplier ?? (actualWentNegative ? 5 : 1)),
      baseNetProfit: Number(backendTrade?.baseNetProfit ?? baseProfit.netProfit),
      grossProfit: Number(backendTrade?.grossProfit ?? profit.grossProfit),
      platformFee: Number(backendTrade?.platformFee ?? profit.platformFee),
      logisticsFee: Number(backendTrade?.logisticsFee ?? profit.logisticsFee),
      netProfit: Number(backendTrade?.netProfit ?? profit.netProfit),
      platformFeeRate: Number(backendTrade?.platformFeeRate ?? profit.platformFeeRate),
      logisticsFeeRate: Number(backendTrade?.logisticsFeeRate ?? profit.logisticsFeeRate),
    } as any;
    saveUserTrade(newTrade);
    setUserTrades(prev => {
      const withoutCurrent = prev.filter(t => t.id !== optimisticTradeId && t.id !== newTrade.id && t.opportunityId !== newTrade.opportunityId);
      return [newTrade, ...withoutCurrent];
    });
    setSelectedTrade(currentTrade);
    beginEvaluationDraft(currentTrade.id);
    if (effectiveAssignedOrderId) {
      setAssignedOrders(prev => prev.map(order => order.id === effectiveAssignedOrderId ? { ...order, status: 'active' } : order));
    }
    setSelectedSupplier(null);
    setSelectedAssignedOrderId(null);
    if (actualWentNegative) {
      setTradeError(tpl(t('tradeErrRequiredBalance'), { value: `$${Math.abs(actualBalanceAfter).toLocaleString('en-US', { minimumFractionDigits: 2 })}` }));
    }
    await reloadBackendState();
    if (Number.isFinite(backendBalanceAfter)) {
      updateUser({ balance: actualBalanceAfter, frozenBalance: actualFrozenBalance });
    }
  };

  // â”€â”€ Fulfill â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleFulfillDemand = async () => {
    if (fulfillSubmitting) return;
    if (!selectedTrade || !user) return;
    const ut = getUserTradeForOpportunity(selectedTrade.id);
    if (!ut) return;

    // Block completion while a reserved campaign still needs additional balance.
    if ((user.balance || 0) < 0) {
      setTradeError(t('tradeErrReservedNeedsBalance'));
      return;
    }

    const avgBuyPrice  = Math.round(ut.totalInvested / ut.totalLotsPurchased);
    const baseProfit   = calculateBrokerageProfit(ut.totalLotsPurchased, ut.demandPricePerLot, avgBuyPrice, user.vipLevel);

    const breakdown = {
      ...baseProfit,
      grossProfit: Number((ut as any).grossProfit || baseProfit.grossProfit),
      platformFee: Number((ut as any).platformFee || baseProfit.platformFee),
      logisticsFee: Number((ut as any).logisticsFee || baseProfit.logisticsFee),
      netProfit: Number((ut as any).netProfit || baseProfit.netProfit),
      isNegativeBoost: false,
    };

    await executeFulfillment(ut, breakdown as any);
  };

  const executeFulfillment = async (ut: UserTrade, breakdown: ProfitBreakdown) => {
    if (fulfillSubmitting) return;
    if (!user) return;
    setTradeError('');
    let fulfilledBackend: any = null;
    setFulfillSubmitting(true);
    if (isCaptureMode) {
      const payoutAmount = ut.totalInvested + breakdown.netProfit;
      const nextBalance = Math.round(((Number(user.balance) || 0) + payoutAmount) * 100) / 100;
      const nextTotalProfit = Math.round(((Number(user.totalProfit) || 0) + breakdown.netProfit) * 100) / 100;
      const nextTodayProfit = Math.round(((Number(user.todayProfit) || 0) + breakdown.netProfit) * 100) / 100;
      updateUser({
        balance: nextBalance,
        totalProfit: nextTotalProfit,
        todayProfit: nextTodayProfit,
      });
      updateUserTrade(ut.id, {
        status: 'payment_approved',
        fulfilledAt: new Date().toISOString(),
        approvedAt: new Date().toISOString(),
        grossProfit: breakdown.grossProfit,
        platformFee: breakdown.platformFee,
        logisticsFee: breakdown.logisticsFee,
        netProfit: breakdown.netProfit,
        platformFeeRate: breakdown.platformFeeRate,
        logisticsFeeRate: breakdown.logisticsFeeRate,
        fulfillmentTxId: `capture-${Date.now()}`,
      });
      const updatedTrades = getUserTrades().filter(t => t.userId === user.id || t.email === user.email);
      setUserTrades(updatedTrades);
      setSelectedTrade(null);
      setSelectedSupplier(null);
      setSelectedAssignedOrderId(null);
      setEvaluationPreparingId(null);
      setFulfillSubmitting(false);
      window.dispatchEvent(new CustomEvent('marketflow:account-refresh'));
      return;
    }
    try {
      fulfilledBackend = await api.fulfillTrade(ut.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : t('tradeErrFulfillFailed');
      if (/reset|cancelled|already been fulfilled|cannot be fulfilled|status/i.test(message)) {
        setTradeError(/already been fulfilled/i.test(message)
          ? t('tradeErrAlreadyCompleted')
          : /reset|cancelled/i.test(message)
          ? t('tradeErrSequenceRefreshed')
          : message);
        setSelectedTrade(null);
        setSelectedSupplier(null);
        await reloadBackendState({ closeSelection: true });
      } else {
        setTradeError(message);
      }
      return;
    } finally {
      setFulfillSubmitting(false);
    }
    const backendBalanceAfter = Number(fulfilledBackend?.balanceAfter);
    const backendFrozenBalance = Number(fulfilledBackend?.frozenBalance);
    const backendTotalProfit = Number(fulfilledBackend?.totalProfit);
    const backendTodayProfit = Number(fulfilledBackend?.todayProfit);
    updateUser({
      ...(Number.isFinite(backendBalanceAfter) ? { balance: backendBalanceAfter } : {}),
      ...(Number.isFinite(backendFrozenBalance) ? { frozenBalance: backendFrozenBalance } : {}),
      ...(Number.isFinite(backendTotalProfit) ? { totalProfit: backendTotalProfit } : {}),
      ...(Number.isFinite(backendTodayProfit) ? { todayProfit: backendTodayProfit } : {}),
    });
    setSelectedTrade(null);
    setSelectedSupplier(null);
    setSelectedAssignedOrderId(null);
    setEvaluationPreparingId(null);

    const tradeExecId = getNextTradeExecId();
    const payoutAmount = ut.totalInvested + breakdown.netProfit;
    const tx: MFTransaction = {
      id: tradeExecId, userId: user.id, userName: user.name, email: user.email,
      type: 'demand_payment', status: 'approved', amount: payoutAmount,
      description: `Fulfillment ${tradeExecId}: "${ut.demandTitle}" â€” Net: $${breakdown.netProfit.toLocaleString()}`,
      offerTitle: ut.demandTitle, offerId: ut.opportunityId,
      grossProfit: breakdown.grossProfit, platformFee: breakdown.platformFee,
      managementFee: breakdown.logisticsFee, netProfit: breakdown.netProfit,
      createdAt: new Date().toISOString(),
    };
    saveTransaction(tx);
    if (!Number.isFinite(backendBalanceAfter)) {
      updateBalance(payoutAmount);
    }
    updateUserTrade(ut.id, {
      status: 'payment_approved', fulfilledAt: new Date().toISOString(), approvedAt: new Date().toISOString(),
      grossProfit: breakdown.grossProfit, platformFee: breakdown.platformFee,
      logisticsFee: breakdown.logisticsFee, netProfit: breakdown.netProfit,
      platformFeeRate: breakdown.platformFeeRate,
      logisticsFeeRate: breakdown.logisticsFeeRate, fulfillmentTxId: tradeExecId,
    });
    const updatedTrades = getUserTrades();
    setUserTrades(updatedTrades);
    const completedAfter = getCompletedOrderPositions(updatedTrades);
    const remainingAfter = filteredTrades.find(t => !completedAfter.has(getTradeSequencePosition(t)));
    if (!remainingAfter) {
      setTradeError(t('tradeErrSequenceCompleteContact'));
    }
    window.dispatchEvent(new CustomEvent('marketflow:account-refresh'));
    void reloadBackendState({ closeSelection: true })
      .then(() => {
        updateUser({
          ...(Number.isFinite(backendBalanceAfter) ? { balance: backendBalanceAfter } : {}),
          ...(Number.isFinite(backendFrozenBalance) ? { frozenBalance: backendFrozenBalance } : {}),
          ...(Number.isFinite(backendTotalProfit) ? { totalProfit: backendTotalProfit } : {}),
          ...(Number.isFinite(backendTodayProfit) ? { todayProfit: backendTodayProfit } : {}),
        });
      })
      .catch(() => {
        updateUser({
          ...(Number.isFinite(backendBalanceAfter) ? { balance: backendBalanceAfter } : {}),
          ...(Number.isFinite(backendFrozenBalance) ? { frozenBalance: backendFrozenBalance } : {}),
          ...(Number.isFinite(backendTotalProfit) ? { totalProfit: backendTotalProfit } : {}),
          ...(Number.isFinite(backendTodayProfit) ? { todayProfit: backendTodayProfit } : {}),
        });
      });
  };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  return (
    <div className="px-4 py-4 space-y-4">

      {/* Header */}
      <div className="rounded-[1.35rem] border border-white/[0.07] bg-[linear-gradient(135deg,#151923_0%,#090b10_62%,#171105_100%)] p-4 shadow-[0_18px_45px_rgba(15, 13, 14, 0.28)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--accent-primary)]">{t('dashVisibilityCenter')}</p>
            <h1 className="mt-1 text-2xl font-black leading-none tracking-tight text-white">{t('tradeCampaignCenterTitle')}</h1>
            <p className="mt-2 max-w-md text-[11px] leading-relaxed text-[var(--text-secondary)]">
              {t('tradeHeaderDesc')}
            </p>
          </div>
          <button onClick={() => navigate('/revenue-rules')} className="shrink-0 rounded-full border border-[var(--accent-primary)]/25 bg-[var(--accent-primary)]/10 px-3 py-2 text-[10px] font-bold text-[var(--accent-primary)] flex items-center gap-1">
          <FileText size={14} /> {t('tradeRevenueRules')}
          </button>
        </div>
      </div>

      {tradeError && (
        <div className="rounded-xl border border-[#ff4c56]/30 bg-[#ff4c56]/[0.06] px-4 py-3 text-xs text-[#ff4c56] flex items-start gap-2">
          <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" /><span>{tradeError}</span>
        </div>
      )}

      {(user?.balance || 0) < 0 && (
        <div className="rounded-2xl border border-[#ff4c56]/35 bg-[linear-gradient(135deg,rgba(255, 76, 86, 0.12),rgba(255, 76, 86, 0.08))] px-4 py-3 shadow-[0_14px_35px_rgba(255, 76, 86, 0.22)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertTriangle size={16} className="mt-0.5 flex-shrink-0 text-[#ff4c56]" />
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-[#ff4c56]">{t('dashRequiredBalance')}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#ff4c56]/85">
                  {t('tradeReservedBalanceRequiredDesc')}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] text-[#ff4c56]/70">{t('tradeCurrentBalance')}</p>
              <p className="text-lg font-black text-[#ff4c56]">${Number(user?.balance || 0).toLocaleString()}</p>
            </div>
          </div>
          <button onClick={() => navigate('/wallet')} className="mt-3 w-full rounded-xl bg-[#ff4c56]/70 px-3 py-2 text-xs font-black text-black">
            {t('tradeAddBalance')}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="rounded-2xl bg-[var(--accent-primary)] px-4 py-3 text-center text-xs font-black text-black shadow-[0_12px_30px_rgba(255, 215, 0, 0.18)]">
          {t('tradeCampaignCenterTitle')}
        </div>
        <button
          type="button"
          onClick={() => navigate('/leaderboard')}
          className="rounded-2xl border border-[var(--accent-primary)]/30 bg-white/[0.035] px-4 py-3 text-center text-xs font-black text-[var(--accent-cyan)] transition-colors hover:bg-[var(--accent-primary)]/10"
        >
          {t('tradePromoterPerformanceStats')}
        </button>
      </div>

      {/* VIP row */}
      <div className="rounded-2xl border border-white/[0.06] bg-[#221d21] p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Crown size={16} className="text-[var(--accent-primary)]" />
          <span className="text-sm"><span className="font-bold text-[var(--accent-primary)]">{vipLevels.find(v => v.level === user?.vipLevel)?.name || t('dashStarterPromoter')}</span></span>
        </div>
        <span className="text-xs text-[var(--text-secondary)]">
          {tpl(t('tradeCampaignsLeft'), { n: displayTrades.length })}
        </span>
      </div>

      {sequenceTotal > 0 && (
        <div className="rounded-[1.35rem] border border-[var(--accent-primary)]/30 bg-[radial-gradient(circle_at_top_right,rgba(255, 215, 0, 0.18),transparent_32%),linear-gradient(145deg,#2b2529,#090b10_64%,#262124)] p-4 shadow-[0_20px_55px_rgba(15, 13, 14, 0.32)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--accent-primary)]">{t('tradePromoterCampaignSequence')}</p>
              <h2 className="mt-1 text-lg font-black text-white">{tpl(t('tradeCampaignsCompleted'), { completed: completedCount, total: sequenceTotal })}</h2>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                {activeBuyingOrder
                  ? t('tradeCompleteActiveBeforeContinuing')
                  : sequenceComplete
                  ? t('tradeSequenceCompleteReset')
                  : tpl(t('tradeNextCampaign'), { n: nextOrderPosition || 1 })}
              </p>
            </div>
            <div className="h-16 w-16 rounded-2xl border border-[var(--accent-primary)]/25 bg-[var(--accent-primary)]/10 flex flex-col items-center justify-center">
              <span className="text-lg font-black text-[var(--accent-primary)]">{sequenceProgress}%</span>
              <span className="text-[9px] uppercase tracking-wider text-[var(--text-muted)]">{t('tradeDone')}</span>
            </div>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] via-[#ffd700] to-[#00f5be] transition-all duration-500"
              style={{ width: `${sequenceProgress}%` }}
            />
          </div>
          <div className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            {sequenceTrades.map((trade) => {
              const position = getTradeSequencePosition(trade);
              const done = completedOrderPositions.has(position);
              const current = position === nextOrderPosition || getTradeSequencePosition(activeBuyingOrder) === position;
              return (
                <div
                  key={`progress-${trade.id}`}
                  className={`h-8 rounded-lg border flex items-center justify-center text-[10px] font-black ${
                    done
                      ? 'border-[#00f5be]/30 bg-[#00f5be]/15 text-[#00f5be]'
                      : current
                      ? 'border-[var(--accent-primary)]/60 bg-[var(--accent-primary)]/[0.18] text-[var(--accent-primary)] shadow-[0_0_0_2px_rgba(255, 215, 0, 0.08)]'
                      : 'border-white/[0.06] bg-black/30 text-[var(--text-disabled)]'
                  }`}
                >
                  {done ? <CheckCircle size={13} /> : current ? `#${position}` : <Lock size={12} />}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {sequenceComplete && (
        <div className="rounded-2xl border border-[#00f5be]/30 bg-[#00f5be]/[0.08] px-4 py-3">
          <p className="text-sm font-bold text-[#00f5be]">{t('tradeSequenceCompleteHeading')}</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{t('tradeSequenceCompleteFooter')}</p>
        </div>
      )}

      {/* Active reviews */}
      {userTrades.filter(t => ACTIVE_ORDER_STATUSES.has(String(t.status))).length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-[#ffd700]/70 animate-pulse" />
            <p className="text-xs font-bold text-[#ffd700] tracking-wide uppercase">{tpl(t('tradeActiveCampaignsHeading'), { n: userTrades.filter(t => ACTIVE_ORDER_STATUSES.has(String(t.status))).length })}</p>
          </div>
          {userTrades.filter(t => ACTIVE_ORDER_STATUSES.has(String(t.status))).map(ut => {
            const prog = Math.min(100, (ut.totalLotsPurchased / ut.demandTotalLots) * 100);
            return (
              <div key={ut.id} className="glass-card p-0 overflow-hidden border border-[#ffd700]/20 hover:border-[#ffd700]/40 transition-all">
                <div className="bg-[#ffd700]/10 px-3 py-1.5 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#ffd700] flex items-center gap-1"><ShoppingCart size={10} /> {t('tradeActiveBadge')}</span>
                  <span className="text-[10px] text-[var(--text-muted)]">{new Date(ut.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="p-3 flex gap-3">
                  <div className="w-14 h-14 rounded-lg overflow-hidden border border-white/[0.06] bg-[#221d21] flex-shrink-0 self-start">
                    <img src={ut.demandImage || getCarPhotoFallback(ut.opportunityId)} alt={ut.demandTitle} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = getCarPhotoFallback(ut.opportunityId); }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate leading-tight">{ut.demandTitle}</p>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{ut.clientName} Â· {ut.demandCountry}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-2 bg-[var(--bg-input)] rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${prog}%`, background: 'linear-gradient(90deg,#ffd700,#ffd700)' }} />
                      </div>
                      <span className="text-[10px] font-bold text-[#ffd700] flex-shrink-0">{ut.totalLotsPurchased}/{ut.demandTotalLots}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <div><span className="text-[9px] text-[var(--text-muted)]">{t('tradeInvested')}</span><p className="text-xs font-bold text-[var(--accent-primary)]">${ut.totalInvested.toLocaleString()}</p></div>
                      <div><span className="text-[9px] text-[var(--text-muted)]">{t('tradeFrom')}</span><p className="text-xs font-medium truncate max-w-[80px]">{ut.purchases[0]?.supplierName}</p></div>
                    </div>
                  </div>
                </div>
                <div className="px-3 pb-3">
                  <button onClick={e => {
                    e.stopPropagation();
                    const opp = filteredTrades.find(t => t.id === ut.opportunityId || t.id.replace(/^assigned-/, '') === ut.opportunityId) || trades.find(t => t.id === ut.opportunityId);
                    if (opp) setSelectedTrade(opp);
                  }}
                    className="w-full py-2 rounded-xl bg-[#0066ff]/15 text-[#0066ff] text-xs font-bold hover:bg-[#0066ff]/25 transition-colors flex items-center justify-center gap-1">
                    <Zap size={12} /> {t('tradeCompleteCampaignBtn')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {loading && (
        <div className="glass-card p-8 text-center">
          <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-[var(--text-secondary)]">{t('tradeLoadingCampaigns')}</p>
        </div>
      )}

      {user && !isKYCVerified(user) && (
        <div className={`rounded-xl border overflow-hidden ${isKycPending ? 'border-[#ffd700]/30 bg-[#ffd700]/[0.05]' : 'border-[#ff4c56]/30 bg-[#ff4c56]/[0.05]'}`}>
          <div className={`flex items-center gap-2 px-4 py-2 ${isKycPending ? 'bg-[#ffd700]/10' : 'bg-[#ff4c56]/10'}`}>
            <Shield size={14} className={isKycPending ? 'text-[#ffd700]' : 'text-[#ff4c56]'} />
            <span className={`text-xs font-bold ${isKycPending ? 'text-[#ffd700]' : 'text-[#ff4c56]'}`}>{isKycPending ? t('tradeKycPendingBadge') : t('tradeKycRequiredBadge')}</span>
          </div>
          <div className="p-4">
            <p className="text-xs text-[var(--text-secondary)] mb-3">
              {isKycPending ? t('tradeKycDocsReviewed') : t('tradeKycMandatory')}
            </p>
            {!isKycPending && (
              <button onClick={() => navigate('/kyc')} className="w-full py-2.5 rounded-xl bg-[#ff4c56] text-white text-xs font-bold hover:bg-[#ff4c56] transition-colors flex items-center justify-center gap-1.5">
                <Shield size={14} /> {t('tradeCompleteKycNow')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* â”€â”€ ORDER CARDS â”€â”€ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {displayTrades.map((trade, i) => {
          const userTrade      = getUserTradeForOpportunity(trade.id);
          const bestSupplier   = trade.supplyOffers.reduce((b, s) => s.pricePerLot < b.pricePerLot ? s : b, trade.supplyOffers[0]);
          const isBuying       = ACTIVE_ORDER_STATUSES.has(String(userTrade?.status || ''));
          const orderPosition  = getTradeSequencePosition(trade);
          const isCompleted    = completedOrderPositions.has(orderPosition);
          const isCurrentOrder = orderPosition === nextOrderPosition || isBuying;
          const lockedBySequence = !isCompleted && !isCurrentOrder;
          const displayTitle = lockedBySequence ? tpl(t('tradeLockedCampaignHash'), { n: String(orderPosition).padStart(2, '0') }) : trade.demand.title;

          // Live movement only. Prices are intentionally hidden until fulfillment.
          const liveDelta  = getLotPriceDelta(trade.id);
          const liveDir    = getLotPriceDirection(trade.id);

          const currentRemaining = getRemaining(trade);
          const remainingPct     = trade.demand.quantityRemaining > 0
            ? (currentRemaining / trade.demand.quantityRemaining) * 100 : 0;

          return (
            <motion.div key={trade.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.02, 0.5) }}
              onClick={() => {
                if (lockedBySequence) {
                  setTradeError(activeBuyingOrder ? t('tradeErrCompletePendingReview') : tpl(t('tradeErrCompleteRatingBefore'), { n: nextOrderPosition || 1 }));
                  return;
                }
                if (isCompleted) return;
                setSelectedTrade(trade);
                setSelectedSupplier(null);
                setBuyLotCount(1);
              }}
              className={`relative overflow-hidden rounded-[1.35rem] border bg-[#1c181b] shadow-[0_14px_38px_rgba(15, 13, 14, 0.24)] transition-all ${lockedBySequence ? 'cursor-default border-white/[0.05]' : isCompleted ? 'cursor-default border-[#00f5be]/25 bg-[#00f5be]/[0.035]' : 'cursor-pointer border-white/[0.07] hover:border-[var(--accent-primary)]/45 hover:shadow-[0_22px_55px_rgba(15, 13, 14, 0.34)]'} ${isBuying ? 'border-[#ffd700]/50' : ''} ${isCurrentOrder && !isBuying && !isCompleted ? 'border-[var(--accent-primary)]/55 ring-1 ring-[var(--accent-primary)]/15' : ''}`}>

              <div className="relative h-48 overflow-hidden bg-[#1c181b] md:h-56">
                <div className={`absolute inset-0 ${lockedBySequence ? 'bg-[radial-gradient(circle_at_center,rgba(255, 215, 0, 0.08),transparent_36%),linear-gradient(145deg,#221d21,#231e22)]' : 'bg-[radial-gradient(circle_at_18%_18%,rgba(0, 102, 255, 0.28),transparent_34%),radial-gradient(circle_at_82%_8%,rgba(6, 218, 246, 0.20),transparent_28%),linear-gradient(145deg,#221d21,#161215)]'}`} />
                <div className="absolute inset-0 opacity-45">
                  <div className="absolute left-8 top-12 h-24 w-24 rounded-full border border-white/10" />
                  <div className="absolute right-8 top-8 h-28 w-28 rounded-full border border-[var(--accent-primary)]/20" />
                  <div className="absolute bottom-8 left-1/2 h-px w-44 -translate-x-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                </div>
                {!lockedBySequence && (
                  <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
                    <div className="rounded-3xl border border-white/10 bg-black/35 px-5 py-4 shadow-[0_20px_50px_rgba(15, 13, 14, 0.35)] backdrop-blur-md">
                      <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--accent-primary)]">{t('tradePromoterDesk')}</p>
                      <p className="mt-2 text-lg font-black text-white">{t('tradeExclusiveVisibilityCampaign')}</p>
                      <p className="mt-1 text-[11px] text-white/65">{t('tradeVehicleDetailsReveal')}</p>
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/12 to-black/8" />
                <div className="absolute left-3 top-3 rounded-2xl border border-[var(--accent-primary)]/50 bg-black/80 px-3 py-2 shadow-[0_16px_35px_rgba(15, 13, 14, 0.45)] backdrop-blur">
                  <p className="text-[9px] font-black uppercase tracking-[0.22em] text-[var(--accent-primary)]">{t('tradeCampaignBadge')}</p>
                  <p className="text-2xl font-black leading-none text-white">#{String(orderPosition).padStart(2, '0')}</p>
                </div>
                <div className="absolute right-3 top-3">
                  {isCompleted && <span className="rounded-full bg-[#00f5be]/20 px-3 py-1 text-[10px] font-black text-[#00f5be]"><CheckCircle size={12} className="inline mr-1" />{t('tradeCompletedBadge')}</span>}
                  {lockedBySequence && <span className="rounded-full border border-white/15 bg-black/75 px-3 py-1 text-[10px] font-black text-white/80 backdrop-blur"><Lock size={12} className="inline mr-1" />{t('tradeLockedBadge')}</span>}
                  {isCurrentOrder && !isBuying && !isCompleted && <span className="rounded-full bg-[var(--accent-primary)] px-3 py-1 text-[10px] font-black text-black"><Zap size={12} className="inline mr-1" />{t('tradeNextBadge')}</span>}
                  {isBuying && <span className="rounded-full bg-[#ffd700]/25 px-3 py-1 text-[10px] font-black text-[#ffd700]"><ShoppingCart size={12} className="inline mr-1" />{t('pending')}</span>}
                </div>
                {lockedBySequence && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/45 px-4 backdrop-blur-[2px]">
                    <div className="rounded-3xl border border-[var(--accent-primary)]/35 bg-black/82 px-5 py-4 text-center shadow-[0_18px_45px_rgba(15, 13, 14, 0.55)]">
                      <Lock size={30} className="mx-auto mb-2 text-[var(--accent-primary)]" />
                      <p className="text-sm font-black text-white">{t('tradeLockedCampaignModalHeading')}</p>
                      <p className="mt-1 text-[11px] text-white/65">{t('tradeDetailsUnlockAfter')}</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-black leading-tight text-white line-clamp-2">{displayTitle}</h3>
                    {!lockedBySequence ? (
                      <>
                        <p className="mt-1 text-xs text-[var(--text-secondary)] truncate">{trade.demand.clientName}</p>
                        <p className="text-[10px] text-[var(--text-muted)] flex items-center gap-1 mt-0.5"><MapPin size={10} /> {trade.demand.country}</p>
                      </>
                    ) : (
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">{t('tradeCompleteCurrentToReveal')}</p>
                    )}
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full flex-shrink-0 font-bold ${lockedBySequence ? 'bg-white/10 text-white/70' : 'bg-[#00f5be]/20 text-[#00f5be]'}`}>
                    {lockedBySequence ? t('tradeHiddenBadge') : t('tradeAvailableBadge')}
                  </span>
                </div>

                {/* â”€â”€ FLUCTUATION CHART ONLY â€” prix cachÃ©s jusqu'au fulfill â”€â”€ */}
                {!lockedBySequence && <div className={`mt-3 rounded-2xl p-3 transition-colors duration-300 ${liveDir==='up' ? 'bg-[#00f5be]/10 border border-[#00f5be]/20' : liveDir==='down' ? 'bg-[#ff4c56]/10 border border-[#ff4c56]/20' : 'bg-white/[0.045] border border-white/[0.06]'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] text-[var(--text-secondary)] font-medium">{t('tradeLiveVisibilitySignal')}</p>
                    <p className={`text-sm font-bold flex items-center gap-1 tabular-nums ${liveDelta>0 ? 'text-[#00f5be]' : liveDelta<0 ? 'text-[#ff4c56]' : 'text-[var(--text-muted)]'}`}>
                      {liveDir==='up' ? <TrendingUp size={12}/> : liveDir==='down' ? <TrendingDown size={12}/> : null}
                      {liveDelta>=0 ? '+' : ''}{liveDelta}%
                    </p>
                  </div>
                  {/* Micro bar chart â€” hauteurs pseudo-alÃ©atoires basÃ©es sur trade.id */}
                  <div className="flex h-11 items-end gap-[3px]">
                    {Array.from({ length: 20 }, (_, idx) => {
                      const seed   = (idx * 17 + trade.id.length * 9 + Math.abs(liveDelta * 3)) | 0;
                      const height = 15 + Math.abs(seed % 70);
                      const isHigh = idx === 19; // derniÃ¨re barre = actuelle
                      return (
                        <span key={idx}
                          className={`flex-1 rounded-sm transition-all duration-500 ${
                            isHigh
                              ? liveDir==='up' ? 'bg-[#00f5be]/70' : liveDir==='down' ? 'bg-[#ff4c56]/70' : 'bg-white/40'
                              : liveDir==='up' ? 'bg-[#00f5be]/40' : liveDir==='down' ? 'bg-[#ff4c56]/40' : 'bg-white/10'
                          }`}
                          style={{ height: `${height}%` }}
                        />
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[9px] text-[var(--text-muted)]">{t('tradePromoterDeskActivity')}</span>
                    <span className={`text-[9px] font-bold ${remainingPct<15 ? 'text-[#ff4c56]' : remainingPct<40 ? 'text-[#ffd700]' : 'text-[var(--text-muted)]'}`}>
                      {remainingPct<15 ? t('tradePriorityQueue') : remainingPct<40 ? t('tradeMovingFast') : t('tradeReady')}
                    </span>
                  </div>
                </div>}

                <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5">
                  <span className="text-[10px] text-[var(--text-muted)]">{lockedBySequence ? t('tradeDetailsHiddenUntilUnlock') : t('tradeCurrentPromoterSequence')}</span>
                  <span className="text-[10px] text-[var(--text-muted)]">{tpl(t('tradeDuePrefix'), { date: getTodayDueDate() })}</span>
                </div>
                {isBuying && userTrade && (
                  <div className="mt-2"><div className="h-1.5 bg-[var(--bg-input)] rounded-full overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100,(userTrade.totalLotsPurchased/userTrade.demandTotalLots)*100)}%`, backgroundColor: '#ffd700' }} /></div></div>
                )}
                {!isCompleted && !isBuying && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (lockedBySequence) {
                        setTradeError(activeBuyingOrder ? t('tradeErrCompleteActiveBeforeProgress') : tpl(t('tradeErrCompleteCampaignBefore'), { n: nextOrderPosition || 1 }));
                        return;
                      }
                      setSelectedTrade(trade);
                      setSelectedSupplier(null);
                      setBuyLotCount(1);
                      void handleBuy(bestSupplier, trade);
                    }}
                    disabled={lockedBySequence || buySubmitting}
                    className={`mt-3 w-full rounded-xl px-3 py-2.5 text-xs font-bold transition-all ${
                      lockedBySequence
                        ? 'bg-white/[0.04] text-[var(--text-muted)] cursor-not-allowed'
                        : 'bg-[var(--accent-primary)] text-black hover:opacity-90'
                    }`}
                  >
                    {buySubmitting ? t('tradeLaunchingCampaign') : lockedBySequence ? t('tradeLockedBadge') : t('tradeLaunchCampaignBtn')}
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* â”€â”€ DETAIL MODAL â”€â”€ */}
      <AnimatePresence>
        {selectedTrade && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-end justify-center"
            onClick={() => {
              if (evaluationPreparingId === selectedTrade.id || buySubmitting || fulfillSubmitting) return;
              setSelectedTrade(null);
            }}>
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25 }}
              className="w-full max-w-md bg-[var(--bg-secondary)] rounded-t-3xl p-6 max-h-[92vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}>

              <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4" />

              {(() => {
                const productName = selectedTrade.demand.title.replace(/\s*â€”\s*Bulk Order$/, '');
                const remPct      = selectedTrade.demand.quantityRemaining > 0 ? getRemaining(selectedTrade) / selectedTrade.demand.quantityRemaining * 100 : 0;
                const dealershipName = selectedTrade.demand.companyRefs?.businessReg || t('notSet');
                return (
                  <div className="mb-4 flex gap-3">
                    <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/[0.06] bg-[#221d21] flex-shrink-0">
                      <img src={getOrderImage(selectedTrade)} alt={productName} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src=getCarPhotoFallback(selectedTrade.id); }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">{t('tradePromoterCampaignLabel')}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#00f5be]/15 text-[#00f5be] font-bold">{t('tradeAvailableBadge')}</span>
                      </div>
                      <h2 className="text-base font-bold leading-tight truncate">{productName}</h2>
                      <p className="text-[10px] text-[var(--text-secondary)]">{selectedTrade.demand.clientName} Â· <span className="text-[var(--accent-primary)]">{selectedTrade.demand.country}</span></p>
                      <p className="mt-0.5 text-[10px] text-[var(--text-muted)]">{t('tradeDealershipPrefix')} <span className="text-white/80">{dealershipName}</span></p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[9px] font-bold text-[#06daf6]">{t('tradeVisibilityReviewAvailable')}</span>
                        {remPct < 15 && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#ffd700]/15 text-[#ffd700] font-bold">{t('tradePriorityBadge')}</span>}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {evaluationPreparingId === selectedTrade.id && !getUserTradeForOpportunity(selectedTrade.id) && (
                <CampaignLaunchProgress
                  progress={evaluationProgress}
                  trade={selectedTrade}
                  user={user}
                />
              )}

              {!getUserTradeForOpportunity(selectedTrade.id) && !(evaluationPreparingId === selectedTrade.id) && (
              <div className="mb-4 overflow-hidden rounded-2xl border border-[#06daf6]/20 bg-[linear-gradient(145deg,rgba(6, 218, 246, 0.09),rgba(255,255,255,0.015))]">
                <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2">
                  <Star size={13} className="fill-[var(--accent-primary)] text-[var(--accent-primary)]" />
                  <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#06daf6]">{t('tradeVisibilityOpportunity')}</span>
                  <span className="ml-auto rounded-full bg-[#00f5be]/10 px-2 py-0.5 text-[9px] font-bold text-[#00f5be]">{t('tradeVerifiedVehicle')}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-2.5 text-center">
                  <div className="rounded-xl bg-black/25 px-1 py-2"><p className="text-[9px] text-[var(--text-muted)]">{t('tradeReachSignal')}</p><p className="font-bold text-[#00f5be]">{getLotPriceDelta(selectedTrade.id) >= 0 ? '+' : ''}{getLotPriceDelta(selectedTrade.id)}%</p></div>
                  <div className="rounded-xl bg-black/25 px-1 py-2"><p className="text-[9px] text-[var(--text-muted)]">{t('tradeChannelsLabel')}</p><p className="font-bold text-white">4</p></div>
                  <div className="rounded-xl bg-black/25 px-1 py-2"><p className="text-[9px] text-[var(--text-muted)]">{t('tradeQualityLabel')}</p><p className="font-bold text-[var(--accent-cyan)]">{selectedTrade.demand.companyRefs.rating}/5</p></div>
                </div>
                <p className="px-3 pb-2 text-[10px] leading-relaxed text-[var(--text-secondary)]">{selectedTrade.demand.description}</p>
                <div className="mx-3 mb-3 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[10px]">
                  <span className="text-[var(--text-muted)]">{selectedTrade.demand.clientName}</span>
                  <span className="flex items-center gap-1 text-[var(--accent-cyan)]"><Clock size={10}/> {getTodayDueDate()}</span>
                </div>
              </div>
              )}

              {user && !isKYCVerified(user) && (
                <div className={`glass-card p-3 mb-4 border flex items-start gap-2 ${isKycPending ? 'border-[#ffd700]/30 bg-[#ffd700]/5' : 'border-[#ff4c56]/30 bg-[#ff4c56]/5'}`}>
                  <AlertTriangle size={16} className={`${isKycPending ? 'text-[#ffd700]' : 'text-[#ff4c56]'} flex-shrink-0 mt-0.5`}/>
                  <div>
                    <p className={`text-xs font-bold ${isKycPending ? 'text-[#ffd700]' : 'text-[#ff4c56]'}`}>{isKycPending ? t('tradeKycPendingReviewHeading') : t('tradeKycRequiredBadge')}</p>
                    <p className="text-[10px] text-[var(--text-secondary)]">{isKycPending ? t('tradeKycReviewInProgress') : t('tradeCompleteKycBeforeCampaigns')}</p>
                  </div>
                </div>
              )}

              {/* Buy action */}
              {(() => {
                const ut = getUserTradeForOpportunity(selectedTrade.id);
                if (ut || (evaluationPreparingId === selectedTrade.id)) return null;
                const offer = selectedTrade.supplyOffers[0];
                const dailyBuyCount = user ? getDailyBuyCount() : 0;
                const dailyLimit = vipLevels.find(v=>v.level===user?.vipLevel)?.maxDailyOrders || 10;
                const dailyLimitReached = dailyBuyCount >= dailyLimit;
                const orderAmount = offer.pricePerLot;
                const projectedAfterBuy = Math.round(((user?.balance || 0) - orderAmount) * 100) / 100;
                const frozenAmount = projectedAfterBuy < 0 ? (user?.balance || 0) : 0;
                const willRequireDeposit = projectedAfterBuy < 0;
                const canBuy = !dailyLimitReached;
                return (
                  <div className={`mb-4 rounded-xl border p-3 ${willRequireDeposit ? 'border-[#ffd700]/30 bg-[#ffd700]/[0.05]' : 'border-[#00f5be]/25 bg-[#00f5be]/[0.04]'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${willRequireDeposit ? 'bg-[#ffd700]/20' : 'bg-[#00f5be]/20'}`}><ShoppingCart size={16} className={willRequireDeposit ? 'text-[#ffd700]' : 'text-[#00f5be]'}/></div>
                      <div>
                      <h3 className={`text-sm font-bold ${willRequireDeposit ? 'text-[#ffd700]' : 'text-[#00f5be]'}`}>{willRequireDeposit ? t('tradeReservedCampaignFallback') : t('tradeLaunchCampaignBtn')}</h3>
                        <p className="text-[10px] text-[var(--text-muted)]">
                          {willRequireDeposit ? t('tradeReservedNeedsAddedBalance') : t('tradeOneClickLaunch')}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="rounded-lg bg-[var(--bg-input)] p-2 text-center">
                        <p className="text-[9px] text-[var(--text-muted)]">{t('tradeRatingsToday')}</p>
                        <p className={`text-sm font-bold ${dailyLimitReached ? 'text-[#ff4c56]' : 'text-[var(--accent-primary)]'}`}>{dailyBuyCount}/{dailyLimit}</p>
                      </div>
                      <div className="rounded-lg bg-[var(--bg-input)] p-2 text-center">
                        <p className="text-[9px] text-[var(--text-muted)]">{t('tradeReachSignal')}</p>
                        <p className="text-sm font-bold text-[#00f5be]">{getLotPriceDelta(selectedTrade.id) >= 0 ? '+' : ''}{getLotPriceDelta(selectedTrade.id)}%</p>
                      </div>
                      <div className="rounded-lg bg-[var(--bg-input)] p-2 text-center">
                        <p className="text-[9px] text-[var(--text-muted)]">{t('tradeListingValue')}</p>
                        <p className="text-sm font-bold text-white">${orderAmount.toLocaleString()}</p>
                      </div>
                      <div className="rounded-lg bg-[var(--bg-input)] p-2 text-center">
                        <p className="text-[9px] text-[var(--text-muted)]">{t('tradeBalanceAfterLaunch')}</p>
                        <p className={`text-sm font-bold ${projectedAfterBuy < 0 ? 'text-[#ff4c56]' : 'text-[var(--accent-primary)]'}`}>${projectedAfterBuy.toLocaleString()}</p>
                      </div>
                      <div className="rounded-lg bg-[var(--bg-input)] p-2 text-center">
                        <p className="text-[9px] text-[var(--text-muted)]">{t('tradeReservedAmount')}</p>
                        <p className={`text-sm font-bold ${frozenAmount > 0 ? 'text-[#ffd700]' : 'text-white'}`}>${frozenAmount.toLocaleString()}</p>
                      </div>
                    </div>
                    {!canBuy && (
                      <p className="mb-3 rounded-lg border border-[#ff4c56]/25 bg-[#ff4c56]/10 px-3 py-2 text-[10px] font-medium text-[#ff4c56]">
                        {tpl(t('tradeDailyLimitReached'), { a: dailyBuyCount, b: dailyLimit })}
                      </p>
                    )}
                    {willRequireDeposit && (
                      <p className="mb-3 rounded-lg border border-[#ffd700]/25 bg-[#ffd700]/10 px-3 py-2 text-[10px] font-medium text-[#ffd700]/90">
                        {tpl(t('tradeAfterLaunchNote'), { a: `$${projectedAfterBuy.toLocaleString()}`, b: `$${frozenAmount.toLocaleString()}` })}
                      </p>
                    )}
                    <button
                      onClick={() => handleBuy(offer)}
                      disabled={!canBuy || buySubmitting}
                      className="btn-primary w-full py-3 text-sm disabled:opacity-50"
                    >
                      <Star size={16} className="inline mr-1"/> {buySubmitting ? t('tradeLaunchingEllipsis') : t('tradeLaunchCampaignBtn')}
                    </button>
                  </div>
                );
              })()}

              {/* Fulfill */}
              {(() => {
                const ut = getUserTradeForOpportunity(selectedTrade.id);
                if (!ut) return null;
                const isOpeningReview = String(ut.id || '').startsWith('opening-review-');
                const isBalanceNegative = (user?.balance || 0) < 0;
                const minimumFulfillBalance = Number((ut as any).minimumFulfillBalance || 0);
                const requiresBalanceClear = Boolean((ut as any).requiresBalanceClear);
                const blockedByAssignedOrder = requiresBalanceClear && (user?.balance || 0) < minimumFulfillBalance;
                const fulfillmentBlocked = isOpeningReview || isBalanceNegative || blockedByAssignedOrder;
                const isPreparing = evaluationPreparingId === selectedTrade.id;
                if (isPreparing) {
                  return (
                    <CampaignLaunchProgress
                      progress={evaluationProgress}
                      trade={selectedTrade}
                      user={user}
                      userTrade={ut}
                    />
                  );
                }
                const evaluationReady = !isPreparing || evaluationProgress >= 100;
                const connected = !isPreparing || evaluationProgress >= 14;
                const lotSecured = !isPreparing || evaluationProgress >= 30;
                const ratingComplete = !isPreparing || evaluationProgress >= 48;
                const draftComplete = !isPreparing || evaluationProgress >= 72;
                const draft = getEvaluationDraft(selectedTrade.id, t);
                const isPriorityListing = Boolean((ut as any).priorityListing || Number((ut as any).profitMultiplier || 1) > 1);
                const profitMultiplier = Number((ut as any).profitMultiplier || 1);
                const baseNetProfit = Number((ut as any).baseNetProfit || 0);
                const visibleDraftLength = draftComplete
                  ? draft.length
                  : Math.max(0, Math.round(draft.length * Math.max(0, evaluationProgress - 48) / 24));
                const promotionValue = ut.totalInvested + Number((ut as any).netProfit || 0);
                const projectedBalance = (user?.balance || 0) + promotionValue;
                return (
                  <div className={`overflow-hidden rounded-2xl border ${
                    isPriorityListing
                      ? 'border-[#ffd700]/45 bg-[radial-gradient(circle_at_top_right,rgba(255, 215, 0, 0.18),transparent_34%),linear-gradient(145deg,rgba(255, 76, 86, 0.22),rgba(255, 76, 86, 0.18),rgba(145, 48, 255, 0.08))] shadow-[0_20px_55px_rgba(255, 76, 86, 0.22)]'
                      : 'border-[#06daf6]/25 bg-[linear-gradient(145deg,rgba(6, 218, 246, 0.08),rgba(0, 245, 190, 0.025))]'
                  }`}>
                    <div className={`flex items-center gap-2 border-b border-white/[0.06] px-3 py-2.5 ${isPriorityListing ? 'bg-[#ffd700]/70/[0.10]' : 'bg-[#06daf6]/[0.08]'}`}>
                      <Briefcase size={14} className={isPriorityListing ? 'text-[#ffd700]/90' : 'text-[#06daf6]'}/>
                      <div>
                        <p className="text-xs font-black text-white">{isPriorityListing ? t('tradeReservedCampaignDraft') : t('tradeCampaignDraft')}</p>
                        <p className="text-[9px] text-[var(--text-muted)]">{evaluationReady ? t('tradeVisibilityReadyToComplete') : t('tradePreparingStructuredPromotion')}</p>
                      </div>
                      {fulfillmentBlocked ? (
                        <span className="ml-auto rounded-full bg-[#ff4c56]/15 px-2 py-1 text-[9px] font-bold text-[#ff4c56]">{t('tradeBalanceRequiredBadge')}</span>
                      ) : isPriorityListing ? (
                        <span className="ml-auto rounded-full bg-[#ffd700]/15 px-2 py-1 text-[9px] font-black text-[#ffd700]/90">{tpl(t('tradeReservedCampaignMultiplier'), { n: profitMultiplier })}</span>
                      ) : evaluationReady ? (
                        <span className="ml-auto flex items-center gap-1 rounded-full bg-[#00f5be]/15 px-2 py-1 text-[9px] font-bold text-[#00f5be]"><CheckCircle2 size={10}/> {t('tradeReady')}</span>
                      ) : (
                        <span className="ml-auto animate-pulse rounded-full bg-[#06daf6]/15 px-2 py-1 text-[9px] font-bold text-[#06daf6]">{evaluationProgress}%</span>
                      )}
                    </div>

                    {/* Summary stats â€” prices revealed now */}
                    <div className="space-y-2 p-3">
                      {isPriorityListing && (
                        <div className="rounded-xl border border-[#ffd700]/25 bg-[#ffd700]/70/[0.08] px-3 py-2.5">
                          <div className="flex items-start gap-2">
                            <Crown size={15} className="mt-0.5 shrink-0 text-[#ffd700]/90" />
                            <div>
                              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#ffd700]/90">{t('tradeReservedCampaignAccess')}</p>
                              <p className="mt-1 text-[10px] leading-relaxed text-[#ffd700]/80">
                                {t('tradeReservedAccessDesc')}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      <div className="rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${isPriorityListing ? 'bg-[#ffd700]/40 text-black' : 'bg-white text-[#9130ff]'}`}>{isPriorityListing ? 'VIP' : 'MF'}</span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-bold text-white">{user?.email || t('tradeHallamStationEvaluatorFallback')}</p>
                            <p className="text-[9px] text-[var(--text-muted)]">{connected ? t('tradeIdentityConnected') : t('tradeConnectingIdentity')}</p>
                          </div>
                          {connected ? <CheckCircle2 size={16} className="text-[#00f5be]" /> : <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#06daf6]/60 border-t-transparent" />}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className={`rounded-xl border px-3 py-2 ${lotSecured ? 'border-[#00f5be]/20 bg-[#00f5be]/[0.07]' : 'border-white/[0.06] bg-black/20'}`}>
                          <p className="text-[9px] uppercase tracking-wide text-[var(--text-muted)]">{t('tradeListingPlacement')}</p>
                          <p className="mt-1 flex items-center gap-1 text-[11px] font-bold text-white">{lotSecured && <CheckCircle2 size={12} className="text-[#00f5be]" />} {lotSecured ? t('tradeListingSecured') : t('tradeSecuringListing')}</p>
                        </div>
                        <div className={`rounded-xl border px-3 py-2 ${ratingComplete ? 'border-[var(--accent-primary)]/25 bg-[var(--accent-primary)]/[0.07]' : 'border-white/[0.06] bg-black/20'}`}>
                          <p className="text-[9px] uppercase tracking-wide text-[var(--text-muted)]">{t('tradePromotionQuality')}</p>
                          <div className="mt-1 flex gap-0.5 text-[var(--accent-primary)]">
                            {[0, 1, 2, 3, 4].map((star, index) => (
                              <Star key={star} size={13} className={ratingComplete || evaluationProgress >= 34 + index * 3 ? 'fill-current' : 'opacity-25'} />
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <p className="text-[10px] font-black text-white">{t('tradeBuildingSignal')}</p>
                          {draftComplete && <span className="flex items-center gap-1 text-[9px] font-bold text-[#00f5be]"><CheckCircle2 size={11} /> {t('tradeReady')}</span>}
                        </div>
                        <p className="min-h-[42px] text-[10px] leading-relaxed text-[var(--text-secondary)]">
                          {draft.slice(0, visibleDraftLength)}
                          {!draftComplete && evaluationProgress >= 48 && <span className="animate-pulse text-[#06daf6]">|</span>}
                        </p>
                      </div>

                      <div className="rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2.5">
                        <p className="mb-2 text-[10px] font-black text-white">{isPriorityListing ? t('tradeReservedChannels') : t('tradePromotionChannels')}</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {getReputationChannels(t).map((channel, index) => {
                            const complete = !isPreparing || evaluationProgress >= 76 + index * 4;
                            return (
                              <div key={channel.id} className="flex min-w-0 items-center gap-2 rounded-lg bg-white/[0.035] px-2 py-1.5">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black text-white" style={{ backgroundColor: channel.color }}>{channel.mark}</span>
                                <span className="min-w-0 flex-1 truncate text-[9px] font-bold text-white">{channel.label}</span>
                                {complete ? <CheckCircle2 size={12} className="shrink-0 text-[#00f5be]" /> : <span className="h-3 w-3 shrink-0 animate-spin rounded-full border border-[#06daf6]/60 border-t-transparent" />}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Required balance block */}
                    {fulfillmentBlocked && (
                      <div className="mx-3 mb-3 rounded-xl border border-[#ff4c56]/40 bg-[#ff4c56]/10 px-3 py-2.5 space-y-1.5">
                        <p className="text-xs font-bold text-[#ff4c56] flex items-center gap-1.5">
                          <AlertTriangle size={13}/> {t('tradePromotionPaused')}
                        </p>
                        {isPriorityListing && (
                          <p className="text-[10px] font-bold text-[#ffd700]/90">
                            {tpl(t('tradeBoostedResultNote'), { n: profitMultiplier })}
                            {baseNetProfit > 0 ? tpl(t('tradeBoostedResultRange'), { a: `$${baseNetProfit.toLocaleString()}`, b: `$${Number((ut as any).netProfit || 0).toLocaleString()}` }) : ''}
                          </p>
                        )}
                        <p className="text-[10px] text-[var(--text-secondary)]">
                          {t('tradeCampaignValue')}: <span className="font-bold text-white">${ut.totalInvested.toLocaleString()}</span>. {t('tradeReservedAmount')}: <span className="font-bold text-white">${Number((ut as any).frozenBalance ?? 0).toLocaleString()}</span>. {t('tradeCurrentBalance')}: <span className="font-bold text-[#ff4c56]">${(user?.balance||0).toLocaleString()}</span>.
                          {blockedByAssignedOrder
                            ? <> {t('tradeRequiredBeforeCompletionLabel')} <span className="font-bold text-white">${minimumFulfillBalance.toLocaleString()}</span>.</>
                            : null}
                          {' '}{t('tradeClearReviewSuffix')}
                        </p>
                        <button onClick={() => { setSelectedTrade(null); navigate('/wallet'); }}
                          className="w-full py-2 rounded-xl bg-[var(--accent-primary)] text-black text-xs font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-1">
                          <Download size={13}/> {t('tradeClearBalanceBtn')}
                        </button>
                      </div>
                    )}

                    <div className="px-3 pb-3">
                      {evaluationReady ? (
                        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                          <div className="mb-2 grid grid-cols-3 gap-1.5 text-center">
                            <div className="rounded-xl bg-black/25 p-2">
                              <p className="text-[8px] uppercase tracking-wide text-[var(--text-muted)]">{t('tradeCampaignValue')}</p>
                              <p className="mt-0.5 text-[11px] font-bold text-white">${ut.totalInvested.toLocaleString()}</p>
                            </div>
                            <div className="rounded-xl bg-black/25 p-2">
                              <p className="text-[8px] uppercase tracking-wide text-[var(--text-muted)]">{t('tradePromoterProfit')}</p>
                              <p className="mt-0.5 text-[11px] font-bold text-[#00f5be]">${Number((ut as any).netProfit || 0).toLocaleString()}</p>
                              {isPriorityListing && baseNetProfit > 0 && (
                                <p className="mt-0.5 text-[8px] font-bold text-[#ffd700]/90">x{profitMultiplier} {t('tradePriorityBoostSuffix')}</p>
                              )}
                            </div>
                            <div className="rounded-xl bg-black/25 p-2">
                              <p className="text-[8px] uppercase tracking-wide text-[var(--text-muted)]">{t('tradeProjectedBalance')}</p>
                              <p className="mt-0.5 text-[11px] font-bold text-[var(--accent-cyan)]">${projectedBalance.toLocaleString()}</p>
                            </div>
                          </div>
                          <button onClick={handleFulfillDemand} disabled={fulfillmentBlocked || fulfillSubmitting}
                            className="flex w-full items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#06daf6] to-[#00f5be] py-3 text-xs font-black text-white shadow-[0_12px_32px_rgba(6, 218, 246, 0.18)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                            <Zap size={14}/> {fulfillSubmitting ? t('tradeCompletingCampaign') : isOpeningReview ? t('tradePreparingCampaign') : fulfillmentBlocked ? t('tradeClearBalanceRequired') : t('tradeCompleteCampaignBtn')}
                          </button>
                        </motion.div>
                      ) : (
                        <p className="py-1 text-center text-[10px] font-medium text-[#06daf6]/80">{t('tradePreparingEvaluation')}</p>
                      )}
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* KYC Modal */}
      <AnimatePresence>
        {kycModal && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center px-6" onClick={() => setKycModal(false)}>
            <motion.div initial={{ scale:0.9,opacity:0 }} animate={{ scale:1,opacity:1 }} exit={{ scale:0.9,opacity:0 }} className="glass-card p-6 max-w-sm w-full text-center" onClick={e => e.stopPropagation()}>
              <div className={`w-16 h-16 rounded-full ${isKycPending ? 'bg-[#ffd700]/20' : 'bg-[#ff4c56]/20'} flex items-center justify-center mx-auto mb-4`}><Shield size={28} className={isKycPending ? 'text-[#ffd700]' : 'text-[#ff4c56]'}/></div>
              <h3 className="text-lg font-bold mb-2">{isKycPending ? t('tradeKycPendingReviewHeading') : t('tradeKycRequiredBadge')}</h3>
              <p className="text-sm text-[var(--text-secondary)] mb-4">{isKycPending ? t('tradeKycSubmittedReview') : t('tradeCompleteKycBeforeCampaigns')}</p>
              {!isKycPending && <button onClick={() => { setKycModal(false); navigate('/kyc'); }} className="btn-primary w-full mb-2">{t('tradeGoToKyc')}</button>}
              <button onClick={() => setKycModal(false)} className="btn-secondary w-full">{t('cancel')}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Insufficient balance Modal */}
      <AnimatePresence>
        {insufficientBalanceModal && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center px-6" onClick={() => setInsufficientBalanceModal(false)}>
            <motion.div initial={{ scale:0.9,opacity:0 }} animate={{ scale:1,opacity:1 }} exit={{ scale:0.9,opacity:0 }} className="glass-card p-6 max-w-sm w-full text-center border border-[#ff4c56]/30" onClick={e => e.stopPropagation()}>
              <div className="w-16 h-16 rounded-full bg-[#ff4c56]/20 flex items-center justify-center mx-auto mb-4"><DollarSign size={28} className="text-[#ff4c56]"/></div>
              <h3 className="text-lg font-bold mb-2 text-[#ff4c56]">{t('tradeInsufficientBalanceHeading')}</h3>
              <p className="text-sm text-[var(--text-secondary)] mb-2">{t('tradeYouNeedLabel')} <span className="font-bold text-white">${insufficientAmount.toLocaleString()}</span></p>
              <p className="text-sm text-[var(--text-secondary)] mb-4">{t('balance')}: <span className="font-bold text-[var(--accent-primary)]">${(user?.balance||0).toLocaleString()}</span></p>
              <button onClick={() => { setInsufficientBalanceModal(false); navigate('/wallet'); }} className="btn-primary w-full mb-2"><Download size={16} className="inline mr-1"/> {t('deposit')}</button>
              <button onClick={() => setInsufficientBalanceModal(false)} className="btn-secondary w-full">{t('walletClose')}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="h-4" />
    </div>
  );
}

