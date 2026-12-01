import { acceptAccountContext, getTrainingContext, accountLocalStorage } from '@/services/account-context';
import { analytics } from './analytics';
import { API_BASE_URL, apiFetch } from '@/services/http';
import {
  ACCESS_TOKEN_KEY,
  ADMIN_ACCESS_TOKEN_KEY,
  ADMIN_REFRESH_TOKEN_KEY,
  tokenStorage,
} from '@/services/token-storage.service';

const getSequenceCompleted = (user: any) => Number(user.sequenceCompleted ?? user.currentSequenceCompleted) || 0;
const getSequenceActive = (user: any) => Number(user.sequenceActive ?? user.currentSequenceActive) || 0;
const getSequenceTotal = (user: any) => Number(user.sequenceTotal ?? user.currentSequenceTotal) || 0;
const getSequenceCurrent = (user: any) => {
  const completed = getSequenceCompleted(user);
  const active = getSequenceActive(user);
  const total = getSequenceTotal(user);
  return Number(user.sequenceCurrent) || Math.min(total || completed + active, completed + (active > 0 ? 1 : 0));
};

const mapBackendUser = (user: any) => ({
  id: user.id,
  trainingEnabled: user.trainingEnabled === true,
  trainingCompleted: user.trainingCompleted === true,
  trainingEligible: user.trainingEligible !== false,
  mentorTrainingUsedAt: user.mentorTrainingUsedAt || null,
  mentorTrainingEndReason: user.mentorTrainingEndReason || '',
  trainingSessionId: user.trainingSessionId || null,
  isMentorAccount: user.isMentorAccount === true,
  name: user.username || user.name || user.email?.split('@')[0] || '',
  username: user.username || '',
  legalName: user.legalName || '',
  email: user.email || '',
  emailVerified: user.emailVerified || false,
  phone: user.phone || '',
  vipLevel: user.vipLevel || 0,
  balance: Number(user.balance) || 0,
  frozenBalance: Number(user.frozenBalance) || 0,
  totalProfit: Number(user.totalProfit) || 0,
  todayProfit: Number(user.todayProfit) || 0,
  sequenceCompleted: getSequenceCompleted(user),
  sequenceActive: getSequenceActive(user),
  sequenceCurrent: getSequenceCurrent(user),
  sequenceTotal: getSequenceTotal(user),
  sequenceProgress: user.sequenceProgress || `${getSequenceCompleted(user)}/${getSequenceTotal(user) || 0}`,
  referralCode: user.referralCode || '',
  kycVerified: user.kycVerified || false,
  kycStatus: user.kycStatus || 'not_submitted',
  isAdmin: user.isAdmin || false,
  isDefaultTeamUser: user.isDefaultTeamUser || false,
  operationsOverride: user.operationsOverride ?? null,
  isActive: user.isActive ?? true,
  twoFactorEnabled: user.twoFactorEnabled || false,
  payoutMethodAccess: normalizePayoutMethodAccess(user.payoutMethodAccess),
  avatar: user.avatar || '',
  createdAt: user.createdAt || '',
});

const normalizePayoutMethodAccess = (value: any) => {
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
};

const mapBackendTicket = (ticket: any) => {
  let metadata: any = {};
  try {
    metadata = ticket.attachments ? JSON.parse(ticket.attachments) : {};
  } catch {
    metadata = {};
  }

  return {
    id: ticket.id,
    userId: ticket.userId,
    userName: ticket.userName || ticket.user?.username || ticket.user?.name || '',
    email: ticket.userEmail || ticket.email || ticket.user?.email || '',
    subject: ticket.subject || '',
    category: ticket.category || metadata.category || 'general',
    message: ticket.message || '',
    status: ticket.status || 'open',
    createdAt: ticket.createdAt || new Date().toISOString(),
    updatedAt: ticket.updatedAt,
    adminReply: ticket.adminReply || ticket.reply || '',
  };
};

