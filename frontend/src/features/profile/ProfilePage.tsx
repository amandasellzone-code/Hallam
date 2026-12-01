import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Shield,
  Wallet,
  TrendingUp,
  ClipboardList,
  Gift,
  UserIcon,
  Award,
  Receipt,
  Phone,
  FileText,
  Users,
  Copy,
} from 'lucide-react';
import { useApp } from '@/hooks/useApp';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useTranslation } from '@/hooks/useTranslation';
import { getStoredVipLevels, getUserTransactions, getUserTrades } from '@/data/store';
import { api } from '@/lib/api';
import { calculateSalaryProgress, getPaidSalaryMilestoneDaysFromTransactions, getStoredSalaryMilestones } from '@/data/salary-program';

export default function ProfilePage() {
  const { user } = useApp();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');

  // ✅ Single state for team / referral count — populated from backend
  const [teamCount, setTeamCount] = useState(0);
  const [referralCount, setReferralCount] = useState(0);
  const [copiedReferral, setCopiedReferral] = useState(false);
  const [backendPerformance, setBackendPerformance] = useState<any | null>(null);
  const [vipLevels, setVipLevels] = useState(() => getStoredVipLevels());

  useEffect(() => {
    const refreshVipLevels = () => setVipLevels(getStoredVipLevels());
    window.addEventListener('storage', refreshVipLevels);
    return () => window.removeEventListener('storage', refreshVipLevels);
  }, []);

  const profileName = user?.username || user?.name || user?.email?.split('@')[0] || 'User';
  const currentVip = vipLevels.find(v => v.level === user?.vipLevel) || vipLevels[0];
  const totalProfit = Math.max(0, Number(user?.totalProfit || 0));
  const balance = Number(user?.balance || 0);
  const isNegativeBalance = balance < 0;

  const userTransactions = getUserTransactions(user?.email || '');
  const ownedTrades = getUserTrades().filter(
    (trade: any) => trade.userId === user?.id || trade.email === user?.email
  );
  const salaryMilestones = backendPerformance?.salary?.milestones || getStoredSalaryMilestones();

  // ✅ Prefer the backend's authoritative trade count — the local tally from
  // localStorage-cached trades/transactions can drift (stale entries, demo
  // data, multi-device usage) and no longer matches what admin/DB records.
  const operations = Number.isFinite(Number(backendPerformance?.operations?.total))
    ? Number(backendPerformance.operations.total)
    : ownedTrades.length + userTransactions.filter(tx => tx.type === 'demand_payment').length;
  const salaryProgress = backendPerformance?.salary || calculateSalaryProgress(
    ownedTrades
      .filter((trade: any) => trade.status === 'payment_approved')
      .map((trade: any) => trade.paymentApprovedAt || trade.updatedAt || trade.fulfilledAt || trade.createdAt),
    getPaidSalaryMilestoneDaysFromTransactions(userTransactions as any[]),
    salaryMilestones,
  );

  // ✅ Fetch team and referral stats from backend — no localStorage
  useEffect(() => {
    api.getMyTeam()
      .then(team => {
        const count = Array.isArray(team) ? team.length : 0;
        setTeamCount(count);
        setReferralCount(count);
      })
      .catch(() => {
        // Fallback: try referral stats endpoint
        api.getReferralStats()
          .then((stats: any) => {
            const count = stats?.totalReferrals ?? stats?.count ?? 0;
            setTeamCount(count);
            setReferralCount(count);
          })
          .catch(() => {
            setTeamCount(0);
            setReferralCount(0);
          });
      });
    api.getMyPerformance()
      .then((performance) => setBackendPerformance(performance))
      .catch(() => setBackendPerformance(null));
  }, [user?.id]);

  const copyReferralCode = async () => {
    if (!user?.referralCode) return;
    try {
      await navigator.clipboard.writeText(user.referralCode);
      setCopiedReferral(true);
      window.setTimeout(() => setCopiedReferral(false), 1800);
    } catch {
      setCopiedReferral(false);
    }
  };

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('myProfile')}</h1>
      </div>

      {/* Avatar Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border border-[var(--accent-primary)]/20 bg-gradient-to-br from-[#262124] via-[var(--bg-card)] to-[var(--bg-secondary)] p-5 shadow-[0_18px_45px_rgba(15, 13, 14, 0.25)]"
      >
        <div className="absolute inset-x-0 top-0 h-20 bg-[radial-gradient(circle_at_top,rgba(255, 215, 0, 0.22),transparent_62%)]" />

        <div className="relative flex items-center gap-4">
          <div className="w-20 h-20 shrink-0 rounded-2xl border border-white/10 accent-gradient p-0.5 shadow-lg shadow-black/25">
            <div className="w-full h-full rounded-[14px] bg-black/20 flex items-center justify-center text-black font-bold text-2xl overflow-hidden">
              {user?.avatar ? (
                <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                profileName.charAt(0).toUpperCase()
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold">{profileName}</h2>
                <p className="truncate text-xs text-[var(--text-secondary)]">{user?.email}</p>
              </div>

              <div className="shrink-0 rounded-full border border-[var(--accent-primary)]/25 bg-[var(--accent-primary)]/10 px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)]">
                {currentVip.name}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                <Crown size={13} className="text-[var(--accent-primary)]" />
                {currentVip.name}
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] ${
                  user?.kycStatus === 'approved'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-red-500/10 text-red-300'
                }`}
              >
                <Shield size={13} />
                {user?.kycStatus === 'approved' ? t('kycVerified') : t('kycPending')}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 gap-3"
      >
        <div className={`glass-card p-3 ${isNegativeBalance ? 'border-red-500/25 bg-red-500/[0.04]' : ''}`}>
          <div className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${isNegativeBalance ? 'bg-red-500/10 text-red-300' : 'bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'}`}>
            <Wallet size={16} />
          </div>
          <p className={`text-lg font-bold ${isNegativeBalance ? 'text-red-300' : 'accent-text-gradient'}`}>
            ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[10px] text-[var(--text-secondary)]">{isNegativeBalance ? 'Required balance' : t('balance')}</p>
        </div>

        <div className="glass-card p-3">
          <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-300">
            <TrendingUp size={16} />
          </div>
          <p className="text-lg font-bold text-emerald-300">
            ${totalProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[10px] text-[var(--text-secondary)]">{t('totalProfit')}</p>
        </div>

        <div className="glass-card p-3">
          <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-300">
            <ClipboardList size={16} />
          </div>
          <p className="text-lg font-bold">{operations}</p>
          <p className="text-[10px] text-[var(--text-secondary)]">{t('totalOperations')}</p>
        </div>

        {/* ✅ Referral count from backend — no localStorage */}
        <div className="glass-card p-3">
          <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300">
            <Gift size={16} />
          </div>
          <p className="text-lg font-bold">{referralCount}</p>
          <p className="text-[10px] text-[var(--text-secondary)]">{t('referrals')}</p>
        </div>
      </motion.div>

      {/* Salary Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.04] p-4"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">Salary Chart</p>
            <h3 className="mt-1 text-base font-bold">{salaryProgress.consecutiveDays} consecutive day{salaryProgress.consecutiveDays === 1 ? '' : 's'}</h3>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-[10px] font-bold text-emerald-300">
            {salaryProgress.nextMilestone ? `$${salaryProgress.nextMilestone.amount.toLocaleString()} next` : 'Complete'}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-black/30">
          <div className="h-full rounded-full bg-emerald-400" style={{ width: `${salaryProgress.progressPercent}%` }} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {salaryMilestones.map((milestone: any) => {
            const unlocked = salaryProgress.consecutiveDays >= milestone.days;
            const paid = salaryProgress.paidMilestoneDays?.includes(milestone.days);
            return (
              <div key={milestone.days} className={`rounded-xl border p-2 text-center ${unlocked ? 'border-emerald-400/25 bg-emerald-500/10' : 'border-white/[0.06] bg-white/[0.03]'}`}>
                <p className={`text-xs font-bold ${unlocked ? 'text-emerald-300' : 'text-[var(--text-secondary)]'}`}>{milestone.days}d</p>
                <p className="text-[10px] text-[var(--text-muted)]">${milestone.amount.toLocaleString()}</p>
                <p className="mt-1 text-[9px] text-[var(--text-muted)]">{paid ? 'Paid' : unlocked ? 'Unlocked' : 'Locked'}</p>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Menu Items */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card divide-y divide-white/5"
      >
        {[
          {
            icon: UserIcon,
            label: t('editProfile'),
            path: '/edit-profile',
            color: 'var(--accent-primary)',
          },
          {
            icon: Shield,
            label: t('kycVerification'),
            value:
              user?.kycStatus === 'approved'
                ? t('verified')
                : user?.kycStatus === 'pending'
                  ? t('underReview')
                  : t('notSubmitted'),
            color:
              user?.kycStatus === 'approved'
                ? 'var(--success-green)'
                : user?.kycStatus === 'pending'
                  ? 'var(--warning-orange)'
                  : 'var(--danger-red)',
            path: '/kyc',
          },
          {
            icon: Award,
            label: t('certificate'),
            path: '/certificate',
            color: 'var(--accent-primary)',
          },
          {
            icon: Users,
            label: 'Team',
            value: `${teamCount}`,
            path: '/team',
            color: 'var(--accent-primary)',
          },
          {
            icon: Receipt,
            label: t('referralCode'),
            value: copiedReferral ? 'Copied' : user?.referralCode || 'N/A',
            color: 'var(--accent-primary)',
            action: copyReferralCode,
            trailingIcon: Copy,
          },
          {
            icon: Phone,
            label: t('phone'),
            value: user?.phone || t('notSet'),
            color: 'var(--text-secondary)',
          },
          {
            icon: FileText,
            label: t('revenueRules'),
            path: '/revenue-rules',
            color: 'var(--accent-primary)',
          },
        ].map((item, i) => (
          <button
            key={i}
            onClick={() => (item.path ? navigate(item.path) : item.action?.())}
            className="w-full flex items-center gap-3 p-4 hover:bg-white/5 transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-[var(--bg-input)] flex items-center justify-center">
              <item.icon size={18} className="text-[var(--text-secondary)]" />
            </div>

            <div className="flex-1">
              <p className="text-sm">{item.label}</p>
            </div>

            {'value' in item && (
              <span className="text-xs font-medium" style={{ color: item.color }}>
                {item.value}
              </span>
            )}

            {item.path && <ChevronRight size={16} className="text-[var(--text-muted)]" />}
            {item.trailingIcon && <item.trailingIcon size={16} className="text-[var(--accent-primary)]" />}
          </button>
        ))}
      </motion.div>

      <div className="h-4" />
    </div>
  );
}
