import { accountLocalStorage } from '@/services/account-context';
import { useSearchParams } from 'react-router-dom';
﻿import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { AnimatePresence, motion } from 'framer-motion';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SupplyOffer, TradeOpportunity, VipUpgradeRequest } from '@/types';
import { AdminUserFinancePanel, AdminBroadcastPanel } from '@/features/wallet/components/AdminUserFinancePanel';
import {
  CRYPTO_COINS,
  getStoredVipLevels,
  getUserTransactions,
  getVipUpgrades,
  updateVipUpgrade,
} from '@/data/store';
import {
  deleteAdminProductRecord,
  getAdminProductRecords,
  getDashboardProductIds,
  getHiddenProductIds,
  getProductCatalogIssue,
  getProductCatalog,
  hideProductRecord,
  PRODUCT_CATEGORIES,
  saveAdminProductRecord,
  saveDashboardProductIds,
  type AdminProductRecord,
} from '@/data/product-lot-catalog';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Camera,
  Package,
  ListChecks,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Crown,
  Database,
  DollarSign,
  Edit3,
  Gift,
  ImageIcon,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Smartphone,
  Trash2,
  TrendingUp,
  Trophy,
  Unlock,
  Upload,
  UserCheck,
  Users,
  UserX,
  Wallet,
  X,
  Zap,
} from 'lucide-react';

