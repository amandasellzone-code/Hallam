import { accountLocalStorage } from '@/services/account-context';
import type { User } from '@/types';
import { getTransactions, getUserTrades } from '@/data/store';

const SEEDED_ADMIN_USER_EMAILS = new Set([
  'alex@example.com',
  'sarah.chen@techcorp.com',
  'marcus.j@globaltrade.com',
  'elena.r@luxurygoods.es',
  'james.obrien@irishdeals.ie',
  'aisha.p@dubaitrade.ae',
  'jp.martin@euroimport.fr',
  'nina.k@polandexport.pl',
  'david.kim@seoultrade.kr',
  'maria.s@brazilimport.br',
  'robert.f@swissluxury.ch',
  'priya.s@indiaexport.in',
]);

export function readStorageArray(key: string): any[] {
  try {
    const raw = accountLocalStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isSeededAdminUser(user: any) {
  const email = String(user?.email || '').toLowerCase();
  return SEEDED_ADMIN_USER_EMAILS.has(email) || /^u\d+$/.test(String(user?.id || ''));
}

export function normalizeDate(value?: string) {
  if (!value) return new Date().toISOString().split('T')[0];
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value).split('T')[0] : date.toISOString().split('T')[0];
}

function normalizePayoutMethodAccess(value: any) {
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = {};
    }
  }
  const enabled = (raw: any) => {
    if (raw === undefined || raw === null) return true;
    if (raw === false || raw === 0) return false;
    if (typeof raw === 'string') return !['false', '0', 'off', 'hidden', 'disabled'].includes(raw.trim().toLowerCase());
    return true;
  };
  return {
    crypto: enabled(parsed?.crypto),
    mobile: enabled(parsed?.mobile),
    bank: enabled(parsed?.bank),
  };
}

export function normalizeAdminUser(source: any) {
  const email = String(source?.email || '').trim();
  const username = String(source?.username || source?.userName || source?.name || email.split('@')[0] || 'User').trim();
  const vipLevel = Number(source?.vipLevel ?? source?.vip ?? 0) || 0;
  const balance = Number(source?.balance ?? 0) || 0;
  const frozenBalance = Number(source?.frozenBalance ?? source?.frozenAmount ?? source?.reservedBalance ?? 0) || 0;
  const totalProfit = Number(source?.totalProfit ?? source?.profit ?? 0) || 0;
  const todayProfit = Number(source?.todayProfit ?? 0) || 0;
  const sequenceCompleted = Math.max(0, Number(source?.sequenceCompleted ?? source?.currentSequenceCompleted ?? 0) || 0);
  const sequenceActive = Math.max(0, Number(source?.sequenceActive ?? source?.currentSequenceActive ?? 0) || 0);
  const sequenceTotal = Math.max(0, Number(source?.sequenceTotal ?? source?.currentSequenceTotal ?? 0) || 0);
  const sequenceCurrent = Math.max(
    sequenceCompleted,
    Number(source?.sequenceCurrent ?? 0) || sequenceCompleted + (sequenceActive > 0 ? 1 : 0),
  );
  const isActive = source?.isActive !== undefined ? source.isActive !== false : source?.status !== 'suspended';
  return {
    id: String(source?.id || source?.userId || email || `user-${Date.now()}`),
    name: username,
    username,
    legalName: String(source?.legalName || '').trim(),
    email,
    phone: String(source?.phone || '').trim(),
    vip: vipLevel,
    vipLevel,
    balance,
    frozenBalance,
    totalProfit,
    todayProfit,
    sequenceCompleted,
    sequenceActive,
    sequenceCurrent: sequenceTotal > 0 ? Math.min(sequenceCurrent, sequenceTotal) : sequenceCurrent,
    sequenceTotal,
    sequenceProgress: source?.sequenceProgress || (sequenceTotal > 0 ? `${sequenceCompleted}/${sequenceTotal}` : ''),
    operationsOverride: source?.operationsOverride ?? null,
    status: isActive ? 'active' : 'suspended',
    isActive,
    kycStatus: source?.kycStatus || 'not_submitted',
    kycVerified: source?.kycVerified === true || source?.kycStatus === 'approved',
    avatar: source?.avatar || '',
    joinDate: normalizeDate(source?.joinDate || source?.createdAt || source?.submittedAt),
    country: source?.country || '',
    twoFactorEnabled: source?.twoFactorEnabled || false,
    payoutMethodAccess: normalizePayoutMethodAccess(source?.payoutMethodAccess),
  };
}

