import { accountLocalStorage } from '@/services/account-context';
import { useTrainingCopy } from '@/features/training/training-copy';
import { PaymentMethodIcon } from '@/features/wallet/components/PaymentMethodIcon';
﻿import { useEffect, useMemo, useState } from 'react';
import type * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle, Award, Briefcase, Building2, CheckCircle, ChevronLeft, ChevronRight, CreditCard, Crown,
  DollarSign, ExternalLink, Mail, MessageCircle, Percent, Phone, Plus, Search, Send, Shield, Smartphone,
  Target, Trophy, TrendingUp, Wallet, X, Zap, ClipboardList,
} from 'lucide-react';
import type { SupportTicket, VIPLevel } from '@/types';
import {
  getStoredVipLevels, getUserTickets, getVipUpgrades, saveSupportTicket, saveVipUpgrade,
} from '@/data/store';
import { api } from '@/lib/api';
import { useApp } from '@/hooks/useApp';
import { useSafeBack } from '@/hooks/useSafeBack';
import { BankConfigForm, CryptoConfigForm, MobileConfigForm, PaymentMethodEditForm } from '@/features/wallet/components/PaymentMethodForms';
import {
  DEFAULT_SUPPORT_CONTACTS, getSupportContacts, normalizeExternalUrl, normalizeSupportContacts, openEmailSupport, openLiveChat,
  openPhoneSupport, openSupportUrl, saveSupportContacts, type SupportContacts,
} from '@/features/support/services/support-contacts.service';
import {
  getStoredProfitPolicy,
  getProductVipRule,
  type ProfitPolicy,
} from '@/data/product-lot-program';
import { useTranslation, tpl, type Lang } from '@/hooks/useTranslation';

