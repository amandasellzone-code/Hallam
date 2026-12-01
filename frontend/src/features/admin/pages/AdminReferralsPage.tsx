import { accountLocalStorage, accountSessionStorage } from '@/services/account-context';
import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle, ExternalLink, Gift, Plus, RefreshCw, Save, Search, Trash2, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { getStoredVipLevels } from '@/data/store';
import { calculateProductOrderProfit } from '@/data/product-lot-program';

type ReferralCode = {
  code: string;
  label: string;
  active: boolean;
  createdAt?: string | null;
  fakeMembers?: FakeMember[];
};

type FakeMember = {
  id: string;
  username: string;
  operations: number;
  reviewCompleted?: number;
  reviewTotal?: number;
  negativeAmount?: number;
  priorityPosition?: number;
  balance: number;
  totalProfit?: number;
  todayProfit?: number;
  dailyScore?: number;
  deposits?: number[];
  withdrawals?: number[];
  vipLevel: number;
  kycStatus?: string;
  isActive?: boolean;
  joinedAt: string;
};

type ReferralTeam = {
  code: string;
  label: string;
  active: boolean;
  totalReferrals: number;
  activeReferrals: number;
  kycApprovedReferrals: number;
  latestReferralAt?: string | null;
  team: Array<{
    id: string;
    username: string;
    email: string;
    vipLevel: number;
    balance?: number;
    operations?: number;
    reviewCompleted?: number;
    reviewTotal?: number;
    negativeAmount?: number;
    priorityPosition?: number;
    kycStatus: string;
    totalProfit?: number;
    todayProfit?: number;
    dailyScore?: number;
    deposits?: number[];
    withdrawals?: number[];
    isActive?: boolean;
    isDefaultTeamUser?: boolean;
    isSyntheticTeamMember?: boolean;
    joinedAt: string;
  }>;
};

const FAKE_KYC_OPTIONS = [
  { value: 'not_submitted', label: 'KYC not submitted' },
  { value: 'pending', label: 'KYC pending' },
  { value: 'approved', label: 'KYC verified' },
  { value: 'revoked', label: 'KYC revoked' },
];

type FakeMemberForm = {
  username: string;
  operations: string;
  reviewCompleted: string;
  reviewTotal: string;
  negativeAmount: string;
  priorityPosition: string;
  balance: string;
  totalProfit: string;
  todayProfit: string;
  dailyScore: string;
  deposits: string;
  withdrawals: string;
  vipLevel: string;
  kycStatus: string;
};

type FakeMemberEdit = FakeMemberForm & { isActive: boolean };

type WorkdayPlanner = {
  dayNumber: string;
  startingBalance: string;
  reservedPosition: string;
  reservedAmount: string;
  withdrawalAmount: string;
};

type WorkdayTemplate = {
  id: string;
  label: string;
  dayNumber: number;
  startingBalance: number;
  reservedPosition: number;
  reservedAmount: number;
  withdrawalAmount: number;
  updatedAt?: string;
};

type TeamFilter = 'all' | 'active' | 'inactive' | 'real' | 'demo' | 'drafts';

const STANDARD_DEMO_MEMBERS = [
  { username: 'Maria', balance: 50 },
  { username: 'Grace Kadiatu', balance: 50 },
  { username: 'Lisa', balance: 75 },
  { username: 'Raphael Manuel', balance: 0 },
  { username: 'Amina Brooks', balance: 50 },
];

function getDefaultReviewTotal(vipLevel: number | string) {
  const level = Number(vipLevel) || 0;
  const configured = getStoredVipLevels().find((vip) => vip.level === level);
  return Math.max(1, Number(configured?.maxDailyOrders) || (level === 0 ? 10 : level === 1 ? 15 : level === 2 ? 20 : level === 3 ? 25 : 35));
}

function getPromoterLevelName(vipLevel: number | string) {
  const level = Number(vipLevel) || 0;
  return getStoredVipLevels().find((vip) => vip.level === level)?.name || `Partner Level ${level}`;
}

function parseMoneyList(value: string) {
  return value
    .split(',')
    .map(item => Math.round((Number(item.trim()) || 0) * 100) / 100)
    .filter(amount => amount > 0);
}

function formatMoneyList(value: unknown) {
  return Array.isArray(value)
    ? value.map(amount => Number(amount) || 0).filter(amount => amount > 0).join(', ')
    : '';
}

function roundMoney(value: number) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function getDemoSequenceScore(sequenceNumber: number) {
  if (sequenceNumber <= 1) return 32;
  if (sequenceNumber === 2) return 64;
  return 100;
}

function estimateDemoCampaignAmount(balance: number, vipLevel: number) {
  const safeBalance = Math.max(0, Number(balance) || 0);
  const ratio = vipLevel === 0 ? 0.6 : vipLevel === 1 ? 0.65 : 0.75;
  return roundMoney(Math.max(10, safeBalance * ratio));
}