export function normalizeKycRequest(source: any) {
  const parseJson = (value: any) => {
    if (!value) return {};
    if (typeof value === 'object') return value;
    try { return JSON.parse(value); } catch { return {}; }
  };
  const personal = parseJson(source?.personal);
  const address = parseJson(source?.address);
  const uploads = source?.uploads || {
    doc1: source?.frontUrl || '',
    doc2: source?.backUrl || '',
    selfie: source?.selfieUrl || '',
  };
  const userName = source?.userName || source?.user?.username || source?.user?.name || `${personal.firstName || ''} ${personal.lastName || ''}`.trim() || 'Unknown';

  return {
    id: String(source?.id || `kyc-${Date.now()}`),
    userId: String(source?.userId || source?.user?.id || ''),
    userName,
    email: String(source?.email || source?.user?.email || ''),
    submittedAt: normalizeDate(source?.submittedAt || source?.createdAt),
    status: source?.status || 'pending',
    personal,
    address,
    docType: source?.docType || source?.documentType || '',
    uploads,
    adminNotes: source?.adminNotes || '',
    // False when the offline cache stored metadata only, without documents.
    documentsCached: source?.documentsCached !== false,
    // Tells the panel which documents exist on the server, even when the
    // list response carries no payload for them.
    hasDocuments: source?.hasDocuments || {
      doc1: Boolean(source?.uploads?.doc1 || source?.frontUrl),
      doc2: Boolean(source?.uploads?.doc2 || source?.backUrl),
      selfie: Boolean(source?.uploads?.selfie || source?.selfieUrl),
    },
  };
}

export function isLocalAdminRecordId(id?: string) {
  const value = String(id || '');
  return !value || value.startsWith('user-') || value.startsWith('kyc-') || value.startsWith('admin-') || value === 'current-user' || value.includes('@');
}

export function mergeAdminUsers(users: any[], candidate: any) {
  if (!candidate?.email && !candidate?.id) return users;
  const normalized = normalizeAdminUser(candidate);
  if (!normalized.email && String(normalized.id).startsWith('user-')) return users;
  const key = normalized.email || normalized.id;
  const index = users.findIndex(user => (user.email && user.email === key) || user.id === normalized.id);
  if (index >= 0) {
    users[index] = { ...users[index], ...normalized, id: users[index].id || normalized.id };
  } else {
    users.push(normalized);
  }
  return users;
}

export function getAdminUsersFromLocalState() {
  let users = readStorageArray('mf_all_users')
    .filter(user => !isSeededAdminUser(user))
    .map(normalizeAdminUser);

  try {
    const profile = JSON.parse(accountLocalStorage.getItem('mf_user_profile') || '{}');
    if (profile?.email && !profile?.isAdmin) users = mergeAdminUsers(users, profile);
  } catch { /* ignore */ }

  readStorageArray('mf_kyc_submissions').forEach(kyc => {
    const personal = kyc.personal || {};
    const address = kyc.address || {};
    const legalName = `${personal.firstName || ''} ${personal.lastName || ''}`.trim();
    users = mergeAdminUsers(users, {
      id: kyc.userId,
      email: kyc.email,
      username: kyc.userName,
      legalName,
      country: address.country || personal.nationality || '',
      kycStatus: kyc.status || 'pending',
      kycVerified: kyc.status === 'approved',
      submittedAt: kyc.submittedAt,
    });
  });

  getTransactions().forEach(tx => {
    users = mergeAdminUsers(users, {
      id: tx.userId,
      email: tx.email,
      username: tx.userName,
      createdAt: tx.createdAt,
    });
  });

  getUserTrades().forEach(trade => {
    if (!trade.email) return;
    users = mergeAdminUsers(users, {
      id: trade.userId,
      email: trade.email,
      username: trade.userName,
      createdAt: trade.createdAt,
    });
  });

  users = users.map(user => {
    const tradeProfit = getUserTrades()
      .filter(trade => trade.email === user.email && ['fulfilled', 'payment_approved'].includes(trade.status))
      .reduce((sum, trade) => sum + (Number(trade.netProfit) || 0), 0);
    const userTxs = getTransactions().filter(tx => tx.email === user.email);
    const approvedDeposits = userTxs.filter(tx => tx.type === 'deposit' && tx.status === 'approved').reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
    const approvedWithdrawals = userTxs.filter(tx => tx.type === 'withdrawal' && tx.status === 'approved').reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
    const reservedWithdrawals = userTxs.filter(tx => tx.type === 'withdrawal' && tx.status === 'pending' && tx.methodDetails?.balanceReserved).reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
    return {
      ...user,
      totalProfit: Math.max(Number(user.totalProfit) || 0, tradeProfit),
      balance: Math.max(Number(user.balance) || 0, approvedDeposits - approvedWithdrawals - reservedWithdrawals + tradeProfit),
    };
  });

  users.sort((a, b) => new Date(b.joinDate).getTime() - new Date(a.joinDate).getTime());
  accountLocalStorage.setItem('mf_all_users', JSON.stringify(users));
  return users;
}

export function upsertAdminUser(user: Partial<User>) {
  if (!user.email || user.isAdmin) return;
  const users = getAdminUsersFromLocalState();
  const updated = mergeAdminUsers(users, user);
  accountLocalStorage.setItem('mf_all_users', JSON.stringify(updated));
}
