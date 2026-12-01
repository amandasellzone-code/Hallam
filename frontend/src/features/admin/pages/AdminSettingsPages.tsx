import { accountLocalStorage } from '@/services/account-context';
﻿import { useEffect, useRef, useState } from 'react';
import {
  Award, Bell, BookOpen, Building2, CheckCircle, Clock3, Crown, DollarSign, ExternalLink, FileText, Gift, Globe2, HelpCircle, ImageIcon, Mail, MessageCircle,
  Phone, Send, Settings, Shield, Smartphone, Trash2, TrendingUp, Upload, Video as VideoIcon,
} from 'lucide-react';
import { getStoredVipLevels } from '@/data/store';
import { SALARY_MILESTONES, normalizeSalaryMilestones } from '@/data/salary-program';
import {
  DEFAULT_PROFIT_POLICY,
  normalizeProductVipRules,
  normalizeProfitPolicy,
  type ProfitMode,
  type ProfitPolicy,
} from '@/data/product-lot-program';
import { api } from '@/lib/api';
import { PROFESSIONAL_PRIVACY_DEFAULT, PROFESSIONAL_TERMS_DEFAULT } from '@/features/legal/services/legal-content';
import {
  DEFAULT_SUPPORT_CONTACTS, getSupportContacts, normalizeSupportContacts, openCrispAdminInbox, saveSupportContacts,
} from '@/features/support/services/support-contacts.service';

const DEFAULT_DASHBOARD_VIDEO = '/videos/marketflow-dealer-dashboard.mp4';
const LEGACY_DASHBOARD_VIDEOS = new Set([
  '/videos/dashboard-promo.mp4',
  '/videos/dashboard-promo-v2.mp4',
  '/videos/marketflow-ai-promo.mp4',
  '/videos/marketflow-realistic-promo.mp4',
]);

const DEFAULT_WEEKLY_STATS = {
  summary: {
    bestTeam: 'Team 06',
    promotionTraffic: '4.4M',
    salesDriven: '$1.8M',
    completedCampaigns: '18,420',
  },
  promoters: [
    { rank: 1, displayName: 'Nasser Al Thani', nationality: 'Qatar', countryCode: 'QA', netWeeklyProfit: 205948, operations: 148, vipLevel: 4, avatar: 'https://randomuser.me/api/portraits/men/52.jpg' },
    { rank: 2, displayName: 'Madison Clarke', nationality: 'United States', countryCode: 'US', netWeeklyProfit: 113077, operations: 136, vipLevel: 4, avatar: 'https://randomuser.me/api/portraits/women/44.jpg' },
    { rank: 3, displayName: 'Ethan Brooks', nationality: 'United States', countryCode: 'US', netWeeklyProfit: 98505, operations: 132, vipLevel: 4, avatar: 'https://randomuser.me/api/portraits/men/32.jpg' },
    { rank: 4, displayName: 'Olivia Bennett', nationality: 'Canada', countryCode: 'CA', netWeeklyProfit: 96202, operations: 129, vipLevel: 4, avatar: 'https://randomuser.me/api/portraits/women/29.jpg' },
    { rank: 5, displayName: 'Archie Sinclair', nationality: 'United Kingdom', countryCode: 'UK', netWeeklyProfit: 51984, operations: 122, vipLevel: 3, avatar: 'https://randomuser.me/api/portraits/men/41.jpg' },
  ],
};

function isWelcomeBonusEnabled(value: unknown) {
  return value === true || value === 1 || value === 'true';
}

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

function resolveDashboardVideo(value: unknown) {
  const candidate = String(value || '').trim();
  return !candidate || LEGACY_DASHBOARD_VIDEOS.has(candidate)
    ? DEFAULT_DASHBOARD_VIDEO
    : candidate;
}