function useProfitPolicy() {
  const [policy, setPolicy] = useState<ProfitPolicy>(() => getStoredProfitPolicy());

  useEffect(() => {
    const refresh = () => setPolicy(getStoredProfitPolicy());
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  return policy;
}

function useVipLevels() {
  const [levels, setLevels] = useState(() => getStoredVipLevels());

  useEffect(() => {
    const refresh = () => setLevels(getStoredVipLevels());
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  return levels;
}

function getVipProfitSetting(policy: ProfitPolicy, level: number) {
  return policy.vipLevels.find(item => item.level === level) || policy.vipLevels[0];
}

function getVipBenefits(level: VIPLevel, policy: ProfitPolicy, t: (key: string) => string) {
  const setting = getVipProfitSetting(policy, level.level);
  return level.benefits.map((benefit) => {
    if (/gross profit rate|net profit rate|net result rate/i.test(benefit)) {
      return setting.mode === 'fixed'
        ? tpl(t('vipFixedNetResultPerCampaign'), { value: setting.fixedAmount.toFixed(2) })
        : tpl(t('vipPercentNetResultPerCampaign'), { value: setting.percentage.toFixed(2) });
    }
    return benefit;
  });
}

export function VIPPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');
  const { user } = useApp();
  const userVip = user?.vipLevel || 0;
  const [upgradeModal, setUpgradeModal] = useState<number | null>(null);
  const [vipUpgrades, setVipUpgrades] = useState<any[]>([]);
  const [vipSubmitError, setVipSubmitError] = useState('');
  const [vipSubmitting, setVipSubmitting] = useState(false);
  const [kycRequiredModal, setKycRequiredModal] = useState(false);
  const isKycApproved = Boolean(user?.kycVerified && user?.kycStatus === 'approved');
  const isKycPending = user?.kycStatus === 'pending';
  const profitPolicy = useProfitPolicy();
  const vipLevels = useVipLevels();


  // Check for pending upgrade
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api.getMyVipUpgrades()
      .then((items: any[]) => {
        if (!cancelled) setVipUpgrades(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (!cancelled) setVipUpgrades(getVipUpgrades().filter(u => u.email === user.email));
      });
    return () => { cancelled = true; };
  }, [user]);

  const pendingUpgrade = vipUpgrades.find(u => u.status === 'pending');

  const handleUpgrade = (targetLevel: number) => {
    if (!user) return;
    const requiredBalance = getProductVipRule(targetLevel).balanceMin;
    if (!isKycApproved) {
      setKycRequiredModal(true);
      return;
    }
    if ((user.balance || 0) < requiredBalance) {
      setVipSubmitError(tpl(t('vipBalanceRequiredErr'), { value: `$${requiredBalance.toLocaleString()}`, level: targetLevel }));
      return;
    }
    setVipSubmitError('');
    setUpgradeModal(targetLevel);
  };

  const handleSubmitUpgrade = async () => {
    if (!user || upgradeModal === null || vipSubmitting) return;
    if (!isKycApproved) {
      setUpgradeModal(null);
      setKycRequiredModal(true);
      return;
    }
    const requiredBalance = getProductVipRule(upgradeModal).balanceMin;
    if ((user.balance || 0) < requiredBalance) {
      setVipSubmitError(tpl(t('vipBalanceRequiredErr'), { value: `$${requiredBalance.toLocaleString()}`, level: upgradeModal }));
      return;
    }
    try {
      setVipSubmitting(true);
      setVipSubmitError('');
      const created = await api.createVipUpgrade({
        targetLevel: upgradeModal,
        cost: requiredBalance,
        requestType: 'balance_eligibility',
      });
      setVipUpgrades(prev => [created, ...prev.filter(item => item.id !== created.id)]);
    } catch {
      const fallback = {
        id: `vip-up-${Date.now()}`, userId: user.id, userName: user.name, email: user.email,
        fromLevel: user.vipLevel, toLevel: upgradeModal, cost: requiredBalance, status: 'pending',
        createdAt: new Date().toISOString(),
      };
      saveVipUpgrade(fallback);
      setVipUpgrades(prev => [fallback, ...prev]);
    } finally {
      setVipSubmitting(false);
      setUpgradeModal(null);
    }
  };

  return (
    <div className="px-4 py-4">
      <div className="flex items-center gap-2 mb-4">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5"><ChevronLeft size={20} className="text-[var(--text-secondary)]" /></button>
        <h1 className="text-xl font-bold">{t('vipPromoterLevels')}</h1>
      </div>

      {/* Current Status */}
      <div className="glass-card p-4 mb-4 border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/5">
        <div className="flex items-center gap-3">
          <Crown size={28} className="text-[var(--accent-primary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">{t('vipYourCurrentLevel')}</p>
            <p className="text-lg font-bold accent-text-gradient">{vipLevels[userVip]?.name || tpl(t('vipLevelFallback'), { n: userVip })}</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-xs text-[var(--text-muted)]">{t('vipBalanceRange')}</p>
            <p className="text-sm font-bold">${(vipLevels[userVip]?.maxTrade || 0).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {!isKycApproved && (
        <div className={`glass-card p-4 mb-4 border ${isKycPending ? 'border-[#ffd700]/30 bg-[#ffd700]/5' : 'border-[#ff4c56]/30 bg-[#ff4c56]/5'}`}>
          <div className="flex items-center gap-2 mb-1">
            <Shield size={16} className={isKycPending ? 'text-[#ffd700]' : 'text-[#ff4c56]'} />
            <p className={`text-sm font-bold ${isKycPending ? 'text-[#ffd700]' : 'text-[#ff4c56]'}`}>
                {isKycPending ? t('vipKycPendingReviewTitle') : t('vipKycRequiredTitle')}
            </p>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mb-3">
            {isKycPending
              ? t('vipKycPendingDesc')
              : t('vipKycRequiredDesc')}
          </p>
          {!isKycPending && <button onClick={() => navigate('/kyc')} className="btn-primary w-full text-xs">{t('walletCompleteKyc')}</button>}
        </div>
      )}

      {/* Pending Upgrade Notice */}
      {pendingUpgrade && (
        <div className="glass-card p-4 mb-4 border border-[#ffd700]/30 bg-[#ffd700]/5">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle size={16} className="text-[#ffd700]" />
            <p className="text-sm font-bold text-[#ffd700]">{t('vipUnderReviewTitle')}</p>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            {t('vipUnderReviewDesc')}
          </p>
        </div>
      )}

      <div className="space-y-4">
        {vipLevels.map(level => {
          const isCurrent = level.level === userVip;
          const isPast = level.level < userVip;
          const isFuture = level.level > userVip;
          const isNext = level.level === userVip + 1;

          return (
            <motion.div
              key={level.level}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: level.level * 0.1 }}
              className={`relative glass-card p-5 overflow-hidden ${
                isCurrent ? 'border-2 border-[var(--accent-primary)] bg-[var(--accent-primary)]/5 scale-[1.02]' :
                isPast ? 'opacity-40 border-white/[0.03] blur-[0.5px]' :
                'border-white/10'
              }`}
            >
              {/* Corner badge */}
              <div className={`absolute top-0 right-0 px-3 py-1 rounded-bl-xl text-[10px] font-bold ${
                isCurrent ? 'bg-[var(--accent-primary)] text-black' :
                isPast ? 'bg-white/10 text-[var(--text-muted)]' :
                isNext ? 'bg-[#00f5be] text-white' :
                'bg-[var(--bg-input)] text-[var(--text-muted)]'
              }`}>
                {isCurrent ? t('vipActiveBadge') : isPast ? t('vipOwnedBadge') : isNext ? t('vipNextBadge') : tpl(t('vipLevelFallback'), { n: level.level })}
              </div>

              <div className="flex items-center gap-3 mb-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  isCurrent ? 'bg-[var(--accent-primary)]/20' : isPast ? 'bg-white/5' : 'bg-[var(--bg-input)]'
                }`}>
                  {isCurrent ? <CheckCircle size={24} style={{ color: level.color }} /> : <Crown size={24} style={{ color: level.color, opacity: isPast ? 0.5 : 1 }} />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className={`font-bold text-lg ${isCurrent ? 'accent-text-gradient' : ''}`}>{level.name}</p>
                    {isCurrent && <CheckCircle size={16} className="text-[var(--accent-primary)]" />}
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">{tpl(t('vipLevelFallback'), { n: level.level })}</p>
                </div>
                {!isPast && level.level > 0 && (
                  <div className="text-right">
                    <p className="text-xs text-[var(--text-muted)]">{t('vipEligibleBalance')}</p>
                    <p className="text-sm font-bold text-[var(--accent-primary)]">${level.minTrade.toLocaleString()}+</p>
                  </div>
                )}
              </div>

              {/* Benefits */}
              <div className="space-y-1 mb-3">
                {getVipBenefits(level, profitPolicy, t).map((b, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <CheckCircle size={10} className={isPast || isCurrent ? 'text-[#00f5be]' : 'text-[var(--text-muted)]'} />
                    <span className={isPast || isCurrent ? 'text-white' : 'text-[var(--text-secondary)]'}>{b}</span>
                  </div>
                ))}
              </div>

              {/* Upgrade Button */}
              {isFuture && (
                <button
                  onClick={() => handleUpgrade(level.level)}
                  disabled={!!pendingUpgrade}
                  className={`w-full py-3 rounded-xl text-sm font-bold transition-all ${
                    isNext
                      ? 'bg-[var(--accent-primary)] text-black hover:opacity-90 disabled:opacity-50'
                      : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-white disabled:opacity-50'
                  }`}
                >
                  {pendingUpgrade ? t('vipUpgradeUnderReview') : !isKycApproved ? (isKycPending ? t('vipKycPendingReviewBtn') : t('vipCompleteKycToUpgrade')) : tpl(t('vipRequestReview'), { name: level.name })}
                </button>
              )}

              {isCurrent && (
                <div className="w-full py-3 rounded-xl text-sm font-bold bg-[#00f5be]/10 text-[#00f5be] text-center flex items-center justify-center gap-2">
                  <CheckCircle size={16} /> {t('vipCurrentLevelActive')}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Upgrade Modal with Deposit */}
      <AnimatePresence>
        {kycRequiredModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center px-4" onClick={() => setKycRequiredModal(false)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass-card p-6 max-w-sm w-full text-center" onClick={e => e.stopPropagation()}>
              <div className="w-16 h-16 rounded-full bg-[#ff4c56]/20 flex items-center justify-center mx-auto mb-4"><Shield size={28} className="text-[#ff4c56]" /></div>
              <h3 className="text-lg font-bold mb-2">{isKycPending ? t('vipKycPendingReviewTitle') : t('vipKycRequiredModalTitle')}</h3>
              <p className="text-sm text-[var(--text-secondary)] mb-4">
                {isKycPending
                  ? t('vipKycPendingModalDesc')
                  : t('vipKycRequiredModalDesc')}
              </p>
              {!isKycPending && <button onClick={() => { setKycRequiredModal(false); navigate('/kyc'); }} className="btn-primary w-full mb-2">{t('tradeGoToKyc')}</button>}
              <button onClick={() => setKycRequiredModal(false)} className="btn-secondary w-full">{t('walletClose')}</button>
            </motion.div>
          </motion.div>
        )}

        {upgradeModal !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center px-4" onClick={() => { setUpgradeModal(null); setVipSubmitError(''); }}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-[#262124] border border-white/[0.06] rounded-xl w-full max-w-md p-6 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold">{tpl(t('vipRequestTitle'), { name: vipLevels[upgradeModal]?.name || tpl(t('vipLevelFallback'), { n: upgradeModal }) })}</h3>
                <button onClick={() => { setUpgradeModal(null); setVipSubmitError(''); }} className="p-1 rounded-lg hover:bg-white/5"><X size={16} /></button>
              </div>

              <div className="p-4 mb-4 rounded-xl bg-[var(--accent-primary)]/10 border-2 border-[var(--accent-primary)]/30 text-center">
                <p className="text-xs text-[var(--text-muted)] mb-1">{t('vipRequiredEligibleBalance')}</p>
                <p className="text-2xl font-bold accent-text-gradient">${getProductVipRule(upgradeModal).balanceMin.toLocaleString()}+</p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">{t('recCurrentBalanceColon')} ${(user?.balance || 0).toLocaleString()}</p>
              </div>

              <div className="space-y-4">
                <div className="p-3 bg-[#0066ff]/5 rounded-lg border border-[#0066ff]/10">
                  <p className="text-xs text-[#0066ff] font-medium mb-1">{t('vipPlatformReviewRequired')}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">{t('vipPlatformReviewDesc')}</p>
                </div>

                <button
                  onClick={handleSubmitUpgrade}
                  disabled={vipSubmitting}
                  className="btn-primary w-full py-3 disabled:opacity-50"
                >
                  {vipSubmitting ? t('walletSubmitting') : t('vipSubmitUpgradeRequest')}
                </button>
                {vipSubmitError && <p className="text-xs text-[#ff4c56]">{vipSubmitError}</p>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}



type WeeklyPromoter = {
  id: string;
  rank: number;
  displayName: string;
  nationality: string;
  countryCode: string;
  netWeeklyProfit: number;
  operations: number;
  vipLevel: number;
  avatar: string;
};

const LAST_WEEK_TOP_PROMOTERS: WeeklyPromoter[] = [
  { rank: 1, displayName: 'Nasser Al Thani', nationality: 'Qatar', countryCode: 'QA', netWeeklyProfit: 205948, operations: 148, vipLevel: 4, avatar: 'https://randomuser.me/api/portraits/men/52.jpg' },
  { rank: 2, displayName: 'Madison Clarke', nationality: 'United States', countryCode: 'US', netWeeklyProfit: 113077, operations: 136, vipLevel: 4, avatar: 'https://randomuser.me/api/portraits/women/44.jpg' },
  { rank: 3, displayName: 'Ethan Brooks', nationality: 'United States', countryCode: 'US', netWeeklyProfit: 98505, operations: 132, vipLevel: 4, avatar: 'https://randomuser.me/api/portraits/men/32.jpg' },
  { rank: 4, displayName: 'Olivia Bennett', nationality: 'Canada', countryCode: 'CA', netWeeklyProfit: 96202, operations: 129, vipLevel: 4, avatar: 'https://randomuser.me/api/portraits/women/29.jpg' },
  { rank: 5, displayName: 'Archie Sinclair', nationality: 'United Kingdom', countryCode: 'UK', netWeeklyProfit: 51984, operations: 122, vipLevel: 3, avatar: 'https://randomuser.me/api/portraits/men/41.jpg' },
  { rank: 6, displayName: 'Mariam Al Nuaimi', nationality: 'United Arab Emirates', countryCode: 'AE', netWeeklyProfit: 51153, operations: 118, vipLevel: 3, avatar: 'https://randomuser.me/api/portraits/women/65.jpg' },
  { rank: 7, displayName: 'Grace Morgan', nationality: 'United States', countryCode: 'US', netWeeklyProfit: 50380, operations: 116, vipLevel: 3, avatar: 'https://randomuser.me/api/portraits/women/18.jpg' },
  { rank: 8, displayName: 'Leo Harrison', nationality: 'Canada', countryCode: 'CA', netWeeklyProfit: 49670, operations: 114, vipLevel: 3, avatar: 'https://randomuser.me/api/portraits/men/47.jpg' },
  { rank: 9, displayName: 'Charlotte Reed', nationality: 'United Kingdom', countryCode: 'UK', netWeeklyProfit: 48942, operations: 113, vipLevel: 3, avatar: 'https://randomuser.me/api/portraits/women/58.jpg' },
  { rank: 10, displayName: 'Daniel Foster', nationality: 'United States', countryCode: 'US', netWeeklyProfit: 48210, operations: 111, vipLevel: 3, avatar: '' },
  { rank: 11, displayName: 'Amina Okafor', nationality: 'Nigeria', countryCode: 'NG', netWeeklyProfit: 47486, operations: 109, vipLevel: 2, avatar: '' },
  { rank: 12, displayName: 'Felix Bauer', nationality: 'Austria', countryCode: 'AT', netWeeklyProfit: 46875, operations: 108, vipLevel: 2, avatar: '' },
  { rank: 13, displayName: 'Nora Keller', nationality: 'Switzerland', countryCode: 'CH', netWeeklyProfit: 46160, operations: 106, vipLevel: 2, avatar: '' },
  { rank: 14, displayName: 'Harper Stone', nationality: 'United States', countryCode: 'US', netWeeklyProfit: 45520, operations: 104, vipLevel: 2, avatar: '' },
  { rank: 15, displayName: 'Mason Carter', nationality: 'Canada', countryCode: 'CA', netWeeklyProfit: 44870, operations: 103, vipLevel: 2, avatar: '' },
  { rank: 16, displayName: 'Ruby Walsh', nationality: 'United Kingdom', countryCode: 'UK', netWeeklyProfit: 44155, operations: 101, vipLevel: 2, avatar: '' },
  { rank: 17, displayName: 'Liam Turner', nationality: 'United States', countryCode: 'US', netWeeklyProfit: 43390, operations: 99, vipLevel: 2, avatar: '' },
  { rank: 18, displayName: 'Sophie Grant', nationality: 'Canada', countryCode: 'CA', netWeeklyProfit: 42680, operations: 97, vipLevel: 1, avatar: '' },
  { rank: 19, displayName: 'Caleb Hayes', nationality: 'United States', countryCode: 'US', netWeeklyProfit: 41735, operations: 94, vipLevel: 1, avatar: '' },
  { rank: 20, displayName: 'Ivy Monroe', nationality: 'United Kingdom', countryCode: 'UK', netWeeklyProfit: 40608, operations: 90, vipLevel: 1, avatar: '' },
].map((entry) => ({ ...entry, id: `weekly-promoter-${entry.rank}` }));

const DEFAULT_WEEKLY_STATS = {
  summary: {
    bestTeam: 'Team 06',
    promotionTraffic: '4.4M',
    salesDriven: '$1.8M',
    completedCampaigns: '18,420',
  },
  promoters: LAST_WEEK_TOP_PROMOTERS,
};

function normalizeWeeklyStats(value: any) {
  const promoters = Array.isArray(value?.promoters) && value.promoters.length > 0
    ? value.promoters
    : DEFAULT_WEEKLY_STATS.promoters;
  return {
    summary: {
      ...DEFAULT_WEEKLY_STATS.summary,
      ...(value?.summary || {}),
      completedCampaigns: value?.summary?.completedCampaigns || value?.summary?.completedReviews || DEFAULT_WEEKLY_STATS.summary.completedCampaigns,
    },
    promoters: promoters.map((entry: any, index: number) => ({
      id: entry.id || `weekly-promoter-${entry.rank || index + 1}`,
      rank: Math.max(1, Number(entry.rank) || index + 1),
      displayName: String(entry.displayName || '').trim() || `Partner ${index + 1}`,
      nationality: String(entry.nationality || '').trim() || 'United States',
      countryCode: String(entry.countryCode || '').trim() || 'US',
      netWeeklyProfit: Math.max(0, Number(entry.netWeeklyProfit) || 0),
      operations: Math.max(0, Math.floor(Number(entry.operations) || 0)),
      vipLevel: Math.max(0, Math.min(4, Math.floor(Number(entry.vipLevel) || 0))),
      avatar: String(entry.avatar || '').trim(),
    })).slice(0, 20).sort((a: any, b: any) => a.rank - b.rank),
  };
}

function money(value: number) {
  return `$${value.toLocaleString('en-US')}`;
}

function getNationalityLabel(countryCode: string, fallback: string, lang: Lang) {
  if (lang === 'en') return fallback;
  try {
    const code = countryCode === 'UK' ? 'GB' : countryCode;
    const displayNames = new Intl.DisplayNames([lang], { type: 'region' });
    return displayNames.of(code) || fallback;
  } catch {
    return fallback;
  }
}

export function LeaderboardPage() {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');
  const [weeklyStats, setWeeklyStats] = useState(() => normalizeWeeklyStats(null));

  useEffect(() => {
    api.getPublicPlatformSettings?.()
      .then((settings: any) => setWeeklyStats(normalizeWeeklyStats(settings?.weeklyStats)))
      .catch(() => setWeeklyStats(normalizeWeeklyStats(null)));
  }, []);

  const topFive = weeklyStats.promoters.slice(0, 5);
  const remaining = weeklyStats.promoters.slice(5);
  const leading = weeklyStats.promoters[0];

  return (
    <div className="px-4 py-4 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--accent-primary)]">{t('lbWeeklyStatsLabel')}</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-white">{t('lbTitle')}</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{t('lbSubtitle')}</p>
        </div>
        <button onClick={() => navigate('/orders')} className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-bold text-[var(--text-secondary)] hover:text-white">
          {t('lbCampaignCenter')}
        </button>
      </div>

      <section className="grid gap-3 md:grid-cols-4">
        <div className="md:col-span-2 rounded-[28px] border border-[var(--accent-primary)]/35 bg-[radial-gradient(circle_at_top_right,rgba(0, 102, 255, 0.24),transparent_35%),linear-gradient(145deg,#383137,#0d0914_62%,#221d21)] p-5 shadow-[0_26px_80px_rgba(15, 13, 14, 0.45)]">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-[var(--accent-primary)] text-2xl font-black text-black shadow-[0_16px_40px_rgba(255, 215, 0, 0.28)]">#1</div>
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-3xl border border-[var(--accent-primary)]/40 bg-black/35">
              <img src={leading.avatar} alt={leading.displayName} className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-black text-white">{leading.displayName}</p>
              <p className="truncate text-xs text-[var(--accent-cyan)]">{getNationalityLabel(leading.countryCode, leading.nationality, lang)} - {tpl(t('vipLevelFallback'), { n: leading.vipLevel })}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-bold">
                <span className="rounded-full bg-[#00f5be]/15 px-2 py-1 text-[#00f5be]">{tpl(t('lbPromotionsSuffix'), { n: leading.operations })}</span>
                <span className="rounded-full bg-white/10 px-2 py-1 text-white">{t('lbTopWeeklyPromoter')}</span>
              </div>
            </div>
          </div>
          <div className="mt-5 rounded-2xl border border-white/10 bg-black/25 p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">{t('lbNetWeeklyProfit')}</p>
            <p className="mt-1 text-3xl font-black accent-text-gradient">{money(leading.netWeeklyProfit)}</p>
          </div>
        </div>

        <StatTile label={t('lbBestTeamLabel')} value={weeklyStats.summary.bestTeam} detail={t('lbBestTeamDetail')} />
        <StatTile label={t('lbPromotionTrafficLabel')} value={weeklyStats.summary.promotionTraffic} detail={t('lbPromotionTrafficDetail')} />
        <StatTile label={t('lbSalesDrivenLabel')} value={weeklyStats.summary.salesDriven} detail={t('lbSalesDrivenDetail')} />
        <StatTile label={t('lbCompletedCampaignsLabel')} value={weeklyStats.summary.completedCampaigns} detail={t('lbCompletedCampaignsDetail')} />
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {topFive.map((entry) => (
          <div key={entry.id} className="rounded-3xl border border-[var(--accent-primary)]/18 bg-[#221d21] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-full bg-[var(--accent-primary)]/15 px-3 py-1 text-xs font-black text-[var(--accent-cyan)]">#{entry.rank}</span>
              <span className="text-xs font-black text-white">{tpl(t('vipLevelFallback'), { n: entry.vipLevel })}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-white/5">
                {entry.avatar ? <img src={entry.avatar} alt={entry.displayName} className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center font-black text-[var(--accent-primary)]">{entry.displayName.charAt(0)}</span>}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-white">{entry.displayName}</p>
                <p className="truncate text-[10px] text-[var(--text-muted)]">{getNationalityLabel(entry.countryCode, entry.nationality, lang)}</p>
              </div>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <div>
                <p className="text-[10px] text-[var(--text-muted)]">{t('lbNetWeeklyProfit')}</p>
                <p className="text-base font-black accent-text-gradient">{money(entry.netWeeklyProfit)}</p>
              </div>
              <p className="text-xs font-bold text-[#00f5be]">{tpl(t('lbReviewsSuffix'), { n: entry.operations })}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-black text-white">{t('lbRanked6to20')}</h2>
          <p className="text-[10px] text-[var(--text-muted)]">{t('lbNetProfitRangeLabel')} $51,153 to $40,608</p>
        </div>
        <div className="space-y-2">
          {remaining.map((entry) => (
            <div key={entry.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3 flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/7 text-xs font-black text-[var(--text-muted)]">#{entry.rank}</div>
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/5">
                {entry.avatar ? <img src={entry.avatar} alt={entry.displayName} className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center text-sm font-black text-[var(--accent-primary)]">{entry.displayName.charAt(0)}</span>}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{entry.displayName}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[var(--text-muted)]">
                  <span>{getNationalityLabel(entry.countryCode, entry.nationality, lang)}</span>
                  <span>{tpl(t('vipLevelFallback'), { n: entry.vipLevel })}</span>
                  <span>{tpl(t('lbReviewsSuffix'), { n: entry.operations })}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-black accent-text-gradient">{money(entry.netWeeklyProfit)}</p>
                <p className="text-[10px] text-[var(--text-muted)]">{t('lbNetWeeklyProfit')}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatTile({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-[24px] border border-white/[0.08] bg-[#221d21] p-4">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--text-muted)]">{label}</p>
      <p className="mt-2 text-2xl font-black text-white">{value}</p>
      <p className="mt-1 text-[10px] leading-relaxed text-[var(--text-secondary)]">{detail}</p>
    </div>
  );
}



export function HowItWorksPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');
  const [adminText, setAdminText] = useState('');

  useEffect(() => {
    try {
      const raw = accountLocalStorage.getItem('mf_platform_settings');
      if (raw) {
        const s = JSON.parse(raw);
        if (s.howItWorksText) setAdminText(s.howItWorksText);
      }
    } catch { /* ignore */ }
  }, []);

  const steps = [
    {
      num: '01',
      title: t('howStep1Title'),
      desc: t('howStep1Desc'),
      icon: Wallet,
      color: '#c9a227'
    },
    {
      num: '02',
      title: t('howStep2Title'),
      desc: t('howStep2Desc'),
      icon: ClipboardList,
      color: '#9130ff'
    },
    {
      num: '03',
      title: t('howStep3Title'),
      desc: t('howStep3Desc'),
      icon: Target,
      color: '#0066ff'
    },
    {
      num: '04',
      title: t('howStep4Title'),
      desc: t('howStep4Desc'),
      icon: Zap,
      color: '#ffd700'
    },
    {
      num: '05',
      title: t('howStep5Title'),
      desc: t('howStep5Desc'),
      icon: Briefcase,
      color: '#00f5be'
    },
    {
      num: '06',
      title: t('howStep6Title'),
      desc: t('howStep6Desc'),
      icon: DollarSign,
      color: '#c9a227'
    }
  ];

  const sequenceExample = {
    title: t('howSequenceExampleTitle'),
    orders: 10,
    resets: 3,
    netProfit: '1%',
  };

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('howTitle')}</h1>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-4 text-center">
        <img src="/images/how-it-works.jpg" alt="How Hallam Station Works" className="w-full h-40 object-cover rounded-xl mb-3" />
        <p className="text-sm text-[var(--text-secondary)] whitespace-pre-line">
          {adminText || t('howDefaultDesc')}
        </p>
      </motion.div>

      <div className="space-y-3">
        {steps.map((step, i) => (
          <motion.div
            key={step.num}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-4 flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${step.color}20` }}>
              <step.icon size={20} style={{ color: step.color }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold" style={{ color: step.color }}>{step.num}</span>
                <h3 className="text-sm font-bold">{step.title}</h3>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{step.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Sequence System Example */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="glass-card p-4">
        <h3 className="section-title text-sm mb-3">{t('howSequenceSectionTitle')}</h3>
        <div className="glass-card p-3 bg-[var(--accent-primary)]/5 border-[var(--accent-primary)]/20 mb-3">
          <p className="text-sm font-semibold accent-text-gradient">{sequenceExample.title}</p>
          <div className="grid grid-cols-3 gap-2 mt-2 text-center">
            <div><p className="text-[10px] text-[var(--text-secondary)]">{t('howCampaigns')}</p><p className="text-sm font-bold">{sequenceExample.orders}</p></div>
            <div><p className="text-[10px] text-[var(--text-secondary)]">{t('howResets')}</p><p className="text-sm font-bold">{tpl(t('howResetsPerDay'), { n: sequenceExample.resets })}</p></div>
            <div><p className="text-[10px] text-[var(--text-secondary)]">{t('howNet')}</p><p className="text-sm font-bold accent-text-gradient">{sequenceExample.netProfit}</p></div>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between p-2 rounded-lg bg-[#00f5be]/5 border border-[#00f5be]/10">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full accent-gradient flex items-center justify-center text-[10px] font-bold text-black">1</div>
              <span className="text-xs">{t('howCampaign1Unlocked')}</span>
            </div>
            <span className="text-xs text-[#00f5be] font-bold">{t('howReviewThenComplete')}</span>
          </div>
          <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.03] border border-white/[0.08]">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-[var(--bg-input)] flex items-center justify-center text-[10px] font-bold">2</div>
              <span className="text-xs">{t('howCampaign2Locked')}</span>
            </div>
            <span className="text-xs text-[var(--text-muted)] font-bold">{t('howLocked')}</span>
          </div>
        </div>
        <p className="text-[10px] text-[var(--text-secondary)] mt-2">
          {t('howFooterNote')}
        </p>
      </motion.div>

      <button onClick={() => navigate('/register')} className="btn-primary w-full py-3">
        {t('howGetStartedNow')}
      </button>
      <div className="h-4" />
    </div>
  );
}



export function CertificatePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/profile');
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    try {
      const raw = accountLocalStorage.getItem('mf_platform_settings');
      if (raw) setSettings(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  const certName = settings?.certName || t('certDefaultName');
  const certImage = settings?.certImage || '';

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('certTitle')}</h1>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-6 text-center relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-40 h-40 bg-[var(--accent-primary)]/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-[var(--accent-primary)]/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative z-10">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full accent-gradient flex items-center justify-center">
            <Award size={32} className="text-black" />
          </div>

          <h2 className="text-xl font-bold accent-text-gradient mb-2">{certName}</h2>
          <div className="w-16 h-0.5 bg-[var(--accent-primary)] mx-auto mb-4" />

          <p className="text-xs text-[var(--text-secondary)] mb-1">{t('certThisCertifies')}</p>
          <h3 className="text-lg font-bold mb-1">Hallam Station</h3>
          <p className="text-sm text-[var(--accent-primary)] mb-4">{t('certTagline')}</p>

          {/* Admin-uploaded certificate image */}
          {certImage && (
            <div className="mb-4 rounded-xl overflow-hidden border border-white/[0.06]">
              <img src={certImage} alt={certName} className="w-full max-h-80 object-contain bg-[#262124]" />
            </div>
          )}

          <div className="bg-[var(--bg-input)]/50 rounded-xl p-4 mb-4 text-left space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">{t('certRegNumberLabel')}</span>
              <span className="font-mono">MKT-2026-001</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">{t('certRegDateLabel')}</span>
              <span>{t('certRegDateValue')}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">{t('certJurisdictionLabel')}</span>
              <span>{t('certJurisdictionValue')}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">{t('certPlatformStatusLabel')}</span>
              <span className="text-[var(--success-green)]">{t('certActiveValue')}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">{t('certSecurityStandardLabel')}</span>
              <span>{t('certSecurityStandardValue')}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">{t('certComplianceLabel')}</span>
              <span>{t('certComplianceValue')}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-[10px] text-[var(--text-muted)]">
            <Shield size={12} />
            <span>{t('certFooterNote')}</span>
          </div>

          <div className="mt-4 pt-4 border-t border-white/5">
            <p className="text-[10px] text-[var(--text-muted)]">{t('certVerifiedBy')}</p>
            <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{tpl(t('certIdPrefix'), { id: 'CERT-MF-2026-8891' })}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}



const USER_PAYOUT_METHOD_TYPES = [
  { id: 'crypto', name: 'Cryptocurrency', type: 'crypto', active: true },
  { id: 'mobile', name: 'Mobile Transfer', type: 'mobile', active: true },
  { id: 'bank', name: 'Bank Transfer', type: 'bank', active: true },
];

const normalizePaymentType = (type: string) => type === 'mobile_money' ? 'mobile' : type;

const getAvailablePayoutTypes = (methods: any[]) => {
  const activeTypes = new Set(
    methods
      .filter((method: any) => method?.isActive !== false && method?.active !== false)
      .map((method: any) => normalizePaymentType(String(method?.type || '')))
  );
  return USER_PAYOUT_METHOD_TYPES.filter(method => activeTypes.has(method.type));
};

const getActivePaymentTypeSet = (methods: any[]) => new Set(
  methods.map((method: any) => normalizePaymentType(String(method?.type || '')))
);

export function PaymentMethodsPage() {
  const { t } = useTranslation();
  const copy = useTrainingCopy();
  const navigate = useNavigate();
  const { user } = useApp();
  const readOnly = !!user?.isMentorAccount;
  const safeBack = useSafeBack('/wallet');
  const [savedMethods, setSavedMethods] = useState<any[]>(() => {
    const saved = accountLocalStorage.getItem('mf_user_payment_methods');
    if (saved) { try { return JSON.parse(saved); } catch { return []; } }
    return [];
  });
  const [availablePayoutTypes, setAvailablePayoutTypes] = useState<any[]>([]);
  const [loadingPayoutTypes, setLoadingPayoutTypes] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [addType, setAddType] = useState<'crypto' | 'mobile' | 'bank' | ''>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [paymentMethodError, setPaymentMethodError] = useState('');
  const activePaymentTypes = useMemo(() => getActivePaymentTypeSet(availablePayoutTypes), [availablePayoutTypes]);
  const visibleSavedMethods = savedMethods.filter((method: any) => activePaymentTypes.has(normalizePaymentType(String(method.type || ''))));

  useEffect(() => {
    let cancelled = false;
    const refreshPaymentMethodAccess = async () => {
      try {
        const methods = await api.getPaymentMethods();
        if (!cancelled) {
          setSavedMethods(Array.isArray(methods) ? methods : []);
          accountLocalStorage.setItem('mf_user_payment_methods', JSON.stringify(Array.isArray(methods) ? methods : []));
        }
      } catch {
        // Keep the current visible list when only the saved-method endpoint is temporarily unavailable.
      }

      try {
        const methods = await api.getPublicPayoutMethodTypes();
        if (!cancelled) setAvailablePayoutTypes(getAvailablePayoutTypes(Array.isArray(methods) ? methods : []));
      } catch {
        if (!cancelled) setAvailablePayoutTypes([]);
      } finally {
        if (!cancelled) setLoadingPayoutTypes(false);
      }
    };
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void refreshPaymentMethodAccess();
    };
    void refreshPaymentMethodAccess();
    const interval = window.setInterval(refreshIfVisible, 30000);
    window.addEventListener('focus', refreshIfVisible);
    window.addEventListener('marketflow:account-refresh', refreshIfVisible);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshIfVisible);
      window.removeEventListener('marketflow:account-refresh', refreshIfVisible);
    };
  }, []);

  const removeMethod = async (id: string) => {
    try {
      await api.deletePaymentMethod(id);
    } catch (error) {
      setPaymentMethodError(error instanceof Error ? error.message : t('pmDeleteErr'));
      return;
    }
    const updated = savedMethods.filter((m: any) => m.id !== id);
    setSavedMethods(updated);
    accountLocalStorage.setItem('mf_user_payment_methods', JSON.stringify(updated));
    window.dispatchEvent(new StorageEvent('storage', { key: 'mf_user_payment_methods' }));
  };

  const saveEdit = async (updatedMethod: any) => {
    try {
      const savedMethod = await api.updatePaymentMethod(updatedMethod.id, updatedMethod);
      const updated = savedMethods.map((m: any) => m.id === savedMethod.id ? savedMethod : m);
      setSavedMethods(updated);
      accountLocalStorage.setItem('mf_user_payment_methods', JSON.stringify(updated));
      window.dispatchEvent(new StorageEvent('storage', { key: 'mf_user_payment_methods' }));
      setEditingId(null);
      setPaymentMethodError('');
    } catch (error) {
      setPaymentMethodError(error instanceof Error ? error.message : t('pmSaveErr'));
    }
  };

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5"><ChevronLeft size={20} className="text-[var(--text-secondary)]" /></button>
        <h1 className="text-xl font-bold">{t('pmTitle')}</h1>
      </div>
      {paymentMethodError && <p className="rounded-lg border border-[#ff4c56]/30 bg-[#ff4c56]/10 px-3 py-2 text-xs text-[#ff4c56]">{paymentMethodError}</p>}

      {/* Saved Methods */}
      {visibleSavedMethods.length === 0 && (
        <div className="glass-card p-8 text-center">
          <CreditCard size={40} className="mx-auto mb-3 text-[var(--text-muted)]" />
          <p className="text-sm text-[var(--text-secondary)]">{t('pmNoMethodsConfigured')}</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">{t('pmAddAfterActivate')}</p>
        </div>
      )}

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        {visibleSavedMethods.map((m: any) => (
  <div key={m.id}>
            {editingId === m.id ? (
              /* Inline Edit Form */
              <PaymentMethodEditForm method={m} onSave={saveEdit} onCancel={() => setEditingId(null)} onDelete={removeMethod} />
            ) : (
              /* View Mode â€” clickable */
              <div onClick={() => { if (!readOnly) setEditingId(m.id); }} className="glass-card p-4 cursor-pointer hover:border-[var(--accent-primary)]/30 transition-all">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary)]/10 flex items-center justify-center text-lg"><PaymentMethodIcon type={m.type} /></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{m.type === 'crypto' ? `${m.coin} (${m.network})` : m.type === 'mobile' ? m.operator : m.bank}</p>
                    <p className="text-xs text-[var(--text-secondary)] capitalize">{m.type === 'crypto' ? t('pmTypeCrypto') : m.type === 'mobile' ? t('pmTypeMobile') : t('pmTypeBank')}{m.label ? ` · ${m.label}` : ''}</p>
                  </div>
                  <span className="text-[10px] text-[var(--accent-primary)]">{readOnly ? t('pmAdminOnly') : t('pmEdit')}</span>
                </div>
                {m.type === 'crypto' && <p className="text-xs text-[var(--text-muted)] font-mono pl-13">{m.address?.slice(0, 20)}...{m.address?.slice(-8)}</p>}
                {m.type === 'mobile' && <p className="text-xs text-[var(--text-muted)]">{m.phoneNumber} · {m.accountName}</p>}
                {m.type === 'bank' && <p className="text-xs text-[var(--text-muted)]">{m.accountNumber} · {m.accountName}</p>}
              </div>
            )}
          </div>
        ))}
      </motion.div>

      {/* Add Button */}
      {readOnly ? <p className="glass-card p-4 text-sm">{copy('Mentor withdrawal destinations are managed by the training team.')}</p> : availablePayoutTypes.length > 0 ? (
        <button onClick={() => setShowAdd(true)} className="w-full glass-card p-4 flex items-center gap-3 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/10 transition-colors border border-dashed border-[var(--accent-primary)]/30">
          <Plus size={18} /> <span className="text-sm font-medium">{t('pmAddPaymentMethod')}</span>
        </button>
      ) : (
        <div className="glass-card p-4 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            {loadingPayoutTypes ? t('pmLoadingMethods') : t('pmNoWithdrawalMethods')}
          </p>
          {!loadingPayoutTypes && <p className="text-[10px] text-[var(--text-muted)] mt-1">{t('pmSupportedTypeRequired')}</p>}
        </div>
      )}

      {/* Add Modal â€” select type */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="glass-card p-5 w-full max-w-sm" onClick={e => e.stopPropagation()}>
              <h3 className="font-bold mb-3">{t('pmAddModalTitle')}</h3>
              <div className="space-y-2 mb-4">
                {availablePayoutTypes.map((m: any) => (
  <button key={m.id} onClick={() => { setAddType(m.type); setShowAdd(false); }}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${addType === m.type ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10' : 'border-white/[0.06] hover:border-white/20'}`}>
                    <span className="text-2xl"><PaymentMethodIcon type={m.type} /></span>
                    <div><p className="text-sm font-medium">{m.type === 'crypto' ? t('pmTypeCrypto') : m.type === 'mobile' ? t('pmTypeMobile') : t('pmTypeBank')}</p></div>
                  </button>
                ))}
              </div>
              <button onClick={() => setShowAdd(false)} className="btn-outline w-full text-xs">{t('pmCancel')}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Config Forms â€” only show after user selects "Add" */}
      {addType === 'crypto' && <CryptoConfigForm onSave={() => setAddType('' as any)} onCancel={() => setAddType('' as any)} savedMethods={savedMethods} setSavedMethods={setSavedMethods} />}
      {addType === 'mobile' && <MobileConfigForm onSave={() => setAddType('' as any)} onCancel={() => setAddType('' as any)} savedMethods={savedMethods} setSavedMethods={setSavedMethods} />}
      {addType === 'bank' && <BankConfigForm onSave={() => setAddType('' as any)} onCancel={() => setAddType('' as any)} savedMethods={savedMethods} setSavedMethods={setSavedMethods} />}
    </div>
  );
}