export function AdminDashboard({ stats, revenueData, users, usersSource, usersError }: { stats: any; revenueData: any[]; users: any[]; usersSource?: 'backend' | 'local'; usersError?: string }) {
  const statCards = [
    { label: 'Total Users', value: stats.totalUsers.toLocaleString(), meta: 'Real accounts', icon: Users, color: 'text-[#0066ff]', bg: 'bg-[#0066ff]/10' },
    { label: 'Active Users', value: stats.activeUsers.toLocaleString(), meta: 'Not suspended', icon: UserCheck, color: 'text-[#00f5be]', bg: 'bg-[#00f5be]/10' },
    { label: 'Total Balance', value: `$${stats.totalBalance.toLocaleString()}`, meta: 'Approved funds', icon: DollarSign, color: 'text-[var(--accent-primary)]', bg: 'bg-[var(--accent-primary)]/10' },
    { label: 'Total Profit', value: `$${stats.totalProfit.toLocaleString()}`, meta: 'Credited profit', icon: TrendingUp, color: 'text-[#00f5be]', bg: 'bg-[#00f5be]/10' },
    { label: 'Pending KYC', value: stats.pendingKyc.toString(), meta: 'Needs review', icon: Shield, color: 'text-[#ffd700]', bg: 'bg-[#ffd700]/10' },
    { label: 'Open Tickets', value: stats.openTickets.toString(), meta: 'Support queue', icon: MessageCircle, color: 'text-[#9130ff]', bg: 'bg-[#9130ff]/10' },
    { label: 'Suspended', value: stats.suspendedUsers.toString(), meta: 'Restricted', icon: UserX, color: 'text-[#ff4c56]', bg: 'bg-[#ff4c56]/10' },
    { label: 'Avg Balance', value: `$${stats.avgBalance.toLocaleString()}`, meta: 'Per user', icon: BarChart3, color: 'text-[#06daf6]', bg: 'bg-[#06daf6]/10' },
  ];
  const getStatusBadge = (s: string) => s === 'active' ? 'bg-[#00f5be]/15 text-[#00f5be]' : s === 'suspended' ? 'bg-[#ff4c56]/15 text-[#ff4c56]' : 'bg-[#ffd700]/15 text-[#ffd700]';

  return (
    <div className="space-y-6">
      {usersSource === 'local' && usersError && (
        <div className="rounded-xl border border-[#ffd700]/20 bg-[#ffd700]/10 px-4 py-3 text-xs text-[#ffd700]">
          Backend users unavailable. Showing local fallback. {usersError}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5 hover:border-white/[0.1] transition-all">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center`}><card.icon size={20} className={card.color} /></div>
              <span className="text-[10px] font-medium text-[var(--text-muted)]">{card.meta}</span>
            </div>
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">{card.label}</p>
          </motion.div>
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="xl:col-span-2 bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div><h3 className="font-semibold text-sm">Revenue Overview</h3><p className="text-xs text-[var(--text-muted)]">Platform revenue over time</p></div>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs><linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c9a227" stopOpacity={0.3}/><stop offset="100%" stopColor="#c9a227" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#7b787a' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#7b787a' }} axisLine={false} tickLine={false} tickFormatter={v => `$${v/1000}k`} />
                <Tooltip contentStyle={{ background: '#262124', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, fontSize: 12 }} formatter={(v: any) => [`$${v.toLocaleString()}`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke="#c9a227" strokeWidth={2} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
          <h3 className="font-semibold text-sm mb-4">Recent Users</h3>
          <div className="space-y-3">
            {users.length === 0 && (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 text-center">
                <p className="text-sm text-[var(--text-secondary)]">No real users yet.</p>
                <p className="text-[10px] text-[var(--text-muted)] mt-1">New accounts will appear here after registration, KYC, or wallet activity.</p>
              </div>
            )}
            {users.map(u => (
              <div key={u.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/[0.03] transition-colors">
                {u.avatar ? (
                  <div className="w-9 h-9 rounded-full overflow-hidden border border-white/10 flex-shrink-0"><img src={u.avatar} alt={u.username || u.name || 'User'} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} /></div>
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[var(--accent-primary)]/15 flex items-center justify-center text-[var(--accent-primary)] font-bold text-xs flex-shrink-0">{String(u.username || u.name || u.email || 'U').charAt(0)}</div>
                )}
                <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{u.username || u.name}</p><p className="text-[10px] text-[var(--text-muted)]">{u.email || u.country || 'No email'} &bull; VIP{u.vip}</p></div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${getStatusBadge(u.status)}`}>{u.status}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}




export function AdminUsersPage({ users, usersSource = 'local', usersError = '', onSuspend, onDelete, onVipUpdate, onUserUpdate }: { users: any[]; usersSource?: 'backend' | 'local'; usersError?: string; onSuspend: (id: string, isActive?: boolean) => void | Promise<void>; onDelete: (id: string) => void | Promise<void>; onVipUpdate: (id: string, level: number) => Promise<any>; onUserUpdate: (id: string, data: any) => Promise<any> }) {
  const [search, setSearch] = useState('');
const [statusFilter, setStatusFilter] = useState('all');
const [kycFilter, setKycFilter] = useState('all');
const [sortField, setSortField] = useState('createdAt');
const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [trainingSearchParams, setTrainingSearchParams] = useSearchParams();
  useEffect(() => {
    const id = trainingSearchParams.get('userId');
    const target = users.find(item => item.id === id);
    if (target) { setSelectedUser(target); setTrainingSearchParams({}, { replace: true }); }
  }, [users, trainingSearchParams, setTrainingSearchParams]);

  useEffect(() => {
    setSelectedUser(current => {
      if (!current?.id) return current;
      const fresh = users.find(user => user.id === current.id);
      return fresh ? { ...current, ...fresh } : current;
    });
  }, [users]);

  const filtered = users.filter(u => {
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    if (kycFilter !== 'all' && u.kycStatus !== kycFilter) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return String(u.username || u.name || '').toLowerCase().includes(q) || String(u.email || '').toLowerCase().includes(q) || String(u.country || '').toLowerCase().includes(q);
  }).sort((a, b) => {
    const va = a[sortField], vb = b[sortField];
    if (typeof va === 'string') return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
    return sortDir === 'asc' ? (Number(va) || 0) - (Number(vb) || 0) : (Number(vb) || 0) - (Number(va) || 0);
  });

    const getStatusBadge = (s: string) => s === 'active' ? 'bg-[#00f5be]/15 text-[#00f5be]' : s === 'suspended' ? 'bg-[#ff4c56]/15 text-[#ff4c56]' : 'bg-[#ffd700]/15 text-[#ffd700]';
    const getKycBadge = (s: string) => s === 'approved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : s === 'pending' ? 'bg-[#ffd700]/15 text-[#ffd700]' : s === 'rejected' ? 'bg-[#ff4c56]/15 text-[#ff4c56]' : 'bg-white/5 text-[var(--text-muted)]';

    const handleUserUpdate = async (id: string, data: any) => {
    const updated = await onUserUpdate(id, data);
  setSelectedUser(prev => prev && prev.id === id ? { ...prev, ...updated } : prev);
  return updated;
};

  const handleVipUpdate = async (id: string, level: number) => {
  const updated = await onVipUpdate(id, level);
  setSelectedUser(prev => prev && prev.id === id ? { ...prev, ...updated, vip: level, vipLevel: level } : prev);
  return updated;
};



  return (
    <div className="space-y-4">
      <div className={`rounded-xl border px-4 py-3 text-xs ${!usersError && usersSource === 'backend' ? 'border-[#00f5be]/20 bg-[#00f5be]/10 text-[#00f5be]' : 'border-[#ffd700]/20 bg-[#ffd700]/10 text-[#ffd700]'}`}>
        {usersError || 'User list updates automatically every 30 seconds.'}
      </div>
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users by username, email, country..." className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#221d21] border border-white/[0.06] rounded-lg" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2.5 text-sm bg-[#221d21] border border-white/[0.06] rounded-lg">
          <option value="all">All Status</option><option value="active">Active</option><option value="suspended">Suspended</option>
        </select>
        <select value={kycFilter} onChange={e => setKycFilter(e.target.value)} className="px-3 py-2.5 text-sm bg-[#221d21] border border-white/[0.06] rounded-lg">
          <option value="all">All KYC</option><option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="not_submitted">Not Submitted</option>
        </select>
      </div>
      <p className="text-xs text-[var(--text-muted)]">{usersError && users.length === 0 ? 'User count unavailable' : `${filtered.length} of ${users.length} users`}</p>

      {/* Desktop Table */}
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.06]">
                {[
                  { key: 'username', label: 'User' },
                  { key: 'vip', label: 'VIP' },
                  { key: 'balance', label: 'Balance' },
                  { key: 'frozenBalance', label: 'Frozen' },
                  { key: 'sequenceCompleted', label: 'Sequence' },
                  { key: 'totalProfit', label: 'Profit' },
                  { key: 'kycStatus', label: 'KYC' },
                  { key: 'status', label: 'Status' },
                  { key: 'createdAt', label: 'Joined' },
                ].map(col => (
                  <th key={col.key} onClick={() => { setSortField(col.key); setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }}
                    className="px-4 py-3 text-left text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider cursor-pointer hover:text-white select-none">
                    <span className="flex items-center gap-1">{col.label} {sortField === col.key && (sortDir === 'asc' ? <ChevronLeft size={10} className="rotate-90" /> : <ChevronLeft size={10} className="-rotate-90" />)}</span>
                  </th>
                ))}
                <th className="px-4 py-3 text-right text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors cursor-pointer" onClick={() => setSelectedUser(u)}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {u.avatar ? (
                  <div className="w-9 h-9 rounded-full overflow-hidden border border-white/10 flex-shrink-0"><img src={u.avatar} alt={u.username || u.name || 'User'} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} /></div>
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[var(--accent-primary)]/15 flex items-center justify-center text-[var(--accent-primary)] font-bold text-xs flex-shrink-0">{String(u.username || u.name || u.email || 'U').charAt(0)}</div>
                )}
                      <div>
                        <p className="text-sm font-medium">{u.username || u.name || 'User'}</p>
                        <p className="text-[10px] text-[var(--text-muted)]">{u.email}</p>
                        {u.isDefaultTeamUser && <p className="mt-0.5 inline-flex rounded-full bg-[#9130ff]/10 px-2 py-0.5 text-[9px] font-bold text-[#9130ff]">Default team user</p>}
                        {u.legalName && <p className="text-[10px] text-[var(--text-muted)]">KYC: {u.legalName}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><span className="text-xs font-bold accent-text-gradient">VIP{u.vip}</span></td>
                  <td className={`px-4 py-3 text-sm font-semibold ${(Number(u.balance) || 0) < 0 ? 'text-[#ff4c56]' : 'text-white'}`}>
                    ${(Number(u.balance) || 0).toLocaleString()}
                  </td>
                  <td className={`px-4 py-3 text-sm font-semibold ${(Number(u.frozenBalance) || 0) > 0 ? 'text-[#06daf6]' : 'text-[var(--text-muted)]'}`}>
                    ${(Number(u.frozenBalance) || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 min-w-[130px]">
                    {(() => {
                      const vipLevel = Number(u.vipLevel ?? u.vip ?? 0) || 0;
                      const completed = Math.max(0, Number(u.sequenceCompleted) || 0);
                      const total = getAdminSequenceTotal(vipLevel, u.sequenceTotal);
                      const active = Math.max(0, Number(u.sequenceActive) || 0);
                      const current = Math.max(completed, Math.min(total, Number(u.sequenceCurrent) || completed + (active > 0 ? 1 : 0)));
                      const percent = Math.min(100, Math.round((completed / total) * 100));
                      return (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white">Sequence 1: {completed}/{total}</span>
                            {active > 0 && <span className="rounded-full bg-[#0066ff]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#0066ff]">active</span>}
                          </div>
                          <p className="text-[9px] text-[var(--text-muted)]">
                            {active > 0 ? `Campaign #${current} pending completion` : `${completed}/${total} completed`}
                          </p>
                          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-[#9130ff] to-[#06daf6]" style={{ width: `${percent}%` }} />
                          </div>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--success-green)]">${(Number(u.totalProfit) || 0).toLocaleString()}</td>
                  <td className="px-4 py-3"><span className={`text-[10px] px-2 py-0.5 rounded-full ${getKycBadge(u.kycStatus)}`}>{u.kycStatus}</span></td>
                  <td className="px-4 py-3"><span className={`text-[10px] px-2 py-0.5 rounded-full ${getStatusBadge(u.status)}`}>{u.status}</span></td>
                  <td className="px-4 py-3 text-xs text-[var(--text-muted)]">{u.joinDate}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                      <button onClick={() => onSuspend(u.id, u.status === 'suspended')} className={`p-1.5 rounded-lg ${u.status === 'active' ? 'hover:bg-[#ffd700]/15 text-[#ffd700]' : 'hover:bg-[#00f5be]/15 text-[#00f5be]'} transition-colors`} title={u.status === 'active' ? 'Suspend' : 'Activate'}>
                        {u.status === 'active' ? <Lock size={14} /> : <Unlock size={14} />}
                      </button>
                      <button onClick={() => onDelete(u.id)} className="p-1.5 rounded-lg hover:bg-[#ff4c56]/15 text-[#ff4c56] transition-colors" title="Delete"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <div className="p-8 text-center text-sm text-[var(--text-muted)]">{usersError ? 'The user list could not be loaded. Please try again shortly.' : 'No users found matching your filters.'}</div>}
      </div>

      {/* User Detail Modal - fully editable */}
      {selectedUser && (
        <UserDetailModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onSuspend={onSuspend}
          onDelete={onDelete}
          onVipUpdate={handleVipUpdate}
          onUserUpdate={handleUserUpdate}
          allUsers={users}
        />
      )}
    </div>
  );
}

function getAdminSequenceTotal(vipLevel: number, rawTotal?: unknown) {
  const configured = Number(getStoredVipLevels().find(level => Number(level.level) === vipLevel)?.maxDailyOrders) || 0;
  const raw = Number(rawTotal) || 0;
  if (configured > 1) return Math.floor(configured);
  if (raw > 1) return Math.floor(raw);
  return vipLevel === 0 ? 10 : vipLevel === 1 ? 15 : vipLevel === 2 ? 20 : vipLevel === 3 ? 25 : 35;
}

function getAdminFrozenBalance(raw: any) {
  const direct = Number(raw?.frozenBalance);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const fallback = Number(raw?.frozenAmount ?? raw?.frozenFunds ?? raw?.reservedBalance ?? raw?.lockedBalance);
  if (Number.isFinite(fallback) && fallback > 0) return fallback;
  const metadataFrozen = Number(raw?.metadata?.frozenBalance ?? raw?.metadata?.frozenAmount);
  return Number.isFinite(metadataFrozen) && metadataFrozen > 0 ? metadataFrozen : 0;
}

function normalizeAdminUser(raw: any) {
  const vipLevel = Number(raw?.vipLevel ?? raw?.vip ?? 0) || 0;
  const status = raw?.status || (raw?.isActive === false ? 'suspended' : 'active');
  const kycStatus = raw?.kycStatus || (raw?.kycVerified ? 'approved' : 'not_submitted');
  const rawPayoutAccess = normalizeAdminPayoutMethodAccess(raw?.payoutMethodAccess);
  const sequenceTotal = getAdminSequenceTotal(vipLevel, raw?.sequenceTotal ?? raw?.currentSequenceTotal);
  const sequenceCompleted = Math.max(0, Math.min(sequenceTotal, Number(raw?.sequenceCompleted ?? raw?.currentSequenceCompleted) || 0));
  const sequenceActive = Math.max(0, Number(raw?.sequenceActive ?? raw?.currentSequenceActive) || 0);
  const sequenceCurrent = Math.max(
    sequenceCompleted,
    Math.min(sequenceTotal, Number(raw?.sequenceCurrent) || sequenceCompleted + (sequenceActive > 0 ? 1 : 0)),
  );
  const payoutMethodAccess = {
    crypto: rawPayoutAccess.crypto,
    mobile: rawPayoutAccess.mobile,
    bank: rawPayoutAccess.bank,
  };

  return {
    ...raw,
    id: raw?.id || raw?._id || raw?.email || crypto.randomUUID(),
    username: raw?.username || raw?.name || raw?.email?.split('@')[0] || 'User',
    name: raw?.name || raw?.username || raw?.email?.split('@')[0] || 'User',
    email: raw?.email || '',
    phone: raw?.phone || '',
    country: raw?.country || '',
    vip: vipLevel,
    vipLevel,
    status,
    isActive: status !== 'suspended',
    isDefaultTeamUser: raw?.isDefaultTeamUser === true,
    kycStatus,
    kycVerified: kycStatus === 'approved',
    balance: Number(raw?.balance) || 0,
    frozenBalance: getAdminFrozenBalance(raw),
    totalProfit: Number(raw?.totalProfit) || 0,
    todayProfit: Number(raw?.todayProfit) || 0,
    sequenceCompleted,
    sequenceActive,
    sequenceCurrent,
    sequenceTotal,
    sequenceProgress: raw?.sequenceProgress || `${sequenceCompleted}/${sequenceTotal}`,
    operationsOverride: raw?.operationsOverride ?? null,
    payoutMethodAccess,
    joinDate:
      raw?.joinDate ||
      raw?.createdAt?.slice?.(0, 10) ||
      raw?.created_at?.slice?.(0, 10) ||
      'N/A',
    lastLogin:
      raw?.lastLogin ||
      raw?.lastLoginAt ||
      raw?.updatedAt?.slice?.(0, 10) ||
      'Never',
  };
}

function normalizeAdminPayoutMethodAccess(value: any) {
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




export function UserDetailModal({ user: initialUser, onClose, onSuspend, onDelete, onVipUpdate, onUserUpdate, allUsers }: { user: any; onClose: () => void; onSuspend: (id: string, isActive?: boolean) => void | Promise<void>; onDelete: (id: string) => void | Promise<void>; onVipUpdate: (id: string, level: number) => Promise<any>; onUserUpdate: (id: string, data: any) => Promise<any>; allUsers: any[] }) {
  const [user, setUser] = useState(initialUser);
  const [editMode, setEditMode] = useState(false);
  const [showVipModal, setShowVipModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'finance' | 'team' | 'product' | 'notify'>('info');
  const [newVipLevel, setNewVipLevel] = useState(user.vip);
  const [saveError, setSaveError] = useState('');
  const [savingUser, setSavingUser] = useState(false);
  const [savingPayoutAccess, setSavingPayoutAccess] = useState(false);
  const [resettingTwoFactor, setResettingTwoFactor] = useState(false);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError, setTeamError] = useState('');
  const [assignedOrders, setAssignedOrders] = useState<any[]>([]);
  const [assignedOrdersLoading, setAssignedOrdersLoading] = useState(false);
  const [assignedOrderError, setAssignedOrderError] = useState('');
  const [assignedPreview, setAssignedPreview] = useState<{
    currentBalance: number;
    nextExecutionPosition: number;
    sequenceTotal: number;
    positions: { sequencePosition: number; balanceBeforeBuy: number; balanceAfterBuy: number; projectedNegativeBalance: number; profitMultiplier: number; profit: { netProfit: number }; balanceAfterFulfill: number }[];
  } | null>(null);
  const [assignedPreviewLoading, setAssignedPreviewLoading] = useState(false);
  const [desiredNegativeAmount, setDesiredNegativeAmount] = useState('');
  const [assignedCatalogVipFilter, setAssignedCatalogVipFilter] = useState<'all' | '0' | '1' | '2' | '3' | '4'>('all');
  const [assignedCatalogSearch, setAssignedCatalogSearch] = useState('');
  const [vipLevels, setVipLevels] = useState(() => getStoredVipLevels());
  const [assignedOrderForm, setAssignedOrderForm] = useState({
    title: '',
    category: '',
    vehicleId: '',
    sequencePosition: 1,
    overridePrice: '',
    sourceUrl: '',
    image: '',
  });
  const initialPayoutAccess = normalizeAdminPayoutMethodAccess(user.payoutMethodAccess);
  const [form, setForm] = useState({
    username: user.username || user.name || '',
    legalName: user.legalName || '',
    email: user.email || '',
    phone: user.phone || '',
    country: user.country || '',
    status: user.status || 'active',
    kycStatus: user.kycStatus || 'not_submitted',
    balance: user.balance || 0,
    frozenBalance: user.frozenBalance || 0,
    totalProfit: user.totalProfit || 0,
    todayProfit: user.todayProfit || 0,
    operationsOverride: user.operationsOverride ?? '',
    currentSequenceCompleted: user.sequenceCompleted ?? user.currentSequenceCompleted ?? 0,
    currentSequenceTotal: user.sequenceTotal ?? user.currentSequenceTotal ?? getAdminSequenceTotal(Number(user.vipLevel ?? user.vip ?? 0) || 0, user.sequenceTotal),
    currentSequenceActive: user.sequenceActive ?? user.currentSequenceActive ?? 0,
    isDefaultTeamUser: user.isDefaultTeamUser === true,
    payoutMethodAccess: {
      crypto: initialPayoutAccess.crypto,
      mobile: initialPayoutAccess.mobile,
      bank: initialPayoutAccess.bank,
    },
  });

  useEffect(() => {
    const nextUser = normalizeAdminUser(initialUser);
    const access = normalizeAdminPayoutMethodAccess(nextUser.payoutMethodAccess);
    setUser(nextUser);
    if (editMode) return;
    setForm(prev => ({
      ...prev,
      username: nextUser.username || nextUser.name || '',
      legalName: nextUser.legalName || '',
      email: nextUser.email || '',
      phone: nextUser.phone || '',
      country: nextUser.country || '',
      status: nextUser.status || 'active',
      kycStatus: nextUser.kycStatus || 'not_submitted',
      balance: nextUser.balance || 0,
      frozenBalance: nextUser.frozenBalance || 0,
      totalProfit: nextUser.totalProfit || 0,
      todayProfit: nextUser.todayProfit || 0,
      operationsOverride: nextUser.operationsOverride ?? '',
      currentSequenceCompleted: nextUser.sequenceCompleted ?? nextUser.currentSequenceCompleted ?? 0,
      currentSequenceTotal: nextUser.sequenceTotal ?? nextUser.currentSequenceTotal ?? getAdminSequenceTotal(Number(nextUser.vipLevel ?? nextUser.vip ?? 0) || 0, nextUser.sequenceTotal),
      currentSequenceActive: nextUser.sequenceActive ?? nextUser.currentSequenceActive ?? 0,
      isDefaultTeamUser: nextUser.isDefaultTeamUser === true,
      payoutMethodAccess: access,
    }));
  }, [initialUser, editMode]);

  useEffect(() => {
    const refreshVipLevels = () => setVipLevels(getStoredVipLevels());
    window.addEventListener('storage', refreshVipLevels);
    return () => window.removeEventListener('storage', refreshVipLevels);
  }, []);

  // Stats from the user record, not accountLocalStorage.
  const lastLogin = user.lastLogin || 'Never';

  const [userPayments, setUserPayments] = useState<any[]>([]);
  const [editingPayment, setEditingPayment] = useState<any | null>(null);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentSaveMsg, setPaymentSaveMsg] = useState('');

  // User payout details are backend-only. An admin browser cache can belong to a
  // different account and must never be presented as this user's payout address.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const methods = await api.getUserPaymentMethodsAdmin(user.id);
        if (!cancelled) setUserPayments(Array.isArray(methods) ? methods : []);
      } catch {
        if (!cancelled) setUserPayments([]);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [user.id, user.email]);

  const loadAssignedOrders = useCallback(async () => {
    setAssignedOrdersLoading(true);
    setAssignedOrderError('');
    try {
      const items = await api.getUserAssignedProductOrders(user.id);
      setAssignedOrders(Array.isArray(items) ? items : []);
    } catch (error) {
      setAssignedOrders([]);
      setAssignedOrderError(error instanceof Error ? error.message : 'Unable to load assigned product data tasks');
    } finally {
      setAssignedOrdersLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    loadAssignedOrders();
  }, [loadAssignedOrders]);

  const loadUserTeam = useCallback(async () => {
    setTeamLoading(true);
    setTeamError('');
    try {
      const items = await api.getUserTeamAdmin(user.id);
      setTeamMembers(Array.isArray(items) ? items : []);
    } catch (error) {
      setTeamMembers([]);
      setTeamError(error instanceof Error ? error.message : 'Unable to load user team');
    } finally {
      setTeamLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    if (activeTab !== 'team') return;
    loadUserTeam();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadUserTeam();
    }, 30000);
    return () => window.clearInterval(interval);
  }, [activeTab, loadUserTeam]);

  // Financial stats derived from local transaction store.
  const userTxs = getUserTransactions(user.email || '');
  const totalDeposited = userTxs
    .filter((t: any) => t.type === 'deposit' && t.status === 'approved')
    .reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0);
  const totalWithdrawn = userTxs
    .filter((t: any) => t.type === 'withdrawal' && t.status === 'approved')
    .reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0);
  const totalCharges = userTxs
    .filter((t: any) => ['charge', 'fee', 'demand_payment'].includes(t.type))
    .reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0);
  const netProfit = form.totalProfit;
  const formatAdminMoney = (value: unknown) => (Number(value) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const getTeamEffectiveBalance = (member: any) => {
    const negativeAmount = Math.max(0, Number(member?.negativeAmount) || 0);
    return negativeAmount > 0 ? -negativeAmount : Number(member?.balance) || 0;
  };
  const getTeamFrozenBalance = (member: any) => {
    const negativeAmount = Math.max(0, Number(member?.negativeAmount) || 0);
    if (negativeAmount <= 0) return Number(member?.frozenBalance) || 0;
    return Math.max(Number(member?.frozenBalance) || 0, Number(member?.balance) || 0);
  };
const sequenceCompleted = Math.max(0, Number(user.sequenceCompleted ?? form.currentSequenceCompleted) || 0);
const sequenceActive = Math.max(0, Number(user.sequenceActive ?? form.currentSequenceActive) || 0);
const sequenceTotal = getAdminSequenceTotal(Number(user.vipLevel ?? user.vip ?? 0) || 0, user.sequenceTotal ?? form.currentSequenceTotal);
const sequenceCurrent = Math.max(sequenceCompleted, Math.min(sequenceTotal, Number(user.sequenceCurrent) || sequenceCompleted + (sequenceActive > 0 ? 1 : 0)));
const sequencePercent = Math.min(100, Math.round((sequenceCompleted / sequenceTotal) * 100));
  const savedPayoutAccess = normalizeAdminPayoutMethodAccess(user.payoutMethodAccess);
  const payoutAccessDirty =
    savedPayoutAccess.crypto !== form.payoutMethodAccess.crypto ||
    savedPayoutAccess.mobile !== form.payoutMethodAccess.mobile ||
    savedPayoutAccess.bank !== form.payoutMethodAccess.bank;

  const getStatusBadge = (s: string) => s === 'active' ? 'bg-[#00f5be]/15 text-[#00f5be]' : s === 'suspended' ? 'bg-[#ff4c56]/15 text-[#ff4c56]' : 'bg-[#ffd700]/15 text-[#ffd700]';
  const getKycBadge = (s: string) => s === 'approved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : s === 'pending' ? 'bg-[#ffd700]/15 text-[#ffd700]' : s === 'rejected' ? 'bg-[#ff4c56]/15 text-[#ff4c56]' : 'bg-white/5 text-[var(--text-muted)]';

  const handleSave = async () => {
    setSavingUser(true);
    setSaveError('');
    try {
      const requestedFrozenBalance = Math.max(0, Math.round((Number(form.frozenBalance) || 0) * 100) / 100);
      let updatedUser = normalizeAdminUser(await onUserUpdate(user.id, {
        username: form.username,
        status: form.status,
        kycStatus: form.kycStatus,
        balance: Number(form.balance) || 0,
        frozenBalance: requestedFrozenBalance,
        totalProfit: Number(form.totalProfit) || 0,
        todayProfit: Number(form.todayProfit) || 0,
        vipLevel: newVipLevel,
        isDefaultTeamUser: form.isDefaultTeamUser,
        operationsOverride: form.operationsOverride === '' ? null : Number(form.operationsOverride),
        currentSequenceCompleted: Math.max(0, Number(form.currentSequenceCompleted) || 0),
        currentSequenceTotal: Math.max(0, Number(form.currentSequenceTotal) || 0),
        currentSequenceActive: Math.max(0, Number(form.currentSequenceActive) || 0),
        currentSequenceNumber: Math.max(1, Number(user.sequenceNumber ?? user.currentSequenceNumber ?? 1) || 1),
        payoutMethodAccess: form.payoutMethodAccess,
      }));
      const savedPayoutMethodAccess = updatedUser.payoutMethodAccess;
      updatedUser = normalizeAdminUser(await api.setFrozenBalance(user.id, requestedFrozenBalance, 'Admin user details update'));
      updatedUser = {
        ...updatedUser,
        payoutMethodAccess: savedPayoutMethodAccess,
      };
      setUser((prev: any) => ({ ...prev, ...updatedUser }));
      setForm(prev => ({
        ...prev,
        username: updatedUser.username,
        status: updatedUser.status,
        kycStatus: updatedUser.kycStatus,
        balance: updatedUser.balance,
        frozenBalance: updatedUser.frozenBalance,
        totalProfit: updatedUser.totalProfit,
        todayProfit: updatedUser.todayProfit,
        operationsOverride: updatedUser.operationsOverride ?? '',
        currentSequenceCompleted: updatedUser.sequenceCompleted ?? updatedUser.currentSequenceCompleted ?? 0,
        currentSequenceTotal: updatedUser.sequenceTotal ?? updatedUser.currentSequenceTotal ?? getAdminSequenceTotal(Number(updatedUser.vipLevel ?? updatedUser.vip ?? 0) || 0, updatedUser.sequenceTotal),
        currentSequenceActive: updatedUser.sequenceActive ?? updatedUser.currentSequenceActive ?? 0,
        isDefaultTeamUser: updatedUser.isDefaultTeamUser === true,
        payoutMethodAccess: updatedUser.payoutMethodAccess,
      }));
      setEditMode(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'User update failed');
    } finally {
      setSavingUser(false);
    }
  };

  const handlePayoutMethodAccessChange = (type: 'crypto' | 'mobile' | 'bank', active: boolean) => {
    if (savingPayoutAccess) return;
    const nextAccess = {
      ...normalizeAdminPayoutMethodAccess(form.payoutMethodAccess),
      [type]: active,
    };
    setSaveError('');
    setForm(prev => ({ ...prev, payoutMethodAccess: nextAccess }));
  };

  const handleSavePayoutMethodAccess = async () => {
    if (savingPayoutAccess) return;
    const nextAccess = normalizeAdminPayoutMethodAccess(form.payoutMethodAccess);
    setSavingPayoutAccess(true);
    setSaveError('');
    try {
      // Persist through the dedicated endpoint so hidden payout methods cannot
      // be lost by broader profile-update normalization.
      const updatedUser = normalizeAdminUser(await api.setUserPayoutMethodAccess(user.id, {
        crypto: nextAccess.crypto,
        mobile: nextAccess.mobile,
        bank: nextAccess.bank,
      }));
      const normalizedAccess = normalizeAdminPayoutMethodAccess(updatedUser.payoutMethodAccess);
      onUserUpdate(user.id, { payoutMethodAccess: normalizedAccess }).catch(() => {});
      setUser((prev: any) => ({ ...prev, ...updatedUser, payoutMethodAccess: normalizedAccess }));
      setForm(prev => ({
        ...prev,
        payoutMethodAccess: normalizedAccess,
      }));
    } catch (error) {
      setForm(prev => ({ ...prev, payoutMethodAccess: nextAccess }));
      setSaveError(error instanceof Error ? error.message : 'Payout method access update failed');
    } finally {
      setSavingPayoutAccess(false);
    }
  };

  const resetPayoutMethodAccessDraft = () => {
    setForm(prev => ({
      ...prev,
      payoutMethodAccess: normalizeAdminPayoutMethodAccess(user.payoutMethodAccess),
    }));
  };

  const handleVipSave = async () => {
    setSaveError('');
    try {
      const backendUser = await onVipUpdate(user.id, newVipLevel);
      const updatedUser = { ...user, ...(backendUser || {}), vip: newVipLevel, vipLevel: newVipLevel };
      const profileRaw = accountLocalStorage.getItem('mf_user_profile');
      if (profileRaw) {
        try {
          const profile = JSON.parse(profileRaw);
          if (profile.email === user.email) {
            accountLocalStorage.setItem('mf_user_profile', JSON.stringify({ ...profile, vipLevel: newVipLevel }));
            window.dispatchEvent(new StorageEvent('storage', { key: 'mf_user_profile' }));
          }
        } catch { /* ignore */ }
      }
      setShowVipModal(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'VIP update failed');
    }
  };

  const handleResetTwoFactor = async () => {
    const label = user.username || user.email || 'this user';
    if (!confirm(`Reset 2FA for ${label}? The current authenticator setup will stop working and the user will need to configure 2FA again.`)) return;
    setSaveError('');
    setResettingTwoFactor(true);
    try {
      const updatedUser = normalizeAdminUser(await api.resetUserTwoFactor(user.id));
      setUser((prev: any) => ({ ...prev, ...updatedUser }));
      setForm(prev => ({
        ...prev,
        status: updatedUser.status,
        kycStatus: updatedUser.kycStatus,
        balance: updatedUser.balance,
        totalProfit: updatedUser.totalProfit,
        todayProfit: updatedUser.todayProfit,
      }));
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : '2FA reset failed');
    } finally {
      setResettingTwoFactor(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => alert('Copied to clipboard!'));
  };

  const handleAdminSavePaymentMethod = async () => {
    if (!editingPayment?.id || paymentSaving) return;
    setPaymentSaving(true);
    setPaymentSaveMsg('');
    try {
      const saved = await api.updateUserPaymentMethodAdmin(user.id, editingPayment.id, editingPayment);
      setUserPayments(prev => prev.map(method => method.id === saved.id ? saved : method));
      setEditingPayment(null);
      setPaymentSaveMsg('Payout details saved.');
    } catch (error) {
      setPaymentSaveMsg(error instanceof Error ? error.message : 'Unable to save payout details.');
    } finally {
      setPaymentSaving(false);
      window.setTimeout(() => setPaymentSaveMsg(''), 2500);
    }
  };

  const handleAdminDeletePaymentMethod = async () => {
    if (!editingPayment?.id || paymentSaving) return;
    if (!confirm('Delete this payment method?')) return;
    setPaymentSaving(true);
    setPaymentSaveMsg('');
    try {
      await api.deleteUserPaymentMethodAdmin(user.id, editingPayment.id);
      setUserPayments(prev => prev.filter(method => method.id !== editingPayment.id));
      setEditingPayment(null);
      setPaymentSaveMsg('Payout details deleted.');
    } catch (error) {
      setPaymentSaveMsg(error instanceof Error ? error.message : 'Unable to delete payout details.');
    } finally {
      setPaymentSaving(false);
      window.setTimeout(() => setPaymentSaveMsg(''), 2500);
    }
  };

  const vipLevel = Number(user.vipLevel ?? user.vip ?? 0) || 0;
  const vipRule = vipLevels.find(v => v.level === vipLevel) || vipLevels[0];
  const sequenceLimit = assignedPreview?.sequenceTotal || vipRule.maxDailyOrders || 10;
  const selectedSequencePosition = Math.min(sequenceLimit, Math.max(1, Number(assignedOrderForm.sequencePosition) || 1));
  const selectedPreview = assignedPreview?.positions.find(position => position.sequencePosition === selectedSequencePosition);
  const estimatedPriorProfit = Math.round((assignedPreview?.positions
    .filter(position => position.sequencePosition < selectedSequencePosition)
    .reduce((sum, position) => sum + position.profit.netProfit, 0) || 0) * 100) / 100;
  const estimatedBalanceBeforeAssigned = selectedPreview?.balanceBeforeBuy ?? (Number(user.balance) || 0);
  const assignedPrice = Number(assignedOrderForm.overridePrice) || 0;
  const projectedBalance = selectedPreview?.balanceAfterBuy ?? 0;
  const projectedNegativeBalance = projectedBalance < 0 ? Math.abs(projectedBalance) : 0;
  useEffect(() => {
    if (activeTab !== 'product') return;
    let cancelled = false;
    setAssignedPreviewLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const preview = await api.previewUserProductOrders(user.id, {
          sequencePosition: selectedSequencePosition,
          overridePrice: assignedPrice,
        });
        if (!cancelled) setAssignedPreview(preview);
      } catch (error) {
        if (!cancelled) {
          setAssignedPreview(null);
          setAssignedOrderError(error instanceof Error ? error.message : 'Unable to load campaign forecast');
        }
      } finally {
        if (!cancelled) setAssignedPreviewLoading(false);
      }
    }, 200);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [activeTab, user.id, user.balance, user.currentSequenceCompleted, user.sequenceCompleted, vipLevel, selectedSequencePosition, assignedPrice, assignedOrders]);
  const targetNegativeAmount = Math.max(0, Number(desiredNegativeAmount) || 0);
  const targetAssignedPrice = Math.max(0.01, Math.round((estimatedBalanceBeforeAssigned + targetNegativeAmount) * 100) / 100);
  const vehicleCandidates = getProductCatalog()
    .filter(product => assignedCatalogVipFilter === 'all' || Number(product.demand.vipRequired || 0) === Number(assignedCatalogVipFilter))
    .filter(product => {
      const q = assignedCatalogSearch.trim().toLowerCase();
      if (!q) return true;
      return [
        product.demand.title,
        product.demand.category,
        product.demand.country,
        product.demand.clientName,
        product.supplyOffers?.[0]?.supplierName,
      ]
        .filter(Boolean)
        .some(value => String(value).toLowerCase().includes(q));
    })
    .map(product => {
      const marketPrice = Number(product.demand.pricePerLot) || 0;
      const suggestedPrice = targetNegativeAmount > 0 ? targetAssignedPrice : marketPrice;
      const projected = Math.round((estimatedBalanceBeforeAssigned - suggestedPrice) * 100) / 100;
      return {
        id: product.id,
        title: product.demand.title.replace(/\s*—\s*Order #\d+$/i, ''),
        category: product.demand.category,
        image: product.demand.image || '',
        sourceUrl: product.demand.sourceUrl || product.demand.companyRefs?.website || '',
        marketPrice,
        suggestedPrice,
        projectedNegative: projected < 0 ? Math.abs(projected) : 0,
        score: Math.abs((projected < 0 ? Math.abs(projected) : 0) - targetNegativeAmount),
        vipRequired: Number(product.demand.vipRequired || 0),
      };
    })
    .sort((a, b) => {
      if (targetNegativeAmount > 0) return a.score - b.score;
      return a.vipRequired - b.vipRequired || a.title.localeCompare(b.title);
    })
    .slice(0, 120);

  const selectProductCandidate = (candidate: typeof vehicleCandidates[number]) => {
    setAssignedOrderForm(prev => ({
      ...prev,
      title: candidate.title,
      category: candidate.category || '',
      vehicleId: candidate.id,
      overridePrice: String(candidate.suggestedPrice),
      sourceUrl: candidate.sourceUrl,
      image: candidate.image,
    }));
  };

  const handleAssignProductOrder = async () => {
    setAssignedOrderError('');
    if (assignedPreviewLoading || !selectedPreview) {
      setAssignedOrderError('A current campaign forecast is required.');
      return;
    }
    const title = assignedOrderForm.title.trim();
    if (!title) {
      setAssignedOrderError('A product name is required.');
      return;
    }
    if (!assignedPrice || assignedPrice <= 0) {
      setAssignedOrderError('The data task price must be greater than zero.');
      return;
    }
    try {
      await api.assignProductOrder({
        userId: user.id,
        ...assignedOrderForm,
        vipLevel,
        sequencePosition: Number(assignedOrderForm.sequencePosition),
        overridePrice: assignedPrice,
      });
      setAssignedOrderForm({
        title: '',
        category: '',
        vehicleId: '',
        sequencePosition: 1,
        overridePrice: '',
        sourceUrl: '',
        image: '',
      });
      setDesiredNegativeAmount('');
      await loadAssignedOrders();
    } catch (error) {
      setAssignedOrderError(error instanceof Error ? error.message : 'Product data task assignment failed.');
    }
  };

  const handleCancelAssignedOrder = async (id: string) => {
    if (!confirm('Cancel this assigned product data task?')) return;
    setAssignedOrderError('');
    try {
      await api.cancelAssignedProductOrder(id);
      await loadAssignedOrders();
    } catch (error) {
      setAssignedOrderError(error instanceof Error ? error.message : 'Unable to cancel assigned order.');
    }
  };

  const handleResetUserOrders = async () => {
    if (!confirm('Reset this completed user order sequence now? Fulfilled-order profits and the current balance will be preserved.')) return;
    setAssignedOrderError('');
    setAssignedOrdersLoading(true);
    try {
      await api.resetUserOrders(user.id);
      await loadAssignedOrders();
    } catch (error) {
      setAssignedOrderError(error instanceof Error ? error.message : 'Unable to reset user orders.');
    } finally {
      setAssignedOrdersLoading(false);
    }
  };

  const handleClearNegativeOrder = async () => {
    if (!confirm('Check whether the negative balance is cleared? The user must still complete the pending review manually.')) return;
    setAssignedOrderError('');
    setAssignedOrdersLoading(true);
    try {
      const result = await api.clearNegativeOrder(user.id);
      setAssignedOrderError(result?.message || 'Negative balance is cleared. The user must complete the pending review manually.');
      await loadAssignedOrders();
    } catch (error) {
      setAssignedOrderError(error instanceof Error ? error.message : 'Unable to clear negative order.');
    } finally {
      setAssignedOrdersLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-[#262124] border border-white/[0.06] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold">{editMode ? 'Edit User' : 'User Details'}</h3>
          <div className="flex items-center gap-2">
            <button onClick={() => setEditMode(!editMode)} className="text-[10px] px-2 py-1 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 transition-colors">
              {editMode ? 'Cancel' : 'Edit'}
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5"><X size={16} /></button>
          </div>
        </div>

        {/* Profile Header */}
        <div className="flex items-center gap-3 mb-4">
          {user.avatar ? (
            <div className="w-14 h-14 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
              <img src={user.avatar} alt={user.username || user.name || 'User'} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            </div>
          ) : (
            <div className="w-14 h-14 rounded-full bg-[var(--accent-primary)]/15 flex items-center justify-center text-[var(--accent-primary)] font-bold text-lg flex-shrink-0">{String(user.username || user.name || user.email || 'U').charAt(0)}</div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user.username || user.name}</p>
            <p className="text-[10px] text-[var(--text-muted)]">{user.email}</p>
            {user.legalName && <p className="text-[10px] text-[var(--text-muted)]">KYC: {user.legalName}</p>}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-bold accent-text-gradient">VIP{user.vip}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${getStatusBadge(user.status)}`}>{user.status}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${getKycBadge(user.kycStatus)}`}>{user.kycStatus}</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-white/[0.03] rounded-xl p-1">
          {[
            { id: 'info', label: 'ðŸ‘¤ Info' },
            { id: 'finance', label: 'ðŸ’° Finance' },
            { id: 'team', label: 'Team' },
            { id: 'product', label: 'Data Task Orders' },
            { id: 'notify', label: 'ðŸ”” Notify' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-[var(--accent-primary)] text-black'
                  : 'text-[var(--text-muted)] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab: Finance */}
        {activeTab === 'finance' && (
          <AdminUserFinancePanel
            user={user}
            onUpdated={(updated) => {
              const normalized = normalizeAdminUser({ ...user, ...updated });
              setUser((prev: any) => ({ ...prev, ...normalized }));
              setForm(prev => ({
                ...prev,
                balance: normalized.balance,
                frozenBalance: normalized.frozenBalance,
                totalProfit: normalized.totalProfit,
                todayProfit: normalized.todayProfit,
              }));
              void onUserUpdate(user.id, {
                username: normalized.username,
                status: normalized.status,
                kycStatus: normalized.kycStatus,
                balance: normalized.balance,
                frozenBalance: normalized.frozenBalance,
                totalProfit: normalized.totalProfit,
                todayProfit: normalized.todayProfit,
                vipLevel: normalized.vipLevel,
                isDefaultTeamUser: normalized.isDefaultTeamUser,
                operationsOverride: normalized.operationsOverride ?? null,
              }).catch(() => {
                // The finance action already succeeded; this only keeps the users table cache aligned.
              });
            }}
          />
        )}

        {activeTab === 'team' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/[0.06] bg-[#221d21] p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold flex items-center gap-2"><Users size={16} className="text-[#9130ff]" /> User Team View</h4>
                  <p className="text-[10px] text-[var(--text-muted)]">Live backend view for {user.username || user.email}. This mirrors what the user sees in the Team section.</p>
                </div>
                <button onClick={loadUserTeam} disabled={teamLoading} className="rounded-lg bg-white/5 px-2.5 py-1.5 text-[10px] font-semibold text-[var(--text-secondary)] hover:text-white disabled:opacity-60">
                  {teamLoading ? 'Loading...' : 'Refresh'}
                </button>
              </div>

              {teamError && <div className="mb-3 rounded-lg border border-[#ff4c56]/20 bg-[#ff4c56]/10 px-3 py-2 text-xs text-[#ff4c56]">{teamError}</div>}

              <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
                <div className="rounded-lg bg-white/[0.03] p-3">
                  <p className="text-lg font-bold">{teamMembers.length}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">Team Members</p>
                </div>
                <div className="rounded-lg bg-white/[0.03] p-3">
                  <p className="text-lg font-bold text-[#00f5be]">{teamMembers.filter(member => member.kycVerified || member.kycStatus === 'approved').length}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">KYC Approved</p>
                </div>
                <div className="rounded-lg bg-white/[0.03] p-3">
                  <p className="text-lg font-bold">{teamMembers.reduce((sum, member) => sum + (Number(member.operations) || 0), 0)}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">Total Operations</p>
                </div>
                <div className="rounded-lg bg-white/[0.03] p-3">
                  <p className="text-lg font-bold">${formatAdminMoney(teamMembers.reduce((sum, member) => sum + getTeamEffectiveBalance(member), 0))}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">Team Balance</p>
                </div>
                <div className="rounded-lg bg-white/[0.03] p-3">
                  <p className="text-lg font-bold text-[#00f5be]">${formatAdminMoney(teamMembers.reduce((sum, member) => sum + (Number(member.totalProfit) || 0), 0))}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">Team Profit</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-[#221d21] p-4">
              {teamLoading && teamMembers.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-muted)]">Loading team...</p>
              ) : teamMembers.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-muted)]">No team members visible for this user.</p>
              ) : (
                <div className="space-y-2">
                  {teamMembers.map((member) => {
                    const balance = getTeamEffectiveBalance(member);
                    const frozen = getTeamFrozenBalance(member);
                    return (
                      <div key={member.id} className="rounded-lg border border-white/[0.05] bg-white/[0.03] p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">{member.username || 'Team member'}</p>
                            <p className="text-[10px] text-[var(--text-muted)]">Joined {member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : 'N/A'}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${balance < 0 ? 'bg-[#ff4c56]/15 text-[#ff4c56]' : 'bg-[#00f5be]/15 text-[#00f5be]'}`}>Balance ${formatAdminMoney(balance)}</span>
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${frozen > 0 ? 'bg-[#06daf6]/15 text-[#06daf6]' : 'bg-white/5 text-[var(--text-muted)]'}`}>Frozen ${formatAdminMoney(frozen)}</span>
                              <span className="rounded-full bg-[#00f5be]/15 px-2 py-0.5 text-[10px] font-semibold text-[#00f5be]">Profit ${formatAdminMoney(member.totalProfit)}</span>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-xs font-bold text-[var(--accent-primary)]">VIP {Number(member.vipLevel) || 0}</p>
                            <p className="mt-1 text-xs font-bold">{Number(member.operations) || 0} operations</p>
                            <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${member.kycStatus === 'approved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : 'bg-[#ffd700]/15 text-[#ffd700]'}`}>{member.kycStatus || 'not_submitted'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'product' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/[0.06] bg-[#221d21] p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold flex items-center gap-2"><Package size={16} className="text-[var(--accent-primary)]" /> Assign Priority Listing</h4>
                  <p className="text-[10px] text-[var(--text-muted)]">VIP{vipLevel}: positions 1-{sequenceLimit}. Current balance: ${(Number(user.balance) || 0).toLocaleString()}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">{assignedPreviewLoading ? 'Loading forecast...' : selectedPreview ? `Estimated balance before position ${selectedSequencePosition}: $${formatAdminMoney(estimatedBalanceBeforeAssigned)}${estimatedPriorProfit > 0 ? ` (prior profit $${formatAdminMoney(estimatedPriorProfit)})` : ''}` : 'Forecast unavailable for this position'}</p>
                </div>
                <div className="flex items-center gap-2">
                  {assignedOrdersLoading && <RefreshCw size={14} className="animate-spin text-[var(--text-muted)]" />}
                  <button onClick={handleClearNegativeOrder} className="rounded-lg border border-[#00f5be]/20 bg-[#00f5be]/10 px-2.5 py-1.5 text-[10px] font-bold text-[#00f5be] hover:bg-[#00f5be]/15">
                    Check Cleared
                  </button>
                  <button onClick={handleResetUserOrders} className="rounded-lg border border-[#ff4c56]/20 bg-[#ff4c56]/10 px-2.5 py-1.5 text-[10px] font-bold text-[#ff4c56] hover:bg-[#ff4c56]/15">
                    Reset Orders
                  </button>
                </div>
              </div>
              {assignedOrderError && <div className="mb-3 rounded-lg border border-[#ff4c56]/20 bg-[#ff4c56]/10 px-3 py-2 text-xs text-[#ff4c56]">{assignedOrderError}</div>}
              <div className="mb-3 rounded-xl border border-[var(--accent-primary)]/15 bg-[var(--accent-primary)]/[0.04] p-3">
                <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Target negative amount</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={desiredNegativeAmount}
                  onChange={e => setDesiredNegativeAmount(e.target.value)}
                  placeholder="Example: 50"
                  className="w-full bg-[#1c181b] border border-white/[0.06] rounded-lg px-3 py-2 text-xs"
                />
                <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                  Suggested assignment price: ${formatAdminMoney(targetAssignedPrice)}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[140px_1fr]">
                  <select
                    value={assignedCatalogVipFilter}
                    onChange={e => setAssignedCatalogVipFilter(e.target.value as typeof assignedCatalogVipFilter)}
                    className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs"
                  >
                    <option value="all">VIP0-VIP4</option>
                    <option value="0">VIP0 only</option>
                    <option value="1">VIP1 only</option>
                    <option value="2">VIP2 only</option>
                    <option value="3">VIP3 only</option>
                    <option value="4">VIP4 only</option>
                  </select>
                  <input
                    value={assignedCatalogSearch}
                    onChange={e => setAssignedCatalogSearch(e.target.value)}
                    placeholder="Search products from the Task Catalog..."
                    className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs"
                  />
                </div>
                <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                  {vehicleCandidates.map(candidate => (
                    <button
                      key={candidate.id}
                      type="button"
                      disabled={assignedPreviewLoading || !selectedPreview}
                      onClick={() => selectProductCandidate(candidate)}
                      className="w-full rounded-lg border border-white/[0.06] bg-[#1c181b] p-2 text-left hover:border-[var(--accent-primary)]/30 hover:bg-[var(--accent-primary)]/[0.04]"
                    >
                      <div className="flex gap-2">
                        <div className="h-12 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-black/30">
                          <img src={candidate.image || '/images/hallam-brand-card.jpg'} alt={candidate.title} className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).src = '/images/hallam-brand-card.jpg'; }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold">{candidate.title}</p>
                          <p className="text-[10px] text-[var(--text-muted)]">{candidate.category} | VIP{candidate.vipRequired} | suggested ${candidate.suggestedPrice.toLocaleString()}</p>
                          <p className={`text-[10px] ${candidate.projectedNegative > 0 ? 'text-[#ff4c56]' : 'text-[#00f5be]'}`}>
                            Projected negative: ${candidate.projectedNegative.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                  {vehicleCandidates.length === 0 && (
                    <p className="rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-4 text-center text-xs text-[var(--text-muted)]">
                      No catalog product matches this filter.
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Product name *</label>
                  <input value={assignedOrderForm.title} onChange={e => setAssignedOrderForm({ ...assignedOrderForm, title: e.target.value })} placeholder="2025 Toyota Camry XSE" className="w-full bg-[#1c181b] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Position *</label>
                  <input type="number" min={1} max={sequenceLimit} value={assignedOrderForm.sequencePosition} onChange={e => setAssignedOrderForm({ ...assignedOrderForm, sequencePosition: Math.min(sequenceLimit, Math.max(1, Number(e.target.value) || 1)) })} className="w-full bg-[#1c181b] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Price USD *</label>
                  <input type="number" min={0.01} step="0.01" value={assignedOrderForm.overridePrice} onChange={e => setAssignedOrderForm({ ...assignedOrderForm, overridePrice: e.target.value })} placeholder="25000" className="w-full bg-[#1c181b] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Category</label>
                  <input value={assignedOrderForm.category} onChange={e => setAssignedOrderForm({ ...assignedOrderForm, category: e.target.value })} placeholder="Electronics, Home, Fashion..." className="w-full bg-[#1c181b] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Product ID</label>
                  <input value={assignedOrderForm.vehicleId} onChange={e => setAssignedOrderForm({ ...assignedOrderForm, vehicleId: e.target.value })} placeholder="Optional" className="w-full bg-[#1c181b] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Source URL</label>
                  <input value={assignedOrderForm.sourceUrl} onChange={e => setAssignedOrderForm({ ...assignedOrderForm, sourceUrl: e.target.value })} placeholder="Verified source link" className="w-full bg-[#1c181b] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" />
                </div>
              </div>
              <div className={`mt-3 rounded-xl border px-3 py-2 text-xs ${projectedNegativeBalance > 0 ? 'border-[#ff4c56]/20 bg-[#ff4c56]/10 text-[#ff4c56]' : 'border-[#00f5be]/20 bg-[#00f5be]/10 text-[#00f5be]'}`}>
                {assignedPreviewLoading ? 'Loading forecast...' : selectedPreview ? <>Estimated before assigned order: ${formatAdminMoney(estimatedBalanceBeforeAssigned)} | Projected after buy: ${formatAdminMoney(projectedBalance)} | Profit x{selectedPreview.profitMultiplier}: ${formatAdminMoney(selectedPreview.profit.netProfit)} | After submission: ${formatAdminMoney(selectedPreview.balanceAfterFulfill)} {projectedNegativeBalance > 0 ? `| Negative to clear: $${formatAdminMoney(projectedNegativeBalance)}` : ''}</> : 'Forecast unavailable for this position'}
              </div>
              <button onClick={handleAssignProductOrder} disabled={assignedPreviewLoading || !selectedPreview} className="mt-3 w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-bold text-black hover:opacity-90 disabled:opacity-50">Assign Priority Listing</button>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-[#221d21] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-bold">Assigned Orders ({assignedOrders.length})</h4>
                <button onClick={loadAssignedOrders} className="rounded-lg bg-white/5 px-2 py-1 text-[10px] text-[var(--text-secondary)] hover:text-white">Refresh</button>
              </div>
              {assignedOrders.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-muted)]">No assigned product data tasks yet.</p>
              ) : (
                <div className="space-y-2">
                  {assignedOrders.map((order: any) => (
                    <div key={order.id} className="rounded-lg bg-white/[0.03] p-3 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-bold truncate">{order.title}</p>
                          <p className="text-[10px] text-[var(--text-muted)]">Position {order.sequencePosition} | VIP{order.vipLevel} | ${Number(order.overridePrice || 0).toLocaleString()}</p>
                          <p className={`mt-1 text-[10px] ${order.projectedNegativeBalance > 0 ? 'text-[#ff4c56]' : 'text-[#00f5be]'}`}>
                            Projected: ${Number(order.projectedBalance || 0).toLocaleString()} {order.projectedNegativeBalance > 0 ? `| Negative $${Number(order.projectedNegativeBalance).toLocaleString()}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] ${order.status === 'pending' ? 'bg-[#ffd700]/15 text-[#ffd700]' : order.status === 'active' ? 'bg-[#0066ff]/15 text-[#0066ff]' : order.status === 'consumed' ? 'bg-[#00f5be]/15 text-[#00f5be]' : 'bg-[#ff4c56]/15 text-[#ff4c56]'}`}>{order.status}</span>
                          {order.status !== 'consumed' && order.status !== 'cancelled' && (
                            <button onClick={() => handleCancelAssignedOrder(order.id)} className="text-[10px] text-[#ff4c56] hover:text-[#ff4c56]/90">Cancel</button>
                          )}
                        </div>
                      </div>
                      {order.sourceUrl && <a href={order.sourceUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex text-[10px] text-[var(--accent-primary)] hover:underline">Open source</a>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab: Notify - independent form, no finance coupling */}
        {activeTab === 'notify' && (
          <AdminBroadcastPanel user={user} />
        )}

        {activeTab === 'info' && (<>
          <div className="mb-3 rounded-xl border border-[#0066ff]/15 bg-[#0066ff]/[0.06] p-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#0066ff]/90">Two-factor authentication</p>
                <p className="mt-1 text-[10px] text-[var(--text-secondary)]">
                  Status: <span className={user.twoFactorEnabled ? 'text-[#00f5be]' : 'text-[var(--text-muted)]'}>{user.twoFactorEnabled ? 'Enabled' : 'Disabled'}</span>
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-[var(--text-muted)]">Use reset only when the user lost authenticator access.</p>
              </div>
              <button
                onClick={handleResetTwoFactor}
                disabled={resettingTwoFactor || !user.twoFactorEnabled}
                className="rounded-lg border border-[#0066ff]/20 bg-[#0066ff]/10 px-3 py-2 text-[10px] font-bold text-[#0066ff]/90 transition-colors hover:bg-[#0066ff]/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resettingTwoFactor ? 'Resetting...' : 'Reset 2FA'}
              </button>
            </div>
          </div>

        {/* Editable Fields */}
        {editMode ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Username</label><input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">KYC Legal Name</label><input value={form.legalName || 'Not verified'} readOnly className="w-full bg-[#221d21] border border-white/[0.04] rounded-lg px-3 py-2 text-xs text-[var(--text-muted)]" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Email</label><input value={form.email} readOnly className="w-full bg-[#221d21] border border-white/[0.04] rounded-lg px-3 py-2 text-xs text-[var(--text-muted)]" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Phone</label><input value={form.phone || 'Not provided'} readOnly className="w-full bg-[#221d21] border border-white/[0.04] rounded-lg px-3 py-2 text-xs text-[var(--text-muted)]" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Country</label><input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div>
                <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Status</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs">
                  <option value="active">Active</option><option value="suspended">Suspended</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] text-[var(--text-muted)] mb-1 block">KYC Status</label>
                <select value={form.kycStatus} onChange={e => setForm({ ...form, kycStatus: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs">
                  <option value="approved">Approved</option><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="not_submitted">Not Submitted</option>
                </select>
              </div>
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Balance</label><input type="number" value={form.balance} onChange={e => setForm({ ...form, balance: Number(e.target.value) })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Frozen Balance</label><input type="number" min={0} value={form.frozenBalance} onChange={e => setForm({ ...form, frozenBalance: Number(e.target.value) })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Total Profit</label><input type="number" value={form.totalProfit} onChange={e => setForm({ ...form, totalProfit: Number(e.target.value) })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Today Profit</label><input type="number" min={0} value={form.todayProfit} onChange={e => setForm({ ...form, todayProfit: Number(e.target.value) })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Total Operations</label><input type="number" min={0} value={form.operationsOverride} onChange={e => setForm({ ...form, operationsOverride: e.target.value === '' ? '' : Number(e.target.value) })} placeholder="Auto" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div className="sm:col-span-2 rounded-xl border border-[#9130ff]/15 bg-[#9130ff]/10 p-3">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#9130ff]/80">Campaign sequence control</p>
                    <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">Set the exact progress the user will see. Example: completed 3 / total 5.</p>
                  </div>
                  <span className="rounded-full bg-black/30 px-2 py-1 text-[10px] font-bold text-[#9130ff]/90">
                    {Number(form.currentSequenceCompleted) || 0}/{Number(form.currentSequenceTotal) || 0}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Completed</label>
                    <input
                      type="number"
                      min={0}
                      value={form.currentSequenceCompleted}
                      onChange={e => {
                        const completed = Math.max(0, Math.floor(Number(e.target.value) || 0));
                        const total = Math.max(completed, Number(form.currentSequenceTotal) || 0);
                        setForm({ ...form, currentSequenceCompleted: completed, currentSequenceTotal: total, currentSequenceActive: completed >= total ? 0 : form.currentSequenceActive });
                      }}
                      className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Total</label>
                    <input
                      type="number"
                      min={0}
                      value={form.currentSequenceTotal}
                      onChange={e => {
                        const total = Math.max(0, Math.floor(Number(e.target.value) || 0));
                        const completed = Math.min(total, Number(form.currentSequenceCompleted) || 0);
                        setForm({ ...form, currentSequenceTotal: total, currentSequenceCompleted: completed, currentSequenceActive: completed >= total ? 0 : form.currentSequenceActive });
                      }}
                      className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Pending</label>
                    <select
                      value={Number(form.currentSequenceActive) > 0 ? '1' : '0'}
                      onChange={e => setForm({ ...form, currentSequenceActive: e.target.value === '1' ? 1 : 0 })}
                      className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs"
                    >
                      <option value="0">No active campaign</option>
                      <option value="1">One active campaign</option>
                    </select>
                  </div>
                </div>
              </div>
              <label className="sm:col-span-2 flex items-start gap-3 rounded-xl border border-[#9130ff]/15 bg-[#9130ff]/10 p-3">
                <input
                  type="checkbox"
                  checked={form.isDefaultTeamUser}
                  onChange={e => setForm({ ...form, isDefaultTeamUser: e.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-[#9130ff]"
                />
                <span>
                  <span className="block text-xs font-bold text-[#9130ff]/90">Default team user</span>
                  <span className="mt-0.5 block text-[10px] leading-relaxed text-[var(--text-secondary)]">Admin-only flag. This account appears in every referral team but behaves like a normal user.</span>
                </span>
              </label>
            </div>
            <p className="text-[10px] text-[var(--text-muted)]">Email and phone are security-sensitive. Users change them from Security after verification.</p>
            {saveError && <p className="text-xs text-[#ff4c56] rounded-lg bg-[#ff4c56]/10 border border-[#ff4c56]/20 p-2">{saveError}</p>}
            <button onClick={handleSave} disabled={savingUser} className="w-full py-2.5 rounded-xl bg-[var(--accent-primary)] text-black text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-60">{savingUser ? 'Saving...' : 'Save Changes'}</button>
          </div>
        ) : (
          <div className="space-y-3 mb-4">
            {/* Primary stats - row 1 */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">Balance</p><p className="text-sm font-bold text-[var(--accent-primary)]">${form.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p></div>
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">Frozen Balance</p><p className="text-sm font-bold text-[#06daf6]">${(Number(form.frozenBalance) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p></div>
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">Net Profit</p><p className="text-sm font-bold text-[#00f5be]">${netProfit.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p></div>
            </div>
            {/* Secondary stats - row 2 */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#221d21] rounded-lg p-2.5"><p className="text-[9px] text-[var(--text-muted)] mb-0.5">Deposited</p><p className="text-xs font-bold text-[#0066ff]">${totalDeposited.toLocaleString()}</p></div>
              <div className="bg-[#221d21] rounded-lg p-2.5"><p className="text-[9px] text-[var(--text-muted)] mb-0.5">Withdrawn</p><p className="text-xs font-bold text-[#9130ff]">${totalWithdrawn.toLocaleString()}</p></div>
              <div className="bg-[#221d21] rounded-lg p-2.5"><p className="text-[9px] text-[var(--text-muted)] mb-0.5">Charges</p><p className="text-xs font-bold text-[#ffd700]">${totalCharges.toLocaleString()}</p></div>
            </div>
            {/* Live sequence progress */}
            <div className="bg-[#221d21] rounded-lg p-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calendar size={14} className="text-[var(--accent-primary)]" />
                  <span className="text-xs text-[var(--text-muted)]">Current sequence progress</span>
                </div>
                <span className="text-sm font-bold text-[var(--accent-primary)]">{sequenceCompleted}/{sequenceTotal}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#9130ff] to-[#06daf6]" style={{ width: `${sequencePercent}%` }} />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                <span>{sequenceActive > 0 ? `Campaign #${sequenceCurrent} pending completion` : `${sequenceCompleted}/${sequenceTotal} completed`}</span>
                <span>VIP{vipLevel}</span>
              </div>
            </div>
            {/* Info row */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">Username</p><p className="text-xs font-medium">{form.username || 'N/A'}</p></div>
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">KYC Legal Name</p><p className="text-xs font-medium">{form.legalName || 'Not verified'}</p></div>
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">Phone</p><p className="text-xs font-medium">{form.phone || 'N/A'}</p></div>
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">Country</p><p className="text-xs font-medium">{form.country || 'N/A'}</p></div>
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">Joined</p><p className="text-xs font-medium">{user.joinDate}</p></div>
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">Last Login</p><p className="text-xs font-medium">{lastLogin}</p></div>
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">User ID</p><p className="text-xs font-mono">{user.id}</p></div>
              <div className="bg-[#221d21] rounded-lg p-3"><p className="text-[10px] text-[var(--text-muted)] mb-0.5">KYC</p><span className={`text-[10px] px-2 py-0.5 rounded-full ${getKycBadge(form.kycStatus)}`}>{form.kycStatus}</span></div>
              {form.isDefaultTeamUser && <div className="bg-[#9130ff]/10 border border-[#9130ff]/15 rounded-lg p-3"><p className="text-[10px] text-[#9130ff] mb-0.5">Admin Flag</p><p className="text-xs font-medium text-[#9130ff]/80">Default team user</p></div>}
            </div>
          </div>
        )}

        {/* VIP Management */}
        {!showVipModal ? (
          <button onClick={() => setShowVipModal(true)} className="w-full py-2.5 rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] text-xs font-bold hover:bg-[var(--accent-primary)]/20 transition-colors flex items-center justify-center gap-1 mb-4">
            <Crown size={14} /> Manage VIP Level (Current: VIP{newVipLevel})
          </button>
        ) : (
          <div className="bg-[#221d21] rounded-xl p-3 space-y-2 mb-4">
            <p className="text-xs font-semibold">Set VIP Level</p>
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4].map(v => (
                <button key={v} onClick={() => setNewVipLevel(v)} className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${newVipLevel === v ? 'bg-[var(--accent-primary)] text-black' : 'bg-[#262124] text-[var(--text-muted)] hover:text-white'}`}>VIP{v}</button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={handleVipSave} className="flex-1 py-2 rounded-lg bg-[var(--accent-primary)] text-black text-xs font-bold hover:opacity-90">Save VIP {newVipLevel}</button>
              <button onClick={() => setShowVipModal(false)} className="px-4 py-2 rounded-lg bg-white/5 text-xs font-medium hover:bg-white/10">Cancel</button>
            </div>
          </div>
        )}

        {/* User Payment Methods - clickable detail and editable */}
        <div className="mb-4">
          <div className="mb-3 rounded-xl border border-white/[0.06] bg-[#221d21] p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet size={14} className="text-[#00f5be]" />
                <span className="text-xs font-bold">Payout Methods Visible To This User</span>
              </div>
              <span className={`text-[10px] ${payoutAccessDirty ? 'text-[#ffd700]' : 'text-[var(--text-muted)]'}`}>
                {savingPayoutAccess ? 'Saving...' : payoutAccessDirty ? 'Unsaved changes' : 'Saved'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { type: 'crypto', label: 'Crypto', icon: Wallet },
                { type: 'mobile', label: 'Mobile', icon: Smartphone },
                { type: 'bank', label: 'Bank', icon: CreditCard },
              ].map((item) => {
                const Icon = item.icon;
                const active = normalizeAdminPayoutMethodAccess(form.payoutMethodAccess)[item.type as 'crypto' | 'mobile' | 'bank'];
                return (
                  <button
                    key={item.type}
                    type="button"
                    disabled={savingPayoutAccess}
                    onClick={() => handlePayoutMethodAccessChange(item.type as 'crypto' | 'mobile' | 'bank', !active)}
                    className={`rounded-lg border px-2 py-2 text-left transition-colors disabled:cursor-wait disabled:opacity-70 ${active ? 'border-[#00f5be]/25 bg-[#00f5be]/10 text-[#00f5be]' : 'border-white/[0.06] bg-white/[0.025] text-[var(--text-muted)]'}`}
                  >
                    <Icon size={13} className="mb-1" />
                    <div className="text-[10px] font-black">{item.label}</div>
                    <div className="text-[9px]">{active ? 'Visible' : 'Hidden'}</div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[9px] leading-relaxed text-[var(--text-muted)]">
              A payout method appears to this user only when it is enabled globally in Admin Payments and visible here for this account.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={handleSavePayoutMethodAccess}
                disabled={savingPayoutAccess || !payoutAccessDirty}
                className="flex-1 rounded-lg bg-[#00f5be] px-3 py-2 text-[10px] font-black text-black transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingPayoutAccess ? 'Saving...' : 'Save visibility'}
              </button>
              <button
                type="button"
                onClick={resetPayoutMethodAccessDraft}
                disabled={savingPayoutAccess || !payoutAccessDirty}
                className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-[10px] font-bold text-[var(--text-secondary)] transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reset
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 mb-2"><CreditCard size={14} className="text-[var(--accent-primary)]" /><span className="text-xs font-bold">User Payment Methods ({userPayments.length})</span></div>
          {paymentSaveMsg && (
            <div className={`mb-2 rounded-lg px-3 py-2 text-[10px] ${paymentSaveMsg.toLowerCase().includes('unable') || paymentSaveMsg.toLowerCase().includes('failed') ? 'bg-[#ff4c56]/10 text-[#ff4c56]' : 'bg-[#00f5be]/10 text-[#00f5be]'}`}>
              {paymentSaveMsg}
            </div>
          )}
          {userPayments.length === 0 && <p className="text-[10px] text-[var(--text-muted)] py-2 text-center">No payment methods configured.</p>}
          {userPayments.map((m: any) => (
  <div key={m.id}>
              {editingPayment?.id === m.id ? (
                /* Edit mode */
                <div className="bg-[#221d21] rounded-lg p-3 mb-2 space-y-2">
                  <div className="flex items-center justify-between"><span className="text-xs font-bold text-[var(--accent-primary)]">Edit {m.type}</span><button onClick={() => setEditingPayment(null)} className="text-[10px] text-[var(--text-muted)] hover:text-white">Close</button></div>
                  {m.type === 'crypto' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[9px] text-[var(--text-muted)]">Label</label><input type="text" value={editingPayment.label || ''} onChange={e => setEditingPayment({ ...editingPayment, label: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">Coin</label><select value={editingPayment.coin || ''} onChange={e => setEditingPayment({ ...editingPayment, coin: e.target.value, network: '' })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]"><option value="">Select</option>{CRYPTO_COINS.map((c: any) => <option key={c.symbol} value={c.symbol}>{c.symbol}</option>)}</select></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">Network</label><select value={editingPayment.network || ''} onChange={e => setEditingPayment({ ...editingPayment, network: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" disabled={!editingPayment.coin}><option value="">Select</option>{editingPayment.coin && CRYPTO_COINS.find((c: any) => c.symbol === editingPayment.coin)?.networks.map((n: any) => (
          <option key={n.id} value={n.name}>{n.name}</option>
        ))}</select></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">Address</label><input type="text" value={editingPayment.address || ''} onChange={e => setEditingPayment({ ...editingPayment, address: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                    </div>
                  )}
                  {m.type === 'mobile' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[9px] text-[var(--text-muted)]">Label</label><input type="text" value={editingPayment.label || ''} onChange={e => setEditingPayment({ ...editingPayment, label: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">Operator</label><input type="text" value={editingPayment.operator || ''} onChange={e => setEditingPayment({ ...editingPayment, operator: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">Phone</label><input type="text" value={editingPayment.phoneNumber || ''} onChange={e => setEditingPayment({ ...editingPayment, phoneNumber: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">Account Name</label><input type="text" value={editingPayment.accountName || ''} onChange={e => setEditingPayment({ ...editingPayment, accountName: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">Country</label><input type="text" value={editingPayment.country || ''} onChange={e => setEditingPayment({ ...editingPayment, country: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                    </div>
                  )}
                  {m.type === 'bank' && (
                    <div className="grid grid-cols-2 gap-2">
                      <div><label className="text-[9px] text-[var(--text-muted)]">Label</label><input type="text" value={editingPayment.label || ''} onChange={e => setEditingPayment({ ...editingPayment, label: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">Bank</label><input type="text" value={editingPayment.bank || ''} onChange={e => setEditingPayment({ ...editingPayment, bank: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">Account #</label><input type="text" value={editingPayment.accountNumber || ''} onChange={e => setEditingPayment({ ...editingPayment, accountNumber: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                      <div><label className="text-[9px] text-[var(--text-muted)]">IBAN</label><input type="text" value={editingPayment.iban || ''} onChange={e => setEditingPayment({ ...editingPayment, iban: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                      <div className="col-span-2"><label className="text-[9px] text-[var(--text-muted)]">Account Name</label><input type="text" value={editingPayment.accountName || ''} onChange={e => setEditingPayment({ ...editingPayment, accountName: e.target.value })} className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-2 py-1.5 text-[10px]" /></div>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button onClick={handleAdminSavePaymentMethod} disabled={paymentSaving} className="flex-1 py-2 rounded-lg bg-[var(--accent-primary)] text-black text-[10px] font-bold disabled:opacity-60">{paymentSaving ? 'Saving...' : 'Save Changes'}</button>
                    <button onClick={handleAdminDeletePaymentMethod} disabled={paymentSaving} className="px-3 py-2 rounded-lg bg-[#ff4c56]/10 text-[#ff4c56] text-[10px] disabled:opacity-60">Delete</button>
                  </div>
                </div>
              ) : (
                /* View mode - clickable */
                <div onClick={() => setEditingPayment(m)} className="bg-[#221d21] rounded-lg p-3 mb-2 text-xs border border-transparent cursor-pointer hover:border-[var(--accent-primary)]/25 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium capitalize">{m.type}</span>
                      {m.label && <span className="text-[10px] text-[var(--text-muted)]">({m.label})</span>}
                    </div>
                    <span className="text-[10px] text-[var(--accent-primary)]">Edit payout</span>
                  </div>
                  {m.type === 'crypto' && <div className="text-[10px] text-[var(--text-muted)]">{m.coin} &middot; {m.network}</div>}
                  {m.type === 'mobile' && <div className="text-[10px] text-[var(--text-muted)]">{m.operator} &middot; {m.country}</div>}
                  {m.type === 'bank' && <div className="text-[10px] text-[var(--text-muted)]">{m.bank}</div>}
                  {(m.address || m.accountNumber || m.phoneNumber || m.iban) && (
                    <div className="flex items-center gap-2 bg-[#262124] rounded-lg p-2 mt-1">
                      <code className="flex-1 text-[10px] font-mono text-[var(--text-muted)] truncate">{m.address || m.accountNumber || m.phoneNumber || m.iban}</code>
                      <button onClick={(e) => { e.stopPropagation(); copyToClipboard(m.address || m.accountNumber || m.phoneNumber || m.iban); }} className="p-1 rounded bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 transition-colors" title="Copy"><Copy size={12} /></button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {activeTab === 'info' && <div className="flex gap-2 mt-2">
          <button onClick={() => { onSuspend(user.id, user.status === 'suspended'); }} className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-colors ${user.status === 'active' ? 'bg-[#ffd700]/10 text-[#ffd700] hover:bg-[#ffd700]/20' : 'bg-[#00f5be]/10 text-[#00f5be] hover:bg-[#00f5be]/20'}`}>{user.status === 'active' ? 'Suspend' : 'Activate'}</button>
          <button onClick={() => { if (confirm('Delete this user permanently?')) { onDelete(user.id); onClose(); } }} className="flex-1 py-2.5 rounded-xl bg-[#ff4c56]/10 text-[#ff4c56] text-xs font-bold hover:bg-[#ff4c56]/20 transition-colors">Delete</button>
        </div>}
        </>)}
      </div>
    </div>
  );
}



export function AdminVipUpgradesPage() {
  const [upgrades, setUpgrades] = useState<VipUpgradeRequest[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  const refreshVipUpgrades = useCallback(async () => {
    try {
      const remote = await api.getVipUpgrades();
      setUpgrades(Array.isArray(remote) ? remote : []);
    } catch {
      setUpgrades(getVipUpgrades().reverse());
    }
  }, []);

  useEffect(() => {
    refreshVipUpgrades();
    window.addEventListener('marketflow:admin-vip-upgrades-refresh', refreshVipUpgrades);
    return () => window.removeEventListener('marketflow:admin-vip-upgrades-refresh', refreshVipUpgrades);
  }, [refreshVipUpgrades]);

  const filtered = upgrades.filter(u => filter === 'all' || u.status === filter);

  const handleApprove = async (id: string) => {
    try {
      await api.approveVip(id);
      await refreshVipUpgrades();
    } catch {
      updateVipUpgrade(id, 'approved');
      setUpgrades(getVipUpgrades().reverse());
    }
  };

  const handleReject = async (id: string) => {
    try {
      await api.rejectVip(id);
      await refreshVipUpgrades();
    } catch {
      updateVipUpgrade(id, 'rejected');
      setUpgrades(getVipUpgrades().reverse());
    }
  };

  const counts = {
    all: upgrades.length,
    pending: upgrades.filter(u => u.status === 'pending').length,
    approved: upgrades.filter(u => u.status === 'approved').length,
    rejected: upgrades.filter(u => u.status === 'rejected').length,
  };

  return (
    <div className="space-y-6">
      <div><h2 className="text-lg font-bold">VIP Upgrade Requests</h2><p className="text-xs text-[var(--text-muted)]">{counts.pending} pending</p></div>

      <div className="flex gap-2">
        {(['pending', 'approved', 'rejected', 'all'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${filter === f ? 'bg-[var(--accent-primary)] text-black' : 'bg-[#262124] text-[var(--text-muted)] hover:text-white'}`}>
            {f} ({counts[f]})
          </button>
        ))}
      </div>

      {filtered.length === 0 && <p className="text-center text-sm text-[var(--text-muted)] py-8">No {filter} requests</p>}

      <div className="space-y-3">
        {filtered.map(u => (
          <div key={u.id} className={`bg-[#221d21] border rounded-xl p-4 ${u.status === 'pending' ? 'border-[#ffd700]/20' : u.status === 'approved' ? 'border-[#00f5be]/20' : 'border-[#ff4c56]/20'}`}>
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-sm font-medium">{u.userName} <span className="text-[var(--text-muted)]">({u.email})</span></p>
                <p className="text-xs text-[var(--text-muted)]">{u.id}</p>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${u.status === 'pending' ? 'bg-[#ffd700]/15 text-[#ffd700]' : u.status === 'approved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : 'bg-[#ff4c56]/15 text-[#ff4c56]'}`}>{u.status.toUpperCase()}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="bg-[#262124] rounded-lg p-2 text-center"><p className="text-[10px] text-[var(--text-muted)]">From</p><p className="text-xs font-bold">VIP{u.fromLevel}</p></div>
              <div className="bg-[#262124] rounded-lg p-2 text-center"><p className="text-[10px] text-[var(--text-muted)]">To</p><p className="text-xs font-bold accent-text-gradient">VIP{u.toLevel}</p></div>
              <div className="bg-[#262124] rounded-lg p-2 text-center"><p className="text-[10px] text-[var(--text-muted)]">Amount</p><p className="text-xs font-bold text-[var(--accent-primary)]">${u.cost.toLocaleString()}</p></div>
            </div>
            {u.proofImage && (
              <img src={u.proofImage} alt="Proof" className="w-full h-40 object-contain rounded-lg mb-3 bg-[#262124]" />
            )}
            <p className="text-[10px] text-[var(--text-muted)]">{new Date(u.createdAt).toLocaleString()}</p>

            {u.status === 'pending' && (
              <div className="flex gap-2 mt-2">
                <button onClick={() => handleApprove(u.id)} className="flex-1 py-2 rounded-lg bg-[#00f5be]/15 text-[#00f5be] text-xs font-medium hover:bg-[#00f5be]/25 flex items-center justify-center gap-1"><CheckCircle size={12} /> Approve</button>
                <button onClick={() => handleReject(u.id)} className="flex-1 py-2 rounded-lg bg-[#ff4c56]/15 text-[#ff4c56] text-xs font-medium hover:bg-[#ff4c56]/25 flex items-center justify-center gap-1"><X size={12} /> Reject</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}





export function AdminTradesPage() {
  const [search, setSearch] = useState('');
  const [catalogVersion, setCatalogVersion] = useState(0);
  const [editingProduct, setEditingProduct] = useState<TradeOpportunity | null>(null);
  const [dashboardProductIds, setDashboardProductIds] = useState<string[]>(getDashboardProductIds());
  const catalogProducts = getProductCatalog();

  const persistProductSettings = async (productCatalog = getAdminProductRecords(), dashboardIds = getDashboardProductIds(), hiddenProductIds = getHiddenProductIds()) => {
    try {
      const current = await api.getPlatformSettings().catch(() => ({}));
      await api.updatePlatformSettings({
        ...(current || {}),
        productCatalog,
        dashboardProductIds: dashboardIds,
        hiddenProductIds,
      });
    } catch {
      // Local changes remain available even when the backend settings endpoint is unavailable.
    }
  };

  useEffect(() => {
    const refreshCatalog = () => {
      setDashboardProductIds(getDashboardProductIds());
      setCatalogVersion(version => version + 1);
    };
    window.addEventListener('storage', refreshCatalog);
    return () => window.removeEventListener('storage', refreshCatalog);
  }, []);

  const handleSaveProduct = (record: AdminProductRecord) => {
    const productCatalog = saveAdminProductRecord(record);
    setEditingProduct(null);
    setCatalogVersion(version => version + 1);
    void persistProductSettings(productCatalog, dashboardProductIds);
  };

  const handleDeleteProduct = (product: TradeOpportunity) => {
    if (!confirm('Remove this product from the active partner catalog? Existing completed records remain unchanged.')) return;
    let productCatalog = getAdminProductRecords();
    let hiddenProductIds = getHiddenProductIds();
    if (product.id.startsWith('admin-')) {
      productCatalog = deleteAdminProductRecord(product.id.replace(/^admin-/, '').replace(/-lot-\d+.*$/, ''));
    } else {
      hiddenProductIds = hideProductRecord(product.id);
    }
    setCatalogVersion(version => version + 1);
    void persistProductSettings(productCatalog, dashboardProductIds, hiddenProductIds);
  };

  const toggleDashboardProduct = (id: string) => {
    const next = dashboardProductIds.includes(id)
      ? dashboardProductIds.filter(item => item !== id)
      : [...dashboardProductIds, id].slice(0, 12);
    setDashboardProductIds(next);
    saveDashboardProductIds(next);
    void persistProductSettings(getAdminProductRecords(), next);
  };

  const filteredProducts = catalogProducts
    .filter(product => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return [product.demand.title, product.demand.category, product.demand.country, product.demand.clientName]
        .filter(Boolean)
        .some(value => String(value).toLowerCase().includes(q));
    })
    .slice(0, 240);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Promotion Listing Catalog</h2>
          <p className="text-xs text-[var(--text-muted)]">Manage the live product catalog used by user task sequences and dashboard inventory.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setEditingProduct({} as TradeOpportunity)} className="rounded-full bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-black text-black hover:opacity-90">
            <Plus size={13} className="mr-1 inline" /> Add Product
          </button>
          <span data-version={catalogVersion} className="rounded-full bg-[var(--accent-primary)]/10 px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">{catalogProducts.length.toLocaleString()} live cars</span>
        </div>
      </div>

      <input
        type="text"
        placeholder="Search catalog by product, category, country, or source..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full bg-[#262124] border border-white/[0.06] rounded-lg px-3 py-2 text-xs"
      />

      <div className="rounded-2xl border border-[#0066ff]/20 bg-[#0066ff]/[0.04] p-4">
        <div className="flex items-start gap-3">
          <ListChecks size={18} className="mt-0.5 text-[#0066ff]" />
          <div>
            <p className="text-sm font-bold text-[#0066ff]">Current model: ordered product sequences</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Users do not browse suppliers or skip orders. VIP level controls sequence length. Assigned orders are created from User Details &gt; Orders.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold">Live Product Catalog</h3>
            <p className="text-[10px] text-[var(--text-muted)]">Visible merchant inventory pool used by My Data Tasks and assignment tools.</p>
          </div>
          <span className="text-[10px] text-[var(--text-muted)]">{filteredProducts.length} shown of {catalogProducts.length.toLocaleString()}</span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {filteredProducts.map(product => (
            <div key={product.id} className="overflow-hidden rounded-xl border border-white/[0.06] bg-[#1c181b]">
              <div className="h-28 bg-black/30">
                <img src={product.demand.image || '/images/hallam-brand-card.jpg'} alt={product.demand.title} className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).src = '/images/hallam-brand-card.jpg'; }} />
              </div>
              <div className="p-3">
                <p className="line-clamp-2 text-xs font-bold text-white">{product.demand.title}</p>
                <p className="mt-1 text-[10px] text-[var(--text-muted)]">{product.demand.category} | VIP{product.demand.vipRequired}</p>
                <p className="mt-1 text-[10px] font-bold text-[var(--accent-primary)]">${Number(product.demand.pricePerLot || 0).toLocaleString()}</p>
                <div className="mt-3 grid grid-cols-3 gap-1">
                  <button onClick={() => setEditingProduct(product)} className="rounded-lg bg-[#0066ff]/10 px-2 py-1.5 text-[10px] font-bold text-[#0066ff] hover:bg-[#0066ff]/15">Edit</button>
                  <button onClick={() => toggleDashboardProduct(product.id)} className={`rounded-lg px-2 py-1.5 text-[10px] font-bold ${dashboardProductIds.includes(product.id) ? 'bg-[#00f5be]/15 text-[#00f5be]' : 'bg-white/5 text-[var(--text-secondary)] hover:bg-white/10'}`}>
                    Dash
                  </button>
                  <button onClick={() => handleDeleteProduct(product)} className={`rounded-lg px-2 py-1.5 text-[10px] font-bold ${product.id.startsWith('admin-') ? 'bg-[#ff4c56]/10 text-[#ff4c56] hover:bg-[#ff4c56]/15' : 'bg-white/5 text-[var(--text-muted)]'}`}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {editingProduct && (
        <ProductCatalogEditModal
          product={Object.keys(editingProduct).length ? editingProduct : null}
          onClose={() => setEditingProduct(null)}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}

function slugifyProductName(value: string): string {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function productRecordFromTrade(product: TradeOpportunity | null): AdminProductRecord {
  const title = product?.demand?.title || '';
  const cleaned = title.replace(/^\d+\.\s*/, '').replace(/\s+DrivePoint\s+\d+$/i, '').trim();
  const rawId = product?.id?.replace(/^admin-/, '').replace(/-dp-\d+.*$/, '') || '';
  const rawMerchant = String(product?.demand?.companyRefs?.businessReg || '').trim();
  const merchant = rawMerchant && !/official|verified|source/i.test(rawMerchant)
    ? rawMerchant
    : 'Non défini';
  return {
    id: rawId,
    name: cleaned,
    price: Number(product?.supplyOffers?.[0]?.pricePerLot || product?.demand?.pricePerLot || 0),
    category: product?.demand?.category || '',
    description: product?.demand?.description || '',
    vipRequired: Number(product?.demand?.vipRequired || 0),
    image: product?.demand?.image || '/images/hallam-brand-card.jpg',
    sourceUrl: product?.demand?.sourceUrl || product?.demand?.companyRefs?.website || '',
    sourceLabel: product?.supplyOffers?.[0]?.supplierName || product?.demand?.companyRefs?.businessReg || 'Verified source',
    merchant,
  };
}

function ProductCatalogEditModal({ product, onSave, onClose }: { product: TradeOpportunity | null; onSave: (record: AdminProductRecord) => void; onClose: () => void }) {
  const initial = productRecordFromTrade(product);
  const [form, setForm] = useState<AdminProductRecord>({
    ...initial,
    id: initial.id || '',
    name: initial.name || '',
    category: initial.category || '',
    price: initial.price || 0,
    description: initial.description || '',
    vipRequired: initial.vipRequired || 0,
    image: initial.image || '/images/hallam-brand-card.jpg',
    sourceUrl: initial.sourceUrl || '',
    sourceLabel: initial.sourceLabel || 'Verified source',
  });
  const [error, setError] = useState('');

  const update = (patch: Partial<AdminProductRecord>) => setForm(prev => ({ ...prev, ...patch }));

  const handleImageUpload = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const image = String(reader.result || '');
      if (!image.startsWith('data:image/')) {
        setError('Unable to read this image.');
        return;
      }
      update({ image });
      setError('');
    };
    reader.onerror = () => setError('Unable to read this image.');
    reader.readAsDataURL(file);
  };

  const submit = () => {
    if (!form.name.trim()) {
      setError('A product name is required.');
      return;
    }
    if (!Number(form.price) || Number(form.price) <= 0) {
      setError('Price must be greater than zero.');
      return;
    }
    const normalizedRecord = {
      ...form,
      id: form.id || `${slugifyProductName(form.name)}-${Date.now()}`,
      name: form.name.trim(),
      price: Number(form.price),
      category: String(form.category || '').trim().toUpperCase(),
      description: String(form.description || '').trim(),
      vipRequired: Math.max(0, Math.min(4, Number(form.vipRequired) || 0)),
    };
    const catalogIssue = getProductCatalogIssue(normalizedRecord);
    if (catalogIssue) {
      setError(catalogIssue);
      return;
    }
    onSave(normalizedRecord);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl border border-white/[0.08] bg-[#1c181b] p-5 shadow-[0_30px_90px_rgba(15, 13, 14, 0.55)]" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-black">{product ? 'Edit Product' : 'Add Product'}</h3>
            <p className="text-[10px] text-[var(--text-muted)]">Saved products are used by the dashboard, assignment tools, and user task distribution.</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-white/5"><X size={16} /></button>
        </div>
        {error && <div className="mb-3 rounded-lg border border-[#ff4c56]/20 bg-[#ff4c56]/10 px-3 py-2 text-xs text-[#ff4c56]">{error}</div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Product name *</label><input value={form.name} onChange={e => update({ name: e.target.value })} placeholder="A. Lange &amp; Sohne Grand Complication" className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Category</label><select value={form.category} onChange={e => update({ category: e.target.value })} className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs"><option value="">Uncategorised</option>{PRODUCT_CATEGORIES.map(category => <option key={category} value={category}>{category}</option>)}</select></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Price USD *</label><input type="number" value={form.price} onChange={e => update({ price: Number(e.target.value) })} className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div className="sm:col-span-2"><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Description</label><textarea value={form.description} onChange={e => update({ description: e.target.value })} rows={2} className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
          <div><label className="mb-1 block text-[10px] text-[var(--text-muted)]">VIP Level</label><select value={form.vipRequired} onChange={e => update({ vipRequired: Number(e.target.value) })} className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs"><option value={0}>VIP 0</option><option value={1}>VIP 1</option><option value={2}>VIP 2</option><option value={3}>VIP 3</option><option value={4}>VIP 4</option></select></div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[10px] text-[var(--text-muted)]">Product image *</label>
            <div className="grid gap-3 rounded-xl border border-white/[0.06] bg-[#262124] p-3 sm:grid-cols-[160px_1fr]">
              <div className="h-28 overflow-hidden rounded-lg bg-black/30">
                <img src={form.image || '/images/hallam-brand-card.jpg'} alt="Product preview" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).src = '/images/hallam-brand-card.jpg'; }} />
              </div>
              <div className="flex flex-col justify-center gap-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => handleImageUpload(e.target.files?.[0])}
                  className="w-full rounded-lg border border-white/[0.06] bg-[#1c181b] px-3 py-2 text-xs file:mr-3 file:rounded-md file:border-0 file:bg-[var(--accent-primary)] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-black"
                />
                <p className="text-[10px] text-[var(--text-muted)]">Upload the product photo here. The system stores it with this catalog entry; no image path is required.</p>
              </div>
            </div>
          </div>
          <div className="sm:col-span-2"><label className="mb-1 block text-[10px] text-[var(--text-muted)]">Verified Source URL</label><input value={form.sourceUrl} onChange={e => update({ sourceUrl: e.target.value })} placeholder="https://official-brand-page.example" className="w-full rounded-lg border border-white/[0.06] bg-[#262124] px-3 py-2 text-xs" /></div>
        </div>
        <div className="mt-4 flex gap-3">
          <button onClick={submit} className="flex-1 rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-xs font-black text-black hover:opacity-90">Save Product</button>
          <button onClick={onClose} className="rounded-xl bg-white/5 px-5 py-3 text-xs font-bold text-[var(--text-secondary)] hover:bg-white/10">Cancel</button>
        </div>
      </div>
    </div>
  );
}

export function TradeEditModal({ trade, onSave, onClose }: { trade: TradeOpportunity | null; onSave: (t: TradeOpportunity) => void; onClose: () => void }) {
  const isEdit = !!trade;
  const [demand, setDemand] = useState(trade?.demand || {
    id: '', title: '', clientName: '', description: '', category: 'Electronics', country: 'China',
    specifications: '', quantityNeeded: 1000, quantityFilled: 0, quantityRemaining: 1000,
    pricePerUnit: 100, totalBudget: 100000, lotSize: 100, totalLots: 10, minLots: 1, maxLots: 10,
    pricePerLot: 10000, deadline: '2026-12-31', urgency: 'Medium' as 'Low' | 'Medium' | 'High' | 'Urgent',
    image: 'https://images.unsplash.com/photo-1581091226825?w=400', vipRequired: 0,
    companyRefs: { taxId: '', businessReg: '', website: '', rating: 4.0, yearsActive: 5, completedOrders: 100 },
    contactEmail: '',
  });
  const [imagePreview, setImagePreview] = useState(trade?.demand?.image || '');
  const [suppliers, setSuppliers] = useState(trade?.supplyOffers || []);

  const handleAddSupplier = () => {
    setSuppliers([...suppliers, { id: `sup-${Date.now()}`, supplierName: '', supplierCountry: 'China', description: '', pricePerUnit: 0, pricePerLot: 0, lotSize: demand.lotSize || 100, totalLots: 10, minLots: 1, maxLots: 10, stock: 100, roi: 0, deliveryTime: '7-10 days', image: '', vipRequired: 0 }]);
  };

  const handleUpdateSupplier = (idx: number, field: string, value: any) => {
    const s = [...suppliers];
    (s[idx] as any)[field] = value;
    if (field === 'pricePerUnit' || field === 'lotSize') {
      s[idx].pricePerLot = (s[idx].pricePerUnit || 0) * (s[idx].lotSize || 1);
      if (demand.pricePerLot > 0 && s[idx].pricePerLot > 0) {
        s[idx].roi = Math.round((demand.pricePerLot - s[idx].pricePerLot) / s[idx].pricePerLot * 1000) / 10;
      }
    }
    setSuppliers(s);
  };

  const handleRemoveSupplier = (idx: number) => {
    setSuppliers(suppliers.filter((_, i) => i !== idx));
  };

  const handleSubmit = () => {
    if (!demand.title || !demand.clientName || suppliers.length === 0) return;
    const id = trade?.id || `trade-${Date.now()}`;
    const demId = trade?.demand.id || `${id}-dem`;
    const newSuppliers = suppliers.map((s, i) => ({ ...s, id: s.id || `${id}-sup${i + 1}` }));
    onSave({ id, demand: { ...demand, id: demId, image: imagePreview || demand.image }, supplyOffers: newSuppliers });
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-[#262124] border border-white/[0.06] rounded-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4"><h3 className="text-base font-bold">{isEdit ? 'Edit Promotion Listing' : 'Add Promotion Listing'}</h3><button onClick={onClose} className="p-1 rounded-lg hover:bg-white/5"><X size={16} /></button></div>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Title</label><input value={demand.title} onChange={e => setDemand({ ...demand, title: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Client Name</label><input value={demand.clientName} onChange={e => setDemand({ ...demand, clientName: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Category</label><input value={demand.category} onChange={e => setDemand({ ...demand, category: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Country</label><input value={demand.country} onChange={e => setDemand({ ...demand, country: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Sell Price/Unit</label><input type="number" value={demand.pricePerUnit} onChange={e => setDemand({ ...demand, pricePerUnit: Number(e.target.value) })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Lot Size (units)</label><input type="number" value={demand.lotSize} onChange={e => setDemand({ ...demand, lotSize: Number(e.target.value) })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Total Lots</label><input type="number" value={demand.totalLots} onChange={e => setDemand({ ...demand, totalLots: Number(e.target.value), quantityNeeded: demand.lotSize * Number(e.target.value), quantityRemaining: demand.lotSize * Number(e.target.value) })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Min Lots/Order</label><input type="number" value={demand.minLots} onChange={e => setDemand({ ...demand, minLots: Number(e.target.value) })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Deadline</label><input type="date" value={demand.deadline} onChange={e => setDemand({ ...demand, deadline: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Urgency</label><select value={demand.urgency} onChange={e => setDemand({ ...demand, urgency: e.target.value as 'Low' | 'Medium' | 'High' | 'Urgent' })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs"><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></div>
          </div>
          <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Description</label><textarea value={demand.description} onChange={e => setDemand({ ...demand, description: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs h-16 resize-none" /></div>
          {/* Demand URL (source link) */}
          <div><label className="text-[10px] text-[var(--text-muted)] mb-1 block">Demand URL</label><input value={demand.sourceUrl || ''} onChange={e => setDemand({ ...demand, sourceUrl: e.target.value })} placeholder="https://example.com/demand-listing" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>

          {/* Product/Service Image - file upload */}
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <div>
              <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Product/Service Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = ev => {
                      const base64 = ev.target?.result as string;
                      if (base64) { setDemand({ ...demand, image: base64 }); setImagePreview(base64); }
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs text-[var(--text-secondary)] file:mr-2 file:py-0.5 file:px-2 file:rounded file:bg-[var(--accent-primary)]/10 file:text-[var(--accent-primary)] file:text-[10px] file:border-0 file:font-medium"
              />
            </div>
            <div className="flex items-end">
              <div className="w-12 h-12 rounded-lg bg-[#221d21] border border-white/[0.06] overflow-hidden flex-shrink-0">
                <img src={imagePreview || '/images/hallam-logo.svg'} alt="Preview" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = '/images/hallam-logo.svg'; }} />
              </div>
            </div>
          </div>

          {/* Suppliers */}
          <div className="border-t border-white/[0.06] pt-4">
            <div className="flex items-center justify-between mb-2"><h4 className="text-xs font-bold">Suppliers ({suppliers.length})</h4><button onClick={handleAddSupplier} className="px-3 py-1 rounded-lg bg-[#00f5be]/10 text-[#00f5be] text-[10px] font-medium hover:bg-[#00f5be]/20">+ Add Supplier</button></div>
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {suppliers.map((sup, idx) => (
                <div key={idx} className="bg-[#221d21] border border-white/[0.06] rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between"><span className="text-[10px] text-[var(--text-muted)]">Supplier #{idx + 1}</span><button onClick={() => handleRemoveSupplier(idx)} className="p-1 rounded hover:bg-[#ff4c56]/10 text-[#ff4c56]"><Trash2 size={10} /></button></div>
                  <div className="grid grid-cols-3 gap-2">
                    <div><label className="text-[9px] text-[var(--text-muted)] block">Name</label><input value={sup.supplierName} onChange={e => handleUpdateSupplier(idx, 'supplierName', e.target.value)} className="w-full bg-[#262124] border border-white/[0.06] rounded px-2 py-1 text-[10px]" /></div>
                    <div><label className="text-[9px] text-[var(--text-muted)] block">Country</label><input value={sup.supplierCountry} onChange={e => handleUpdateSupplier(idx, 'supplierCountry', e.target.value)} className="w-full bg-[#262124] border border-white/[0.06] rounded px-2 py-1 text-[10px]" /></div>
                    <div><label className="text-[9px] text-[var(--text-muted)] block">Buy $/Unit</label><input type="number" value={sup.pricePerUnit} onChange={e => handleUpdateSupplier(idx, 'pricePerUnit', Number(e.target.value))} className="w-full bg-[#262124] border border-white/[0.06] rounded px-2 py-1 text-[10px]" /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div><label className="text-[9px] text-[var(--text-muted)] block">Lot Size</label><input type="number" value={sup.lotSize} onChange={e => handleUpdateSupplier(idx, 'lotSize', Number(e.target.value))} className="w-full bg-[#262124] border border-white/[0.06] rounded px-2 py-1 text-[10px]" /></div>
                    <div><label className="text-[9px] text-[var(--text-muted)] block">Total Lots</label><input type="number" value={sup.totalLots} onChange={e => handleUpdateSupplier(idx, 'totalLots', Number(e.target.value))} className="w-full bg-[#262124] border border-white/[0.06] rounded px-2 py-1 text-[10px]" /></div>
                    <div><label className="text-[9px] text-[var(--text-muted)] block">Stock</label><input type="number" value={sup.stock} onChange={e => handleUpdateSupplier(idx, 'stock', Number(e.target.value))} className="w-full bg-[#262124] border border-white/[0.06] rounded px-2 py-1 text-[10px]" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><label className="text-[9px] text-[var(--text-muted)] block">Delivery</label><input value={sup.deliveryTime} onChange={e => handleUpdateSupplier(idx, 'deliveryTime', e.target.value)} className="w-full bg-[#262124] border border-white/[0.06] rounded px-2 py-1 text-[10px]" /></div>
                    <div><label className="text-[9px] text-[var(--text-muted)] block">ROI: {sup.roi.toFixed(1)}%</label><input type="number" step="0.1" value={sup.roi} onChange={e => handleUpdateSupplier(idx, 'roi', Number(e.target.value))} className="w-full bg-[#262124] border border-white/[0.06] rounded px-2 py-1 text-[10px]" /></div>
                  </div>
                  {sup.pricePerLot > 0 && <p className="text-[10px] text-[#00f5be]">Buy ${sup.pricePerLot.toLocaleString()}/lot &middot; Sell ${demand.pricePerLot.toLocaleString()}/lot &middot; Margin ${(demand.pricePerLot - sup.pricePerLot).toLocaleString()}/lot</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2"><button onClick={handleSubmit} className="flex-1 py-3 rounded-xl bg-[var(--accent-primary)] text-black text-xs font-bold hover:opacity-90">{isEdit ? 'Save Changes' : 'Create Campaign'}</button><button onClick={onClose} className="px-6 py-3 rounded-xl bg-white/5 text-xs font-medium hover:bg-white/10">Cancel</button></div>
        </div>
      </div>
    </div>
  );
}



export function AdminTicketsPage({ tickets, onStatusChange }: { tickets: any[]; onStatusChange: (id: string, s: string) => void }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const filtered = statusFilter === 'all' ? tickets : tickets.filter((t: any) => t.status === statusFilter);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2.5 text-sm bg-[#221d21] border border-white/[0.06] rounded-lg">
          <option value="all">All ({tickets.length})</option><option value="open">Open ({tickets.filter((t: any) => t.status === 'open').length})</option>
          <option value="resolved">Resolved ({tickets.filter((t: SupportTicket) => t.status === 'resolved').length})</option><option value="closed">Closed ({tickets.filter((t: SupportTicket) => t.status === 'closed').length})</option>
        </select>
      </div>
      {filtered.length === 0 && <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-8 text-center text-sm text-[var(--text-muted)]">No tickets found.</div>}
      <div className="space-y-3">{filtered.map((t: SupportTicket) => (
        <motion.div key={t.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
          <div className="flex items-start justify-between mb-2">
            <div><div className="flex items-center gap-2"><span className="text-[10px] font-mono text-[var(--text-muted)]">{t.id}</span><span className={`text-[10px] px-2 py-0.5 rounded-full ${t.status === 'open' ? 'bg-[#ffd700]/15 text-[#ffd700]' : t.status === 'resolved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : 'bg-white/5 text-[var(--text-muted)]'}`}>{t.status}</span></div><p className="text-sm font-medium mt-1">{t.subject}</p><p className="text-[10px] text-[var(--text-muted)]">{t.category} | {t.createdAt}</p></div>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mb-3 bg-white/[0.03] p-3 rounded-lg">{t.message}</p>
          <div className="flex gap-2">
            <button onClick={() => onStatusChange(t.id, 'resolved')} className="admin-btn bg-[#00f5be]/15 text-[#00f5be] hover:bg-[#00f5be]/25">Resolve</button>
            <button onClick={() => onStatusChange(t.id, 'in-progress')} className="admin-btn bg-[#0066ff]/15 text-[#0066ff] hover:bg-[#0066ff]/25">In Progress</button>
            <button onClick={() => onStatusChange(t.id, 'closed')} className="admin-btn bg-white/5 text-[var(--text-muted)] hover:bg-white/10">Close</button>
          </div>
        </motion.div>
      ))}</div>
    </div>
  );
}



export function AdminPaymentsPage() {
  const ADMIN_METHODS_KEY = 'mf_admin_payment_methods';
  const DEFAULT_PAYOUT_METHODS = [
    { id: 'crypto', name: 'Cryptocurrency', type: 'crypto', active: true },
    { id: 'mobile', name: 'Mobile Transfer', type: 'mobile', active: false },
    { id: 'bank', name: 'Bank Transfer', type: 'bank', active: false },
  ];

  const [methods, setMethods] = useState<{ id: string; name: string; type: string; active: boolean }[]>(() => {
    const saved = accountLocalStorage.getItem(ADMIN_METHODS_KEY);
    if (saved) { try { return JSON.parse(saved); } catch { /* ignore */ } }
    return [
      { id: 'crypto', name: 'Cryptocurrency', type: 'crypto', active: true },
      { id: 'mobile', name: 'Mobile Transfer', type: 'mobile', active: false },
      { id: 'bank', name: 'Bank Transfer', type: 'bank', active: false },
    ];
  });
  const [payoutMethods, setPayoutMethods] = useState<{ id: string; name: string; type: string; active: boolean }[]>(DEFAULT_PAYOUT_METHODS);
  const [withdrawalTwoFactorRequired, setWithdrawalTwoFactorRequired] = useState(true);

  const [adminWallets, setAdminWallets] = useState<any[]>([]);
  const [editingWallet, setEditingWallet] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load wallets from backend on mount
  useEffect(() => {
    loadWallets();
    loadPayoutSettings();
  }, []);

  const loadWallets = async () => {
    setLoading(true);
    setError('');
    try {
      if (typeof api?.getAdminWallets === 'function') {
        const wallets = walletsToArray(await api.getAdminWallets());
        setAdminWallets(wallets);
        syncMethodStateFromWallets(wallets);
      } else {
        const saved = accountLocalStorage.getItem('mf_admin_wallets');
        if (saved) setAdminWallets(JSON.parse(saved));
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load wallets');
      const saved = accountLocalStorage.getItem('mf_admin_wallets');
      if (saved) setAdminWallets(JSON.parse(saved));
    } finally {
      setLoading(false);
    }
  };

  const walletsToArray = (value: any) => Array.isArray(value) ? value : [];

  const loadPayoutSettings = async () => {
    try {
      const settings = await api.getPlatformSettings();
      const enabled = settings?.payoutMethodTypes || {};
      setWithdrawalTwoFactorRequired(settings?.withdrawalTwoFactorRequired !== false);
      setPayoutMethods(DEFAULT_PAYOUT_METHODS.map(method => ({
        ...method,
        active: enabled[method.type] === undefined ? method.active : enabled[method.type] === true,
      })));
    } catch (err: any) {
      setError(err?.message || 'Failed to load payout visibility settings');
    }
  };

  const toggleWithdrawalTwoFactor = async () => {
    const nextRequired = !withdrawalTwoFactorRequired;
    setWithdrawalTwoFactorRequired(nextRequired);
    try {
      const current = await api.getPlatformSettings().catch(() => ({}));
      await api.updatePlatformSettings({
        ...current,
        withdrawalTwoFactorRequired: nextRequired,
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to save withdrawal 2FA setting');
      setWithdrawalTwoFactorRequired(!nextRequired);
    }
  };

  const togglePayoutMethod = async (id: string) => {
    const next = payoutMethods.map(method => method.id === id ? { ...method, active: !method.active } : method);
    setPayoutMethods(next);
    try {
      const current = await api.getPlatformSettings().catch(() => ({}));
      await api.updatePlatformSettings({
        ...current,
        payoutMethodTypes: next.reduce((acc: Record<string, boolean>, method) => {
          acc[method.type] = method.active;
          return acc;
        }, {}),
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to save payout visibility settings');
      setPayoutMethods(payoutMethods);
    }
  };

  const syncMethodStateFromWallets = (wallets: any[]) => {
    setMethods(prev => {
      const updated = prev.map(method => ({
        ...method,
        active: wallets.some(wallet => wallet.type === method.type && wallet.isActive !== false),
      }));
      accountLocalStorage.setItem(ADMIN_METHODS_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const toggleMethod = async (id: string) => {
    const current = methods.find(m => m.id === id);
    if (!current) return;
    const nextActive = !current.active;
    const updated = methods.map(m => m.id === id ? { ...m, active: nextActive } : m);
    setMethods(updated);
    accountLocalStorage.setItem(ADMIN_METHODS_KEY, JSON.stringify(updated));

    const affectedWallets = adminWallets.filter(wallet => wallet.type === current.type);
    setAdminWallets(prev => prev.map(wallet => wallet.type === current.type ? { ...wallet, isActive: nextActive } : wallet));
    await Promise.allSettled(
      affectedWallets
        .filter(wallet => wallet.id && !String(wallet.id).startsWith('wal-'))
        .map(wallet => api.updateAdminWallet(wallet.id, { ...wallet, isActive: nextActive }))
    );
  };

  const addWallet = async (type: string) => {
    const newWallet = type === 'crypto'
      ? { type: 'crypto', coin: 'USDT', network: 'TRC20', address: '', label: '' }
      : type === 'mobile'
      ? { type: 'mobile', operator: '', phoneNumber: '', accountName: '', country: '', label: '' }
      : { type: 'bank', bank: '', accountNumber: '', iban: '', accountName: '', label: '' };
    
    try {
      if (typeof api?.addAdminWallet === 'function') {
        const created = await api.addAdminWallet({ ...newWallet, isActive: methods.find(m => m.type === type)?.active !== false });
        setAdminWallets(prev => [...prev, created]);
        setEditingWallet(created);
      } else {
        const localWallet = { ...newWallet, id: `wal-${Date.now()}` };
        const updated = [...adminWallets, localWallet];
        setAdminWallets(updated);
        accountLocalStorage.setItem('mf_admin_wallets', JSON.stringify(updated));
        setEditingWallet(localWallet);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to add wallet');
    }
  };

  const saveWallet = async (wallet: any) => {
    try {
      if (typeof api?.updateAdminWallet === 'function' && wallet.id && !String(wallet.id).startsWith('wal-')) {
        const updated = await api.updateAdminWallet(wallet.id, wallet);
        setAdminWallets(prev => prev.map(w => w.id === wallet.id ? updated : w));
      } else {
        const updated = adminWallets.map(w => w.id === wallet.id ? wallet : w);
        setAdminWallets(updated);
        accountLocalStorage.setItem('mf_admin_wallets', JSON.stringify(updated));
      }
      setEditingWallet(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to save wallet');
    }
  };

  const deleteWallet = async (id: string) => {
    if (!confirm('Delete this wallet permanently?')) return;
    try {
      if (typeof api?.deleteAdminWallet === 'function' && !String(id).startsWith('wal-')) {
        await api.deleteAdminWallet(id);
        setAdminWallets(prev => prev.filter(w => w.id !== id));
      } else {
        const updated = adminWallets.filter(w => w.id !== id);
        setAdminWallets(updated);
        accountLocalStorage.setItem('mf_admin_wallets', JSON.stringify(updated));
      }
      setEditingWallet(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to delete wallet');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => alert('Copied!'));
  };

  const cryptoWallets = adminWallets.filter(w => w.type === 'crypto');
  const mobileWallets = adminWallets.filter(w => w.type === 'mobile');
  const bankWallets = adminWallets.filter(w => w.type === 'bank');
  const activeTypes = methods.filter(m => m.active).map(m => m.type);

  return (
    <div className="space-y-6">
      {error && <div className="rounded-xl border border-[#ff4c56]/20 bg-[#ff4c56]/10 px-4 py-3 text-xs text-[#ff4c56]">{error}</div>}
      {loading && <div className="text-xs text-[var(--text-muted)] text-center py-2">Loading wallets...</div>}

      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><Wallet size={16} className="text-[#00f5be]" /> User Payout Visibility</h3>
        <p className="text-xs text-[var(--text-muted)] mb-4">Toggle ON to let users add this withdrawal payout method in Settings and Wallet. Disabled methods are hidden from users and rejected by the backend.</p>
        <div className="mb-4 flex items-center justify-between rounded-xl border border-[#06daf6]/20 bg-[#06daf6]/10 p-4">
          <div className="pr-4">
            <p className="text-sm font-bold text-[#06daf6]/80">Require 2FA for withdrawals</p>
            <p className="mt-1 text-[10px] leading-relaxed text-[var(--text-secondary)]">
              When enabled, users must enter their authenticator code before submitting a withdrawal. When disabled, the wallet hides 2FA and the backend accepts withdrawal requests without it.
            </p>
          </div>
          <button onClick={toggleWithdrawalTwoFactor} className={`h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors ${withdrawalTwoFactorRequired ? 'bg-[#06daf6]/70' : 'bg-white/20'}`}>
            <div className={`h-6 w-6 rounded-full bg-white transition-transform ${withdrawalTwoFactorRequired ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
        <div className="space-y-3">
          {payoutMethods.map(pm => (
            <div key={pm.id} className="flex items-center justify-between p-4 bg-white/[0.03] rounded-xl">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${pm.active ? 'bg-[#00f5be]/15 text-[#00f5be]' : 'bg-white/5 text-[var(--text-muted)]'}`}>
                  {pm.type === 'crypto' ? <Wallet size={18} /> : pm.type === 'mobile' ? <Smartphone size={18} /> : <CreditCard size={18} />}
                </div>
                <div><p className="text-sm font-medium">{pm.name}</p><p className="text-[10px] text-[var(--text-muted)]">User withdrawal payout setup</p></div>
              </div>
              <button onClick={() => togglePayoutMethod(pm.id)} className={`w-12 h-7 rounded-full p-0.5 transition-colors ${pm.active ? 'bg-[#00f5be]' : 'bg-white/20'}`}><div className={`w-6 h-6 rounded-full bg-white transition-transform ${pm.active ? 'translate-x-5' : 'translate-x-0'}`} /></button>
            </div>
          ))}
        </div>
      </div>
      
      {/* Toggle Methods */}
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-bold text-sm mb-4 flex items-center gap-2"><CreditCard size={16} className="text-[var(--accent-primary)]" /> Activate Payment Methods</h3>
        <p className="text-xs text-[var(--text-muted)] mb-4">Toggle ON to make these methods available to users for deposits.</p>
        <div className="space-y-3">
          {methods.map(pm => (
            <div key={pm.id} className="flex items-center justify-between p-4 bg-white/[0.03] rounded-xl">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${pm.active ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]' : 'bg-white/5 text-[var(--text-muted)]'}`}>
                  {pm.type === 'crypto' ? <Wallet size={18} /> : pm.type === 'mobile' ? <Smartphone size={18} /> : <CreditCard size={18} />}
                </div>
                <div><p className="text-sm font-medium">{pm.name}</p><p className="text-[10px] text-[var(--text-muted)] capitalize">{pm.type}</p></div>
              </div>
              <button onClick={() => toggleMethod(pm.id)} className={`w-12 h-7 rounded-full p-0.5 transition-colors ${pm.active ? 'bg-[var(--accent-primary)]' : 'bg-white/20'}`}><div className={`w-6 h-6 rounded-full bg-white transition-transform ${pm.active ? 'translate-x-5' : 'translate-x-0'}`} /></button>
            </div>
          ))}
        </div>
      </div>

      {/* Crypto Wallets */}
      {activeTypes.includes('crypto') && (
        <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm flex items-center gap-2"><Wallet size={16} className="text-[var(--accent-primary)]" /> Crypto Wallets ({cryptoWallets.length})</h3>
            <button onClick={() => addWallet('crypto')} className="text-xs px-3 py-1.5 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 transition-colors">+ Add Wallet</button>
          </div>
          {cryptoWallets.length === 0 && <p className="text-xs text-[var(--text-muted)] text-center py-4">No crypto wallets configured. Add one so users can deposit.</p>}
          {cryptoWallets.map(w => editingWallet?.id === w.id ? (
            <div key={w.id} className="bg-white/[0.03] rounded-xl p-4 space-y-2 mb-2">
              <div className="grid grid-cols-2 gap-2">
                <div><label className="text-[10px] text-[var(--text-muted)]">Label</label><input type="text" value={editingWallet?.label || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, label: e.target.value } : prev)} placeholder="Type or paste label" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">Coin *</label><select value={editingWallet?.coin || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, coin: e.target.value, network: '' } : prev)} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs"><option value="">Select coin</option>{CRYPTO_COINS.map((c: any) => <option key={c.symbol} value={c.symbol}>{c.symbol} - {c.name}</option>)}</select></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">Network *</label><select value={editingWallet?.network || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, network: e.target.value } : prev)} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" disabled={!editingWallet?.coin}><option value="">Select network</option>{editingWallet?.coin && CRYPTO_COINS.find((c: any) => c.symbol === editingWallet.coin)?.networks.map((n: any) => (
          <option key={n.id} value={n.name}>{n.name}</option>
        ))}</select></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">Wallet Address *</label><input type="text" value={editingWallet?.address || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, address: e.target.value } : prev)} placeholder="Type or paste wallet address" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              </div>
              <div className="flex gap-2"><button onClick={() => saveWallet(editingWallet)} className="flex-1 py-2 rounded-lg bg-[#00f5be] text-white text-xs font-bold">Save</button><button onClick={() => setEditingWallet(null)} className="px-4 py-2 rounded-lg bg-white/5 text-xs">Cancel</button><button onClick={() => deleteWallet(w.id)} className="px-4 py-2 rounded-lg bg-[#ff4c56]/10 text-[#ff4c56] text-xs">Delete</button></div>
            </div>
          ) : (
            <div key={w.id} className="bg-white/[0.03] rounded-lg p-3 mb-2 text-xs">
              <div className="flex items-center justify-between mb-1"><span className="font-bold">{w.label || 'Unnamed'}</span><button onClick={() => setEditingWallet(w)} className="text-[10px] text-[var(--accent-primary)] hover:underline">Edit</button></div>
              <div className="flex items-center gap-2"><span className="text-[var(--text-muted)]">{w.coin}</span><span className="text-[var(--text-muted)]">|</span><span className="text-[var(--text-muted)]">{w.network}</span></div>
              <div className="flex items-center gap-2 mt-1 bg-[#262124] rounded-lg p-1.5"><code className="flex-1 text-[10px] font-mono text-[var(--text-muted)] truncate">{w.address}</code><button onClick={() => copyToClipboard(w.address)} className="p-1 rounded bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]" title="Copy"><Copy size={10} /></button></div>
            </div>
          ))}
        </div>
      )}

      {/* Mobile Money Accounts */}
      {activeTypes.includes('mobile') && (
        <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm flex items-center gap-2"><Smartphone size={16} className="text-[var(--accent-primary)]" /> Mobile Money ({mobileWallets.length})</h3>
            <button onClick={() => addWallet('mobile')} className="text-xs px-3 py-1.5 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 transition-colors">+ Add Account</button>
          </div>
          {mobileWallets.length === 0 && <p className="text-xs text-[var(--text-muted)] text-center py-4">No mobile money accounts configured.</p>}
          {mobileWallets.map(w => editingWallet?.id === w.id ? (
            <div key={w.id} className="bg-white/[0.03] rounded-xl p-4 space-y-2 mb-2">
              <div className="grid grid-cols-2 gap-2">
                <div><label className="text-[10px] text-[var(--text-muted)]">Label</label><input type="text" value={editingWallet?.label || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, label: e.target.value } : prev)} placeholder="Type label" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">Operator</label><input type="text" value={editingWallet?.operator || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, operator: e.target.value } : prev)} placeholder="Type operator" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">Phone Number</label><input type="text" value={editingWallet?.phoneNumber || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, phoneNumber: e.target.value } : prev)} placeholder="Type or paste number" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">Account Name</label><input type="text" value={editingWallet?.accountName || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, accountName: e.target.value } : prev)} placeholder="Type name" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">Country</label><input type="text" value={editingWallet?.country || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, country: e.target.value } : prev)} placeholder="Type country" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              </div>
              <div className="flex gap-2"><button onClick={() => saveWallet(editingWallet)} className="flex-1 py-2 rounded-lg bg-[#00f5be] text-white text-xs font-bold">Save</button><button onClick={() => setEditingWallet(null)} className="px-4 py-2 rounded-lg bg-white/5 text-xs">Cancel</button><button onClick={() => deleteWallet(w.id)} className="px-4 py-2 rounded-lg bg-[#ff4c56]/10 text-[#ff4c56] text-xs">Delete</button></div>
            </div>
          ) : (
            <div key={w.id} className="bg-white/[0.03] rounded-lg p-3 mb-2 text-xs">
              <div className="flex items-center justify-between mb-1"><span className="font-bold">{w.label || 'Unnamed'}</span><button onClick={() => setEditingWallet(w)} className="text-[10px] text-[var(--accent-primary)] hover:underline">Edit</button></div>
              <div className="flex items-center gap-2"><span className="text-[var(--text-muted)]">{w.operator}</span><span className="text-[var(--text-muted)]">|</span><span>{w.phoneNumber}</span></div>
              <div className="flex items-center gap-2 mt-1"><span className="text-[var(--text-muted)]">{w.accountName}</span><span className="text-[var(--text-muted)]">|</span><span className="text-[var(--text-muted)]">{w.country}</span></div>
            </div>
          ))}
        </div>
      )}

      {/* Bank Accounts */}
      {activeTypes.includes('bank') && (
        <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm flex items-center gap-2"><CreditCard size={16} className="text-[var(--accent-primary)]" /> Bank Accounts ({bankWallets.length})</h3>
            <button onClick={() => addWallet('bank')} className="text-xs px-3 py-1.5 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 transition-colors">+ Add Account</button>
          </div>
          {bankWallets.length === 0 && <p className="text-xs text-[var(--text-muted)] text-center py-4">No bank accounts configured.</p>}
          {bankWallets.map(w => editingWallet?.id === w.id ? (
            <div key={w.id} className="bg-white/[0.03] rounded-xl p-4 space-y-2 mb-2">
              <div className="grid grid-cols-2 gap-2">
                <div><label className="text-[10px] text-[var(--text-muted)]">Label</label><input type="text" value={editingWallet?.label || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, label: e.target.value } : prev)} placeholder="Type label" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">Bank Name</label><input type="text" value={editingWallet?.bank || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, bank: e.target.value } : prev)} placeholder="Type bank name" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">Account Number</label><input type="text" value={editingWallet?.accountNumber || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, accountNumber: e.target.value } : prev)} placeholder="Type or paste number" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
                <div><label className="text-[10px] text-[var(--text-muted)]">IBAN/Swift</label><input type="text" value={editingWallet?.iban || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, iban: e.target.value } : prev)} placeholder="Type or paste IBAN" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
                <div className="col-span-2"><label className="text-[10px] text-[var(--text-muted)]">Account Name</label><input type="text" value={editingWallet?.accountName || ''} onChange={e => setEditingWallet((prev: any) => prev ? { ...prev, accountName: e.target.value } : prev)} placeholder="Type account holder name" className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              </div>
              <div className="flex gap-2"><button onClick={() => saveWallet(editingWallet)} className="flex-1 py-2 rounded-lg bg-[#00f5be] text-white text-xs font-bold">Save</button><button onClick={() => setEditingWallet(null)} className="px-4 py-2 rounded-lg bg-white/5 text-xs">Cancel</button><button onClick={() => deleteWallet(w.id)} className="px-4 py-2 rounded-lg bg-[#ff4c56]/10 text-[#ff4c56] text-xs">Delete</button></div>
            </div>
          ) : (
            <div key={w.id} className="bg-white/[0.03] rounded-lg p-3 mb-2 text-xs">
              <div className="flex items-center justify-between mb-1"><span className="font-bold">{w.label || 'Unnamed'}</span><button onClick={() => setEditingWallet(w)} className="text-[10px] text-[var(--accent-primary)] hover:underline">Edit</button></div>
              <div className="flex items-center gap-2"><span className="text-[var(--text-muted)]">{w.bank}</span></div>
              <div className="flex items-center gap-2 mt-1"><span className="text-[var(--text-muted)]">{w.accountNumber}</span>{w.iban && <><span className="text-[var(--text-muted)]">|</span><span className="text-[var(--text-muted)]">{w.iban}</span></>}</div>
              <div className="text-[var(--text-muted)] mt-0.5">{w.accountName}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