export function AdminPlatformPage() {
  const [savedMsg, setSavedMsg] = useState('');

  const loadSettings = () => {
    try {
      const raw = accountLocalStorage.getItem('mf_platform_settings');
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return null;
  };

  const defaults = loadSettings();

  const [certName, setCertName] = useState(defaults?.certName || 'Certificate of Registration');
  const [certImage, setCertImage] = useState(defaults?.certImage || '');
  const [termsText, setTermsText] = useState(defaults?.termsText || PROFESSIONAL_TERMS_DEFAULT);
  const [privacyText, setPrivacyText] = useState(defaults?.privacyText || PROFESSIONAL_PRIVACY_DEFAULT);
  const [howItWorksText, setHowItWorksText] = useState(defaults?.howItWorksText || '1. Complete KYC and fund your account. 2. Open the Campaign Center. 3. Launch each merchant visibility campaign in strict sequence. 4. Hallam Station prepares the promotion draft and reputation coverage. 5. Complete Campaign finalizes the active campaign and credits the configured net result. 6. Reserved Campaigns may require additional balance before completion. 7. Contact support to reset after completing a sequence.');
  const [tutorialText, setTutorialText] = useState(defaults?.tutorialText || 'Welcome to Hallam Station. Step 1: Complete KYC verification. Step 2: Fund your account. Step 3: Open the Campaign Center. Step 4: Launch the next available merchant visibility campaign. Step 5: Clear any required balance if a Reserved Campaign appears. Step 6: Select Complete Campaign to finalize and credit the result. Step 7: Contact support to reset after completing your sequence.');
  const [latestNews, setLatestNews] = useState(defaults?.latestNews || '');
  const [welcomeBonusEnabled, setWelcomeBonusEnabled] = useState(isWelcomeBonusEnabled(defaults?.welcomeBonusEnabled));
  const [welcomeBonusAmount, setWelcomeBonusAmount] = useState(Number(defaults?.welcomeBonusAmount ?? 0));
  const [welcomeBonusSaving, setWelcomeBonusSaving] = useState(false);
  const [dashboardVideo, setDashboardVideo] = useState(resolveDashboardVideo(defaults?.dashboardVideo));
  const [platformName, setPlatformName] = useState(defaults?.platformName || 'Hallam Station');
  const [businessModel, setBusinessModel] = useState(defaults?.businessModel || 'Structured product data tasks and partner operations');
  const [minimumWorkingBalance, setMinimumWorkingBalance] = useState(Number(defaults?.minimumWorkingBalance ?? 50));
  const [dailySequenceTarget, setDailySequenceTarget] = useState(Number(defaults?.dailySequenceTarget ?? 3));
  const [northAmericaTimeZone, setNorthAmericaTimeZone] = useState(defaults?.northAmericaTimeZone || 'America/New_York');
  const [internationalTimeZone, setInternationalTimeZone] = useState(defaults?.internationalTimeZone || 'Europe/London');
  const [sequenceResetMode, setSequenceResetMode] = useState(defaults?.sequenceResetMode || 'Admin-assisted reset after sequence completion');
  const [weeklyStats, setWeeklyStats] = useState(() => normalizeWeeklyStats(defaults?.weeklyStats));
  const [salaryMilestones, setSalaryMilestones] = useState(() => normalizeSalaryMilestones(defaults?.salaryMilestones));
  const [profitPolicy, setProfitPolicy] = useState<ProfitPolicy>(() => normalizeProfitPolicy(defaults?.profitPolicy));
  const profitPolicyDirty = useRef(false);
  const [editableVips, setEditableVips] = useState(() => {
    if (defaults?.vipLevels) return toEditableVipLevels(defaults.vipLevels);
    return getStoredVipLevels().map(v => ({ ...v }));
  });

  useEffect(() => {
    if (typeof api?.getPlatformSettings === 'function') {
      api.getPlatformSettings()
        .then((remote: any) => {
          if (remote && Object.keys(remote).length > 0) {
            setCertName(remote.certName || certName);
            setCertImage(remote.certImage || certImage);
            setTermsText(remote.termsText || termsText);
            setPrivacyText(remote.privacyText || privacyText);
            setHowItWorksText(remote.howItWorksText || howItWorksText);
            setTutorialText(remote.tutorialText || tutorialText);
            setLatestNews(remote.latestNews || latestNews);
            setWelcomeBonusEnabled(isWelcomeBonusEnabled(remote.welcomeBonusEnabled));
            setWelcomeBonusAmount(Number(remote.welcomeBonusAmount ?? 0));
            setDashboardVideo(resolveDashboardVideo(remote.dashboardVideo));
            setPlatformName(remote.platformName || platformName);
            setBusinessModel(remote.businessModel || businessModel);
            setMinimumWorkingBalance(Number(remote.minimumWorkingBalance ?? minimumWorkingBalance));
            setDailySequenceTarget(Number(remote.dailySequenceTarget ?? dailySequenceTarget));
            setNorthAmericaTimeZone(remote.northAmericaTimeZone || northAmericaTimeZone);
            setInternationalTimeZone(remote.internationalTimeZone || internationalTimeZone);
            setSequenceResetMode(remote.sequenceResetMode || sequenceResetMode);
            setWeeklyStats(normalizeWeeklyStats(remote.weeklyStats));
            setSalaryMilestones(normalizeSalaryMilestones(remote.salaryMilestones));
            if (!profitPolicyDirty.current) {
              setProfitPolicy(normalizeProfitPolicy(remote.profitPolicy));
            }
            if (remote.vipLevels) setEditableVips(toEditableVipLevels(remote.vipLevels));
            accountLocalStorage.setItem('mf_platform_settings', JSON.stringify(remote));
          }
        })
        .catch(() => { /* garde localStorage */ });
    }
  }, []);

  const saveAll = async () => {
    const data = {
      certName,
      certImage,
      termsText,
      privacyText,
      howItWorksText,
      tutorialText,
      latestNews,
      welcomeBonusEnabled,
      welcomeBonusAmount: Math.max(0, Number(welcomeBonusAmount) || 0),
      dashboardVideo,
      platformName,
      businessModel,
      minimumWorkingBalance,
      dailySequenceTarget,
      northAmericaTimeZone,
      internationalTimeZone,
      sequenceResetMode,
      weeklyStats: normalizeWeeklyStats(weeklyStats),
      salaryMilestones: normalizeSalaryMilestones(salaryMilestones),
      profitPolicy: normalizeProfitPolicy(profitPolicy),
      vipLevels: buildVipSettingsPayload(editableVips),
    };
    if (typeof api?.updatePlatformSettings === 'function') {
      try {
        const saved = await api.updatePlatformSettings(data);
        const persisted = { ...data, ...(saved || {}) };
        accountLocalStorage.setItem('mf_platform_settings', JSON.stringify(persisted));
        window.dispatchEvent(new StorageEvent('storage', { key: 'mf_platform_settings' }));
        profitPolicyDirty.current = false;
        setProfitPolicy(normalizeProfitPolicy(persisted.profitPolicy));
        setSavedMsg('Settings and profit policy saved.');
      } catch (error) {
        setSavedMsg(error instanceof Error
          ? `Save failed: ${error.message}`
          : 'Backend save failed. No financial change was applied.');
      }
    } else {
      setSavedMsg('Backend save unavailable. No financial change was applied.');
    }
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const toggleWelcomeBonus = async () => {
    if (welcomeBonusSaving) return;
    const nextEnabled = !welcomeBonusEnabled;
    setWelcomeBonusEnabled(nextEnabled);
    setWelcomeBonusSaving(true);
    try {
      const saved = await api.updatePlatformSettings({
        welcomeBonusEnabled: nextEnabled,
        welcomeBonusAmount: Math.max(0, Number(welcomeBonusAmount) || 0),
      });
      const persistedEnabled = isWelcomeBonusEnabled(saved?.welcomeBonusEnabled);
      setWelcomeBonusEnabled(persistedEnabled);
      const current = (() => {
        try { return JSON.parse(accountLocalStorage.getItem('mf_platform_settings') || '{}'); } catch { return {}; }
      })();
      accountLocalStorage.setItem('mf_platform_settings', JSON.stringify({ ...current, ...(saved || {}), welcomeBonusEnabled: persistedEnabled }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'mf_platform_settings' }));
      setSavedMsg(persistedEnabled ? 'Welcome Bonus activated and saved.' : 'Welcome Bonus deactivated and saved.');
    } catch (error) {
      setWelcomeBonusEnabled(!nextEnabled);
      setSavedMsg(error instanceof Error ? `Welcome Bonus save failed: ${error.message}` : 'Welcome Bonus save failed.');
    } finally {
      setWelcomeBonusSaving(false);
    }
  };

  const handleVideoUpload = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setDashboardVideo(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCertImage(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const triggerFileInput = () => {
    document.getElementById('cert-image-upload')?.click();
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings size={16} className="text-[var(--accent-primary)]" />
          <span className="text-sm font-semibold">Platform Settings</span>
        </div>
        <div className="flex items-center gap-3">
          {savedMsg && <span className="text-xs text-[#00f5be]">{savedMsg}</span>}
          <button onClick={saveAll} className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5">
            <CheckCircle size={14} /> Save All
          </button>
        </div>
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <DollarSign size={16} className="text-[var(--accent-primary)]" /> Campaign Profit Policy
            </h3>
            <p className="mt-1 max-w-xl text-[10px] leading-relaxed text-[var(--text-muted)]">
              Select how each partner level earns after a completed data task. Percentage mode credits the configured net percentage of the campaign value. Fixed mode credits the exact USD amount configured for that level.
            </p>
          </div>
          <div className="grid grid-cols-2 rounded-lg border border-white/[0.08] bg-[#1c181b] p-1">
            <ProfitModeButton mode="percentage" active={profitPolicy.mode} onChange={mode => {
              profitPolicyDirty.current = true;
              setProfitPolicy(current => ({
                ...current,
                mode,
                vipLevels: current.vipLevels.map(vip => ({ ...vip, mode })),
              }));
            }} />
            <ProfitModeButton mode="fixed" active={profitPolicy.mode} onChange={mode => {
              profitPolicyDirty.current = true;
              setProfitPolicy(current => ({
                ...current,
                mode,
                vipLevels: current.vipLevels.map(vip => ({ ...vip, mode })),
              }));
            }} />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {profitPolicy.vipLevels.map((vip) => (
            <div
              key={vip.level}
              data-testid={`profit-vip-${vip.level}`}
              className="rounded-lg border border-white/[0.07] bg-white/[0.025] p-3"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold text-white">{getPromoterLevelLabel(vip.level)}</span>
                <span className="rounded-full bg-[var(--accent-primary)]/10 px-2 py-0.5 text-[9px] font-semibold text-[var(--accent-primary)]">
                  {vip.mode === 'fixed' ? 'FIXED' : 'RATE'}
                </span>
              </div>
              <select
                value={vip.mode}
                onChange={(event) => {
                  profitPolicyDirty.current = true;
                  setProfitPolicy(current => updateProfitPolicy(current, vip.level, 'mode', event.target.value as ProfitMode));
                }}
                className="mb-3 w-full rounded-lg border border-white/[0.08] bg-[#1c181b] px-2 py-2 text-[10px] font-bold text-white outline-none"
              >
                <option value="percentage">Net percentage</option>
                <option value="fixed">Fixed USD</option>
              </select>
              {vip.mode === 'fixed' ? (
                <VipInput
                  label="Net Result / Campaign"
                  value={vip.fixedAmount}
                  onChange={value => {
                    profitPolicyDirty.current = true;
                    setProfitPolicy(current => updateProfitPolicy(current, vip.level, 'fixedAmount', value));
                  }}
                  prefix="$"
                  step="0.01"
                />
              ) : (
                <VipInput
                  label="Net Result Rate"
                  value={vip.percentage}
                  onChange={value => {
                    profitPolicyDirty.current = true;
                    setProfitPolicy(current => updateProfitPolicy(current, vip.level, 'percentage', value));
                  }}
                  suffix="%"
                  step="0.1"
                />
              )}
              <p className="mt-2 text-[9px] leading-relaxed text-[var(--text-muted)]">
                {vip.mode === 'fixed'
                  ? `$${vip.fixedAmount.toFixed(2)} net credited after each completed campaign.`
                  : `${vip.percentage.toFixed(2)}% net credited from the campaign value.`}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-lg border border-[#00f5be]/15 bg-[#00f5be]/70/[0.04] px-3 py-2 text-[10px] text-[#00f5be]/90">
          The saved policy applies to campaigns launched after the change. Already active campaigns retain the net result recorded when they were launched.
        </div>
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
          <Building2 size={16} className="text-[var(--accent-primary)]" /> Partner Operations
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          <SettingInput label="Platform Name" value={platformName} onChange={setPlatformName} icon={<Building2 size={14} />} />
          <SettingInput label="Business Model" value={businessModel} onChange={setBusinessModel} icon={<Award size={14} />} />
          <SettingNumber label="Minimum Working Balance (USD)" value={minimumWorkingBalance} onChange={setMinimumWorkingBalance} icon={<DollarSign size={14} />} min={0} />
          <SettingNumber label="Daily Sequence Target" value={dailySequenceTarget} onChange={setDailySequenceTarget} icon={<Clock3 size={14} />} min={1} max={10} />
          <SettingInput label="US / Canada Business Time" value={northAmericaTimeZone} onChange={setNorthAmericaTimeZone} icon={<Globe2 size={14} />} />
          <SettingInput label="International Business Time" value={internationalTimeZone} onChange={setInternationalTimeZone} icon={<Globe2 size={14} />} />
        </div>
        <div className="mt-4">
          <SettingInput label="Sequence Reset Policy" value={sequenceResetMode} onChange={setSequenceResetMode} icon={<Clock3 size={14} />} />
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-[var(--text-muted)]">
          These values describe the active partner task program. Financial calculations, including the profit policy above, are enforced by the backend.
        </p>
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <div className="mb-4">
          <h3 className="font-semibold text-sm mb-1 flex items-center gap-2">
            <Award size={16} className="text-[var(--accent-primary)]" /> Weekly Performance Statistics
          </h3>
          <p className="text-[10px] leading-relaxed text-[var(--text-muted)]">
            Edit the public Last Week Top Partners page. These values are saved in backend platform settings and displayed on the user-facing statistics page.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <SettingInput label="Past Week Best Team" value={weeklyStats.summary.bestTeam} onChange={(value) => setWeeklyStats((current: any) => ({ ...current, summary: { ...current.summary, bestTeam: value } }))} icon={<Award size={14} />} />
          <SettingInput label="Past Week Promotion Traffic" value={weeklyStats.summary.promotionTraffic} onChange={(value) => setWeeklyStats((current: any) => ({ ...current, summary: { ...current.summary, promotionTraffic: value } }))} icon={<TrendingUp size={14} />} />
          <SettingInput label="Last Week Sales Driven" value={weeklyStats.summary.salesDriven} onChange={(value) => setWeeklyStats((current: any) => ({ ...current, summary: { ...current.summary, salesDriven: value } }))} icon={<DollarSign size={14} />} />
          <SettingInput label="Completed Campaigns" value={weeklyStats.summary.completedCampaigns} onChange={(value) => setWeeklyStats((current: any) => ({ ...current, summary: { ...current.summary, completedCampaigns: value } }))} icon={<CheckCircle size={14} />} />
        </div>

        <div className="mt-4 space-y-3">
          {weeklyStats.promoters.map((entry: any, index: number) => (
            <div key={`${entry.rank}-${index}`} className="rounded-lg border border-white/[0.06] bg-white/[0.025] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-black text-white">Rank #{entry.rank}</span>
                <span className="text-[10px] text-[var(--text-muted)]">Top partner card</span>
              </div>
              <div className="grid gap-2 md:grid-cols-4">
                <input value={entry.displayName} onChange={(e) => setWeeklyStats((current: any) => ({ ...current, promoters: current.promoters.map((item: any, itemIndex: number) => itemIndex === index ? { ...item, displayName: e.target.value } : item) }))} placeholder="Name" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs" />
                <input value={entry.nationality} onChange={(e) => setWeeklyStats((current: any) => ({ ...current, promoters: current.promoters.map((item: any, itemIndex: number) => itemIndex === index ? { ...item, nationality: e.target.value } : item) }))} placeholder="Nationality" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs" />
                <input value={entry.countryCode} onChange={(e) => setWeeklyStats((current: any) => ({ ...current, promoters: current.promoters.map((item: any, itemIndex: number) => itemIndex === index ? { ...item, countryCode: e.target.value.toUpperCase() } : item) }))} placeholder="Code" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs" />
                <input value={entry.avatar} onChange={(e) => setWeeklyStats((current: any) => ({ ...current, promoters: current.promoters.map((item: any, itemIndex: number) => itemIndex === index ? { ...item, avatar: e.target.value } : item) }))} placeholder="Profile picture URL" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs" />
                <input type="number" value={entry.netWeeklyProfit} onChange={(e) => setWeeklyStats((current: any) => ({ ...current, promoters: current.promoters.map((item: any, itemIndex: number) => itemIndex === index ? { ...item, netWeeklyProfit: Number(e.target.value) || 0 } : item) }))} placeholder="Profit" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs" />
                <input type="number" value={entry.operations} onChange={(e) => setWeeklyStats((current: any) => ({ ...current, promoters: current.promoters.map((item: any, itemIndex: number) => itemIndex === index ? { ...item, operations: Number(e.target.value) || 0 } : item) }))} placeholder="Campaigns" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs" />
                <input type="number" min={0} max={4} value={entry.vipLevel} onChange={(e) => setWeeklyStats((current: any) => ({ ...current, promoters: current.promoters.map((item: any, itemIndex: number) => itemIndex === index ? { ...item, vipLevel: Math.max(0, Math.min(4, Number(e.target.value) || 0)) } : item) }))} placeholder="VIP" className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-sm mb-1 flex items-center gap-2">
              <Gift size={16} className="text-[var(--accent-primary)]" /> Salary Milestones
            </h3>
            <p className="text-[10px] leading-relaxed text-[var(--text-muted)]">
              Edit the consecutive-work salary chart. These values are used by the user profile and by backend salary crediting.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSalaryMilestones(normalizeSalaryMilestones([...salaryMilestones, { days: (salaryMilestones[salaryMilestones.length - 1]?.days || 0) + 5, amount: 0 }]))}
            className="rounded-lg border border-[var(--accent-primary)]/25 bg-[var(--accent-primary)]/10 px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-[var(--accent-primary)]"
          >
            Add Milestone
          </button>
        </div>
        <div className="space-y-3">
          {salaryMilestones.map((milestone, index) => (
            <div key={`${milestone.days}-${index}`} className="grid gap-2 rounded-lg bg-white/[0.03] p-3 sm:grid-cols-[1fr_1fr_auto]">
              <VipInput
                label="Consecutive Days"
                value={milestone.days}
                onChange={(value) => updateSalaryMilestone(index, 'days', value, salaryMilestones, setSalaryMilestones)}
              />
              <VipInput
                label="Salary Amount"
                value={milestone.amount}
                onChange={(value) => updateSalaryMilestone(index, 'amount', value, salaryMilestones, setSalaryMilestones)}
                prefix="$"
              />
              <button
                type="button"
                onClick={() => setSalaryMilestones(normalizeSalaryMilestones(salaryMilestones.filter((_, itemIndex) => itemIndex !== index)))}
                disabled={salaryMilestones.length <= 1}
                className="rounded-lg bg-[#ff4c56]/10 px-3 py-2 text-[10px] font-semibold text-[#ff4c56] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setSalaryMilestones(SALARY_MILESTONES)}
          className="mt-3 rounded-lg bg-white/[0.04] px-3 py-2 text-[10px] font-semibold text-[var(--text-muted)] hover:text-white"
        >
          Reset default salary chart
        </button>
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-4 flex items-center gap-2"><Award size={16} className="text-[var(--accent-primary)]" /> Platform Certificate</h3>
        <div className="space-y-4">
          <div>
            <label className="text-xs text-[var(--text-muted)] block mb-1.5">Certificate Name</label>
            <input value={certName} onChange={e => setCertName(e.target.value)} placeholder="e.g. Certificate of Registration" className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" />
          </div>
          <div>
            <label className="text-xs text-[var(--text-muted)] block mb-1.5">Certificate Image</label>
            {certImage ? (
              <div className="relative group">
                <img src={certImage} alt="Certificate" className="w-full max-h-64 object-contain rounded-lg border border-white/[0.06] bg-[#262124]" />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-3">
                  <button onClick={triggerFileInput} className="px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-black text-xs font-medium flex items-center gap-1.5">
                    <Upload size={14} /> Change
                  </button>
                  <button onClick={() => setCertImage('')} className="px-3 py-1.5 rounded-lg bg-[#ff4c56]/20 text-[#ff4c56] text-xs font-medium flex items-center gap-1.5 hover:bg-[#ff4c56]/30">
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={triggerFileInput} className="w-full h-40 rounded-lg border-2 border-dashed border-white/[0.1] hover:border-[var(--accent-primary)]/40 transition-colors flex flex-col items-center justify-center gap-2 text-[var(--text-muted)] hover:text-[var(--accent-primary)]">
                <ImageIcon size={28} />
                <span className="text-xs">Click to upload certificate image</span>
              </button>
            )}
            <input id="cert-image-upload" type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </div>
        </div>
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><FileText size={16} className="text-[var(--accent-primary)]" /> Terms of Service</h3>
        <textarea value={termsText} onChange={e => setTermsText(e.target.value)} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5 h-40 resize-y" placeholder="Enter terms of service text..." />
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Shield size={16} className="text-[var(--accent-primary)]" /> Privacy Policy</h3>
        <textarea value={privacyText} onChange={e => setPrivacyText(e.target.value)} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5 h-40 resize-y" placeholder="Enter privacy policy text..." />
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><HelpCircle size={16} className="text-[var(--accent-primary)]" /> How It Works</h3>
        <textarea value={howItWorksText} onChange={e => setHowItWorksText(e.target.value)} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5 h-40 resize-y" placeholder="Enter how it works text..." />
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><BookOpen size={16} className="text-[var(--accent-primary)]" /> Tutorial</h3>
        <textarea value={tutorialText} onChange={e => setTutorialText(e.target.value)} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5 h-40 resize-y" placeholder="Enter tutorial text..." />
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Bell size={16} className="text-[var(--accent-primary)]" /> Latest News</h3>
        <p className="text-[10px] text-[var(--text-muted)] mb-2">This text will appear on the user dashboard as a news alert.</p>
        <textarea value={latestNews} onChange={e => setLatestNews(e.target.value)} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5 h-24 resize-y" placeholder="Enter latest news or announcements..." />
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-sm mb-1 flex items-center gap-2">
              <DollarSign size={16} className="text-[var(--accent-primary)]" /> Welcome Bonus
            </h3>
            <p className="text-[10px] leading-relaxed text-[var(--text-muted)]">
              When active, newly verified users receive this amount in their balance and a dedicated bonus notification. When inactive, no welcome bonus notification is sent.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleWelcomeBonus}
            disabled={welcomeBonusSaving}
            className={`rounded-full px-4 py-2 text-[10px] font-black uppercase tracking-[0.14em] transition-colors ${
              welcomeBonusEnabled
                ? 'bg-[#00f5be]/15 text-[#00f5be] border border-[#00f5be]/25'
                : 'bg-white/[0.04] text-[var(--text-muted)] border border-white/[0.08]'
            }`}
          >
            {welcomeBonusSaving ? 'Saving...' : welcomeBonusEnabled ? 'Active' : 'Inactive'}
          </button>
        </div>
        <div className="mt-4 max-w-xs">
          <SettingNumber
            label="Welcome Bonus Amount (USD)"
            value={welcomeBonusAmount}
            onChange={setWelcomeBonusAmount}
            icon={<DollarSign size={14} />}
            min={0}
          />
        </div>
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><VideoIcon size={16} className="text-[var(--accent-primary)]" /> Dashboard Promo Video</h3>
        <p className="text-[10px] text-[var(--text-muted)] mb-3">This video plays in the dashboard partner panel. Use a public MP4 URL or upload a short optimized file.</p>
        <div className="mb-3">
          <SettingInput
            label="Dashboard Video URL"
            value={dashboardVideo}
            onChange={setDashboardVideo}
            icon={<VideoIcon size={14} />}
          />
        </div>
        {dashboardVideo ? (
          <div className="space-y-3">
            <video src={dashboardVideo} className="w-full max-h-48 rounded-lg border border-white/[0.06] bg-[#262124]" controls muted loop />
            <div className="flex gap-2">
              <button onClick={() => document.getElementById('dashboard-video-upload')?.click()} className="px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-black text-xs font-medium flex items-center gap-1.5">
                <Upload size={14} /> Change Video
              </button>
              <button onClick={() => setDashboardVideo(DEFAULT_DASHBOARD_VIDEO)} className="px-3 py-1.5 rounded-lg bg-white/5 text-xs hover:bg-white/10">
                Reset to Default
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => document.getElementById('dashboard-video-upload')?.click()} className="w-full h-32 rounded-lg border-2 border-dashed border-white/[0.1] hover:border-[var(--accent-primary)]/40 transition-colors flex flex-col items-center justify-center gap-2 text-[var(--text-muted)] hover:text-[var(--accent-primary)]">
            <VideoIcon size={28} />
            <span className="text-xs">Click to upload dashboard promo video</span>
          </button>
        )}
        <input id="dashboard-video-upload" type="file" accept="video/*" onChange={handleVideoUpload} className="hidden" />
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-1 flex items-center gap-2"><Crown size={16} className="text-[var(--accent-primary)]" /> Partner Program</h3>
        <p className="text-[10px] text-[var(--text-muted)] mb-3">Edit partner eligibility, task capacity, daily resets, and normal task balance usage. Net result is controlled by Campaign Profit Policy above.</p>
        <div className="space-y-3">{editableVips.map((vip: any, i: number) => (
          <div key={vip.level} className="p-3 rounded-lg bg-white/[0.03] space-y-2">
            <div className="flex items-center gap-2"><Crown size={14} style={{ color: vip.color }} /><span className="text-sm font-medium">{vip.name} (Level {vip.level})</span></div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-[11px]">
              <VipInput label="Min Balance" value={vip.minTrade} onChange={value => updateVipField(i, 'minTrade', value, editableVips, setEditableVips)} prefix="$" />
              <VipInput label="Max Balance" value={vip.maxTrade} onChange={value => updateVipField(i, 'maxTrade', value, editableVips, setEditableVips)} prefix="$" />
              <VipInput label="Campaigns / Sequence" value={vip.maxDailyOrders} onChange={value => updateVipField(i, 'maxDailyOrders', value, editableVips, setEditableVips)} />
              <VipInput label="Daily Resets" value={vip.dailyResets ?? 3} onChange={value => updateVipField(i, 'dailyResets', value, editableVips, setEditableVips)} />
              <VipInput label="Min Balance Usage" value={vip.balanceUsageMin ?? 60} onChange={value => updateVipField(i, 'balanceUsageMin', value, editableVips, setEditableVips)} suffix="%" />
              <VipInput label="Max Balance Usage" value={vip.balanceUsageMax ?? 95} onChange={value => updateVipField(i, 'balanceUsageMax', value, editableVips, setEditableVips)} suffix="%" />
            </div>
          </div>
        ))}</div>
      </div>
    </div>
  );
}

function SettingInput({ label, value, onChange, icon }: { label: string; value: string; onChange: (value: string) => void; icon: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-[var(--text-muted)] block mb-1.5">{label}</span>
      <span className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2.5">
        <span className="text-[var(--accent-primary)]">{icon}</span>
        <input value={value} onChange={event => onChange(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </span>
    </label>
  );
}

function SettingNumber({ label, value, onChange, icon, min, max }: { label: string; value: number; onChange: (value: number) => void; icon: React.ReactNode; min?: number; max?: number }) {
  return (
    <label className="block">
      <span className="text-xs text-[var(--text-muted)] block mb-1.5">{label}</span>
      <span className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2.5">
        <span className="text-[var(--accent-primary)]">{icon}</span>
        <input type="number" min={min} max={max} value={value} onChange={event => onChange(Number(event.target.value))} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </span>
    </label>
  );
}

function SupportChannelToggle({ enabled, onChange }: { enabled: boolean; onChange: (enabled: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!enabled)}
      className={`rounded-full border px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] transition-colors ${
        enabled
          ? 'border-[#00f5be]/25 bg-[#00f5be]/15 text-[#00f5be]'
          : 'border-white/[0.08] bg-white/[0.04] text-[var(--text-muted)]'
      }`}
    >
      {enabled ? 'Active' : 'Inactive'}
    </button>
  );
}

function VipInput({ label, value, onChange, prefix, suffix, step = '1' }: { label: string; value: number; onChange: (value: number) => void; prefix?: string; suffix?: string; step?: string }) {
  return (
    <label className="rounded-lg border border-white/[0.06] bg-[#262124] px-2.5 py-2">
      <span className="block text-[9px] uppercase text-[var(--text-muted)]">{label}</span>
      <span className="flex items-center gap-1">
        {prefix && <span className="text-[var(--text-muted)]">{prefix}</span>}
        <input type="number" step={step} value={value} onChange={event => onChange(Number(event.target.value))} className="min-w-0 flex-1 bg-transparent font-semibold outline-none" />
        {suffix && <span className="text-[var(--text-muted)]">{suffix}</span>}
      </span>
    </label>
  );
}

function updateVipField(index: number, field: string, value: number, current: any[], setCurrent: (value: any[]) => void) {
  setCurrent(current.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item));
}

function updateSalaryMilestone(
  index: number,
  field: 'days' | 'amount',
  value: number,
  current: any[],
  setCurrent: (value: any[]) => void,
) {
  setCurrent(normalizeSalaryMilestones(
    current.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
  ));
}

function toEditableVipLevels(value: unknown) {
  return normalizeProductVipRules(value).map(rule => ({
    level: rule.level,
    name: rule.name,
    minTrade: rule.balanceMin,
    maxTrade: rule.balanceMax ?? 1000000000,
    minProfit: rule.grossProfitRate * 100,
    maxProfit: rule.grossProfitRate * 100,
    platformFee: rule.platformChargeRate * 100,
    managementFee: rule.logisticsChargeRate * 100,
    maxDailyOrders: rule.sequenceSize,
    dailyResets: rule.dailyResets,
    balanceUsageMin: Math.round(rule.balanceUsageMin * 100),
    balanceUsageMax: Math.round(rule.balanceUsageMax * 100),
    upgradeCost: 0,
    benefits: [
      `${rule.sequenceSize} visibility campaigns per sequence`,
      `${rule.dailyResets} assisted resets per day`,
    ],
    color: rule.color,
  }));
}

function buildVipSettingsPayload(levels: any[]) {
  return normalizeProductVipRules(levels.map((level) => ({
    level: Number(level.level) || 0,
    name: String(level.name || getPromoterLevelLabel(Number(level.level) || 0)).trim(),
    balanceMin: Number(level.minTrade) || 0,
    balanceMax: Number(level.maxTrade) >= 999999999 ? null : Number(level.maxTrade),
    sequenceSize: Math.max(1, Math.floor(Number(level.maxDailyOrders) || 1)),
    dailyResets: Math.max(1, Math.floor(Number(level.dailyResets) || 3)),
    grossProfitRate: Number(level.minProfit) > 1 ? Number(level.minProfit) / 100 : Number(level.minProfit),
    platformChargeRate: 0,
    logisticsChargeRate: 0,
    balanceUsageMin: normalizePercentInput(level.balanceUsageMin, 60),
    balanceUsageMax: normalizePercentInput(level.balanceUsageMax, 95),
    color: level.color,
  })));
}

function normalizePercentInput(value: unknown, fallbackPercent: number) {
  const parsed = Number(value);
  const safePercent = Number.isFinite(parsed) ? Math.min(100, Math.max(0, parsed)) : fallbackPercent;
  return safePercent / 100;
}

function getPromoterLevelLabel(level: number) {
  const rule = normalizeProductVipRules(undefined).find(item => item.level === level);
  return rule?.name || `Partner Level ${level}`;
}

function ProfitModeButton({ mode, active, onChange }: { mode: ProfitMode; active: ProfitMode; onChange: (mode: ProfitMode) => void }) {
  const selected = mode === active;
  return (
    <button
      type="button"
      onClick={() => onChange(mode)}
      className={`rounded-md px-3 py-2 text-[10px] font-semibold transition-colors ${
        selected
          ? 'bg-[var(--accent-primary)] text-black'
          : 'text-[var(--text-muted)] hover:text-white'
      }`}
    >
      {mode === 'fixed' ? 'Fixed USD' : 'Percentage'}
    </button>
  );
}

function updateProfitPolicy(
  policy: ProfitPolicy,
  level: number,
  field: 'mode' | 'percentage' | 'fixedAmount' | 'platformCharge' | 'logisticsCharge',
  value: number | ProfitMode,
): ProfitPolicy {
  const fallback = DEFAULT_PROFIT_POLICY.vipLevels.find(item => item.level === level);
  const safeValue = field === 'mode'
    ? (value === 'fixed' ? 'fixed' : 'percentage')
    : (Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : Number(fallback?.[field] || 0));
  return normalizeProfitPolicy({
    ...policy,
    vipLevels: policy.vipLevels.map(item => item.level === level ? { ...item, [field]: safeValue } : item),
  });
}

export function AdminContactsPage() {
  const [contacts, setContacts] = useState(getSupportContacts() as any);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [source, setSource] = useState('local' as any);

  useEffect(() => {
    if (typeof api?.getSupportContacts === 'function') {
      api.getSupportContacts()
        .then((remoteContacts: any) => {
          const nextContacts = normalizeSupportContacts({ ...DEFAULT_SUPPORT_CONTACTS, ...remoteContacts });
          setContacts(nextContacts);
          saveSupportContacts(nextContacts);
          setSource('backend');
          setError('');
        })
        .catch((err: any) => {
          setSource('local');
          setError(err?.message || 'Contact settings could not be loaded. Please try again.');
        });
    }
  }, []);

  const handleSave = async () => {
    setLoading(true);
    setError('');
    try {
      if (typeof api?.updateSupportContacts === 'function') {
        const savedContacts = await api.updateSupportContacts(contacts);
        const nextContacts = normalizeSupportContacts({ ...DEFAULT_SUPPORT_CONTACTS, ...savedContacts });
        setContacts(nextContacts);
        saveSupportContacts(nextContacts);
        setSource('backend');
        setSaved(true);
        setTimeout(() => setSaved(false), 1800);
      } else {
        saveSupportContacts(contacts);
        setSource('local');
        setSaved(true);
        setTimeout(() => setSaved(false), 1800);
      }
    } catch (err: any) {
      saveSupportContacts(contacts);
      setSource('local');
      setError(err?.message || 'Changes are saved on this device only. Please try saving again when connected.');
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className={`rounded-xl border p-3 text-xs ${source === 'backend' ? 'border-[#00f5be]/20 bg-[#00f5be]/10 text-[#00f5be]' : 'border-[#ffd700]/20 bg-[#ffd700]/10 text-[#ffd700]'}`}>
        Contacts source: {source === 'backend' ? 'backend database' : 'local fallback'}{error ? ` - ${error}` : ''}
      </div>
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-semibold text-sm flex items-center gap-2"><Mail size={16} className="text-[var(--accent-primary)]" /> Email Support</h3>
          <SupportChannelToggle enabled={contacts.emailEnabled === true} onChange={enabled => setContacts({ ...contacts, emailEnabled: enabled })} />
        </div>
        <div className="space-y-3"><label className="text-xs text-[var(--text-muted)] block">Email</label><input value={contacts.email} onChange={e => setContacts({ ...contacts, email: e.target.value })} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" /><label className="text-xs text-[var(--text-muted)] block">Response Time</label><input value={contacts.emailResponse} onChange={e => setContacts({ ...contacts, emailResponse: e.target.value })} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" /></div>
      </div>
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-semibold text-sm flex items-center gap-2"><MessageCircle size={16} className="text-[#00f5be]" /> Live Chat / Crisp</h3>
          <SupportChannelToggle enabled={contacts.liveChatEnabled === true} onChange={enabled => setContacts({ ...contacts, liveChatEnabled: enabled })} />
        </div>
        <div className="space-y-3">
          <button type="button" onClick={openCrispAdminInbox} className="w-full rounded-lg border border-[#00f5be]/20 bg-[#00f5be]/10 px-4 py-2.5 text-left text-xs text-[#00f5be] hover:bg-[#00f5be]/15 transition-colors flex items-center justify-between">
            <span>Open Crisp admin inbox</span>
            <ExternalLink size={14} />
          </button>
          <label className="text-xs text-[var(--text-muted)] block">Status</label><input value={contacts.liveChat} onChange={e => setContacts({ ...contacts, liveChat: e.target.value })} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" /><label className="text-xs text-[var(--text-muted)] block">Response Time</label><input value={contacts.liveChatResponse} onChange={e => setContacts({ ...contacts, liveChatResponse: e.target.value })} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" />
        </div>
      </div>
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-semibold text-sm flex items-center gap-2"><Smartphone size={16} className="text-[#00f5be]" /> WhatsApp Support</h3>
          <SupportChannelToggle enabled={contacts.whatsappEnabled === true} onChange={enabled => setContacts({ ...contacts, whatsappEnabled: enabled })} />
        </div>
        <div className="space-y-3">
          <label className="text-xs text-[var(--text-muted)] block">Button Label</label>
          <input value={contacts.whatsappLabel} onChange={e => setContacts({ ...contacts, whatsappLabel: e.target.value })} placeholder="WhatsApp Support" className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" />
          <label className="text-xs text-[var(--text-muted)] block">Redirect Link</label>
          <input value={contacts.whatsappUrl} onChange={e => setContacts({ ...contacts, whatsappUrl: e.target.value })} placeholder="https://wa.me/15551234567" className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" />
          <p className="text-[10px] text-[var(--text-muted)]">Use a full WhatsApp link, for example https://wa.me/15551234567.</p>
        </div>
      </div>
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-semibold text-sm flex items-center gap-2"><Send size={16} className="text-[#0066ff]" /> Telegram Support</h3>
          <SupportChannelToggle enabled={contacts.telegramEnabled === true} onChange={enabled => setContacts({ ...contacts, telegramEnabled: enabled })} />
        </div>
        <div className="space-y-3">
          <label className="text-xs text-[var(--text-muted)] block">Button Label</label>
          <input value={contacts.telegramLabel} onChange={e => setContacts({ ...contacts, telegramLabel: e.target.value })} placeholder="Telegram Support" className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" />
          <label className="text-xs text-[var(--text-muted)] block">Redirect Link</label>
          <input value={contacts.telegramUrl} onChange={e => setContacts({ ...contacts, telegramUrl: e.target.value })} placeholder="https://t.me/marketflow_support" className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" />
          <p className="text-[10px] text-[var(--text-muted)]">Use a public Telegram link, for example https://t.me/marketflow_support.</p>
        </div>
      </div>
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-sm flex items-center gap-2"><HelpCircle size={16} className="text-[#9130ff]" /> FAQ / Help</h3>
            <p className="mt-1 text-[10px] text-[var(--text-muted)]">Show or hide the FAQ tab in the user support center.</p>
          </div>
          <SupportChannelToggle enabled={contacts.faqEnabled === true} onChange={enabled => setContacts({ ...contacts, faqEnabled: enabled })} />
        </div>
      </div>
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Phone size={16} className="text-[#0066ff]" /> Phone Support</h3>
        <div className="space-y-3"><label className="text-xs text-[var(--text-muted)] block">Phone</label><input value={contacts.phone} onChange={e => setContacts({ ...contacts, phone: e.target.value })} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" /><label className="text-xs text-[var(--text-muted)] block">Hours</label><input value={contacts.phoneHours} onChange={e => setContacts({ ...contacts, phoneHours: e.target.value })} className="w-full text-sm bg-[#262124] border border-white/[0.06] rounded-lg px-4 py-2.5" /></div>
      </div>
      {saved && <div className="text-xs text-[#00f5be] bg-[#00f5be]/10 border border-[#00f5be]/20 rounded-lg p-3">Contact settings saved.</div>}
      <button onClick={handleSave} disabled={loading} className="btn-primary w-full text-xs disabled:opacity-60">{loading ? 'Saving...' : 'Save Contact Settings'}</button>
    </div>
  );
}