export function AdminReferralsPage() {
  const [teams, setTeams] = useState<ReferralTeam[]>([]);
  const [codes, setCodes] = useState<ReferralCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [editing, setEditing] = useState<Record<string, ReferralCode>>({});
  const [expandedCodeEditors, setExpandedCodeEditors] = useState<Record<string, boolean>>({});
  const [fakeForms, setFakeForms] = useState<Record<string, FakeMemberForm>>({});
  const [fakeEdits, setFakeEdits] = useState<Record<string, FakeMemberEdit>>({});
  const [bonusForms, setBonusForms] = useState<Record<string, { amount: string; title: string; message: string }>>({});
  const [expandedTeams, setExpandedTeams] = useState<Record<string, boolean>>({});
  const [workdayForms, setWorkdayForms] = useState<Record<string, WorkdayPlanner>>({});
  const [workdayTemplates, setWorkdayTemplates] = useState<WorkdayTemplate[]>([]);
  const [selectedDemoMembers, setSelectedDemoMembers] = useState<Record<string, Record<string, boolean>>>({});
  const [newTemplateLabel, setNewTemplateLabel] = useState('Default Day 1');
  const [teamFilter, setTeamFilter] = useState<TeamFilter>('all');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [nextTeams, nextCodes, nextTemplates] = await Promise.all([
        api.getReferralStats(),
        api.getReferralCodes(),
        api.getReferralWorkdayTemplates(),
      ]);
      setTeams(Array.isArray(nextTeams) ? nextTeams : []);
      setCodes(Array.isArray(nextCodes) ? nextCodes : []);
      setWorkdayTemplates(Array.isArray(nextTemplates) ? nextTemplates : []);
      setEditing({});
      setFakeEdits({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load referral data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const canAutoRefresh = () => (
      !saving
      && Object.keys(editing).length === 0
      && Object.keys(fakeEdits).length === 0
      && document.visibilityState === 'visible'
    );
    const refresh = () => {
      if (canAutoRefresh()) void loadData();
    };
    const interval = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
    };
  }, [saving, editing, fakeEdits]);

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((row) => {
      const matchesSearch = !q || (
        [row.code, row.label].some(value => value?.toLowerCase().includes(q)) ||
        row.team.some(member => [member.username, member.email].some(value => value?.toLowerCase().includes(q)))
      );
      if (!matchesSearch) return false;
      if (teamFilter === 'active') return row.active;
      if (teamFilter === 'inactive') return !row.active;
      if (teamFilter === 'real') return row.team.some(member => !member.isSyntheticTeamMember);
      if (teamFilter === 'demo') return row.team.some(member => member.isSyntheticTeamMember);
      if (teamFilter === 'drafts') return row.team.some(member => Boolean(fakeEdits[member.id]));
      return true;
    });
  }, [fakeEdits, search, teamFilter, teams]);

  const totals = {
    codes: codes.length,
    teams: teams.filter(row => row.totalReferrals > 0).length,
    users: teams.reduce((sum, row) => sum + row.totalReferrals, 0),
    kycApproved: teams.reduce((sum, row) => sum + row.kycApprovedReferrals, 0),
  };

  const filteredDraftTeamsCount = filteredTeams.filter(row => row.team.some(member => Boolean(fakeEdits[member.id]))).length;
  const filteredDemoMembersCount = filteredTeams.reduce((sum, row) => sum + row.team.filter(member => member.isSyntheticTeamMember).length, 0);

  const setFilteredTeamsOpen = (open: boolean) => {
    setExpandedTeams(current => {
      const next = { ...current };
      filteredTeams.forEach(row => {
        next[row.code] = open;
      });
      return next;
    });
  };

  const openDraftTeams = () => {
    setExpandedTeams(current => {
      const next = { ...current };
      teams.forEach(row => {
        if (row.team.some(member => Boolean(fakeEdits[member.id]))) {
          next[row.code] = true;
        }
      });
      return next;
    });
  };

  const handleCreateCode = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.createReferralCode({
        code: newCode || undefined,
        label: newLabel || undefined,
        active: true,
      });
      setNewCode('');
      setNewLabel('');
      setSuccess('Referral code created.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create referral code');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCode = async (originalCode: string) => {
    const draft = editing[originalCode];
    if (!draft) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.updateReferralCode(originalCode, draft);
      setSuccess('Referral code updated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update referral code');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCode = async (code: ReferralCode) => {
    const typed = window.prompt(`Type DELETE to remove referral code "${code.code}". Codes with real members cannot be deleted; deactivate them instead.`);
    if (typed !== 'DELETE') return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.deleteReferralCode(code.code);
      setSuccess('Referral code deleted.');
      setExpandedCodeEditors(current => {
        const next = { ...current };
        delete next[code.code];
        return next;
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete referral code');
    } finally {
      setSaving(false);
    }
  };

  const setDraft = (code: ReferralCode, patch: Partial<ReferralCode>) => {
    setEditing(current => ({
      ...current,
      [code.code]: { ...(current[code.code] || code), ...patch },
    }));
  };

  const defaultFakeForm = (): FakeMemberForm => ({
    username: '',
    operations: '',
    reviewCompleted: '',
    reviewTotal: String(getDefaultReviewTotal(0)),
    negativeAmount: '',
    priorityPosition: '',
    balance: '',
    totalProfit: '',
    todayProfit: '',
    dailyScore: '',
    deposits: '',
    withdrawals: '',
    vipLevel: '0',
    kycStatus: 'approved',
  });

  const getFakeForm = (code: string) => fakeForms[code] || defaultFakeForm();

  const setFakeForm = (code: string, patch: Partial<FakeMemberForm>) => {
    const current = getFakeForm(code);
    const next = { ...current, ...patch };
    if (patch.vipLevel !== undefined) {
      next.reviewTotal = String(getDefaultReviewTotal(patch.vipLevel));
    }
    setFakeForms(current => ({
      ...current,
      [code]: next,
    }));
  };

  const createFakeMember = async (code: string) => {
    const form = getFakeForm(code);
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.createFakeReferralMember(code, {
        username: form.username,
        operations: Number(form.operations) || 0,
        reviewCompleted: Number(form.reviewCompleted) || 0,
        reviewTotal: getDefaultReviewTotal(form.vipLevel),
        negativeAmount: Number(form.negativeAmount) || 0,
        priorityPosition: Number(form.priorityPosition) || 0,
        balance: Number(form.balance) || 0,
        totalProfit: Number(form.totalProfit) || 0,
        todayProfit: Number(form.todayProfit) || 0,
        dailyScore: Number(form.dailyScore) || 0,
        deposits: parseMoneyList(form.deposits),
        withdrawals: parseMoneyList(form.withdrawals),
        vipLevel: Number(form.vipLevel) || 0,
        kycStatus: form.kycStatus || 'approved',
      });
      setFakeForms(current => ({ ...current, [code]: defaultFakeForm() }));
      setSuccess('Demo team member added.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add demo team member');
    } finally {
      setSaving(false);
    }
  };

  const addStandardDemoSet = async (code: string) => {
    const row = teams.find(team => team.code === code);
    const existingNames = new Set(
      (row?.team || [])
        .filter(member => member.isSyntheticTeamMember)
        .map(member => String(member.username || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const missingMembers = STANDARD_DEMO_MEMBERS.filter(member => !existingNames.has(member.username.toLowerCase()));
    if (missingMembers.length === 0) {
      setSuccess('Standard demo set is already present for this team.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      for (const member of missingMembers) {
        await api.createFakeReferralMember(code, {
          username: member.username,
          operations: 0,
          reviewCompleted: 0,
          reviewTotal: getDefaultReviewTotal(0),
          negativeAmount: 0,
          priorityPosition: 0,
          balance: member.balance,
          totalProfit: 0,
          todayProfit: 0,
          dailyScore: 0,
          deposits: [],
          withdrawals: [],
          vipLevel: 0,
          kycStatus: 'approved',
        });
      }
      setSuccess(`${missingMembers.length} standard demo member${missingMembers.length > 1 ? 's' : ''} added.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add standard demo set');
    } finally {
      setSaving(false);
    }
  };

  const buildFakeMemberPayload = (draft: FakeMemberEdit) => ({
    username: draft.username,
    operations: Number(draft.operations) || 0,
    reviewCompleted: Number(draft.reviewCompleted) || 0,
    reviewTotal: getDefaultReviewTotal(draft.vipLevel),
    negativeAmount: Number(draft.negativeAmount) || 0,
    priorityPosition: Number(draft.priorityPosition) || 0,
    balance: Number(draft.balance) || 0,
    totalProfit: Number(draft.totalProfit) || 0,
    todayProfit: Number(draft.todayProfit) || 0,
    dailyScore: Number(draft.dailyScore) || 0,
    deposits: parseMoneyList(draft.deposits),
    withdrawals: parseMoneyList(draft.withdrawals),
    vipLevel: Number(draft.vipLevel) || 0,
    kycStatus: draft.kycStatus || 'approved',
    isActive: draft.isActive,
  });

  const updateFakeMember = async (code: string, memberId: string, reload = true) => {
    const draft = fakeEdits[memberId];
    if (!draft) return false;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.updateFakeReferralMember(code, memberId, buildFakeMemberPayload(draft));
      setSuccess('Demo team member updated.');
      if (reload) await loadData();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update demo team member');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveChangedDemoMembers = async (row: ReferralTeam) => {
    const changedMembers = getDemoMembers(row).filter(member => Boolean(fakeEdits[member.id]));
    if (!changedMembers.length) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      for (const member of changedMembers) {
        const draft = fakeEdits[member.id];
        if (!draft) continue;
        await api.updateFakeReferralMember(row.code, member.id, buildFakeMemberPayload(draft));
      }
      setSuccess(`${changedMembers.length} demo member${changedMembers.length === 1 ? '' : 's'} saved.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save demo members');
    } finally {
      setSaving(false);
    }
  };

  const saveSelectedDemoMembers = async (row: ReferralTeam) => {
    const selectedChangedMembers = getSelectedDemoMembers(row).filter(member => Boolean(fakeEdits[member.id]));
    if (!selectedChangedMembers.length) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      for (const member of selectedChangedMembers) {
        const draft = fakeEdits[member.id];
        if (!draft) continue;
        await api.updateFakeReferralMember(row.code, member.id, buildFakeMemberPayload(draft));
      }
      setSuccess(`${selectedChangedMembers.length} selected demo member${selectedChangedMembers.length === 1 ? '' : 's'} saved.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save selected demo members');
    } finally {
      setSaving(false);
    }
  };

  const resetFakeMemberReviews = async (code: string, memberId: string) => {
    if (!confirm('Reset this demo member campaign sequence? Balance and earned profit stay unchanged.')) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.updateFakeReferralMember(code, memberId, {
        reviewCompleted: 0,
        negativeAmount: 0,
        priorityPosition: 0,
      });
      setSuccess('Demo member sequence reset.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset demo member sequence');
    } finally {
      setSaving(false);
    }
  };

  const deleteFakeMember = async (code: string, memberId: string, username = 'this demo member') => {
    const typed = window.prompt(`Type DELETE to remove "${username}" from team ${code}.`);
    if (typed !== 'DELETE') return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.deleteFakeReferralMember(code, memberId);
      setSuccess('Demo team member deleted.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete demo team member');
    } finally {
      setSaving(false);
    }
  };

  const getFakeEdit = (member: ReferralTeam['team'][number]) => fakeEdits[member.id] || {
    username: member.username,
    operations: String(member.operations || 0),
    reviewCompleted: String(member.reviewCompleted ?? 0),
    reviewTotal: String(getDefaultReviewTotal(member.vipLevel || 0)),
    negativeAmount: String(member.negativeAmount || 0),
    priorityPosition: String(member.priorityPosition || ''),
    balance: String(member.balance || 0),
    totalProfit: String(member.totalProfit || 0),
    todayProfit: String(member.todayProfit || 0),
    dailyScore: String(member.dailyScore || 0),
    deposits: formatMoneyList((member as any).deposits),
    withdrawals: formatMoneyList((member as any).withdrawals),
    vipLevel: String(member.vipLevel || 0),
    kycStatus: member.kycStatus || 'approved',
    isActive: member.isActive !== false,
  };

  const setFakeEdit = (member: ReferralTeam['team'][number], patch: Partial<FakeMemberEdit>) => {
    const current = getFakeEdit(member);
    const next = { ...current, ...patch };
    if (patch.vipLevel !== undefined) {
      next.reviewTotal = String(getDefaultReviewTotal(patch.vipLevel));
    }
    setFakeEdits(current => ({
      ...current,
      [member.id]: next,
    }));
  };

  const defaultWorkdayForm = (): WorkdayPlanner => ({
    dayNumber: '1',
    startingBalance: '50',
    reservedPosition: '',
    reservedAmount: '',
    withdrawalAmount: '',
  });

  const getWorkdayForm = (code: string) => workdayForms[code] || defaultWorkdayForm();

  const setWorkdayForm = (code: string, patch: Partial<WorkdayPlanner>) => {
    setWorkdayForms(current => ({
      ...current,
      [code]: { ...getWorkdayForm(code), ...patch },
    }));
  };

  const getDemoMembers = (row: ReferralTeam) => row.team.filter(member => member.isSyntheticTeamMember && member.isActive !== false);

  const getSelectedDemoMembers = (row: ReferralTeam) => {
    const demoMembers = getDemoMembers(row);
    const selection = selectedDemoMembers[row.code] || {};
    const hasSelection = demoMembers.some(member => selection[member.id] === true);
    return hasSelection ? demoMembers.filter(member => selection[member.id] === true) : demoMembers;
  };

  const setDemoMemberSelected = (code: string, memberId: string, checked: boolean) => {
    setSelectedDemoMembers(current => ({
      ...current,
      [code]: {
        ...(current[code] || {}),
        [memberId]: checked,
      },
    }));
  };

  const setAllDemoMembersSelected = (row: ReferralTeam, checked: boolean) => {
    const nextSelection = getDemoMembers(row).reduce<Record<string, boolean>>((next, member) => {
      next[member.id] = checked;
      return next;
    }, {});
    setSelectedDemoMembers(current => ({
      ...current,
      [row.code]: nextSelection,
    }));
  };

  const clearDemoDrafts = (row: ReferralTeam) => {
    const targetIds = new Set(getSelectedDemoMembers(row).map(member => member.id));
    setFakeEdits(current => {
      const next = { ...current };
      for (const memberId of targetIds) {
        delete next[memberId];
      }
      return next;
    });
    setSuccess(`${targetIds.size} demo draft${targetIds.size === 1 ? '' : 's'} cleared.`);
  };

  const applyWorkdayStart = (row: ReferralTeam) => {
    const plan = getWorkdayForm(row.code);
    const startingBalance = roundMoney(Math.max(0, Number(plan.startingBalance) || 0));
    const nextEdits: Record<string, FakeMemberEdit> = {};
    for (const member of getSelectedDemoMembers(row)) {
      const current = getFakeEdit(member);
      const vipLevel = Number(current.vipLevel) || 0;
      const reviewTotal = getDefaultReviewTotal(vipLevel);
      nextEdits[member.id] = {
        ...current,
        balance: String(startingBalance),
        reviewCompleted: '0',
        reviewTotal: String(reviewTotal),
        negativeAmount: '0',
        priorityPosition: '0',
        todayProfit: '0',
        dailyScore: '0',
      };
    }
    setFakeEdits(current => ({ ...current, ...nextEdits }));
    setSuccess(`Day ${plan.dayNumber || 1} start applied to ${Object.keys(nextEdits).length} demo member${Object.keys(nextEdits).length === 1 ? '' : 's'}. Save the changed demos to persist.`);
  };

  const applyWorkdayReservedSetup = (row: ReferralTeam) => {
    const plan = getWorkdayForm(row.code);
    const reservedPosition = Math.max(0, Math.floor(Number(plan.reservedPosition) || 0));
    const reservedAmount = roundMoney(Math.max(0, Number(plan.reservedAmount) || 0));
    if (reservedPosition <= 0 || reservedAmount <= 0) {
      setError('Enter both reserved position and reserved amount first.');
      return;
    }

    const nextEdits: Record<string, FakeMemberEdit> = {};
    for (const member of getSelectedDemoMembers(row)) {
      const current = getFakeEdit(member);
      nextEdits[member.id] = {
        ...current,
        negativeAmount: String(reservedAmount),
        priorityPosition: String(reservedPosition),
      };
    }
    setFakeEdits(current => ({ ...current, ...nextEdits }));
    setSuccess(`Reserved campaign prepared at position ${reservedPosition} for ${Object.keys(nextEdits).length} demo member${Object.keys(nextEdits).length === 1 ? '' : 's'}. Save the changed demos to persist.`);
  };

  const calculateDemoCampaignProfit = (balance: number, vipLevel: number) => {
    const campaignAmount = estimateDemoCampaignAmount(balance, vipLevel);
    return calculateProductOrderProfit(campaignAmount, vipLevel).netProfit;
  };

  const calculateDemoSequenceResult = (current: FakeMemberEdit, sequenceNumber: 1 | 2 | 3) => {
    const vipLevel = Number(current.vipLevel) || 0;
    const reviewTotal = getDefaultReviewTotal(vipLevel);
    const currentCompleted = Math.max(0, Math.min(reviewTotal, Math.floor(Number(current.reviewCompleted) || 0)));
    const reservedAmount = roundMoney(Math.max(0, Number(current.negativeAmount) || 0));
    const reservedPosition = Math.max(0, Math.floor(Number(current.priorityPosition) || 0));
    const shouldStopAtReserved = reservedAmount > 0 && reservedPosition > 0 && currentCompleted < reservedPosition;
    const targetCompleted = shouldStopAtReserved ? Math.max(0, Math.min(reviewTotal, reservedPosition - 1)) : reviewTotal;
    const addedCampaigns = Math.max(0, targetCompleted - currentCompleted);
    const currentBalance = Number(current.balance) || 0;
    const currentTotalProfit = Number(current.totalProfit) || 0;
    const currentTodayProfit = Number(current.todayProfit) || 0;
    const perCampaignProfit = calculateDemoCampaignProfit(currentBalance, vipLevel);
    const addedProfit = roundMoney(perCampaignProfit * addedCampaigns);

    return {
      ...current,
      reviewCompleted: String(targetCompleted),
      reviewTotal: String(reviewTotal),
      operations: String((Number(current.operations) || 0) + addedCampaigns),
      balance: String(roundMoney(currentBalance + addedProfit)),
      totalProfit: String(roundMoney(currentTotalProfit + addedProfit)),
      todayProfit: String(roundMoney(currentTodayProfit + addedProfit)),
      dailyScore: String(shouldStopAtReserved ? Number(current.dailyScore || 0) : getDemoSequenceScore(sequenceNumber)),
      negativeAmount: shouldStopAtReserved ? String(reservedAmount) : '0',
      priorityPosition: shouldStopAtReserved ? String(reservedPosition) : '0',
    };
  };

  const applyWorkdaySequenceStep = (row: ReferralTeam, sequenceNumber: 1 | 2 | 3) => {
    const plan = getWorkdayForm(row.code);
    const plannedReservedPosition = Math.max(0, Math.floor(Number(plan.reservedPosition) || 0));
    const plannedReservedAmount = roundMoney(Math.max(0, Number(plan.reservedAmount) || 0));
    const nextEdits: Record<string, FakeMemberEdit> = {};

    for (const member of getSelectedDemoMembers(row)) {
      const current = getFakeEdit(member);
      const existingReservedAmount = roundMoney(Math.max(0, Number(current.negativeAmount) || 0));
      const existingReservedPosition = Math.max(0, Math.floor(Number(current.priorityPosition) || 0));
      const reservedAmount = existingReservedAmount || plannedReservedAmount;
      const reservedPosition = existingReservedPosition || plannedReservedPosition;
      nextEdits[member.id] = calculateDemoSequenceResult({
        ...current,
        negativeAmount: reservedAmount > 0 ? String(reservedAmount) : current.negativeAmount,
        priorityPosition: reservedPosition > 0 ? String(reservedPosition) : current.priorityPosition,
      }, sequenceNumber);
    }

    setFakeEdits(current => ({ ...current, ...nextEdits }));
    setSuccess(`Sequence ${sequenceNumber} step applied. Reserved members stop at their reserved campaign; others complete the sequence. Save members to persist.`);
  };

  const applyWorkdayFullDay = (row: ReferralTeam) => {
    const nextEdits: Record<string, FakeMemberEdit> = {};
    let blocked = 0;
    for (const member of getSelectedDemoMembers(row)) {
      let draft = getFakeEdit(member);
      for (const sequenceNumber of [1, 2, 3] as const) {
        draft = calculateDemoSequenceResult(draft, sequenceNumber);
        if ((Number(draft.negativeAmount) || 0) > 0) {
          blocked += 1;
          break;
        }
        draft = {
          ...draft,
          reviewCompleted: '0',
          reviewTotal: String(getDefaultReviewTotal(Number(draft.vipLevel) || 0)),
        };
      }
      if ((Number(draft.negativeAmount) || 0) <= 0) {
        draft = {
          ...draft,
          dailyScore: '100',
          reviewCompleted: String(getDefaultReviewTotal(Number(draft.vipLevel) || 0)),
          reviewTotal: String(getDefaultReviewTotal(Number(draft.vipLevel) || 0)),
        };
      }
      nextEdits[member.id] = draft;
    }
    setFakeEdits(current => ({ ...current, ...nextEdits }));
    setSuccess(`Full day applied to ${Object.keys(nextEdits).length} demo member${Object.keys(nextEdits).length === 1 ? '' : 's'}${blocked ? `; ${blocked} stopped at reserved campaign.` : '.'} Save the changed demos to persist.`);
  };

  const applyWorkdayPaidReserved = (row: ReferralTeam) => {
    const nextEdits: Record<string, FakeMemberEdit> = {};
    for (const member of getSelectedDemoMembers(row)) {
      const current = getFakeEdit(member);
      const required = roundMoney(Math.max(0, Number(current.negativeAmount) || 0));
      if (required <= 0) continue;
      const deposits = parseMoneyList(current.deposits);
      nextEdits[member.id] = {
        ...current,
        balance: '0',
        negativeAmount: '0',
        priorityPosition: '0',
        deposits: [...deposits, required].join(', '),
      };
    }
    setFakeEdits(current => ({ ...current, ...nextEdits }));
    if (Object.keys(nextEdits).length > 0) {
      setWorkdayForm(row.code, { reservedPosition: '', reservedAmount: '' });
    }
    setSuccess(`Reserved payments applied to ${Object.keys(nextEdits).length} demo member${Object.keys(nextEdits).length === 1 ? '' : 's'}. Save members to persist.`);
  };

  const applyWorkdayWithdraw = (row: ReferralTeam) => {
    const plan = getWorkdayForm(row.code);
    const withdrawalAmount = roundMoney(Math.max(0, Number(plan.withdrawalAmount) || 0));
    if (withdrawalAmount <= 0) {
      setError('Enter a withdrawal amount first.');
      return;
    }
    const nextEdits: Record<string, FakeMemberEdit> = {};
    for (const member of getSelectedDemoMembers(row)) {
      const current = getFakeEdit(member);
      const balance = Number(current.balance) || 0;
      if (balance < withdrawalAmount) continue;
      const withdrawals = parseMoneyList(current.withdrawals);
      nextEdits[member.id] = {
        ...current,
        balance: String(roundMoney(balance - withdrawalAmount)),
        withdrawals: [...withdrawals, withdrawalAmount].join(', '),
      };
    }
    setFakeEdits(current => ({ ...current, ...nextEdits }));
    setSuccess(`Withdrawal stage applied to ${Object.keys(nextEdits).length} eligible demo member${Object.keys(nextEdits).length === 1 ? '' : 's'}. Save members to persist.`);
  };

  const plannerToTemplate = (label: string, planner: WorkdayPlanner): WorkdayTemplate => {
    const idBase = label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `default-day-${Date.now()}`;
    return {
      id: `${idBase}-${Date.now()}`,
      label: label.trim() || 'Default Day',
      dayNumber: Math.max(1, Math.floor(Number(planner.dayNumber) || 1)),
      startingBalance: roundMoney(Math.max(0, Number(planner.startingBalance) || 0)),
      reservedPosition: Math.max(0, Math.floor(Number(planner.reservedPosition) || 0)),
      reservedAmount: roundMoney(Math.max(0, Number(planner.reservedAmount) || 0)),
      withdrawalAmount: roundMoney(Math.max(0, Number(planner.withdrawalAmount) || 0)),
      updatedAt: new Date().toISOString(),
    };
  };

  const templateToPlanner = (template: WorkdayTemplate): WorkdayPlanner => ({
    dayNumber: String(template.dayNumber || 1),
    startingBalance: String(template.startingBalance || 0),
    reservedPosition: template.reservedPosition ? String(template.reservedPosition) : '',
    reservedAmount: template.reservedAmount ? String(template.reservedAmount) : '',
    withdrawalAmount: template.withdrawalAmount ? String(template.withdrawalAmount) : '',
  });

  const saveCurrentPlannerAsTemplate = async (code: string) => {
    const label = newTemplateLabel.trim();
    if (!label) {
      setError('Template label is required.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const template = plannerToTemplate(label, getWorkdayForm(code));
      const next = [...workdayTemplates.filter(item => item.label.toLowerCase() !== template.label.toLowerCase()), template];
      const saved = await api.saveReferralWorkdayTemplates(next);
      setWorkdayTemplates(Array.isArray(saved) ? saved : next);
      setSuccess(`${template.label} saved as reusable default workday.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save workday template');
    } finally {
      setSaving(false);
    }
  };

  const deleteWorkdayTemplate = async (templateId: string) => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const next = workdayTemplates.filter(template => template.id !== templateId);
      const saved = await api.saveReferralWorkdayTemplates(next);
      setWorkdayTemplates(Array.isArray(saved) ? saved : next);
      setSuccess('Workday template deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete workday template');
    } finally {
      setSaving(false);
    }
  };

  const applyDemoSequence = (member: ReferralTeam['team'][number], sequenceNumber: 1 | 2 | 3) => {
    const current = getFakeEdit(member);
    const vipLevel = Number(current.vipLevel) || 0;
    const reviewTotal = getDefaultReviewTotal(vipLevel);
    const currentBalance = Number(current.balance) || 0;
    const campaignAmount = estimateDemoCampaignAmount(currentBalance, vipLevel);
    const perCampaignProfit = calculateProductOrderProfit(campaignAmount, vipLevel).netProfit;
    const sequenceProfit = roundMoney(perCampaignProfit * reviewTotal);
    const currentOperations = Number(current.operations) || 0;
    const currentTotalProfit = Number(current.totalProfit) || 0;
    const currentTodayProfit = Number(current.todayProfit) || 0;

    setFakeEdit(member, {
      reviewCompleted: String(reviewTotal),
      reviewTotal: String(reviewTotal),
      negativeAmount: '0',
      priorityPosition: '0',
      operations: String(currentOperations + reviewTotal),
      balance: String(roundMoney(currentBalance + sequenceProfit)),
      totalProfit: String(roundMoney(currentTotalProfit + sequenceProfit)),
      todayProfit: String(roundMoney(currentTodayProfit + sequenceProfit)),
      dailyScore: String(getDemoSequenceScore(sequenceNumber)),
    });
  };

  const openFakeMemberCapture = (code: string, member: ReferralTeam['team'][number]) => {
    const teamRow = teams.find(row => row.code === code);
    const captureTeamKey = `${code}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const captureTeam = (teamRow?.team || [])
      .filter(teamMember => teamMember.isActive !== false)
      .map(teamMember => ({
        id: teamMember.id,
        username: teamMember.username,
        vipLevel: Number(teamMember.vipLevel || 0),
        balance: Number(teamMember.balance || 0),
        frozenBalance: Number(teamMember.negativeAmount || 0) > 0 ? Number(teamMember.balance || 0) : 0,
        operations: Number(teamMember.operations || 0),
        reviewCompleted: Number(teamMember.reviewCompleted || 0),
        reviewTotal: getDefaultReviewTotal(teamMember.vipLevel || 0),
        negativeAmount: Number(teamMember.negativeAmount || 0),
        priorityPosition: Number(teamMember.priorityPosition || 0),
        totalProfit: Number(teamMember.totalProfit || 0),
        todayProfit: Number(teamMember.todayProfit || 0),
        dailyScore: Number(teamMember.dailyScore || 0),
        deposits: Array.isArray((teamMember as any).deposits) ? (teamMember as any).deposits : [],
        withdrawals: Array.isArray((teamMember as any).withdrawals) ? (teamMember as any).withdrawals : [],
        kycStatus: teamMember.kycStatus || 'approved',
        kycVerified: teamMember.kycStatus === 'approved',
        isActive: teamMember.isActive !== false,
        joinedAt: teamMember.joinedAt || new Date().toISOString(),
        isSyntheticTeamMember: Boolean(teamMember.isSyntheticTeamMember),
        isDefaultTeamUser: Boolean(teamMember.isDefaultTeamUser),
      }));
    try {
      accountLocalStorage.setItem(`mf_capture_team_${code}`, JSON.stringify(captureTeam));
      accountLocalStorage.setItem(`mf_capture_team_${captureTeamKey}`, JSON.stringify(captureTeam));
      accountSessionStorage.removeItem(`mf_capture_demo_user_${member.id}`);
    } catch {
      // Capture storage is optional; the page can still open with the selected member.
    }
    const reviewTotal = getDefaultReviewTotal(member.vipLevel || 0);
    const reviewCompleted = Math.max(0, Math.min(reviewTotal, Number(member.reviewCompleted || 0)));
    const negativeAmount = Math.max(0, Number(member.negativeAmount || 0));
    const priorityPosition = Math.max(0, Math.min(reviewTotal, Math.floor(Number(member.priorityPosition || 0))));
    const baseBalance = Number(member.balance || 0);
    const captureBalance = negativeAmount > 0 ? -negativeAmount : baseBalance;
    const captureFrozenBalance = negativeAmount > 0 ? baseBalance : 0;
    const captureDeposits = Array.isArray((member as any).deposits) ? (member as any).deposits : [];
    const captureWithdrawals = Array.isArray((member as any).withdrawals) ? (member as any).withdrawals : [];
    const now = Date.now();
    const seededWalletTransactions = [
      ...captureDeposits.map((amount: number, index: number) => ({
        id: `capture-deposit-${member.id}-${index}`,
        userId: `capture-${member.id}`,
        userName: member.username || 'Demo Merchant',
        email: `${String(member.username || 'demo').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'demo'}@capture.hallam.services`,
        type: 'deposit',
        status: 'approved',
        amount: Number(amount) || 0,
        method: 'Capture deposit',
        description: 'Approved capture deposit',
        createdAt: new Date(now - (captureDeposits.length + captureWithdrawals.length - index) * 60_000).toISOString(),
      })),
      ...captureWithdrawals.map((amount: number, index: number) => ({
        id: `capture-withdrawal-${member.id}-${index}`,
        userId: `capture-${member.id}`,
        userName: member.username || 'Demo Merchant',
        email: `${String(member.username || 'demo').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'demo'}@capture.hallam.services`,
        type: 'withdrawal',
        status: 'approved',
        amount: Number(amount) || 0,
        method: 'Capture payout',
        description: 'Approved capture withdrawal',
        createdAt: new Date(now - (captureWithdrawals.length - index) * 45_000).toISOString(),
      })),
    ];
    try {
      accountSessionStorage.setItem(`mf_capture_wallet_${member.id}`, JSON.stringify(seededWalletTransactions));
    } catch {
      // Capture wallet history is optional.
    }
    const params = new URLSearchParams({
      teamCode: code,
      captureTeamKey,
      demoUserId: member.id,
      demoUsername: member.username || 'Demo Merchant',
      demoBalance: String(captureBalance),
      demoFrozenBalance: String(captureFrozenBalance),
      demoVip: String(Number(member.vipLevel || 0)),
      demoKycStatus: member.kycStatus || 'approved',
      demoOperations: String(Number(member.operations || 0)),
      demoTotalProfit: String(Number(member.totalProfit || 0)),
      demoTodayProfit: String(Number(member.todayProfit || 0)),
      demoDailyScore: String(Number(member.dailyScore || 0)),
      demoOrdersCompleted: String(reviewCompleted),
      demoOrdersTotal: String(reviewTotal),
      demoReviewCompleted: String(reviewCompleted),
      demoReviewTotal: String(reviewTotal),
      demoNegativeAmount: String(negativeAmount),
      demoPriorityPosition: String(priorityPosition),
      demoDeposits: captureDeposits.join(','),
      demoWithdrawals: captureWithdrawals.join(','),
    });
    window.open(`/app.html#/receipt?${params.toString()}`, '_blank', 'noopener,noreferrer');
  };

  const getBonusForm = (code: string) => bonusForms[code] || {
    amount: '',
    title: 'Team bonus credited',
    message: 'A team bonus has been added to your Hallam Station balance.',
  };

  const setBonusForm = (code: string, patch: Partial<{ amount: string; title: string; message: string }>) => {
    setBonusForms(current => ({
      ...current,
      [code]: { ...getBonusForm(code), ...patch },
    }));
  };

  const sendTeamBonus = async (code: string) => {
    const form = getBonusForm(code);
    const amount = Number(form.amount) || 0;
    if (amount <= 0) {
      setError('Enter a valid team bonus amount.');
      return;
    }
    if (!confirm(`Send $${amount.toLocaleString()} bonus to team ${code}?`)) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const result = await api.sendReferralTeamBonus(code, {
        amount,
        title: form.title,
        message: form.message,
      });
      setBonusForms(current => ({
        ...current,
        [code]: { ...getBonusForm(code), amount: '' },
      }));
      setSuccess(`Team bonus sent. ${result?.creditedUsers || 0} users and ${result?.creditedFictiveMembers || 0} demo members credited.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send team bonus');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Referral Teams</h2>
          <p className="text-xs text-[var(--text-muted)]">Generate invitation codes and track every team by the code used at registration.</p>
        </div>
        <button onClick={loadData} className="px-3 py-2 rounded-lg bg-[#262124] text-xs text-[var(--text-secondary)] hover:text-white flex items-center gap-2">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-4">
          <Gift size={18} className="text-[var(--accent-primary)] mb-2" />
          <p className="text-2xl font-bold">{totals.codes}</p>
          <p className="text-[10px] text-[var(--text-muted)]">Referral codes</p>
        </div>
        <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-4">
          <Users size={18} className="text-[#0066ff] mb-2" />
          <p className="text-2xl font-bold">{totals.teams}</p>
          <p className="text-[10px] text-[var(--text-muted)]">Active teams</p>
        </div>
        <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-4">
          <Users size={18} className="text-[#9130ff] mb-2" />
          <p className="text-2xl font-bold">{totals.users}</p>
          <p className="text-[10px] text-[var(--text-muted)]">Team users</p>
        </div>
        <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-4">
          <CheckCircle size={18} className="text-[#00f5be] mb-2" />
          <p className="text-2xl font-bold">{totals.kycApproved}</p>
          <p className="text-[10px] text-[var(--text-muted)]">KYC approved</p>
        </div>
      </div>

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">Create Referral Code</h3>
            <p className="text-[10px] text-[var(--text-muted)]">Leave the code empty to auto-generate one. You can edit it before sharing.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_1fr_auto]">
          <input value={newCode} onChange={e => setNewCode(e.target.value.toUpperCase())} placeholder="Custom code, optional" className="bg-[#262124] border border-white/[0.06] rounded-xl px-3 py-3 text-xs" />
          <input value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="Team label, optional" className="bg-[#262124] border border-white/[0.06] rounded-xl px-3 py-3 text-xs" />
          <button onClick={handleCreateCode} disabled={saving} className="btn-primary px-4 py-3 text-xs disabled:opacity-60">
            <Plus size={14} className="inline mr-1" /> Generate
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-[#ff4c56]/20 bg-[#ff4c56]/10 px-4 py-3 text-xs text-[#ff4c56]">{error}</div>}
      {success && <div className="rounded-xl border border-[#00f5be]/20 bg-[#00f5be]/10 px-4 py-3 text-xs text-[#00f5be]">{success}</div>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[0.95fr_1.25fr]">
        <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-4">
          <h3 className="mb-3 text-sm font-bold">Referral Codes</h3>
          <div className="space-y-2">
            {codes.map((code) => {
              const draft = editing[code.code] || code;
              const isCodeOpen = Boolean(expandedCodeEditors[code.code]);
              return (
                <div key={code.code} className="rounded-xl border border-white/[0.06] bg-[#262124] p-2">
                  <button
                    type="button"
                    onClick={() => setExpandedCodeEditors(current => ({ ...current, [code.code]: !isCodeOpen }))}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.04]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-bold text-[var(--accent-primary)]">{code.code}</span>
                      <span className="mt-0.5 block truncate text-[10px] text-[var(--text-secondary)]">{code.label || 'No label'}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${code.active ? 'bg-[#00f5be]/10 text-[#00f5be]' : 'bg-[#ff4c56]/10 text-[#ff4c56]'}`}>
                      {code.active ? 'Active' : 'Inactive'}
                    </span>
                  </button>
                  {isCodeOpen && (
                    <div className="mt-2 grid grid-cols-1 gap-2 border-t border-white/[0.06] pt-2">
                      <input value={draft.code} onChange={e => setDraft(code, { code: e.target.value.toUpperCase() })} className="bg-black/20 border border-white/[0.06] rounded-lg px-3 py-2 text-xs font-bold text-[var(--accent-primary)]" />
                      <input value={draft.label} onChange={e => setDraft(code, { label: e.target.value })} className="bg-black/20 border border-white/[0.06] rounded-lg px-3 py-2 text-xs" />
                      <div className="grid grid-cols-3 gap-2">
                        <button onClick={() => setDraft(code, { active: !draft.active })} className={`rounded-lg px-3 py-2 text-[10px] font-bold ${draft.active ? 'bg-[#00f5be]/10 text-[#00f5be]' : 'bg-[#ff4c56]/10 text-[#ff4c56]'}`}>
                          {draft.active ? 'Active' : 'Inactive'}
                        </button>
                        <button onClick={() => handleSaveCode(code.code)} disabled={saving || !editing[code.code]} className="rounded-lg bg-[#0066ff]/10 px-3 py-2 text-[10px] font-bold text-[#0066ff] disabled:opacity-40">
                          <Save size={12} className="inline mr-1" /> Save
                        </button>
                        <button onClick={() => handleDeleteCode(code)} disabled={saving} className="rounded-lg bg-[#ff4c56]/10 px-3 py-2 text-[10px] font-bold text-[#ff4c56] disabled:opacity-40">
                          <Trash2 size={12} className="inline mr-1" /> Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-white/[0.06] bg-[#221d21] p-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search team code, label, user, or email..." className="w-full bg-[#262124] border border-white/[0.06] rounded-xl pl-9 pr-3 py-3 text-xs" />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {([
                  ['all', 'All'],
                  ['active', 'Active'],
                  ['inactive', 'Inactive'],
                  ['real', 'Real users'],
                  ['demo', 'Demo users'],
                  ['drafts', 'Unsaved drafts'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTeamFilter(value)}
                    className={`rounded-lg px-3 py-2 text-[10px] font-bold transition-colors ${teamFilter === value ? 'bg-[#9130ff] text-white' : 'bg-white/[0.04] text-[var(--text-secondary)] hover:bg-white/[0.07]'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setFilteredTeamsOpen(true)} disabled={filteredTeams.length === 0} className="rounded-lg bg-[#0066ff]/10 px-3 py-2 text-[10px] font-bold text-[#0066ff]/90 disabled:opacity-40">
                  Open visible
                </button>
                <button type="button" onClick={() => setFilteredTeamsOpen(false)} disabled={filteredTeams.length === 0} className="rounded-lg bg-white/[0.04] px-3 py-2 text-[10px] font-bold text-white disabled:opacity-40">
                  Close visible
                </button>
                <button type="button" onClick={openDraftTeams} disabled={filteredDraftTeamsCount === 0} className="rounded-lg bg-[#ffd700]/10 px-3 py-2 text-[10px] font-bold text-[#ffd700]/90 disabled:opacity-40">
                  Open drafts
                </button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-black/20 px-3 py-2">
                <p className="text-sm font-bold">{filteredTeams.length}</p>
                <p className="text-[9px] text-[var(--text-muted)]">Visible teams</p>
              </div>
              <div className="rounded-lg bg-black/20 px-3 py-2">
                <p className="text-sm font-bold text-[#9130ff]">{filteredDemoMembersCount}</p>
                <p className="text-[9px] text-[var(--text-muted)]">Demo members</p>
              </div>
              <div className="rounded-lg bg-black/20 px-3 py-2">
                <p className={`text-sm font-bold ${filteredDraftTeamsCount > 0 ? 'text-[#ffd700]' : 'text-[var(--text-muted)]'}`}>{filteredDraftTeamsCount}</p>
                <p className="text-[9px] text-[var(--text-muted)]">Teams with drafts</p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">Loading referral teams...</div>
          ) : (
            <div className="space-y-3">
              {filteredTeams.map((row) => {
                const isExpanded = Boolean(expandedTeams[row.code]);
                const realMembersCount = row.team.filter(member => !member.isSyntheticTeamMember).length;
                const demoMembersCount = row.team.filter(member => member.isSyntheticTeamMember).length;
                const teamCampaigns = row.team.reduce((sum, member) => sum + Number(member.operations || 0), 0);
                const teamBalance = row.team.reduce((sum, member) => sum + Number(member.balance || 0), 0);
                const teamProfit = row.team.reduce((sum, member) => sum + Number(member.totalProfit || 0), 0);
                const selectedDemoMembersForRow = getSelectedDemoMembers(row);
                const changedDemoMembersForRow = getDemoMembers(row).filter(member => Boolean(fakeEdits[member.id]));
                const selectedDraftMembersForRow = selectedDemoMembersForRow.filter(member => Boolean(fakeEdits[member.id]));
                return (
                <div key={row.code} className="bg-[#221d21] border border-white/[0.06] rounded-xl p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{row.label || row.code}</p>
                      <p className="mt-1 text-[10px] text-[var(--accent-primary)]">Code: {row.code}</p>
                      <p className={`mt-1 text-[10px] ${row.active ? 'text-[#00f5be]' : 'text-[#ff4c56]'}`}>{row.active ? 'Active registration code' : 'Inactive registration code'}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center md:grid-cols-6">
                      <div className="rounded-lg bg-white/[0.03] px-3 py-2"><p className="font-bold">{row.totalReferrals}</p><p className="text-[9px] text-[var(--text-muted)]">Members</p></div>
                      <div className="rounded-lg bg-white/[0.03] px-3 py-2"><p className="font-bold text-[#9130ff]">{realMembersCount}/{demoMembersCount}</p><p className="text-[9px] text-[var(--text-muted)]">Real/Demo</p></div>
                      <div className="rounded-lg bg-white/[0.03] px-3 py-2"><p className="font-bold text-[#0066ff]">{row.kycApprovedReferrals}</p><p className="text-[9px] text-[var(--text-muted)]">KYC</p></div>
                      <div className="rounded-lg bg-white/[0.03] px-3 py-2"><p className="font-bold text-[#06daf6]">{teamCampaigns}</p><p className="text-[9px] text-[var(--text-muted)]">Campaigns</p></div>
                      <div className="rounded-lg bg-white/[0.03] px-3 py-2"><p className="font-bold text-[#00f5be]">${teamBalance.toLocaleString()}</p><p className="text-[9px] text-[var(--text-muted)]">Balance</p></div>
                      <div className="rounded-lg bg-white/[0.03] px-3 py-2"><p className="font-bold text-[var(--accent-primary)]">${teamProfit.toLocaleString()}</p><p className="text-[9px] text-[var(--text-muted)]">Profit</p></div>
                    </div>
                    <button
                      onClick={() => setExpandedTeams(current => ({ ...current, [row.code]: !isExpanded }))}
                      className="rounded-lg bg-[#9130ff]/10 px-3 py-2 text-[10px] font-bold text-[#9130ff]/90 transition-colors hover:bg-[#9130ff]/15"
                    >
                      {isExpanded ? 'Close team' : 'Open team'}
                    </button>
                  </div>

                  {isExpanded && (
                  <>
                  <div className="mt-3 rounded-xl border border-[#00f5be]/15 bg-[#00f5be]/[0.045] p-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f5be]">Workday Builder</p>
                        <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                          Apply demo progress by stage. Select demo members below to apply a stage to specific profiles only.
                        </p>
                      </div>
                      <div className="rounded-lg bg-black/20 px-3 py-2 text-right text-[10px] text-[var(--text-secondary)]">
                        <p><span className="font-bold text-white">{demoMembersCount}</span> demo members</p>
                        <p>{selectedDemoMembersForRow.length} selected for next action</p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2">
                        <p className="text-sm font-bold text-[#06daf6]/90">{selectedDemoMembersForRow.length}</p>
                        <p className="text-[9px] text-[var(--text-muted)]">Selected demos</p>
                      </div>
                      <div className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2">
                        <p className={`text-sm font-bold ${changedDemoMembersForRow.length > 0 ? 'text-[#ffd700]' : 'text-[var(--text-muted)]'}`}>{changedDemoMembersForRow.length}</p>
                        <p className="text-[9px] text-[var(--text-muted)]">Unsaved demos</p>
                      </div>
                      <div className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2">
                        <p className={`text-sm font-bold ${selectedDraftMembersForRow.length > 0 ? 'text-[#06daf6]' : 'text-[var(--text-muted)]'}`}>{selectedDraftMembersForRow.length}</p>
                        <p className="text-[9px] text-[var(--text-muted)]">Selected drafts</p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-5">
                      <label className="text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        Day
                        <input
                          type="number"
                          min="1"
                          value={getWorkdayForm(row.code).dayNumber}
                          onChange={e => setWorkdayForm(row.code, { dayNumber: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2 text-xs text-white"
                        />
                      </label>
                      <label className="text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        Start balance
                        <input
                          type="number"
                          value={getWorkdayForm(row.code).startingBalance}
                          onChange={e => setWorkdayForm(row.code, { startingBalance: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2 text-xs text-white"
                        />
                      </label>
                      <label className="text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        Reserved #
                        <input
                          type="number"
                          value={getWorkdayForm(row.code).reservedPosition}
                          onChange={e => setWorkdayForm(row.code, { reservedPosition: e.target.value })}
                          placeholder="Optional"
                          className="mt-1 w-full rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2 text-xs text-white"
                        />
                      </label>
                      <label className="text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        Required balance
                        <input
                          type="number"
                          value={getWorkdayForm(row.code).reservedAmount}
                          onChange={e => setWorkdayForm(row.code, { reservedAmount: e.target.value })}
                          placeholder="Optional"
                          className="mt-1 w-full rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2 text-xs text-white"
                        />
                      </label>
                      <label className="text-[9px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        Withdraw
                        <input
                          type="number"
                          value={getWorkdayForm(row.code).withdrawalAmount}
                          onChange={e => setWorkdayForm(row.code, { withdrawalAmount: e.target.value })}
                          placeholder="Optional"
                          className="mt-1 w-full rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2 text-xs text-white"
                        />
                      </label>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-2 md:grid-cols-[1.2fr_1fr_auto]">
                      <select
                        value=""
                        onChange={e => {
                          const template = workdayTemplates.find(item => item.id === e.target.value);
                          if (template) setWorkdayForm(row.code, templateToPlanner(template));
                        }}
                        className="rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2 text-xs text-white"
                      >
                        <option value="">Load default workday...</option>
                        {workdayTemplates.map(template => (
                          <option key={template.id} value={template.id}>
                            {template.label} - Day {template.dayNumber}
                          </option>
                        ))}
                      </select>
                      <input
                        value={newTemplateLabel}
                        onChange={e => setNewTemplateLabel(e.target.value)}
                        placeholder="Default Day 1"
                        className="rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => saveCurrentPlannerAsTemplate(row.code)}
                        disabled={saving}
                        className="rounded-lg bg-white/10 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-40"
                      >
                        Save as default
                      </button>
                      {workdayTemplates.length > 0 && (
                        <div className="md:col-span-3 flex flex-wrap gap-2">
                          {workdayTemplates.map(template => (
                            <span key={template.id} className="inline-flex items-center gap-2 rounded-full bg-[#9130ff]/10 px-2.5 py-1 text-[10px] font-bold text-[#9130ff]/90">
                              {template.label}
                              <button
                                type="button"
                                onClick={() => deleteWorkdayTemplate(template.id)}
                                disabled={saving}
                                className="text-[#ff4c56] disabled:opacity-40"
                                title="Delete default workday"
                              >
                                x
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
                      <button type="button" onClick={() => setAllDemoMembersSelected(row, true)} disabled={saving || demoMembersCount === 0} className="rounded-lg bg-[#06daf6]/10 px-3 py-2 text-[10px] font-bold text-[#06daf6]/90 disabled:opacity-40">
                        Select all demos
                      </button>
                      <button type="button" onClick={() => setAllDemoMembersSelected(row, false)} disabled={saving || demoMembersCount === 0} className="rounded-lg bg-white/5 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-40">
                        Clear selection
                      </button>
                      <button type="button" onClick={() => applyWorkdayStart(row)} disabled={saving || demoMembersCount === 0} className="rounded-lg bg-white/10 px-3 py-2 text-[10px] font-bold text-white disabled:opacity-40">
                        Apply day start
                      </button>
                      <button type="button" onClick={() => applyWorkdayReservedSetup(row)} disabled={saving || demoMembersCount === 0} className="rounded-lg bg-[#ffd700]/15 px-3 py-2 text-[10px] font-bold text-[#ffd700]/90 disabled:opacity-40">
                        Set reserved
                      </button>
                      {[1, 2, 3].map(sequenceNumber => (
                        <button
                          key={sequenceNumber}
                          type="button"
                          onClick={() => applyWorkdaySequenceStep(row, sequenceNumber as 1 | 2 | 3)}
                          disabled={saving || demoMembersCount === 0}
                          className="rounded-lg bg-[#00f5be]/15 px-3 py-2 text-[10px] font-bold text-[#00f5be]/90 disabled:opacity-40"
                        >
                          Apply sequence {sequenceNumber}
                        </button>
                      ))}
                      <button type="button" onClick={() => applyWorkdayFullDay(row)} disabled={saving || demoMembersCount === 0} className="rounded-lg bg-[#00f5be]/20 px-3 py-2 text-[10px] font-bold text-[#00f5be]/90 disabled:opacity-40">
                        Apply full day
                      </button>
                      <button type="button" onClick={() => applyWorkdayPaidReserved(row)} disabled={saving || demoMembersCount === 0} className="rounded-lg bg-[#ffd700]/15 px-3 py-2 text-[10px] font-bold text-[#ffd700]/90 disabled:opacity-40">
                        Paid reserved
                      </button>
                      <button type="button" onClick={() => applyWorkdayWithdraw(row)} disabled={saving || demoMembersCount === 0} className="rounded-lg bg-[#9130ff]/15 px-3 py-2 text-[10px] font-bold text-[#9130ff]/90 disabled:opacity-40">
                        Apply withdraw
                      </button>
                      <button
                        type="button"
                        onClick={() => saveSelectedDemoMembers(row)}
                        disabled={saving || demoMembersCount === 0 || getSelectedDemoMembers(row).every(member => !fakeEdits[member.id])}
                        className="rounded-lg bg-[#06daf6]/15 px-3 py-2 text-[10px] font-bold text-[#06daf6]/90 disabled:opacity-40"
                      >
                        Save selected
                      </button>
                      <button
                        type="button"
                        onClick={() => saveChangedDemoMembers(row)}
                        disabled={saving || demoMembersCount === 0 || getDemoMembers(row).every(member => !fakeEdits[member.id])}
                        className="rounded-lg bg-[#0066ff]/15 px-3 py-2 text-[10px] font-bold text-[#0066ff]/90 disabled:opacity-40"
                      >
                        Save changed demos
                      </button>
                      <button
                        type="button"
                        onClick={() => clearDemoDrafts(row)}
                        disabled={saving || demoMembersCount === 0 || getSelectedDemoMembers(row).every(member => !fakeEdits[member.id])}
                        className="rounded-lg bg-[#ff4c56]/10 px-3 py-2 text-[10px] font-bold text-[#ff4c56]/90 disabled:opacity-40"
                      >
                        Clear drafts
                      </button>
                    </div>
                  </div>

                  {row.team.length > 0 && (
                    <div className="mt-3 divide-y divide-white/[0.04] rounded-lg bg-[#262124]">
                      {row.team.map((member) => (
                        <div key={member.id} className="flex items-center justify-between px-3 py-2 text-xs">
                          {member.isSyntheticTeamMember ? (
                            <div className="w-full space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-start gap-2">
                                  <input
                                    type="checkbox"
                                    checked={selectedDemoMembers[row.code]?.[member.id] === true}
                                    onChange={e => setDemoMemberSelected(row.code, member.id, e.target.checked)}
                                    className="mt-1 h-4 w-4 rounded border-white/20 bg-black/30 accent-[#9130ff]"
                                    title="Select this demo member for Workday Builder actions"
                                  />
                                  <div>
                                    <p className="font-medium">{member.username}</p>
                                    <div className="mt-0.5 flex flex-wrap gap-1">
                                      <p className="inline-flex rounded-full bg-[#ffd700]/10 px-2 py-0.5 text-[9px] font-bold text-[#ffd700]">Demo member</p>
                                      {fakeEdits[member.id] && (
                                        <p className="inline-flex rounded-full bg-[#0066ff]/10 px-2 py-0.5 text-[9px] font-bold text-[#0066ff]">Unsaved draft</p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex flex-wrap justify-end gap-2">
                                  <button onClick={() => openFakeMemberCapture(row.code, member)} disabled={saving} className="rounded-lg bg-[#9130ff]/10 px-2 py-1 text-[10px] font-bold text-[#9130ff]/90 disabled:opacity-60">
                                    <ExternalLink size={12} className="inline mr-1" /> Capture
                                  </button>
                                  <button onClick={() => resetFakeMemberReviews(row.code, member.id)} disabled={saving} className="rounded-lg bg-[#0066ff]/10 px-2 py-1 text-[10px] font-bold text-[#0066ff] disabled:opacity-60">
                                    <RefreshCw size={12} className="inline mr-1" /> Reset
                                  </button>
                                  <button onClick={() => deleteFakeMember(row.code, member.id, member.username)} disabled={saving} className="rounded-lg bg-[#ff4c56]/10 px-2 py-1 text-[10px] font-bold text-[#ff4c56] disabled:opacity-60">
                                    <Trash2 size={12} className="inline mr-1" /> Delete
                                  </button>
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-2">
                                {[1, 2, 3].map(sequenceNumber => (
                                  <button
                                    key={sequenceNumber}
                                    type="button"
                                    onClick={() => applyDemoSequence(member, sequenceNumber as 1 | 2 | 3)}
                                    className="rounded-lg bg-[#00f5be]/10 px-2 py-1.5 text-[10px] font-bold text-[#00f5be] transition-colors hover:bg-[#00f5be]/15"
                                    title="Fill this demo member with a completed sequence calculation. Click Save to persist."
                                  >
                                    Seq {sequenceNumber} done
                                  </button>
                                ))}
                              </div>
                              <div className="grid grid-cols-2 gap-2 md:grid-cols-6 xl:grid-cols-12">
                                <input
                                  value={getFakeEdit(member).username}
                                  onChange={e => setFakeEdit(member, { username: e.target.value })}
                                  placeholder="Username"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  type="number"
                                  value={getFakeEdit(member).operations}
                                  onChange={e => setFakeEdit(member, { operations: e.target.value })}
                                  placeholder="Total campaigns"
                                  title="Total campaigns visible in team stats"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  type="number"
                                  value={getFakeEdit(member).reviewCompleted}
                                  onChange={e => setFakeEdit(member, { reviewCompleted: e.target.value })}
                                  placeholder="Done"
                                  title="Current campaign sequence progress"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  type="number"
                                  value={getFakeEdit(member).reviewTotal}
                                  onChange={e => setFakeEdit(member, { reviewTotal: e.target.value })}
                                  placeholder="Total"
                                  title="Current campaign sequence total"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  type="number"
                                  value={getFakeEdit(member).negativeAmount}
                                  onChange={e => setFakeEdit(member, { negativeAmount: e.target.value })}
                                  placeholder="Required"
                                  title="If greater than 0, capture opens with this required balance and reserves the member balance"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  type="number"
                                  value={getFakeEdit(member).priorityPosition}
                                  onChange={e => setFakeEdit(member, { priorityPosition: e.target.value })}
                                  placeholder="Reserved #"
                                  title="Campaign number where the reserved campaign should appear"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  type="number"
                                  value={getFakeEdit(member).balance}
                                  onChange={e => setFakeEdit(member, { balance: e.target.value })}
                                  placeholder="Balance"
                                  title="Capture balance"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  type="number"
                                  value={getFakeEdit(member).totalProfit}
                                  onChange={e => setFakeEdit(member, { totalProfit: e.target.value })}
                                  placeholder="Total profit"
                                  title="Capture total profit"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  type="number"
                                  value={getFakeEdit(member).todayProfit}
                                  onChange={e => setFakeEdit(member, { todayProfit: e.target.value })}
                                  placeholder="Today"
                                  title="Capture today profit"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  type="number"
                                  value={getFakeEdit(member).dailyScore}
                                  onChange={e => setFakeEdit(member, { dailyScore: e.target.value })}
                                  placeholder="Daily %"
                                  title="Capture daily score percentage"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  value={getFakeEdit(member).deposits}
                                  onChange={e => setFakeEdit(member, { deposits: e.target.value })}
                                  placeholder="Deposits"
                                  title="Approved capture deposit amounts, separated by commas"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <input
                                  value={getFakeEdit(member).withdrawals}
                                  onChange={e => setFakeEdit(member, { withdrawals: e.target.value })}
                                  placeholder="Withdrawals"
                                  title="Approved capture withdrawal amounts, separated by commas"
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                />
                                <select
                                  value={getFakeEdit(member).vipLevel}
                                  onChange={e => setFakeEdit(member, { vipLevel: e.target.value })}
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                >
                                  {[0, 1, 2, 3, 4].map(level => <option key={level} value={level}>{getPromoterLevelName(level)}</option>)}
                                </select>
                                <select
                                  value={getFakeEdit(member).kycStatus}
                                  onChange={e => setFakeEdit(member, { kycStatus: e.target.value })}
                                  className="rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10px]"
                                >
                                  {FAKE_KYC_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                                </select>
                                <button onClick={() => updateFakeMember(row.code, member.id)} disabled={saving || !fakeEdits[member.id]} className="rounded-lg bg-[#0066ff]/10 px-2 py-1.5 text-[10px] font-bold text-[#0066ff] disabled:opacity-40">
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div>
                                <p className="font-medium">{member.username}</p>
                                <p className="text-[10px] text-[var(--text-muted)]">{member.email}</p>
                                {member.isDefaultTeamUser && <p className="mt-0.5 inline-flex rounded-full bg-[#9130ff]/10 px-2 py-0.5 text-[9px] font-bold text-[#9130ff]">Default team user</p>}
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] text-[var(--accent-primary)]">{getPromoterLevelName(member.vipLevel)}</p>
                                <p className="text-[10px] text-[#00f5be]">${Number(member.balance || 0).toLocaleString()}</p>
                                <p className="text-[10px] text-[var(--text-secondary)]">{Number(member.operations || 0)} campaigns</p>
                                <p className={`text-[10px] ${member.kycStatus === 'approved' ? 'text-[#00f5be]' : 'text-[#ffd700]'}`}>{member.kycStatus}</p>
                                <button onClick={() => openFakeMemberCapture(row.code, member)} disabled={saving} className="mt-1 rounded-lg bg-[#9130ff]/10 px-2 py-1 text-[10px] font-bold text-[#9130ff]/90 disabled:opacity-60">
                                  <ExternalLink size={12} className="inline mr-1" /> Capture
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#262124] p-3">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#00f5be]">Send team bonus</p>
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-[0.65fr_1fr_1.4fr_auto]">
                      <input type="number" value={getBonusForm(row.code).amount} onChange={e => setBonusForm(row.code, { amount: e.target.value })} placeholder="Amount" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input value={getBonusForm(row.code).title} onChange={e => setBonusForm(row.code, { title: e.target.value })} placeholder="Notification title" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input value={getBonusForm(row.code).message} onChange={e => setBonusForm(row.code, { message: e.target.value })} placeholder="Notification message" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <button onClick={() => sendTeamBonus(row.code)} disabled={saving} className="rounded-lg bg-[#00f5be] px-3 py-2 text-xs font-bold text-black disabled:opacity-60">
                        Send
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#262124] p-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent-primary)]">Add demo member</p>
                      <button
                        onClick={() => addStandardDemoSet(row.code)}
                        disabled={saving}
                        className="rounded-lg bg-[#9130ff]/10 px-3 py-1.5 text-[10px] font-bold text-[#9130ff]/90 transition-colors hover:bg-[#9130ff]/15 disabled:opacity-60"
                      >
                        <Users size={12} className="mr-1 inline" /> Add standard demo set
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-[1.1fr_0.55fr_0.55fr_0.55fr_0.6fr_0.6fr_0.65fr_0.65fr_0.65fr_0.6fr_0.8fr_auto]">
                      <input value={getFakeForm(row.code).username} onChange={e => setFakeForm(row.code, { username: e.target.value })} placeholder="Username" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input type="number" value={getFakeForm(row.code).operations} onChange={e => setFakeForm(row.code, { operations: e.target.value })} placeholder="Total campaigns" title="Total campaigns visible in team stats" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input type="number" value={getFakeForm(row.code).reviewCompleted} onChange={e => setFakeForm(row.code, { reviewCompleted: e.target.value })} placeholder="Done" title="Completed campaigns in capture" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input type="number" value={getFakeForm(row.code).reviewTotal} onChange={e => setFakeForm(row.code, { reviewTotal: e.target.value })} placeholder="Total" title="Total campaigns in capture" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input type="number" value={getFakeForm(row.code).negativeAmount} onChange={e => setFakeForm(row.code, { negativeAmount: e.target.value })} placeholder="Required" title="Capture required balance amount" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input type="number" value={getFakeForm(row.code).priorityPosition} onChange={e => setFakeForm(row.code, { priorityPosition: e.target.value })} placeholder="Reserved #" title="Campaign number for reserved campaign" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input type="number" value={getFakeForm(row.code).balance} onChange={e => setFakeForm(row.code, { balance: e.target.value })} placeholder="Balance" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input type="number" value={getFakeForm(row.code).totalProfit} onChange={e => setFakeForm(row.code, { totalProfit: e.target.value })} placeholder="Total profit" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input type="number" value={getFakeForm(row.code).todayProfit} onChange={e => setFakeForm(row.code, { todayProfit: e.target.value })} placeholder="Today" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input type="number" value={getFakeForm(row.code).dailyScore} onChange={e => setFakeForm(row.code, { dailyScore: e.target.value })} placeholder="Daily %" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input value={getFakeForm(row.code).deposits} onChange={e => setFakeForm(row.code, { deposits: e.target.value })} placeholder="Deposits" title="Approved capture deposit amounts, separated by commas" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <input value={getFakeForm(row.code).withdrawals} onChange={e => setFakeForm(row.code, { withdrawals: e.target.value })} placeholder="Withdrawals" title="Approved capture withdrawal amounts, separated by commas" className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs" />
                      <select value={getFakeForm(row.code).vipLevel} onChange={e => setFakeForm(row.code, { vipLevel: e.target.value })} className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs">
                        {[0, 1, 2, 3, 4].map(level => <option key={level} value={level}>{getPromoterLevelName(level)}</option>)}
                      </select>
                      <select value={getFakeForm(row.code).kycStatus} onChange={e => setFakeForm(row.code, { kycStatus: e.target.value })} className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs">
                        {FAKE_KYC_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                      </select>
                      <button onClick={() => createFakeMember(row.code)} disabled={saving} className="rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-black disabled:opacity-60">
                        Add
                      </button>
                    </div>
                  </div>
                  </>
                  )}
                </div>
                );
              })}

              {filteredTeams.length === 0 && (
                <div className="py-10 text-center">
                  <Award size={36} className="mx-auto mb-3 text-[var(--text-muted)]" />
                  <p className="text-sm text-[var(--text-secondary)]">No referral team found.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
