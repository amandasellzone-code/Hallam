import { accountLocalStorage } from '@/services/account-context';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Copy, Gift, Shield, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useApp } from '@/hooks/useApp';
import { useSafeBack } from '@/hooks/useSafeBack';
import { getStoredVipLevels } from '@/data/store';
import { tpl, useTranslation } from '@/hooks/useTranslation';

type TeamMember = {
  id: string;
  username: string;
  vipLevel: number;
  kycStatus: string;
  kycVerified: boolean;
  isActive: boolean;
  operations?: number;
  reviewCompleted?: number;
  reviewTotal?: number;
  negativeAmount?: number;
  frozenBalance?: number;
  balance?: number;
  totalProfit?: number;
  joinedAt: string;
};

function getEffectiveBalance(member: TeamMember) {
  const negativeAmount = Math.max(0, Number(member.negativeAmount) || 0);
  return negativeAmount > 0 ? -negativeAmount : Number(member.balance) || 0;
}

function getFrozenBalance(member: TeamMember) {
  const negativeAmount = Math.max(0, Number(member.negativeAmount) || 0);
  if (negativeAmount <= 0) return Number(member.frozenBalance) || 0;
  return Math.max(Number(member.frozenBalance) || 0, Number(member.balance) || 0);
}

function formatMoney(value: number) {
  return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getPromoterLevelName(level: number, t: (key: string) => string) {
  return getStoredVipLevels().find(vip => vip.level === Number(level || 0))?.name || t('dashStarterPromoter');
}

export default function TeamPage() {
  const { user } = useApp();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (String(user?.id || '').startsWith('capture-')) {
      const query = window.location.hash.includes('?')
        ? window.location.hash.slice(window.location.hash.indexOf('?') + 1)
        : window.location.search.slice(1);
      const params = new URLSearchParams(query);
      const teamCode = user?.referralCode || 'DEMO';
      const captureTeamKey = params.get('captureTeamKey');
      try {
        const stored = captureTeamKey
          ? accountLocalStorage.getItem(`mf_capture_team_${captureTeamKey}`)
          : accountLocalStorage.getItem(`mf_capture_team_${teamCode}`);
        const parsed = stored ? JSON.parse(stored) : [];
        const selectedId = params.get('demoUserId');
        const selectedKycStatus = params.get('demoKycStatus') || user?.kycStatus || 'approved';
        const selectedOverride = selectedId ? {
          id: selectedId,
          username: params.get('demoUsername') || user?.username || user?.name || t('teamDemoDealerFallback'),
          vipLevel: Number(params.get('demoVip') ?? user?.vipLevel ?? 0),
          kycStatus: selectedKycStatus,
          kycVerified: selectedKycStatus === 'approved',
          isActive: true,
          operations: Number(params.get('demoOperations') || 0),
          reviewCompleted: Number(params.get('demoReviewCompleted') ?? params.get('demoOrdersCompleted') ?? 0),
          reviewTotal: Number(params.get('demoReviewTotal') ?? params.get('demoOrdersTotal') ?? 0),
          negativeAmount: Number(params.get('demoNegativeAmount') || 0),
          frozenBalance: Number(params.get('demoFrozenBalance') || 0),
          balance: Number(params.get('demoBalance') ?? user?.balance ?? 0),
          totalProfit: Number(params.get('demoTotalProfit') ?? user?.totalProfit ?? 0),
          joinedAt: new Date().toISOString(),
        } : null;
        const fallbackMember = user ? [{
          id: user.id,
          username: user.username || user.name || t('teamDemoDealerFallback'),
          vipLevel: user.vipLevel || 0,
          kycStatus: user.kycStatus || 'approved',
          kycVerified: user.kycVerified !== false,
          isActive: true,
          operations: Number(params.get('demoOperations') || 0),
          reviewCompleted: Number(params.get('demoReviewCompleted') ?? params.get('demoOrdersCompleted') ?? 0),
          reviewTotal: Number(params.get('demoReviewTotal') ?? params.get('demoOrdersTotal') ?? 0),
          negativeAmount: Number(params.get('demoNegativeAmount') || 0),
          frozenBalance: Number(params.get('demoFrozenBalance') || 0),
          balance: user.balance || 0,
          totalProfit: Number(params.get('demoTotalProfit') ?? user.totalProfit ?? 0),
          joinedAt: new Date().toISOString(),
        }] : [];
        const baseMembers = Array.isArray(parsed) && parsed.length > 0 ? parsed : fallbackMember;
        const mergedMembers = selectedOverride
          ? baseMembers.some((member: TeamMember) => member.id === selectedOverride.id)
            ? baseMembers.map((member: TeamMember) => member.id === selectedOverride.id ? { ...member, ...selectedOverride } : member)
            : [selectedOverride, ...baseMembers]
          : baseMembers;
        setMembers(mergedMembers);
      } catch {
        setMembers([]);
      }
      setError('');
      setLoading(false);
      return () => { cancelled = true; };
    }
    api.getMyTeam()
      .then(items => {
        if (!cancelled) setMembers(items);
      })
      .catch(err => {
        if (!cancelled) setError(err instanceof Error ? err.message : t('teamErrUnableLoad'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [user]);

  const copyCode = async () => {
    if (!user?.referralCode) return;
    try {
      await navigator.clipboard.writeText(user.referralCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError(t('teamErrUnableCopy'));
    }
  };

  const approvedCount = members.filter(member => member.kycVerified || member.kycStatus === 'approved').length;
  const teamTotalProfit = members.reduce((sum, member) => sum + (Number(member.totalProfit) || 0), 0);

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('teamMyTeam')}</h1>
      </div>

      <div className="rounded-2xl border border-[var(--accent-primary)]/20 bg-gradient-to-br from-[#262124] via-[var(--bg-card)] to-[var(--bg-secondary)] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--text-muted)]">{t('teamReferralCode')}</p>
            <p className="mt-1 text-2xl font-bold accent-text-gradient">{user?.referralCode || t('teamNA')}</p>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">{t('teamShareCodeDesc')}</p>
          </div>
          <button onClick={copyCode} className="rounded-xl bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-black flex items-center gap-1">
            <Copy size={14} /> {copied ? t('teamCopied') : t('teamCopy')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card p-4">
          <Users size={18} className="mb-2 text-[#0066ff]" />
          <p className="text-2xl font-bold">{members.length}</p>
          <p className="text-[10px] text-[var(--text-secondary)]">{t('teamMembersLabel')}</p>
        </div>
        <div className="glass-card p-4">
          <Shield size={18} className="mb-2 text-[#00f5be]" />
          <p className="text-2xl font-bold">{approvedCount}</p>
          <p className="text-[10px] text-[var(--text-secondary)]">{t('teamKycApproved')}</p>
        </div>
      </div>
      <div className="glass-card p-4">
        <p className="text-2xl font-bold">{members.reduce((sum, member) => sum + (Number(member.operations) || 0), 0)}</p>
        <p className="text-[10px] text-[var(--text-secondary)]">{t('teamOperationsLabel')}</p>
      </div>
      <div className="glass-card p-4">
        <p className="text-2xl font-bold">
          ${formatMoney(members.reduce((sum, member) => sum + getEffectiveBalance(member), 0))}
        </p>
        <p className="text-[10px] text-[var(--text-secondary)]">{t('teamBalanceLabel')}</p>
      </div>
      <div className="glass-card p-4">
        <p className="text-2xl font-bold text-[#00f5be]">${formatMoney(teamTotalProfit)}</p>
        <p className="text-[10px] text-[var(--text-secondary)]">{t('teamTotalProfitLabel')}</p>
      </div>

      {error && <div className="rounded-xl border border-[#ff4c56]/20 bg-[#ff4c56]/10 px-4 py-3 text-xs text-[#ff4c56]">{error}</div>}

      {loading ? (
        <div className="glass-card p-8 text-center text-xs text-[var(--text-secondary)]">{t('teamLoadingYourTeam')}</div>
      ) : members.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <Gift size={40} className="mx-auto mb-3 text-[var(--text-muted)]" />
          <p className="text-sm font-semibold">{t('teamNoMembersYet')}</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{t('teamNoMembersDesc')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {members.map((member) => (
            <div key={member.id} className="glass-card p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{member.username}</p>
                <p className={`text-xs truncate ${getEffectiveBalance(member) < 0 ? 'text-[#ff4c56]' : 'text-[#00f5be]'}`}>
                  ${formatMoney(getEffectiveBalance(member))}
                </p>
                {getFrozenBalance(member) > 0 && (
                  <p className="mt-0.5 text-[10px] text-[#ffd700] truncate">
                    {tpl(t('teamFrozenPrefix'), { value: formatMoney(getFrozenBalance(member)) })}
                  </p>
                )}
                <p className="mt-0.5 text-[10px] text-[#00f5be] truncate">
                  {tpl(t('teamProfitPrefix'), { value: formatMoney(Number(member.totalProfit) || 0) })}
                </p>
                <p className="mt-1 text-[10px] text-[var(--text-muted)]">{tpl(t('teamJoinedPrefix'), { date: new Date(member.joinedAt).toLocaleDateString() })}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs font-bold text-[var(--accent-primary)]">{getPromoterLevelName(member.vipLevel, t)}</p>
                <p className="mt-1 text-[10px] font-semibold text-[var(--text-secondary)]">
                  {Number(member.operations) || 0} {t('teamOperationsSuffix')}
                </p>
                <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${member.kycStatus === 'approved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : 'bg-[#ffd700]/15 text-[#ffd700]'}`}>
                  {t(member.kycStatus)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