export function RevenueRulesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');
  const profitPolicy = useProfitPolicy();
  const vipLevels = useVipLevels();

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('revTitle')}</h1>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        <div className="glass-card p-4">
          <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><Percent size={16} className="text-[var(--accent-primary)]" /> {t('revHowProfitWorks')}</h3>
          <div className="space-y-2 text-xs text-[var(--text-secondary)]">
            <p>1. {t('revRule1')}</p>
            <p>2. {t('revRule2')}</p>
            <p>3. {t('revRule3')}</p>
            <p>4. <strong>{t('revRule4Bold')}</strong>{t('revRule4Text')}</p>
            <p>5. <strong>{t('revRule5Bold')}</strong>{t('revRule5Text')}</p>
            <p>6. {t('revRule6')}</p>
          </div>
        </div>

        <div className="glass-card p-4">
          <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><DollarSign size={16} className="text-[var(--accent-primary)]" /> {t('revNetProfitByVip')}</h3>
          <div className="space-y-1.5">
            {vipLevels.map(vip => (
              <div key={vip.level} className="flex items-center justify-between p-2 rounded-lg bg-[var(--bg-input)]/30">
                <div className="flex items-center gap-2">
                  <Crown size={12} style={{ color: vip.color }} />
                  <span className="text-xs font-medium">{vip.name}</span>
                </div>
                {getVipProfitSetting(profitPolicy, vip.level).mode === 'fixed' ? (
                  <span className="text-[10px] font-semibold text-[#00f5be]">
                    ${getVipProfitSetting(profitPolicy, vip.level).fixedAmount.toFixed(2)} {t('revPerReviewSuffix')}
                  </span>
                ) : (
                  <span className="text-[10px] text-[var(--text-secondary)]">{tpl(t('revNetRatePrefix'), { value: getVipProfitSetting(profitPolicy, vip.level).percentage })}</span>
                )}
              </div>
            ))}
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-2">
            {t('revVipUsageNote')}
          </p>
        </div>

        <div className="glass-card p-4">
          <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><TrendingUp size={16} className="text-[var(--accent-primary)]" /> {t('revVipLimits')}</h3>
          <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            {vipLevels.map(vip => (
              <div key={vip.level} className="flex justify-between p-1.5 rounded-lg bg-[var(--bg-input)]/30">
                <span className="font-medium">{vip.name}</span>
                <span className="text-[10px]">{tpl(t('revBalanceUpToCampaigns'), { balance: `$${vip.maxTrade.toLocaleString()}`, n: vip.maxDailyOrders })}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-4">
          <h3 className="text-sm font-bold mb-2 flex items-center gap-2"><AlertTriangle size={16} className="text-[#ffd700]" /> {t('revImportant')}</h3>
          <div className="space-y-2 text-xs text-[var(--text-secondary)]">
            <p>1. {t('revImp1')}</p>
            <p>2. {t('revImp2')}</p>
            <p>3. {t('revImp3')}</p>
            <p>4. {t('revImp4')}</p>
            <p>5. {t('revImp5')}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}



export function TutorialPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/settings');
  const [step, setStep] = useState(0);
  const [adminText, setAdminText] = useState('');

  useEffect(() => {
    try {
      const raw = accountLocalStorage.getItem('mf_platform_settings');
      if (raw) {
        const s = JSON.parse(raw);
        if (s.tutorialText) setAdminText(s.tutorialText);
      }
    } catch { /* ignore */ }
  }, []);

  const steps = [
    { title: t('tutStep1Title'), desc: adminText || t('tutStep1DefaultDesc'), icon: Zap },
    { title: t('tutStep2Title'), desc: t('tutStep2Desc'), icon: Shield },
    { title: t('tutStep3Title'), desc: t('tutStep3Desc'), icon: Wallet },
    { title: t('tutStep4Title'), desc: t('tutStep4Desc'), icon: ClipboardList },
    { title: t('tutStep5Title'), desc: t('tutStep5Desc'), icon: Target },
    { title: t('tutStep6Title'), desc: t('tutStep6Desc'), icon: DollarSign },
  ];

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('tutTitle')}</h1>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 text-center">
        <div className="w-16 h-16 rounded-full accent-gradient flex items-center justify-center mx-auto mb-4">
          {(() => { const Icon = steps[step].icon; return <Icon size={28} className="text-black" />; })()}
        </div>
        <h3 className="text-lg font-bold mb-2">{steps[step].title}</h3>
        <p className="text-sm text-[var(--text-secondary)] mb-6">{steps[step].desc}</p>

        <div className="flex items-center justify-center gap-2 mb-4">
          {steps.map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full transition-colors ${i === step ? 'bg-[var(--accent-primary)]' : 'bg-white/20'}`} />
          ))}
        </div>

        <div className="flex gap-2">
          {step > 0 && <button onClick={() => setStep(step - 1)} className="btn-outline flex-1 text-xs">{t('tutPrevious')}</button>}
          {step < steps.length - 1 ? (
            <button onClick={() => setStep(step + 1)} className="btn-primary flex-1 text-xs">{t('tutNext')}</button>
          ) : (
            <button onClick={() => navigate('/dashboard')} className="btn-primary flex-1 text-xs">{t('tutGetStarted')}</button>
          )}
        </div>
      </motion.div>

      <div className="glass-card p-4">
        <h3 className="text-sm font-bold mb-2">{t('tutQuickTips')}</h3>
        <div className="space-y-2 text-xs text-[var(--text-secondary)]">
          <p className="flex items-start gap-2"><CheckCircle size={12} className="text-[var(--success-green)] mt-0.5 flex-shrink-0" /> {t('tutTip1')}</p>
          <p className="flex items-start gap-2"><CheckCircle size={12} className="text-[var(--success-green)] mt-0.5 flex-shrink-0" /> {t('tutTip2')}</p>
          <p className="flex items-start gap-2"><CheckCircle size={12} className="text-[var(--success-green)] mt-0.5 flex-shrink-0" /> {t('tutTip3')}</p>
          <p className="flex items-start gap-2"><CheckCircle size={12} className="text-[var(--success-green)] mt-0.5 flex-shrink-0" /> {t('tutTip4')}</p>
        </div>
      </div>
    </div>
  );
}



export function HelpCenterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/settings');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const helpTopics = [
    { q: t('helpQ1'), a: t('helpA1') },
    { q: t('helpQ2'), a: t('helpA2') },
    { q: t('helpQ3'), a: t('helpA3') },
    { q: t('helpQ4'), a: t('helpA4') },
    { q: t('helpQ5'), a: t('helpA5') },
    { q: t('helpQ6'), a: t('helpA6') },
    { q: t('helpQ7'), a: t('helpA7') },
    { q: t('helpQ8'), a: t('helpA8') },
    { q: t('helpQ9'), a: t('helpA9') },
    { q: t('helpQ10'), a: t('helpA10') },
  ];

  const filtered = helpTopics.filter(t => t.q.toLowerCase().includes(searchQuery.toLowerCase()) || t.a.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('helpTitle')}</h1>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t('helpSearchPlaceholder')}
            className="w-full pl-10 pr-4 py-3 text-sm"
          />
        </div>
      </motion.div>

      <div className="space-y-2">
        {filtered.map((topic, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="glass-card overflow-hidden">
            <button onClick={() => setExpandedFaq(expandedFaq === i ? null : i)} className="w-full flex items-center justify-between p-4 text-left hover:bg-white/5 transition-colors">
              <span className="text-sm font-medium pr-4">{topic.q}</span>
              <ChevronRight size={16} className={`text-[var(--text-muted)] flex-shrink-0 transition-transform ${expandedFaq === i ? 'rotate-90' : ''}`} />
            </button>
            <AnimatePresence>
              {expandedFaq === i && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="px-4 pb-4 text-xs text-[var(--text-secondary)] leading-relaxed border-t border-white/5 pt-3">{topic.a}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="glass-card p-4 text-center">
        <MessageCircle size={24} className="text-[var(--accent-primary)] mx-auto mb-2" />
        <p className="text-sm font-medium mb-1">{t('helpStillNeedHelp')}</p>
        <p className="text-xs text-[var(--text-secondary)] mb-3">{t('helpSupportAvailable247')}</p>
        <button onClick={() => navigate('/support')} className="btn-primary text-xs w-full">{t('helpContactSupport')}</button>
      </motion.div>
    </div>
  );
}



export function CustomerSupportPage() {
  const { t } = useTranslation();
  const { user } = useApp();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/settings');
  const [activeTab, setActiveTab] = useState<'faq' | 'ticket' | 'contact' | 'my_tickets'>('faq');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'general', message: '' });
  const [ticketSent, setTicketSent] = useState(false);
  const [myTickets, setMyTickets] = useState<SupportTicket[]>([]);
  const [contacts, setContacts] = useState<SupportContacts>(getSupportContacts);

  // Load user's tickets
  useEffect(() => {
    if (user) {
      api.getMyTickets()
        .then((tickets: SupportTicket[]) => {
          setMyTickets(tickets);
          accountLocalStorage.setItem('mf_support_tickets', JSON.stringify(tickets));
        })
        .catch(() => {
          setMyTickets(getUserTickets(user.email).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
        });
    }
  }, [user, activeTab]);

  useEffect(() => {
    api.getSupportContacts()
      .then((remoteContacts) => {
        const nextContacts = normalizeSupportContacts({ ...DEFAULT_SUPPORT_CONTACTS, ...remoteContacts });
        setContacts(nextContacts);
        saveSupportContacts(nextContacts);
      })
      .catch(() => {
        setContacts(getSupportContacts());
      });
  }, []);

  useEffect(() => {
    if (!contacts.faqEnabled && activeTab === 'faq') {
      setActiveTab('contact');
    }
  }, [activeTab, contacts.faqEnabled]);

  const faqs = [
    { q: t('supQ1'), a: t('supA1') },
    { q: t('supQ2'), a: t('supA2') },
    { q: t('supQ3'), a: t('supA3') },
    { q: t('supQ4'), a: t('supA4') },
    { q: t('supQ5'), a: t('supA5') },
    { q: t('supQ6'), a: t('supA6') },
    { q: t('supQ7'), a: t('supA7') },
    { q: t('supQ8'), a: t('supA8') },
  ];

  const supportTabs = [
    contacts.faqEnabled ? 'faq' : null,
    'ticket',
    'my_tickets',
    'contact',
  ].filter(Boolean) as Array<'faq' | 'ticket' | 'contact' | 'my_tickets'>;

  const ticketCategoryLabel = (category: string) => {
    switch (category) {
      case 'general': return t('supCatGeneral');
      case 'deposit': return t('supCatDeposit');
      case 'withdrawal': return t('supCatWithdrawal');
      case 'kyc': return t('supCatKyc');
      case 'trade': return t('supCatTrade');
      case 'vip': return t('supCatVip');
      case 'bug': return t('supCatBug');
      default: return category;
    }
  };

  const ticketStatusLabel = (status: string) => {
    switch (status) {
      case 'open': return t('supStatusOpen');
      case 'in_progress': return t('supStatusInProgress');
      case 'resolved': return t('supStatusResolved');
      case 'closed': return t('supStatusClosed');
      default: return status.replace('_', ' ');
    }
  };

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('supTitle')}</h1>
      </div>

      {/* Support Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-5 text-center"
      >
        <img src="/images/hallam-logo.svg" alt="Hallam" className="h-10 w-auto mx-auto mb-3 drop-shadow-[0_0_15px_rgba(201, 162, 39, 0.3)]" />
        <h2 className="text-lg font-bold mb-1">{t('supHowCanWeHelp')}</h2>
        <p className="text-xs text-[var(--text-secondary)]">{t('supAvailable247')}</p>
        <div className="flex items-center justify-center gap-4 mt-3">
          <div className="flex items-center gap-1 text-[10px] text-[#00f5be]">
            <div className="w-2 h-2 rounded-full bg-[#00f5be]/70 animate-pulse" />
            {t('supOnline')}
          </div>
          <span className="text-[10px] text-[var(--text-muted)]">|</span>
          <span className="text-[10px] text-[var(--text-muted)]">{t('supAvgResponse15')}</span>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="glass-card p-1 flex">
        {supportTabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 rounded-lg text-xs font-medium transition-all capitalize ${activeTab === tab ? 'bg-[var(--accent-primary)] text-black' : 'text-[var(--text-secondary)]'}`}
          >
            {tab === 'faq' ? t('supTabFaq') : tab === 'ticket' ? t('supTabNewTicket') : tab === 'my_tickets' ? `${t('supTabMyTickets')}${myTickets.length > 0 ? ` (${myTickets.length})` : ''}` : t('supTabContact')}
          </button>
        ))}
      </div>

      {/* FAQ Tab */}
      {activeTab === 'faq' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
          {faqs.map((faq, i) => (
            <div key={i} className="glass-card overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between p-4 text-left hover:bg-white/5 transition-colors"
              >
                <span className="text-sm font-medium pr-4">{faq.q}</span>
                <ChevronRight size={16} className={`text-[var(--text-muted)] flex-shrink-0 transition-transform ${openFaq === i ? 'rotate-90' : ''}`} />
              </button>
              <AnimatePresence>
                {openFaq === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 border-t border-white/5 pt-3">
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{faq.a}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </motion.div>
      )}

      {/* Ticket Tab */}
      {activeTab === 'ticket' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          {ticketSent ? (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="glass-card p-6 text-center"
            >
              <div className="w-14 h-14 rounded-full bg-[#00f5be]/20 flex items-center justify-center mx-auto mb-3">
                <CheckCircle size={28} className="text-[#00f5be]" />
              </div>
              <h3 className="text-lg font-bold mb-2">{t('supTicketSubmitted')}</h3>
              <p className="text-sm text-[var(--text-secondary)] mb-4">{t('supRespondWithin')}</p>
              <button onClick={() => setTicketSent(false)} className="btn-primary w-full">
                {t('supSubmitAnother')}
              </button>
            </motion.div>
          ) : (
            <div className="glass-card p-4 space-y-3">
              <h3 className="section-title text-sm">{t('supSubmitTicketTitle')}</h3>
              <div>
                <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('supSubject')}</label>
                <input value={ticketForm.subject} onChange={e => setTicketForm({...ticketForm, subject: e.target.value})} placeholder={t('supSubjectPlaceholder')} className="w-full px-4 py-3 text-sm" />
              </div>
              <div>
                <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('supCategory')}</label>
                <select value={ticketForm.category} onChange={e => setTicketForm({...ticketForm, category: e.target.value})} className="w-full px-4 py-3 text-sm">
                  <option value="general">{t('supCatGeneral')}</option>
                  <option value="deposit">{t('supCatDeposit')}</option>
                  <option value="withdrawal">{t('supCatWithdrawal')}</option>
                  <option value="kyc">{t('supCatKyc')}</option>
                  <option value="trade">{t('supCatTrade')}</option>
                  <option value="vip">{t('supCatVip')}</option>
                  <option value="bug">{t('supCatBug')}</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('supMessage')}</label>
                <textarea value={ticketForm.message} onChange={e => setTicketForm({...ticketForm, message: e.target.value})} placeholder={t('supMessagePlaceholder')} rows={4} className="w-full px-4 py-3 text-sm resize-none" />
              </div>
              <button onClick={async () => {
                if (!ticketForm.subject.trim() || !ticketForm.message.trim() || !user) return;
                const newTicket: SupportTicket = {
                  id: `tk-${Date.now()}`,
                  userId: user.id,
                  userName: user.name,
                  email: user.email,
                  subject: ticketForm.subject,
                  category: ticketForm.category,
                  message: ticketForm.message,
                  status: 'open',
                  createdAt: new Date().toISOString(),
                };
                try {
                  const savedTicket = await api.createTicket({
                    subject: ticketForm.subject,
                    category: ticketForm.category,
                    message: ticketForm.message,
                  });
                  setMyTickets(prev => [savedTicket, ...prev]);
                } catch {
                  saveSupportTicket(newTicket);
                  setMyTickets(prev => [newTicket, ...prev]);
                }
                setTicketSent(true);
                setTicketForm({ subject: '', category: 'general', message: '' });
              }} disabled={!ticketForm.subject.trim() || !ticketForm.message.trim()} className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed">
                <Send size={16} className="inline mr-2" /> {t('supSubmitTicket')}
              </button>
            </div>
          )}
        </motion.div>
      )}

      {/* My Tickets Tab */}
      {activeTab === 'my_tickets' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          {myTickets.length === 0 ? (
            <div className="glass-card p-6 text-center">
              <div className="w-14 h-14 rounded-full bg-[var(--accent-primary)]/10 flex items-center justify-center mx-auto mb-3">
                <MessageCircle size={24} className="text-[var(--accent-primary)]" />
              </div>
              <p className="text-sm font-semibold mb-1">{t('supNoTicketsYet')}</p>
              <p className="text-xs text-[var(--text-secondary)] mb-3">{t('supSubmitNewTicketHelp')}</p>
              <button onClick={() => setActiveTab('ticket')} className="btn-primary text-xs py-2 px-4">{t('supNewTicket')}</button>
            </div>
          ) : (
            <div className="space-y-2">
              {myTickets.map(ticket => (
                <div key={ticket.id} className="glass-card p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{ticket.subject}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">{ticketCategoryLabel(ticket.category)} &middot; {new Date(ticket.createdAt).toLocaleDateString()}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${ticket.status === 'open' ? 'bg-[#00f5be]/10 text-[#00f5be]' : ticket.status === 'in_progress' ? 'bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]' : ticket.status === 'resolved' ? 'bg-[#0066ff]/10 text-[#0066ff]' : 'bg-[var(--text-muted)]/10 text-[var(--text-muted)]'}`}>
                      {ticketStatusLabel(ticket.status)}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{ticket.message}</p>
                  {ticket.adminReply && (
                    <div className="mt-2 p-2 bg-[var(--accent-primary)]/5 rounded-lg border border-[var(--accent-primary)]/10">
                      <p className="text-[10px] text-[var(--accent-primary)] font-medium mb-0.5">{t('supAdminReply')}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{ticket.adminReply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Contact Tab */}
      {activeTab === 'contact' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          {(() => {
            const channels = [
              contacts.emailEnabled && contacts.email.trim() ? {
                id: 'email',
                label: t('supChannelEmail'),
                detail: contacts.email,
                meta: tpl(t('supResponsePrefix'), { value: contacts.emailResponse || t('supResponseDefault1to24') }),
                icon: Mail,
                className: 'bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]',
                onClick: () => openEmailSupport(contacts.email),
              } : null,
              contacts.liveChatEnabled && contacts.liveChat.trim() ? {
                id: 'live',
                label: t('supLiveChat'),
                detail: contacts.liveChat,
                meta: tpl(t('supAvgResponsePrefix'), { value: contacts.liveChatResponse || t('supAvgResponseDefault15min') }),
                icon: MessageCircle,
                className: 'bg-[var(--success-green)]/10 text-[var(--success-green)]',
                onClick: openLiveChat,
              } : null,
              contacts.whatsappEnabled && contacts.whatsappUrl.trim() ? {
                id: 'whatsapp',
                label: contacts.whatsappLabel || t('supWhatsappDefault'),
                detail: normalizeExternalUrl(contacts.whatsappUrl),
                meta: t('supOpensWhatsapp'),
                icon: Smartphone,
                className: 'bg-[#00f5be]/10 text-[#00f5be]',
                onClick: () => openSupportUrl(contacts.whatsappUrl),
              } : null,
              contacts.telegramEnabled && contacts.telegramUrl.trim() ? {
                id: 'telegram',
                label: contacts.telegramLabel || t('supTelegramDefault'),
                detail: normalizeExternalUrl(contacts.telegramUrl),
                meta: t('supOpensTelegram'),
                icon: Send,
                className: 'bg-[#0066ff]/10 text-[#0066ff]',
                onClick: () => openSupportUrl(contacts.telegramUrl),
              } : null,
            ].filter(Boolean) as Array<{
              id: string;
              label: string;
              detail: string;
              meta: string;
              icon: typeof Mail;
              className: string;
              onClick: () => void;
            }>;

            return (
              <>
                {channels.map(channel => (
                  <button
                    key={channel.id}
                    type="button"
                    onClick={channel.onClick}
                    className="glass-card p-4 flex items-center gap-4 w-full text-left hover:bg-white/5 transition-colors"
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${channel.className}`}>
                      <channel.icon size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{channel.label}</p>
                      <p className="text-xs text-[var(--text-secondary)] truncate">{channel.detail}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">{channel.meta}</p>
                    </div>
                    <ExternalLink size={14} className="text-[var(--text-muted)] flex-shrink-0" />
                  </button>
                ))}
              </>
            );
          })()}
        </motion.div>
      )}

      <div className="h-4" />
    </div>
  );
}