export const api = {

  register: async (data: any) => {
    const result = await apiFetch('/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(data),
    }) as any;
    analytics.trackRegister(data.email, data.username);
    if (result.requiresEmailVerification) {
      return {
        requiresEmailVerification: true,
        message: result.message || 'Account created. Please confirm your email before logging in.',
        email: result.email || data.email,
      };
    }
    return {
      accessToken: result.accessToken,
      user: mapBackendUser(result.user),
    };
  },

  verifyEmail: async (token: string) => {
    return apiFetch(`/auth/verify-email?token=${encodeURIComponent(token)}`, {
      method: 'GET',
      skipAuth: true,
    }) as any;
  },

  login: async (email: string, password: string) => {
    let result: any;
    try {
      result = await apiFetch('/auth/login', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email, password: password.trim() }),
      }) as any;
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (/invalid credentials/i.test(message)) {
        throw new Error('Incorrect email or password.');
      }
      throw error;
    }
    const user = mapBackendUser(result.user);

    // ─── SUSPENDED USER CHECK ───
    if (!user.isActive) {
      throw new Error('Your account has been suspended. Please contact the Hallam support team.');
    }

    analytics.trackLogin(email);
    return {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      user,
    };
  },

  logout: async () => {
    return apiFetch('/auth/logout', { method: 'POST' }) as any;
  },

  adminLogin: async (email: string, password: string) => {
    // ✅ API only — plus de credentials locaux
    const result = await apiFetch('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email: email.trim(), password: password.trim() }),
    }) as any;
    const user = mapBackendUser(result.user);
    if (!user.isAdmin) throw new Error('You do not have permission to perform this action.');
    return { accessToken: result.accessToken, refreshToken: result.refreshToken, user };
  },

  getAdminProfile: async () => {
    const user = await apiFetch('/auth/me', { admin: true }) as any;
    return mapBackendUser(user);
  },

  updateAdminCredentials: async (data: { currentPassword: string; email: string; newPassword?: string }) => {
    const result = await apiFetch('/admin/security/credentials', {
      method: 'PUT',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
    await tokenStorage.remove(ADMIN_ACCESS_TOKEN_KEY);
    await tokenStorage.remove(ADMIN_REFRESH_TOKEN_KEY);
    try {
      accountLocalStorage.removeItem('mf_admin_session');
      accountLocalStorage.removeItem('mf_admin_credentials');
    } catch {
      // Storage may be unavailable during native teardown.
    }
    return result;
  },

  getMe: async () => {
    const user = await apiFetch('/auth/me') as any;
    acceptAccountContext(user);
    return mapBackendUser(user);
  },

  updateProfile: async (data: any) => {
    const user = await apiFetch('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }) as any;
    return mapBackendUser(user);
  },

  updateBalance: async (amount: number) => {
    // ✅ PATCH /users/me/balance — persiste en DB
    const user = await apiFetch('/auth/profile/balance', {
      method: 'PATCH',
      body: JSON.stringify({ amount }),
    }) as any;
    return mapBackendUser(user);
  },

  getDemands: async (params?: { status?: string }) => {
    // ✅ GET /trades?status=active — lit depuis la DB
    const query = params?.status ? `?status=${params.status}` : '';
    return apiFetch(`/trades${query}`) as any;
  },

  uploadAvatar: async (file: File) => {
    const body = new FormData();
    body.append('avatar', file);
    const user = await apiFetch('/auth/profile/avatar', {
      method: 'POST',
      body,
    }) as any;
    return mapBackendUser(user);
  },

  updateSecurityContact: async (data: any) => {
    const result = await apiFetch('/auth/security/contact', {
      method: 'PUT',
      body: JSON.stringify(data),
    }) as any;
    return {
      ...result,
      user: result.user ? mapBackendUser(result.user) : undefined,
    };
  },

  deleteAccount: async (password: string) => {
    return apiFetch('/auth/account', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    }) as any;
  },

  requestPasswordChange: async (data: any) => {
    return apiFetch('/auth/password-change/request', {
      method: 'POST',
      body: JSON.stringify(data),
    }) as any;
  },

  requestPasswordReset: async (data: any) => {
    return apiFetch('/auth/password-reset/request', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(data),
    }) as any;
  },

  confirmPasswordChange: async (token: string) => {
    return apiFetch(`/auth/password-change/confirm?token=${encodeURIComponent(token)}`, {
      method: 'GET',
      skipAuth: true,
    }) as any;
  },

  setup2FA: async () => {
    return apiFetch('/auth/2fa/setup', { method: 'POST' }) as any;
  },

  enable2FA: async (code: string) => {
    return apiFetch('/auth/2fa/enable', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }) as any;
  },

  verify2FA: async (code: string) => {
    return apiFetch('/auth/2fa/verify', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }) as any;
  },

  disable2FA: async (code: string) => {
    return apiFetch('/auth/2fa/disable', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }) as any;
  },

  getNotifications: async () => {
    return apiFetch('/notifications') as any;
  },

  markNotificationRead: async (id: string) => {
    return apiFetch(`/notifications/${id}/read`, { method: 'PUT' }) as any;
  },

  deleteNotification: async (id: string) => {
    return apiFetch(`/notifications/${id}`, { method: 'DELETE' }) as any;
  },

  clearNotifications: async () => {
    return apiFetch('/notifications', { method: 'DELETE' }) as any;
  },

  getNotificationStreamUrl: async () => {
    if (getTrainingContext()) return null;
    if (getTrainingContext()) return null;
    const token = await tokenStorage.get(ACCESS_TOKEN_KEY);
    if (!token) return '';
    return `${API_BASE_URL}/notifications/stream?token=${encodeURIComponent(token)}`;
  },

  sendAdminNotification: async (data: any) => {
    return apiFetch('/notifications/admin/send', {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  getPlatformSettings: async () => {
    return apiFetch('/admin/platform-settings', { admin: true }) as Promise<any>;
  },

  getPublicPlatformSettings: async () => {
    return apiFetch('/platform-settings', { skipAuth: true }) as Promise<any>;
  },

  updatePlatformSettings: async (data: any) => {
    return apiFetch('/admin/platform-settings', {
      method: 'PUT',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  getSupportContacts: async () => {
    return apiFetch('/support/contacts', { skipAuth: true }) as Promise<any>;
  },

  updateSupportContacts: async (data: any) => {
    return apiFetch('/support/contacts', {
      method: 'PUT',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  submitForm: async (formType: 'payslip-cars' | 'candidate-rater', data: any) => {
    return apiFetch(`/forms/${formType}`, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  checkCandidateApplicationStatus: async (code: string) => {
    return apiFetch('/forms/candidate-rater/status', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ code }),
    }) as Promise<any>;
  },

  getFormConfig: async (formType: 'payslip-cars' | 'candidate-rater') => {
    return apiFetch(`/forms/${formType}/config`, { skipAuth: true }) as Promise<any>;
  },

  getFormSubmissions: async (filters?: { formType?: string; status?: string }) => {
    const params = new URLSearchParams();
    if (filters?.formType) params.set('formType', filters.formType);
    if (filters?.status) params.set('status', filters.status);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiFetch(`/forms/admin/submissions${query}`, { admin: true }) as Promise<any[]>;
  },

  updateFormSubmission: async (id: string, data: { status?: string; adminNotes?: string; trainingGroupId?: string }) => {
    return apiFetch(`/forms/admin/submissions/${id}`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  getCandidateAdminConfig: async () => {
    return apiFetch('/forms/admin/candidate-rater/config', { admin: true }) as Promise<any>;
  },

  createCandidateTrainingGroup: async (data: any) => {
    return apiFetch('/forms/admin/candidate-rater/training-groups', {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  updateCandidateTrainingGroup: async (id: string, data: any) => {
    return apiFetch(`/forms/admin/candidate-rater/training-groups/${id}`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  deleteCandidateTrainingGroup: async (id: string) => {
    return apiFetch(`/forms/admin/candidate-rater/training-groups/${id}`, {
      method: 'DELETE',
      admin: true,
    }) as Promise<any>;
  },

  getPayslipAdminConfig: async () => {
    return apiFetch('/forms/admin/payslip-cars/config', { admin: true }) as Promise<any>;
  },

  updatePayslipSettings: async (data: any) => {
    return apiFetch('/forms/admin/payslip-cars/settings', {
      method: 'PUT',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  createPayslipResource: async (resourceType: 'guide-agent' | 'receptionist', data: any) => {
    return apiFetch(`/forms/admin/payslip-cars/resources/${resourceType}`, {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  updatePayslipResource: async (resourceType: 'guide-agent' | 'receptionist', id: string, data: any) => {
    return apiFetch(`/forms/admin/payslip-cars/resources/${resourceType}/${id}`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  deletePayslipResource: async (resourceType: 'guide-agent' | 'receptionist', id: string) => {
    return apiFetch(`/forms/admin/payslip-cars/resources/${resourceType}/${id}`, {
      method: 'DELETE',
      admin: true,
    }) as Promise<any>;
  },

  getReceiptLicenses: async () => {
    return apiFetch('/receipts/admin/licenses', { admin: true }) as Promise<any[]>;
  },

  getReceiptLicenseStats: async () => {
    return apiFetch('/receipts/admin/stats', { admin: true }) as Promise<any>;
  },

  getReceiptLabUsers: async () => {
    return apiFetch('/receipts/admin/receiptlab-users', { admin: true }) as Promise<any[]>;
  },

  createReceiptLicense: async (data: { expiresAt?: string; assignedEmail?: string; notes?: string }) => {
    return apiFetch('/receipts/admin/licenses', {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  updateReceiptLicense: async (id: string, data: { status?: string; expiresAt?: string; assignedEmail?: string; notes?: string }) => {
    return apiFetch(`/receipts/admin/licenses/${id}`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify(data),
    }) as Promise<any>;
  },

  deleteReceiptLicense: async (id: string) => {
    return apiFetch(`/receipts/admin/licenses/${id}`, {
      method: 'DELETE',
      admin: true,
    }) as Promise<any>;
  },

  getUsers: async () => {
    const users = await apiFetch('/users', { admin: true }) as any[];
    return users.map(mapBackendUser);
  },

  updateVip: async (id: string, level: number) => {
    const user = await apiFetch(`/admin/users/${id}/vip/${level}`, { method: 'PUT', admin: true }) as any;
    return mapBackendUser(user);
  },

  suspendUser: async (id: string, isActive?: boolean) => {
    const user = await apiFetch(`/users/${id}/suspend`, {
      method: 'PUT',
      admin: true,
      body: typeof isActive === 'boolean' ? JSON.stringify({ isActive }) : undefined,
    }) as any;
    return mapBackendUser(user);
  },

  resetUserTwoFactor: async (id: string) => {
    const user = await apiFetch(`/users/${id}/reset-2fa`, {
      method: 'PUT',
      admin: true,
    }) as any;
    return mapBackendUser(user);
  },

  updateUser: async (id: string, data: any) => {
    const user = await apiFetch(`/admin/users/${id}`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
    return mapBackendUser(user);
  },

  setUserPayoutMethodAccess: async (id: string, payoutMethodAccess: { crypto: boolean; mobile: boolean; bank: boolean }) => {
    const user = await apiFetch(`/admin/users/${id}/payout-access`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify(payoutMethodAccess),
    }) as any;
    return mapBackendUser(user);
  },

  deleteUser: async (id: string) => {
    return apiFetch(`/users/${id}`, { method: 'DELETE', admin: true }) as any;
  },

  // ─── Balance / Profit / Bonus ───
  adjustBalance: async (id: string, amount: number, reason?: string) => {
    return apiFetch(`/admin/users/${id}/balance`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify({ amount, reason }),
    }) as any;
  },

  setBalance: async (id: string, balance: number, reason?: string) => {
    const user = await apiFetch(`/admin/users/${id}/set-balance`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify({ balance, reason }),
    }) as any;
    return mapBackendUser(user);
  },

  setFrozenBalance: async (id: string, frozenBalance: number, reason?: string) => {
    const user = await apiFetch(`/admin/users/${id}/frozen-balance`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify({ frozenBalance, reason }),
    }) as any;
    return mapBackendUser(user);
  },

  adjustProfit: async (id: string, amount: number, reason?: string) => {
    return apiFetch(`/admin/users/${id}/profit`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify({ amount, reason }),
    }) as any;
  },

  grantBonus: async (id: string, amount: number, reason?: string) => {
    return apiFetch(`/admin/users/${id}/bonus`, {
      method: 'POST',
      admin: true,
      body: JSON.stringify({ amount, reason }),
    }) as any;
  },

  // ─── Notifications admin ───
  notifyUser: async (id: string, title: string, message: string, type = 'info') => {
    return apiFetch(`/admin/users/${id}/notify`, {
      method: 'POST',
      admin: true,
      body: JSON.stringify({ title, message, type }),
    }) as any;
  },

  notifyAll: async (title: string, message: string, type = 'info') => {
    return apiFetch('/admin/notify-all', {
      method: 'POST',
      admin: true,
      body: JSON.stringify({ title, message, type }),
    }) as any;
  },

  getMyTeam: async () => {
    return apiFetch('/users/me/team') as any;
  },

  getUserTeamAdmin: async (id: string) => {
    return apiFetch(`/users/${id}/team`, { admin: true }) as any;
  },

  getMyPerformance: async () => {
    return apiFetch('/users/me/performance') as any;
  },

  claimSalary: async () => {
    return apiFetch('/users/me/salary/claim', { method: 'POST' }) as any;
  },

  getUserDailyScoreAdmin: async (id: string) => {
    return apiFetch(`/admin/users/${id}/daily-score`, { admin: true }) as any;
  },

  setUserDailyScoreAdmin: async (id: string, score: number, note?: string) => {
    return apiFetch(`/admin/users/${id}/daily-score`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify({ score, note }),
    }) as any;
  },

  getReferralStats: async () => {
    return apiFetch('/users/referrals/stats', { admin: true }) as any;
  },

  getReferralCodes: async () => {
    return apiFetch('/users/referrals/codes', { admin: true }) as any;
  },

  getReferralWorkdayTemplates: async () => {
    return apiFetch('/users/referrals/workday-templates', { admin: true }) as any;
  },

  saveReferralWorkdayTemplates: async (templates: any[]) => {
    return apiFetch('/users/referrals/workday-templates', {
      method: 'PUT',
      admin: true,
      body: JSON.stringify({ templates }),
    }) as any;
  },

  createReferralCode: async (data: { code?: string; label?: string; active?: boolean }) => {
    return apiFetch('/users/referrals/codes', {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  updateReferralCode: async (code: string, data: { code?: string; label?: string; active?: boolean }) => {
    return apiFetch(`/users/referrals/codes/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  deleteReferralCode: async (code: string) => {
    return apiFetch(`/users/referrals/codes/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      admin: true,
    }) as any;
  },

  createFakeReferralMember: async (code: string, data: { username: string; operations: number; reviewCompleted?: number; reviewTotal?: number; negativeAmount?: number; priorityPosition?: number; balance: number; totalProfit?: number; todayProfit?: number; dailyScore?: number; deposits?: number[]; withdrawals?: number[]; vipLevel?: number; kycStatus?: string }) => {
    return apiFetch(`/users/referrals/codes/${encodeURIComponent(code)}/fake-members`, {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  updateFakeReferralMember: async (code: string, memberId: string, data: { username?: string; operations?: number; reviewCompleted?: number; reviewTotal?: number; negativeAmount?: number; priorityPosition?: number; balance?: number; totalProfit?: number; todayProfit?: number; dailyScore?: number; deposits?: number[]; withdrawals?: number[]; vipLevel?: number; kycStatus?: string; isActive?: boolean }) => {
    return apiFetch(`/users/referrals/codes/${encodeURIComponent(code)}/fake-members/${encodeURIComponent(memberId)}`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  deleteFakeReferralMember: async (code: string, memberId: string) => {
    return apiFetch(`/users/referrals/codes/${encodeURIComponent(code)}/fake-members/${encodeURIComponent(memberId)}`, {
      method: 'DELETE',
      admin: true,
    }) as any;
  },

  sendReferralTeamBonus: async (code: string, data: { amount: number; title: string; message: string }) => {
    return apiFetch(`/users/referrals/codes/${encodeURIComponent(code)}/bonus`, {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  getMyTrades: async () => {
    return apiFetch('/trades') as any;
  },

  getMyAssignedProductOrders: async () => {
    return apiFetch('/trades/assigned-orders') as any;
  },

  getAllTrades: async () => {
    return apiFetch('/trades/all', { admin: true }) as any;
  },

  buyTrade: async (data: any) => {
    analytics.trackTradeBuy(data.tradeId, data.title || '', data.totalCost || 0, data.lots || 0);
    return apiFetch('/trades/buy', {
      method: 'POST',
      body: JSON.stringify(data),
    }) as any;
  },

  fulfillTrade: async (id: string) => {
    analytics.trackTradeFulfill(id);
    return apiFetch(`/trades/${id}/fulfill`, { method: 'POST' }) as any;
  },

  approveTrade: async (id: string) => {
    return apiFetch(`/trades/${id}/approve`, { method: 'PUT', admin: true }) as any;
  },

  getTransactions: async () => {
    return apiFetch('/wallet/transactions') as any;
  },

  getPaymentMethods: async () => {
    return apiFetch('/wallet/payment-methods') as any;
  },

  createPaymentMethod: async (data: any) => {
    return apiFetch('/wallet/payment-methods', {
      method: 'POST',
      body: JSON.stringify(data),
    }) as any;
  },

  updatePaymentMethod: async (id: string, data: any) => {
    return apiFetch(`/wallet/payment-methods/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }) as any;
  },

  deletePaymentMethod: async (id: string) => {
    return apiFetch(`/wallet/payment-methods/${id}`, { method: 'DELETE' }) as any;
  },

  getAllTransactions: async () => {
    return apiFetch('/wallet/transactions/all', { admin: true }) as any;
  },

  deposit: async (data: any) => {
    analytics.trackDepositRequest(data.amount, data.method);
    return apiFetch('/wallet/deposit', {
      method: 'POST',
      body: JSON.stringify(data),
    }) as any;
  },

  uploadDepositProof: async (dataUrl: string) => {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
    const body = new FormData();
    body.append('proof', new File([blob], `deposit-proof.${extension}`, {
      type: blob.type || 'image/jpeg',
    }));
    return apiFetch('/wallet/deposit-proof', {
      method: 'POST',
      body,
    }) as Promise<{ proofUrl: string }>;
  },

  withdraw: async (data: any) => {
    analytics.trackWithdrawRequest(data.amount, data.method);
    return apiFetch('/wallet/withdraw', {
      method: 'POST',
      body: JSON.stringify(data),
    }) as any;
  },

  approveTransaction: async (id: string, amount?: number, txHash?: string) => {
    return apiFetch(`/wallet/transactions/${id}/approve`, {
      method: 'PUT',
      admin: true,
      body: JSON.stringify({
        ...(amount !== undefined ? { amount } : {}),
        ...(txHash ? { txHash } : {}),
      }),
    }) as any;
  },

  rejectTransaction: async (id: string) => {
    return apiFetch(`/wallet/transactions/${id}/reject`, { method: 'PUT', admin: true }) as any;
  },

  submitKyc: async (data: any) => {
    analytics.trackKycSubmit();
    return apiFetch('/kyc/submit', {
      method: 'POST',
      body: JSON.stringify(data),
    }) as any;
  },

  uploadKycDocument: async (dataUrl: string, kind: string) => {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
    const body = new FormData();
    body.append('file', new File([blob], `kyc-${kind}.${extension}`, {
      type: blob.type || 'image/jpeg',
    }));
    body.append('kind', kind);
    return apiFetch('/kyc/upload', {
      method: 'POST',
      body,
    }) as Promise<{ url: string }>;
  },

  getKycStatus: async () => {
    return apiFetch('/kyc/status') as any;
  },

  getAllKyc: async () => {
    return apiFetch('/kyc/all', { admin: true }) as any;
  },

  getKycDocuments: async (id: string) => {
    return apiFetch(`/kyc/${id}/documents`, { admin: true }) as Promise<{
      id: string;
      uploads: { doc1: string; doc2: string; selfie: string };
    }>;
  },

  approveKyc: async (id: string) => {
    return apiFetch(`/kyc/${id}/approve`, { method: 'PUT', admin: true }) as any;
  },

  rejectKyc: async (id: string, notes?: string) => {
    return apiFetch(`/kyc/${id}/reject`, {
      method: 'PUT',
      admin: true,
      body: JSON.stringify({ notes }),
    }) as any;
  },

  revokeKyc: async (id: string) => {
    return apiFetch(`/kyc/${id}/revoke`, { method: 'PUT', admin: true }) as any;
  },

  getStats: async () => {
    return apiFetch('/admin/stats', { admin: true }) as any;
  },

  getRevenueData: async () => {
    return apiFetch('/admin/revenue', { admin: true }) as any;
  },

  getVipUpgrades: async () => {
    return apiFetch('/admin/vip-upgrades', { admin: true }) as any;
  },

  getMyVipUpgrades: async () => {
    return apiFetch('/vip-upgrades/me') as any;
  },

  createVipUpgrade: async (data: any) => {
    return apiFetch('/vip-upgrades', {
      method: 'POST',
      body: JSON.stringify(data),
    }) as any;
  },

  approveVip: async (id: string) => {
    return apiFetch(`/admin/vip-upgrades/${id}/approve`, { method: 'PUT', admin: true }) as any;
  },

  rejectVip: async (id: string) => {
    return apiFetch(`/admin/vip-upgrades/${id}/reject`, { method: 'PUT', admin: true }) as any;
  },

  getTickets: async () => {
    const tickets = await apiFetch('/admin/tickets', { admin: true }) as any[];
    return tickets.map(mapBackendTicket);
  },

  getMyTickets: async () => {
    const tickets = await apiFetch('/support/tickets') as any[];
    return tickets.map(mapBackendTicket);
  },

  createTicket: async (data: any) => {
    analytics.trackTicketCreate(data.subject);
    const ticket = await apiFetch('/support/tickets', {
      method: 'POST',
      body: JSON.stringify(data),
    }) as any;
    return mapBackendTicket(ticket);
  },

  updateTicketStatus: async (id: string, status: string) => {
    const ticket = await apiFetch(`/admin/tickets/${id}/status`, {
      method: 'PUT',
      admin: true,
      body: JSON.stringify({ status }),
    }) as any;
    return mapBackendTicket(ticket);
  },

  replyTicket: async (id: string, reply: string) => {
    return apiFetch(`/admin/tickets/${id}/reply`, {
      method: 'PUT',
      admin: true,
      body: JSON.stringify({ reply }),
    }) as any;
  },

  closeTicket: async (id: string) => {
    return apiFetch(`/admin/tickets/${id}/close`, { method: 'PUT', admin: true }) as any;
  },

  // ─── ADMIN wallet management (requires admin token) ───
  getAdminWallets: async () => {
    return apiFetch('/admin/wallets', { admin: true }) as any;
  },

  getUserPaymentMethodsAdmin: async (id: string) => {
    return apiFetch(`/admin/users/${id}/payment-methods`, { admin: true }) as any;
  },

  updateUserPaymentMethodAdmin: async (userId: string, methodId: string, data: any) => {
    return apiFetch(`/admin/users/${userId}/payment-methods/${methodId}`, {
      method: 'PUT',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  deleteUserPaymentMethodAdmin: async (userId: string, methodId: string) => {
    return apiFetch(`/admin/users/${userId}/payment-methods/${methodId}`, {
      method: 'DELETE',
      admin: true,
    }) as any;
  },

  getAssignedProductOrders: async () => {
    return apiFetch('/admin/product-orders', { admin: true }) as any;
  },

  getUserAssignedProductOrders: async (id: string) => {
    return apiFetch(`/admin/users/${id}/product-orders`, { admin: true }) as any;
  },

  getMyCampaignSequencePreview: async () => {
    return apiFetch('/trades/sequence-preview') as any;
  },

  previewUserProductOrders: async (id: string, data: { sequencePosition: number; overridePrice: number }) => {
    return apiFetch(`/admin/users/${id}/product-orders/preview`, {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  assignProductOrder: async (data: any) => {
    return apiFetch('/admin/product-orders', {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  cancelAssignedProductOrder: async (id: string) => {
    return apiFetch(`/admin/product-orders/${id}/cancel`, { method: 'PUT', admin: true }) as any;
  },

  resetUserOrders: async (id: string) => {
    return apiFetch(`/admin/users/${id}/orders/reset`, { method: 'PUT', admin: true }) as any;
  },

  clearNegativeOrder: async (id: string) => {
    return apiFetch(`/admin/users/${id}/orders/clear-negative`, { method: 'PUT', admin: true }) as any;
  },

  addAdminWallet: async (data: any) => {
    return apiFetch('/admin/wallets', {
      method: 'POST',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  updateAdminWallet: async (id: string, data: any) => {
    return apiFetch(`/admin/wallets/${id}`, {
      method: 'PUT',
      admin: true,
      body: JSON.stringify(data),
    }) as any;
  },

  deleteAdminWallet: async (id: string) => {
    return apiFetch(`/admin/wallets/${id}`, { method: 'DELETE', admin: true }) as any;
  },

  // ─── PUBLIC payment methods — accessible by any authenticated user ───
  // Requires a backend route: GET /payment-methods (no admin flag)
  getPublicPaymentMethods: async () => {
    return apiFetch('/payment-methods') as any;
  },

  getPublicPayoutMethodTypes: async () => {
    return apiFetch('/payment-methods/types') as any;
  },
};

export default api;
