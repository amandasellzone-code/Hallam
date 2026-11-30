import { SessionExpiredError } from '@/services/http';
import { usePendingCount } from '@/features/admin/usePendingCount';
import { useTrainingCopy } from '@/features/training/training-copy';
import { accountLocalStorage, accountSessionStorage } from '@/services/account-context';
import { getTrainingContext, reloadAccount } from '@/services/account-context';
import { trainingApi } from '@/features/training/training-api';
import { lazy, Suspense, useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import html2canvas from 'html2canvas';
import {
  LayoutDashboard, ShoppingCart, Wallet, Crown, Users, User as UserIcon, Settings, Bell, LogOut, HelpCircle,
  ChevronLeft, Eye, EyeOff, TrendingUp,
  DollarSign, Zap, Shield, Clock, MapPin, Award, Gift, ChevronRight,
  Star, Lock, CheckCircle, AlertTriangle, AlertCircle,
  Menu, X, Smartphone, Globe, Headphones, Trophy, ClipboardList, ExternalLink,
  Target, Briefcase, TrendingUp as TrendUp,
  Receipt, CircleHelp, FileText, Send, Download, Upload, CreditCard, BookOpen, BarChart3,
  Phone, MessageCircle, Mail, Plus, Percent, Search, Camera,
  UserCheck, UserX, Unlock, Trash2, Edit3, ImageIcon, RefreshCw, Building2, Copy, Calendar, Video as VideoIcon
} from 'lucide-react';
import type { User, Notification, TradeOpportunity, SupplyOffer, UserTrade, TradePurchase, VipUpgradeRequest, SupportTicket } from '@/types';
import type { MFTransaction, ProfitBreakdown } from '@/data/store';
import {
  VIP_LEVELS,
  validatePassword, validateEmail, isKYCVerified,
  CRYPTO_COINS,
  saveTransaction, getUserTransactions, getTransactions, updateTransaction,
  getUserTrades, saveUserTrade, updateUserTrade, getDailyBuyCount,
  calculateBrokerageProfit, getLotEligibility,
  getNextTradeExecId,
  getVipUpgrades, updateVipUpgrade, saveVipUpgrade,
  saveSupportTicket, getUserTickets, getSupportTickets, updateSupportTicket
} from '@/data/store';
import { api } from '@/lib/api';
import { getRoutePath, storeInternalRoute, useSafeBack } from '@/hooks/useSafeBack';
import { ACCESS_TOKEN_KEY, ADMIN_ACCESS_TOKEN_KEY, ADMIN_REFRESH_TOKEN_KEY, PERSONAL_ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, TRAINING_ACCESS_TOKEN_KEY, tokenStorage } from '@/services/token-storage.service';
import { persistKycCache, readKycCache } from '@/services/kyc-cache.service';
import {
  getAdminUsersFromLocalState,
  isLocalAdminRecordId,
  normalizeAdminUser as normalizeAppAdminUser,
  normalizeDate,
  normalizeKycRequest,
  upsertAdminUser,
} from '@/features/admin/services/admin-local-state';
import {
  DEFAULT_SUPPORT_CONTACTS,
  getSupportContacts,
  normalizeExternalUrl,
  normalizeSupportContacts,
  openCrispAdminInbox,
  openEmailSupport,
  openLiveChat,
  openPhoneSupport,
  openSupportUrl,
  saveSupportContacts,
  type SupportContacts,
} from '@/features/support/services/support-contacts.service';
import { AppContext, type AppContextType, useApp } from '@/hooks/useApp';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { AppLockGate } from '@/components/AppLockGate';
import { BankConfigForm, CryptoConfigForm, MobileConfigForm, PaymentMethodEditForm } from '@/features/wallet/components/PaymentMethodForms';
import { PROFESSIONAL_PRIVACY_DEFAULT, PROFESSIONAL_TERMS_DEFAULT } from '@/features/legal/services/legal-content';
import { bumpVehicleSequenceVersion } from '@/data/vehicle-catalog';

const TrainingPage = lazy(() => import('@/features/training/TrainingPage'));
const TrainingLoginPage = lazy(() => import('@/features/training/TrainingLoginPage'));
const AdminTrainingPage = lazy(() => import('@/features/training/AdminTrainingPage'));

const AdminTransactionsPage = lazy(() => import('@/features/admin/pages/AdminTransactionsPage').then(module => ({ default: module.AdminTransactionsPage })));
const AdminKycPage = lazy(() => import('@/features/admin/pages/AdminKycPage').then(module => ({ default: module.AdminKycPage })));
const AdminDashboard = lazy(() => import('@/features/admin/pages/AdminManagementPages').then(module => ({ default: module.AdminDashboard })));
const AdminPaymentsPage = lazy(() => import('@/features/admin/pages/AdminManagementPages').then(module => ({ default: module.AdminPaymentsPage })));
const AdminTicketsPage = lazy(() => import('@/features/admin/pages/AdminManagementPages').then(module => ({ default: module.AdminTicketsPage })));
const AdminTradesPage = lazy(() => import('@/features/admin/pages/AdminManagementPages').then(module => ({ default: module.AdminTradesPage })));
const AdminUsersPage = lazy(() => import('@/features/admin/pages/AdminManagementPages').then(module => ({ default: module.AdminUsersPage })));
const AdminVipUpgradesPage = lazy(() => import('@/features/admin/pages/AdminManagementPages').then(module => ({ default: module.AdminVipUpgradesPage })));
const AdminContactsPage = lazy(() => import('@/features/admin/pages/AdminSettingsPages').then(module => ({ default: module.AdminContactsPage })));
const AdminPlatformPage = lazy(() => import('@/features/admin/pages/AdminSettingsPages').then(module => ({ default: module.AdminPlatformPage })));
const AdminSecurityPage = lazy(() => import('@/features/admin/pages/AdminSecurityPage').then(module => ({ default: module.AdminSecurityPage })));
const AdminReferralsPage = lazy(() => import('@/features/admin/pages/AdminReferralsPage').then(module => ({ default: module.AdminReferralsPage })));
const AdminFormsPage = lazy(() => import('@/features/admin/pages/AdminFormsPage').then(module => ({ default: module.AdminFormsPage })));
const AdminReceiptsPage = lazy(() => import('@/features/admin/pages/AdminReceiptsPage').then(module => ({ default: module.AdminReceiptsPage })));
const WalletPage = lazy(() => import('@/features/wallet/pages/WalletPage').then(module => ({ default: module.WalletPage })));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const EditProfilePage = lazy(() => import('@/features/profile/EditProfilePage'));
const TeamPage = lazy(() => import('@/features/profile/TeamPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage').then(module => ({ default: module.DashboardPage })));
const RecordsPage = lazy(() => import('@/features/records/pages/RecordsPage').then(module => ({ default: module.RecordsPage })));
const KYCPage = lazy(() => import('@/features/kyc/pages/KYCPage').then(module => ({ default: module.KYCPage })));
const PrivacyPolicyPage = lazy(() => import('@/features/legal/pages/LegalPages').then(module => ({ default: module.PrivacyPolicyPage })));
const TermsOfServicePage = lazy(() => import('@/features/legal/pages/LegalPages').then(module => ({ default: module.TermsOfServicePage })));
const CertificatePage = lazy(() => import('@/features/content/pages/ContentPages').then(module => ({ default: module.CertificatePage })));
const CustomerSupportPage = lazy(() => import('@/features/content/pages/ContentPages').then(module => ({ default: module.CustomerSupportPage })));
const HelpCenterPage = lazy(() => import('@/features/content/pages/ContentPages').then(module => ({ default: module.HelpCenterPage })));
const HowItWorksPage = lazy(() => import('@/features/content/pages/ContentPages').then(module => ({ default: module.HowItWorksPage })));
const LeaderboardPage = lazy(() => import('@/features/content/pages/ContentPages').then(module => ({ default: module.LeaderboardPage })));
const PaymentMethodsPage = lazy(() => import('@/features/content/pages/ContentPages').then(module => ({ default: module.PaymentMethodsPage })));
const RevenueRulesPage = lazy(() => import('@/features/content/pages/ContentPages').then(module => ({ default: module.RevenueRulesPage })));
const TutorialPage = lazy(() => import('@/features/content/pages/ContentPages').then(module => ({ default: module.TutorialPage })));
const VIPPage = lazy(() => import('@/features/content/pages/ContentPages').then(module => ({ default: module.VIPPage })));
const LandingPage = lazy(() => import('@/features/careers/CareersPages').then(module => ({ default: module.CorporateHomePage })));
const CareersPage = lazy(() => import('@/features/careers/CareersPages').then(module => ({ default: module.CareersPage })));
const CareerJobPage = lazy(() => import('@/features/careers/CareersPages').then(module => ({ default: module.CareerJobPage })));
const ApplicantPrivacyPage = lazy(() => import('@/features/careers/CareersPages').then(module => ({ default: module.ApplicantPrivacyPage })));
const CandidateTrainingPage = lazy(() => import('@/features/careers/CandidateTrainingPage'));
// Keep existing application hash links; serve careers on shareable public URLs.
const SiteRouter = /^\/careers(?:\/|$)/.test(window.location.pathname) ? BrowserRouter : HashRouter;
const LoginPage = lazy(() => import('@/features/auth/pages/AuthPages').then(module => ({ default: module.LoginPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/AuthPages').then(module => ({ default: module.ForgotPasswordPage })));
const RegisterPage = lazy(() => import('@/features/auth/pages/AuthPages').then(module => ({ default: module.RegisterPage })));
const RegistrationSuccessPage = lazy(() => import('@/features/auth/pages/AuthPages').then(module => ({ default: module.RegistrationSuccessPage })));
const VerifyEmailPage = lazy(() => import('@/features/auth/VerifyEmailPage'));
const PasswordChangeConfirmPage = lazy(() => import('@/features/auth/PasswordChangeConfirmPage'));
const TradesPage = lazy(() => import('@/features/trades/pages/TradesPage').then(module => ({ default: module.TradesPage })));
const PayslipCarsFormPage = lazy(() => import('@/features/forms/pages/FormsPages').then(module => ({ default: module.PayslipCarsFormPage })));
const CandidateStatusPage = lazy(() => import('@/features/forms/pages/FormsPages').then(module => ({ default: module.CandidateStatusPage })));
const ReceiptsPage = lazy(() => import('@/features/receipts/pages/ReceiptsPage').then(module => ({ default: module.ReceiptsPage })));
const CACHED_USER_KEY = 'mf_cached_user';

/* ─── Professional Terms of Service ─── */
/* ─── Layout / Shell ─── */
function normalizeNotification(item: any): Notification {
  let metadata = item.metadata || {};
  if (typeof metadata === 'string') {
    try {
      metadata = JSON.parse(metadata);
    } catch {
      metadata = {};
    }
  }
  return {
    id: String(item.id),
    title: item.title || '',
    message: item.message || '',
    type: item.type || 'info',
    read: item.read === true || item.read === 'true',
    createdAt: item.createdAt || new Date().toISOString(),
    metadata,
  };
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const copy = useTrainingCopy();
  const mentorTrainingEnabled = (() => { try { const raw = accountLocalStorage.getItem('mf_platform_settings'); return raw ? JSON.parse(raw).mentorTrainingEnabled !== false : true; } catch { return true; } })();
  const { user, logout, notifications, unreadCount, markRead, deleteNotification, clearNotifications } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const safeBack = useSafeBack('/dashboard');
  const [showProfile, setShowProfile] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showSupportCenter, setShowSupportCenter] = useState(false);
  const [activeOrderCount, setActiveOrderCount] = useState(0);
  const [supportContacts, setSupportContacts] = useState<SupportContacts>(getSupportContacts());
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const notificationButtonRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) { setActiveOrderCount(0); return; }
    // ✅ Lecture depuis l'API — plus de localStorage
    const fetchOrderCount = async () => {
      try {
        const orders = await api.getMyTrades();
        const count = Array.isArray(orders)
          ? orders.filter((order: any) => ['buying', 'payment_pending'].includes(order.status)).length
          : 0;
        setActiveOrderCount(count);
      } catch { setActiveOrderCount(0); }
    };
    fetchOrderCount();
    const interval = setInterval(fetchOrderCount, 30_000);
    return () => clearInterval(interval);
  }, [user?.id]);

  useEffect(() => {
    api.getSupportContacts()
      .then((contacts) => {
        const next = normalizeSupportContacts({ ...DEFAULT_SUPPORT_CONTACTS, ...(contacts || {}) });
        saveSupportContacts(next);
        setSupportContacts(next);
      })
      .catch(() => setSupportContacts(getSupportContacts()));
  }, []);

  const isActive = (path: string) => location.pathname === path;

  useEffect(() => {
    setShowProfile(false);
    setShowNotif(false);
    setMobileMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('captureMenu') === '1') {
      setMobileMenu(true);
    }
  }, [location.search]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedProfile = profileMenuRef.current?.contains(target) || profileButtonRef.current?.contains(target);
      const clickedNotifications = notificationMenuRef.current?.contains(target) || notificationButtonRef.current?.contains(target);
      if (showProfile && !clickedProfile) {
        setShowProfile(false);
      }
      if (showNotif && !clickedNotifications) {
        setShowNotif(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showProfile, showNotif]);

  const navItems = [
    { path: '/dashboard', label: copy("Dashboard"), icon: LayoutDashboard },
    { path: '/orders', label: copy("Campaign Center"), icon: ShoppingCart },
    { path: '/records', label: copy("Records"), icon: ClipboardList },
    { path: '/wallet', label: copy("Wallet"), icon: Wallet },
    { path: '/vip', label: 'VIP', icon: Crown },
    { path: '/leaderboard', label: copy("Statistics"), icon: Trophy },
  ];

  const accountNavItems = [
    ...(mentorTrainingEnabled && user?.trainingEligible !== false && !user?.trainingCompleted ? [{ path: '/training', label: user?.trainingSessionId ? copy("Continue my training") : copy("Start my training"), icon: BookOpen }] : []),
    { path: '/profile', label: copy("Profile"), icon: UserIcon },
    { path: '/settings', label: copy("Settings"), icon: Settings },
  ];

  const supportChannels = [
    supportContacts.liveChatEnabled && supportContacts.liveChat.trim() ? {
      id: 'live',
      label: 'Live Chat',
      detail: supportContacts.liveChat,
      icon: MessageCircle,
      className: 'bg-emerald-500/12 text-emerald-300 border-emerald-400/20',
      onClick: () => void openLiveChat(),
    } : null,
    supportContacts.telegramEnabled && supportContacts.telegramUrl.trim() ? {
      id: 'telegram',
      label: supportContacts.telegramLabel || 'Telegram',
      detail: normalizeExternalUrl(supportContacts.telegramUrl),
      icon: Send,
      className: 'bg-sky-500/12 text-sky-300 border-sky-400/20',
      onClick: () => openSupportUrl(supportContacts.telegramUrl),
    } : null,
    supportContacts.whatsappEnabled && supportContacts.whatsappUrl.trim() ? {
      id: 'whatsapp',
      label: supportContacts.whatsappLabel || 'WhatsApp',
      detail: normalizeExternalUrl(supportContacts.whatsappUrl),
      icon: Smartphone,
      className: 'bg-green-500/12 text-green-300 border-green-400/20',
      onClick: () => openSupportUrl(supportContacts.whatsappUrl),
    } : null,
    supportContacts.emailEnabled && supportContacts.email.trim() ? {
      id: 'email',
      label: 'Email Support',
      detail: supportContacts.email,
      icon: Mail,
      className: 'bg-violet-500/12 text-violet-200 border-violet-300/20',
      onClick: () => openEmailSupport(supportContacts.email),
    } : null,
    supportContacts.faqEnabled ? {
      id: 'faq',
      label: 'FAQ / Help',
      detail: 'Help center and support tickets',
      icon: HelpCircle,
      className: 'bg-white/[0.06] text-white border-white/[0.10]',
      onClick: () => navigate('/support'),
    } : null,
  ].filter(Boolean) as Array<{
    id: string;
    label: string;
    detail: string;
    icon: typeof MessageCircle;
    className: string;
    onClick: () => void;
  }>;

  const handleNotificationToggle = () => {
    const opening = !showNotif;
    setShowNotif(opening);
    if (opening) {
      // ✅ Marquer toutes comme lues quand on ouvre le panneau
      notifications
        .filter(n => !n.read)
        .forEach(n => markRead(n.id));
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col max-w-md md:max-w-4xl lg:max-w-6xl mx-auto relative shadow-2xl md:shadow-none">
      <header className="sticky top-0 z-40 bg-[#150c20]/95 backdrop-blur-xl border-b border-[#d5b5e9]/10">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5 transition-colors">
              <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
            </button>
            <div className="flex items-center gap-2">
              <img src="/images/marketflow-logo.png" alt="Marketflow" className="w-7 h-7 object-contain" />
              <span className="text-lg font-extrabold tracking-tight text-white">Market<span className="text-[#c28ee7]">flow</span></span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button ref={notificationButtonRef} onClick={handleNotificationToggle} className="relative p-2 rounded-lg hover:bg-white/5 transition-colors">
              <Bell size={20} className="text-[var(--text-secondary)]" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center font-bold">{unreadCount}</span>
              )}
            </button>
            <button ref={profileButtonRef} onClick={() => setShowProfile(!showProfile)} className="w-8 h-8 rounded-full bg-gradient-to-br from-[#b46de0] to-[#632391] flex items-center justify-center text-white font-bold text-xs overflow-hidden ring-2 ring-white/10">
              {user?.avatar ? <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" /> : ((user?.username || user?.name || 'U').charAt(0).toUpperCase())}
            </button>
            <button onClick={() => setMobileMenu(!mobileMenu)} className="p-2 rounded-lg hover:bg-white/5 transition-colors md:hidden">
              {mobileMenu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {showNotif && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              ref={notificationMenuRef}
              className="absolute right-4 top-14 w-72 glass-card z-50 overflow-hidden"
            >
              <div className="p-3 border-b border-white/5 flex items-center justify-between">
                <span className="font-semibold text-sm">{copy("Notifications")}</span>
                <div className="flex items-center gap-2">
                  {notifications.length > 0 && (
                    <button
                      onClick={() => {
                        clearNotifications();
                      }}
                      className="text-[10px] text-[var(--text-muted)] hover:text-white transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                  <button onClick={() => setShowNotif(false)}><X size={14} /></button>
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-5 text-center">
                    <Bell size={24} className="mx-auto mb-2 text-[var(--text-muted)]" />
                    <p className="text-sm font-medium text-[var(--text-secondary)]">{copy("No notifications")}</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">Welcome messages, deposits and withdrawals will appear here.</p>
                  </div>
                ) : (
                  notifications.map(n => (
                    <div key={n.id} className={`p-3 border-b border-white/5 hover:bg-white/5 transition-colors ${!n.read ? 'bg-[var(--accent-gold)]/5' : ''}`}>
                      <div className="flex items-start gap-2">
                        <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                          n.type === 'success' ? 'bg-green-500' :
                          n.type === 'warning' ? 'bg-orange-500' :
                          n.type === 'error' ? 'bg-red-500' :
                          'bg-blue-500'
                        }`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{n.title}</p>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{n.message}</p>
                          <p className="text-[10px] text-[var(--text-muted)] mt-1">
                            {new Date(n.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <button
                          onClick={(event) => {
                            event.stopPropagation();
                            deleteNotification(n.id);
                          }}
                          className="rounded-md p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-white"
                          aria-label="Delete notification"
                          title="Delete"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showProfile && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              ref={profileMenuRef}
              className="absolute right-4 top-14 w-56 glass-card z-50 overflow-hidden"
            >
              <div className="p-3 border-b border-white/5">
                <p className="font-semibold text-sm">{user?.username || user?.name}</p>
                <p className="text-xs text-[var(--text-secondary)]">{user?.email}</p>
                <div className="flex items-center gap-1 mt-1">
                  <Crown size={12} className="text-[var(--accent-gold)]" />
                  <span className="text-xs text-[var(--accent-gold)]">VIP {user?.vipLevel}</span>
                </div>
              </div>
              {accountNavItems.filter(item => item.path === '/training').map(item => (
                <button key={item.path} onClick={() => { navigate(item.path); setShowProfile(false); }} className="w-full text-left px-3 py-3 text-sm text-[var(--accent-gold)] hover:bg-white/5 transition-colors flex items-start gap-2">
                  <BookOpen size={16} className="mt-0.5 shrink-0" /><span>{item.label}</span>
                </button>
              ))}
              <button onClick={() => { navigate('/profile'); setShowProfile(false); }} className="w-full text-left px-3 py-2 text-sm hover:bg-white/5 transition-colors flex items-center gap-2">
                <UserIcon size={14} /> {copy("Profile")}
              </button>
              <button onClick={() => { navigate('/settings'); setShowProfile(false); }} className="w-full text-left px-3 py-2 text-sm hover:bg-white/5 transition-colors flex items-center gap-2">
                <Settings size={14} /> {copy("Settings")}
              </button>
              <button onClick={logout} className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-white/5 transition-colors flex items-center gap-2">
                <LogOut size={14} /> {copy("Logout")}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {mobileMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-30 md:hidden"
            onClick={() => setMobileMenu(false)}
          >
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className="w-64 h-full overflow-y-auto bg-[var(--bg-secondary)] p-4"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-6">
                <img src="/images/marketflow-logo.png" alt="Marketflow" className="w-10 h-10 object-contain" />
                <span className="text-xl font-bold gold-text-gradient">Marketflow</span>
              </div>
              {navItems.map(item => (
                <button
                  key={item.path}
                  onClick={() => { navigate(item.path); setMobileMenu(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl mb-1 flex items-center gap-3 transition-colors ${isActive(item.path) ? 'bg-[var(--accent-gold)]/20 text-[var(--accent-gold)]' : 'text-[var(--text-secondary)] hover:bg-white/5'}`}
                >
                  <item.icon size={18} />
                  <span className="text-sm font-medium">{item.label}</span>
                </button>
              ))}
              <div className="my-4 border-t border-white/10" />
              <p className="px-4 pb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">{copy("Account")}</p>
              {accountNavItems.map(item => (
                <button
                  key={item.path}
                  onClick={() => { navigate(item.path); setMobileMenu(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl mb-1 flex items-center gap-3 transition-colors ${isActive(item.path) ? 'bg-[var(--accent-gold)]/20 text-[var(--accent-gold)]' : 'text-[var(--text-secondary)] hover:bg-white/5'}`}
                >
                  <item.icon size={18} />
                  <span className="text-sm font-medium">{item.label}</span>
                </button>
              ))}
              {supportChannels.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenu(false);
                    setShowSupportCenter(true);
                  }}
                  className="mt-2 w-full rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-left text-emerald-200 transition-colors hover:bg-emerald-500/15 flex items-center gap-3"
                >
                  <Headphones size={18} />
                  <span className="text-sm font-semibold">Customer Service</span>
                </button>
              )}
              {supportChannels.filter(channel => channel.id === 'telegram').map(channel => (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => {
                    setMobileMenu(false);
                    channel.onClick();
                  }}
                  className="mt-2 w-full rounded-xl border border-sky-400/20 bg-sky-500/10 px-4 py-3 text-left text-sky-200 transition-colors hover:bg-sky-500/15 flex items-center gap-3"
                >
                  <Send size={18} className="shrink-0" />
                  <span className="text-sm font-semibold">{channel.label}</span>
                </button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 overflow-y-auto no-scrollbar pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {supportChannels.length > 0 && (
        <button
          type="button"
          onClick={() => setShowSupportCenter(true)}
          className="fixed bottom-[5.35rem] right-4 z-40 flex items-center gap-2 rounded-full border border-emerald-300/25 bg-[linear-gradient(135deg,#0bbf7a,#1f7ae0)] px-4 py-3 text-xs font-black text-white shadow-[0_18px_40px_rgba(15,191,122,0.25)] md:bottom-6 md:right-[calc(50%-28rem)]"
          aria-label="Open customer service"
        >
          <Headphones size={17} />
          <span>Support</span>
        </button>
      )}

      <AnimatePresence>
        {showSupportCenter && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-end justify-center bg-black/65 px-4 pb-4"
            onClick={() => setShowSupportCenter(false)}
          >
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 24, stiffness: 260 }}
              className="w-full max-w-md rounded-[1.4rem] border border-white/[0.08] bg-[var(--bg-secondary)] p-4 shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
              onClick={event => event.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300">Marketflow</p>
                  <h3 className="text-lg font-black text-white">Customer Service</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSupportCenter(false)}
                  className="rounded-full bg-white/[0.06] p-2 text-[var(--text-secondary)] hover:text-white"
                  aria-label="Close customer service"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-2">
                {supportChannels.map(channel => (
                  <button
                    key={channel.id}
                    type="button"
                    onClick={() => {
                      setShowSupportCenter(false);
                      window.setTimeout(channel.onClick, 80);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-transform active:scale-[0.99] ${channel.className}`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/20">
                      <channel.icon size={19} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-black">{channel.label}</span>
                      <span className="block truncate text-[10px] opacity-75">{channel.detail}</span>
                    </span>
                    <ChevronRight size={16} className="opacity-70" />
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="mobile-app-nav fixed bottom-0 left-0 right-0 z-40 max-w-md md:max-w-4xl lg:max-w-6xl mx-auto border-t border-white/[0.08] bg-[#100819]/96 shadow-[0_-18px_44px_rgba(0,0,0,0.55)] backdrop-blur-2xl">
        <div className="flex items-center justify-around px-1 pb-2 pt-2">
          {navItems.slice(0, 5).map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`relative flex flex-col items-center gap-0.5 py-1.5 px-2.5 rounded-xl transition-all ${isActive(item.path) ? 'bg-purple-500/14 text-purple-200' : 'text-slate-400 hover:text-white'}`}
            >
              <div className="relative">
                <item.icon size={20} className={isActive(item.path) ? 'drop-shadow-[0_0_8px_rgba(168,85,247,0.65)]' : ''} />
                {item.path === '/orders' && activeOrderCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 bg-red-500 rounded-full text-[9px] flex items-center justify-center font-bold text-white px-1">
                    {activeOrderCount}
                  </span>
                )}
              </div>
              <span className="max-w-[4.7rem] truncate text-[10px] font-semibold leading-tight">{item.label}</span>
            </button>
          ))}
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>
    </div>
  );
}

/* ─── Wallet Page ─── */
/* ═══════════════════════════════════════════════════════════
   ─── KYC PAGE ─── Professional Multi-Step Wizard
   ═══════════════════════════════════════════════════════════ */
/* ─── VIP Page ─── */
/* ─── Leaderboard Page ─── */
/* ─── How It Works Page ─── */
/* ─── Operations Page ─── */
/* ─── Customer Support Page ─── */
/* ─── Certificate Page ─── */
/* ─── Payment Methods Page ─── */
/* ─── Payment Method Edit Form (Inline) ─── */
/* ─── Crypto Config Form ─── */
/* ─── Mobile Config Form ─── */
/* ─── Bank Config Form ─── */
/* ─── Revenue Rules Page ─── */
/* ─── Tutorial Page ─── */
/* ─── Privacy Policy Page ─── */
/* ─── Terms of Service Page ─── */
/* ─── Help Center Page ─── */
/* ─── Admin Page ─── */

/* ═══════════════════════════════════════════════════════════
   ─── ADMIN SESSION MANAGEMENT ───
   Separate authentication system for Admin (RBAC)
   ═══════════════════════════════════════════════════════════ */

interface AdminSession {
  id: string;
  name: string;
  email: string;
  role: 'admin';
  avatar?: string;
  lastLogin: string;
}

const ADMIN_KEY = 'mf_admin_session';
function getAdminSession(): AdminSession | null {
  try {
    const raw = accountLocalStorage.getItem(ADMIN_KEY);
    if (!raw) return null;

    const session = JSON.parse(raw);
    if (session?.token) delete session.token;
    return session?.role === 'admin' ? session : null;
  } catch {
    return null;
  }
}

function setAdminSession(session: AdminSession) {
  const { token: _legacyToken, ...safeSession } = session as AdminSession & { token?: string };
  accountLocalStorage.setItem(ADMIN_KEY, JSON.stringify(safeSession));
}

function clearAdminSession() {
  accountLocalStorage.removeItem(ADMIN_KEY);
  tokenStorage.remove(ADMIN_ACCESS_TOKEN_KEY).catch(() => {});
  tokenStorage.remove(ADMIN_REFRESH_TOKEN_KEY).catch(() => {});
  accountLocalStorage.removeItem('mf_admin_session');
  accountLocalStorage.removeItem(ADMIN_ACCESS_TOKEN_KEY);
  accountLocalStorage.removeItem(ADMIN_REFRESH_TOKEN_KEY);
  accountLocalStorage.removeItem(ACCESS_TOKEN_KEY);
}

function isAdminAuthenticated(): boolean {
  return Boolean(getAdminSession());
}

async function adminLogin(email: string, password: string): Promise<AdminSession | null> {
  try {
    const result = await api.adminLogin(email, password);

    if (!result?.accessToken || !result?.user?.isAdmin) {
      throw new Error('You do not have permission to perform this action.');
    }

    await tokenStorage.set(ADMIN_ACCESS_TOKEN_KEY, result.accessToken);

    if (result.refreshToken) {
      await tokenStorage.set(ADMIN_REFRESH_TOKEN_KEY, result.refreshToken);
    }

    const session: AdminSession = {
      id: result.user.id,
      name: result.user.username || result.user.name || 'Administrator',
      email: result.user.email,
      role: 'admin',
      lastLogin: new Date().toISOString(),
    };

    setAdminSession(session);

    return session;
  } catch (error) {
    clearAdminSession();

    throw error instanceof Error
      ? error
      : new Error('Incorrect email or password.');
  }
}

// Hook for admin auth state
function useAdminAuth() {
  const [admin, setAdmin] = useState<AdminSession | null>(getAdminSession);

  const login = useCallback(async (email: string, password: string) => {
    const session = await adminLogin(email, password);

    if (session) {
      setAdmin(session);
      return true;
    }

    return false;
  }, []);

  const logout = useCallback(() => {
    clearAdminSession();
    setAdmin(null);
  }, []);

  return {
    admin,
    isLoggedIn: Boolean(admin),
    login,
    logout,
  };
}

/* ═══════════════════════════════════════════════════════════
   ─── ADMIN LOGIN PAGE ───
   Independent admin login at /admin/login
   ═══════════════════════════════════════════════════════════ */
function AdminLoginPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.email || !form.password) {
      setError('All fields are required');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const result = await api.adminLogin(form.email.trim(), form.password);

      if (!result?.accessToken || !result?.user?.isAdmin) {
        throw new Error('Incorrect email or password.');
      }

      await tokenStorage.set(ADMIN_ACCESS_TOKEN_KEY, result.accessToken);

      if (result.refreshToken) {
        await tokenStorage.set(ADMIN_REFRESH_TOKEN_KEY, result.refreshToken);
      }

      setAdminSession({
        id: result.user.id,
        name: result.user.username || result.user.name || 'Administrator',
        email: result.user.email,
        role: 'admin',
        lastLogin: new Date().toISOString(),
      });

      navigate('/admin', { replace: true });
    } catch (err) {
      clearAdminSession();
      setError(err instanceof Error ? err.message : 'Incorrect email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-gold)] flex items-center justify-center mx-auto mb-4">
            <BarChart3 size={32} className="text-black" />
          </div>
          <h1 className="text-2xl font-bold gold-text-gradient">Marketflow Admin</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-2">Administration Panel</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="glass-card p-6 space-y-4">
            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2"
              >
                <AlertTriangle size={16} />
                {error}
              </motion.div>
            )}

            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">Admin Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="Enter admin email"
                  className="w-full pl-10 pr-4 py-3 text-sm"
                  autoComplete="username"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-10 py-3 text-sm"
                  autoComplete="current-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-white"
                  disabled={loading}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In as Admin'}
            </button>
          </div>
        </form>

        <button
          onClick={() => navigate('/login')}
          className="w-full text-center text-xs text-[var(--accent-gold)] hover:underline mt-3"
          disabled={loading}
        >
          ← Back to User Login
        </button>
      </motion.div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   ─── ADMIN LAYOUT ───
   Full-width professional layout, independent from user app
   ═══════════════════════════════════════════════════════════ */
function AdminLayout({ children }: { children: React.ReactNode }) {
  const trainingCount = usePendingCount('training');
  const formsCount = usePendingCount('forms');
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingCounts, setPendingCounts] = useState({
    deposits: 0,
    withdrawals: 0,
    kyc: 0,
  });

  const activeTab = location.pathname.replace('/admin', '').replace('/', '') || 'dashboard';
  const activeTransactionType = new URLSearchParams(location.search).get('type') || '';

  useEffect(() => {
    let cancelled = false;
    const refreshPendingCounts = async () => {
      try {
        const [transactions, kyc] = await Promise.all([
          api.getAllTransactions().catch(() => []),
          api.getAllKyc().catch(() => []),
        ]);
        if (cancelled) return;
        const pendingDeposits = Array.isArray(transactions)
          ? transactions.filter((tx: any) => tx.type === 'deposit' && tx.status === 'pending').length
          : 0;
        const pendingWithdrawals = Array.isArray(transactions)
          ? transactions.filter((tx: any) => tx.type === 'withdrawal' && tx.status === 'pending').length
          : 0;
        setPendingCounts({
          deposits: pendingDeposits,
          withdrawals: pendingWithdrawals,
          kyc: Array.isArray(kyc) ? kyc.filter((item: any) => item.status === 'pending').length : 0,
        });
      } catch {
        if (!cancelled) {
          setPendingCounts({ deposits: 0, withdrawals: 0, kyc: 0 });
        }
      }
    };
    refreshPendingCounts();
    const interval = window.setInterval(refreshPendingCounts, 15000);
    window.addEventListener('focus', refreshPendingCounts);
    window.addEventListener('marketflow:admin-transactions-refresh', refreshPendingCounts);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshPendingCounts);
      window.removeEventListener('marketflow:admin-transactions-refresh', refreshPendingCounts);
    };
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'training', label: 'Mentors et formations', icon: BookOpen, badge: trainingCount ?? undefined },
    { id: 'referrals', label: 'Referrals', icon: Gift },
    { id: 'forms', label: 'Forms', icon: FileText, badge: formsCount ?? undefined },
    { id: 'receipts', label: 'Receipts', icon: Receipt },
    { id: 'transactions', label: 'Transactions', icon: Receipt },
    { id: 'deposits', label: 'Deposits', icon: Download, path: '/admin/transactions?type=deposits', badge: pendingCounts.deposits },
    { id: 'withdrawals', label: 'Withdrawals', icon: Upload, path: '/admin/transactions?type=withdrawals', badge: pendingCounts.withdrawals },
    { id: 'trades', label: 'Promoter Reviews', icon: TrendingUp },
    { id: 'vip-upgrades', label: 'VIP Upgrades', icon: Crown },
    { id: 'kyc', label: 'KYC Verification', icon: Shield, badge: pendingCounts.kyc },
    { id: 'tickets', label: 'Support Tickets', icon: MessageCircle },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'platform', label: 'Platform', icon: Settings },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'contacts', label: 'Contacts', icon: Mail },
  ];

  const handleNav = (item: typeof navItems[number]) => {
    const path = item.path || (item.id === 'dashboard' ? '/admin' : `/admin/${item.id}`);
    navigate(path);
    setMobileOpen(false);
  };

  return (
  <div className="min-h-screen bg-[#0a0a0b] text-white flex">
    <AnimatePresence>
      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </AnimatePresence>

    <aside
      className={`fixed lg:static inset-y-0 left-0 z-50 bg-[#111113] border-r border-white/[0.06] flex flex-col transition-all duration-300 ${
        collapsed ? 'w-[72px]' : 'w-[260px]'
      } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
    >
      <div className={`flex items-center gap-3 px-4 h-16 border-b border-white/[0.06] flex-shrink-0 ${collapsed ? 'justify-center px-2' : ''}`}>
        <div className="w-9 h-9 rounded-xl bg-[var(--accent-gold)] flex items-center justify-center flex-shrink-0">
          <BarChart3 size={20} className="text-black" />
        </div>

        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="font-bold text-sm leading-tight whitespace-nowrap">Marketflow</h1>
            <p className="text-[10px] text-[var(--text-muted)] whitespace-nowrap">Admin Panel</p>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5 no-scrollbar">
        {navItems.map(item => {
          const isActive = activeTab === item.id
            || (activeTab === '' && item.id === 'dashboard')
            || (activeTab === 'transactions' && activeTransactionType === item.id);

          return (
            <button
              key={item.id}
              onClick={() => handleNav(item)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]'
                  : 'text-[var(--text-secondary)] hover:text-white hover:bg-white/[0.04]'
              } ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <item.icon size={18} className="flex-shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && Number(item.badge || 0) > 0 && (
                <span className="ml-auto min-w-[20px] rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-black text-white">
                  {item.badge}
                </span>
              )}
              {collapsed && Number(item.badge || 0) > 0 && (
                <span className="absolute right-1 top-1 min-w-[16px] rounded-full bg-red-500 px-1 text-center text-[9px] font-black text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className={`p-3 border-t border-white/[0.06] flex-shrink-0 ${collapsed ? 'px-2' : ''}`}>
        <button
          onClick={() => {
            logout();
            navigate('/admin/login', { replace: true });
          }}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 transition-all ${collapsed ? 'justify-center px-2' : ''}`}
        >
          <LogOut size={18} className="flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>

    <div className="flex-1 flex flex-col min-w-0">
      <header className="h-16 bg-[#111113]/80 backdrop-blur-xl border-b border-white/[0.06] flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08]"
          >
            <Menu size={18} />
          </button>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08]"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>

          <div>
            <h2 className="text-sm font-semibold capitalize">{activeTab || 'Dashboard'}</h2>
            <p className="text-[10px] text-[var(--text-muted)] hidden sm:block">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCrispAdminInbox}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-medium hover:bg-green-500/15 transition-colors"
            title="Open Crisp inbox"
          >
            <MessageCircle size={12} /> Crisp Inbox
          </button>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--accent-gold)]/15 text-[var(--accent-gold)] text-xs font-medium">
            <Shield size={12} /> Admin
          </span>

          <div className="flex items-center gap-2.5 pl-3 border-l border-white/[0.06]">
            <div className="w-8 h-8 rounded-full bg-[var(--accent-gold)]/20 flex items-center justify-center text-[var(--accent-gold)] font-bold text-xs">
              {admin?.name?.charAt(0) || 'A'}
            </div>

            <div className="hidden md:block">
              <p className="text-sm font-medium leading-tight">{admin?.name || 'Admin'}</p>
              <p className="text-[10px] text-[var(--text-muted)]">{admin?.email}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 lg:p-6 xl:p-8 overflow-auto">
        <div className="max-w-[1400px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  </div>
);
}
/* ═══════════════════════════════════════════════════════════
   ─── ADMIN PAGE ───
   Professional SaaS dashboard (Stripe/Binance inspired)
   ═══════════════════════════════════════════════════════════ */
function AdminPage() {
  const location = useLocation();
  const subPath = location.pathname.replace('/admin', '').replace('/', '') || 'dashboard';

  const [users, setUsers] = useState<any[]>(() => getAdminUsersFromLocalState());
  const [usersSource, setUsersSource] = useState<'backend' | 'local'>('local');
  const [usersError, setUsersError] = useState('');

  const [kycRequests, setKycRequests] = useState<any[]>(() => readKycCache().map(normalizeKycRequest));
  const [kycError, setKycError] = useState('');
  const [adminTickets, setAdminTickets] = useState<any[]>(() => getSupportTickets());

  const updateAdminUsersState = useCallback((updater: (current: any[]) => any[], persistLocalFallback = false) => {
    setUsers(prev => {
      const updated = updater(prev).map(normalizeAppAdminUser);
      if (persistLocalFallback) {
        accountLocalStorage.setItem('mf_all_users', JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  const loadAdminUsers = useCallback(async () => {
    if (!getAdminSession()) {
      setUsers([]);
      setUsersSource('backend');
      setUsersError('Please sign in again.');
      return;
    }

    try {
      const backendUsers = await api.getUsers();
      const normalized = backendUsers.map(normalizeAppAdminUser);
      setUsers(normalized);
      setUsersSource('backend');
      setUsersError('');
    } catch (error) {
      // Keep the last successful list visible when a refresh fails.
      setUsersSource('backend');
      setUsersError('Unable to refresh the user list. Previously loaded information may be out of date.');
    }
  }, []);

  const loadKycRequests = useCallback(async () => {
    const localRequests = readKycCache().map(normalizeKycRequest);
    if (!getAdminSession()) {
      setKycRequests(localRequests);
      return;
    }

    try {
      const backendRequests = await api.getAllKyc();
      const normalized = backendRequests.map(normalizeKycRequest);
      // The backend is the source of truth: publish it before touching the
      // offline cache, so a storage quota failure can never hide fresh data.
      setKycRequests(normalized);
      setKycError('');
      persistKycCache(normalized);
    } catch (error) {
      setKycRequests(localRequests);
      setKycError(error instanceof Error ? error.message : 'Backend KYC unavailable');
    }
  }, []);

  const loadAdminTickets = useCallback(async () => {
    const localTickets = getSupportTickets();
    if (!getAdminSession()) {
      setAdminTickets(localTickets);
      return;
    }

    try {
      const backendTickets = await api.getTickets();
      setAdminTickets(backendTickets);
      accountLocalStorage.setItem('mf_support_tickets', JSON.stringify(backendTickets));
    } catch {
      setAdminTickets(localTickets);
    }
  }, []);

  useEffect(() => {
    loadAdminUsers();
    loadKycRequests();
    loadAdminTickets();
  }, [subPath, loadAdminUsers, loadKycRequests, loadAdminTickets]);

  useEffect(() => {
    if (!getAdminSession()) return;
    const refreshAdminData = () => {
      loadAdminUsers();
      if (document.visibilityState === 'visible' && subPath !== 'users') {
        loadAdminTickets();
      }
    };
    window.addEventListener('focus', refreshAdminData);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') refreshAdminData();
    }, 30000);
    return () => {
      window.removeEventListener('focus', refreshAdminData);
      window.clearInterval(interval);
    };
  }, [loadAdminUsers, loadAdminTickets, subPath]);

  const suspendUser = async (id: string, nextIsActive?: boolean) => {
    const shouldUseBackend = Boolean(getAdminSession()) && !isLocalAdminRecordId(id);
    if (shouldUseBackend) {
      try {
        const updatedUser = normalizeAppAdminUser(await api.suspendUser(id, nextIsActive));
        updateAdminUsersState(prev => prev.map(u => u.id === id ? { ...u, ...updatedUser } : u));
        setUsersError('');
        return;
      } catch (error) {
        setUsersError(error instanceof Error ? error.message : 'Backend suspend failed');
        return;
      }
    }
    updateAdminUsersState(prev => prev.map(u => {
        if (u.id !== id) return u;
        const isActive = typeof nextIsActive === 'boolean' ? nextIsActive : u.status === 'suspended';
        return { ...u, status: isActive ? 'active' : 'suspended', isActive };
      }), true);
  };
  const deleteUser = async (id: string) => {
    if (!confirm('Delete this user permanently?')) return;
    const shouldUseBackend = Boolean(getAdminSession()) && !isLocalAdminRecordId(id);
    if (shouldUseBackend) {
      try {
        await api.deleteUser(id);
        updateAdminUsersState(prev => prev.filter(u => u.id !== id));
        setUsersError('');
        return;
      } catch (error) {
        setUsersError(error instanceof Error ? error.message : 'Backend delete failed');
        return;
      }
    }
    updateAdminUsersState(prev => prev.filter(u => u.id !== id), true);
  };
  const updateUserVip = async (id: string, level: number) => {
    const shouldUseBackend = Boolean(getAdminSession()) && !isLocalAdminRecordId(id);
    if (shouldUseBackend) {
      try {
        const updatedUser = normalizeAppAdminUser(await api.updateVip(id, level));
        updateAdminUsersState(prev => prev.map(u => u.id === id ? { ...u, ...updatedUser } : u));
        setUsersError('');
        return updatedUser;
      } catch (error) {
        setUsersError(error instanceof Error ? error.message : 'Backend VIP update failed');
        throw error;
      }
    }
    const localUser = users.find(u => u.id === id);
    const updatedUser = { ...localUser, vip: level, vipLevel: level };
    updateAdminUsersState(prev => prev.map(u => u.id === id ? { ...u, vip: level, vipLevel: level } : u), true);
    return updatedUser;
  };
  const updateAdminUser = async (id: string, data: any) => {
    const shouldUseBackend = Boolean(getAdminSession()) && !isLocalAdminRecordId(id);
    if (shouldUseBackend) {
      try {
        const updatedUser = normalizeAppAdminUser(await api.updateUser(id, data));
        updateAdminUsersState(prev => prev.map(u => u.id === id ? { ...u, ...updatedUser } : u));
        setUsersError('');
        return updatedUser;
      } catch (error) {
        setUsersError(error instanceof Error ? error.message : 'Backend user update failed');
        throw error;
      }
    }

    const localUser = users.find(u => u.id === id);
    const updatedUser = normalizeAppAdminUser({
      ...localUser,
      ...data,
      vipLevel: data.vipLevel ?? localUser?.vipLevel,
      status: data.status ?? localUser?.status,
      kycStatus: data.kycStatus ?? localUser?.kycStatus,
    });
    updateAdminUsersState(prev => prev.map(u => u.id === id ? { ...u, ...updatedUser } : u), true);
    return updatedUser;
  };
  const updateUserKycStatus = (email: string, kycStatus: string, kycVerified: boolean, req?: any) => {
    const personal = req?.personal || {};
    const address = req?.address || {};
    const legalName = `${personal.firstName || ''} ${personal.lastName || ''}`.trim();
    try {
      const profileRaw = accountLocalStorage.getItem('mf_user_profile');
      const profile = profileRaw ? JSON.parse(profileRaw) : {};
      if (profile.email === email) {
        profile.kycStatus = kycStatus;
        profile.kycVerified = kycVerified;
        if (legalName) profile.legalName = legalName;
        if (address.country) profile.country = address.country;
        accountLocalStorage.setItem('mf_user_profile', JSON.stringify(profile));
        window.dispatchEvent(new StorageEvent('storage', { key: 'mf_user_profile' }));
      }
    } catch { /* ignore */ }
    updateAdminUsersState(prev => prev.map(u => u.email === email ? { ...u, kycStatus, kycVerified, legalName: legalName || u.legalName, country: address.country || u.country } : u), !getAdminSession());
  };

  const approveKYC = async (id: string) => {
    const req = kycRequests.find((k: any) => k.id === id);
    const shouldUseBackend = Boolean(getAdminSession()) && !isLocalAdminRecordId(id);
    if (shouldUseBackend) {
      try {
        const approved = normalizeKycRequest(await api.approveKyc(id));
        const updated = kycRequests.map((k: any) => k.id === id ? approved : k);
        setKycRequests(updated);
        persistKycCache(updated);
        if (approved.email) updateUserKycStatus(approved.email, 'approved', true, approved);
        setKycError('');
        loadAdminUsers();
        return;
      } catch (error) {
        setKycError(error instanceof Error ? error.message : 'Backend KYC approval failed');
        return;
      }
    }
    const updated = kycRequests.map((k: any) => k.id === id ? { ...k, status: 'approved' } : k);
    setKycRequests(updated);
    persistKycCache(updated);
    if (req?.email) updateUserKycStatus(req.email, 'approved', true, req);
    setKycError('');
  };
  const revokeKYC = async (id: string) => {
    const req = kycRequests.find((k: any) => k.id === id);
    if (!req) return;
    const shouldUseBackend = Boolean(getAdminSession()) && !isLocalAdminRecordId(id);
    if (shouldUseBackend) {
      try {
        const revoked = normalizeKycRequest(await api.revokeKyc(id));
        const updated = kycRequests.map((k: any) => k.id === id ? revoked : k);
        setKycRequests(updated);
        persistKycCache(updated);
        if (revoked.email) updateUserKycStatus(revoked.email, 'not_submitted', false, revoked);
        setKycError('');
        loadAdminUsers();
        return;
      } catch (error) {
        setKycError(error instanceof Error ? error.message : 'Backend KYC revoke failed');
        return;
      }
    }
    const updated = kycRequests.map((k: any) => k.id === id ? { ...k, status: 'revoked' } : k);
    setKycRequests(updated);
    persistKycCache(updated);
    if (req?.email) updateUserKycStatus(req.email, 'not_submitted', false, req);
    setKycError('');
  };
  const rejectKYC = async (id: string) => {
    const req = kycRequests.find((k: any) => k.id === id);
    const shouldUseBackend = Boolean(getAdminSession()) && !isLocalAdminRecordId(id);
    if (shouldUseBackend) {
      try {
        const rejected = normalizeKycRequest(await api.rejectKyc(id));
        const updated = kycRequests.map((k: any) => k.id === id ? rejected : k);
        setKycRequests(updated);
        persistKycCache(updated);
        if (rejected.email) updateUserKycStatus(rejected.email, 'rejected', false, rejected);
        setKycError('');
        loadAdminUsers();
        return;
      } catch (error) {
        setKycError(error instanceof Error ? error.message : 'Backend KYC rejection failed');
        return;
      }
    }
    const updated = kycRequests.map((k: any) => k.id === id ? { ...k, status: 'rejected' } : k);
    setKycRequests(updated);
    persistKycCache(updated);
    if (req?.email) updateUserKycStatus(req.email, 'rejected', false, req);
    setKycError('');
  };
  const updateTicketStatus = async (ticketId: string, status: string) => {
    if (getAdminSession() && !isLocalAdminRecordId(ticketId)) {
      try {
        const updatedTicket = await api.updateTicketStatus(ticketId, status);
        setAdminTickets(prev => prev.map((ticket: any) => ticket.id === ticketId ? updatedTicket : ticket));
        return;
      } catch {
        // Keep local fallback available when the backend is temporarily unavailable.
      }
    }
    updateSupportTicket(ticketId, { status: status as 'open' | 'in_progress' | 'resolved' | 'closed' });
    setAdminTickets(getSupportTickets());
  };

  const stats = {
    totalUsers: users.length,
    activeUsers: users.filter(u => u.status === 'active').length,
    suspendedUsers: users.filter(u => u.status === 'suspended').length,
    totalBalance: users.reduce((sum, u) => sum + (Number(u.balance) || 0), 0),
    totalProfit: users.reduce((sum, u) => sum + (Number(u.totalProfit) || 0), 0),
    pendingKyc: kycRequests.filter((k: any) => k.status === 'pending').length,
    approvedKyc: kycRequests.filter((k: any) => k.status === 'approved').length,
    openTickets: adminTickets.filter((t: any) => t.status === 'open').length,
    avgBalance: Math.round(users.reduce((sum, u) => sum + (Number(u.balance) || 0), 0) / Math.max(users.length, 1)),
  };

  const monthKeys = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      month: date.toLocaleDateString('en-US', { month: 'short' }),
      revenue: 0,
      users: 0,
    };
  });
  const revenueData = monthKeys.map(item => ({ ...item }));
  const revenueByMonth = new Map(revenueData.map(item => [item.key, item]));
  getTransactions().forEach(tx => {
    if (tx.status !== 'approved') return;
    const item = revenueByMonth.get(normalizeDate(tx.updatedAt || tx.createdAt).slice(0, 7));
    if (item) item.revenue += Number(tx.platformFee || 0) + Number(tx.managementFee || 0);
  });
  getUserTrades().forEach(trade => {
    if (!['fulfilled', 'payment_approved'].includes(trade.status)) return;
    const item = revenueByMonth.get(normalizeDate(trade.paymentApprovedAt || trade.fulfilledAt || trade.createdAt).slice(0, 7));
    if (item) item.revenue += Number(trade.platformFee || 0) + Number(trade.logisticsFee || 0);
  });
  users.forEach(user => {
    const item = revenueByMonth.get(normalizeDate(user.joinDate).slice(0, 7));
    if (item) item.users += 1;
  });

  switch (subPath) {
    case 'dashboard': return <AdminDashboard stats={stats} revenueData={revenueData} users={users.slice(0, 6)} usersSource={usersSource} usersError={usersError} />;
    case 'users': return <AdminUsersPage users={users} usersSource={usersSource} usersError={usersError} onSuspend={suspendUser} onDelete={deleteUser} onVipUpdate={updateUserVip} onUserUpdate={updateAdminUser} />;
    case 'training': return <AdminTrainingPage />;
    case 'referrals': return <AdminReferralsPage />;
    case 'forms': return <AdminFormsPage />;
    case 'receipts': return <AdminReceiptsPage />;
    case 'transactions': return <AdminTransactionsPage />;
    case 'trades': return <AdminTradesPage />;
    case 'vip-upgrades': return <AdminVipUpgradesPage />;
    case 'kyc': return <AdminKycPage kycRequests={kycRequests} error={kycError} onApprove={approveKYC} onReject={rejectKYC} onRevoke={revokeKYC} />;
    case 'tickets': return <AdminTicketsPage tickets={adminTickets} onStatusChange={updateTicketStatus} />;
    case 'payments': return <AdminPaymentsPage />;
    case 'platform': return <AdminPlatformPage />;
    case 'security': return <AdminSecurityPage />;
    case 'contacts': return <AdminContactsPage />;
    default: return <AdminDashboard stats={stats} revenueData={revenueData} users={users.slice(0, 6)} usersSource={usersSource} usersError={usersError} />;
  }
}

function AppRouter() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/careers" element={<CareersPage />} />
        <Route path="/careers/privacy" element={<ApplicantPrivacyPage />} />
        <Route path="/careers/training" element={<CandidateTrainingPage />} />
        <Route path="/careers/:slug" element={<CareerJobPage />} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/training-login" element={<TrainingLoginPage />} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
        <Route path="/registration-success" element={<RegistrationSuccessPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/password-change/confirm" element={<PasswordChangeConfirmPage />} />
        <Route path="/forgot" element={<ForgotPasswordPage />} />
        <Route path="/forms/payslip-cars" element={<PayslipCarsFormPage />} />
        <Route path="/forms/candidate-rater" element={<Navigate to="/careers/dealership-promoter" replace />} />
        <Route path="/forms/candidate-rater/status" element={<CandidateStatusPage />} />
        <Route path="/receipt" element={<AdminRoute><ReceiptsPage /></AdminRoute>} />
        <Route path="/receipts" element={<AdminRoute><ReceiptsPage /></AdminRoute>} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-of-service" element={<TermsOfServicePage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminRoute><AdminLayout><AdminPage /></AdminLayout></AdminRoute>} />
        <Route path="/admin/*" element={<AdminRoute><AdminLayout><AdminPage /></AdminLayout></AdminRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><AppLayout><DashboardPage /></AppLayout></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><AppLayout><TradesPage /></AppLayout></ProtectedRoute>} />
        <Route path="/trades" element={<Navigate to="/orders" replace />} />
        <Route path="/records" element={<ProtectedRoute><AppLayout><RecordsPage /></AppLayout></ProtectedRoute>} />
        <Route path="/training" element={<ProtectedRoute><AppLayout><TrainingPage /></AppLayout></ProtectedRoute>} />
        <Route path="/wallet" element={<ProtectedRoute><AppLayout><WalletPage /></AppLayout></ProtectedRoute>} />
        <Route path="/vip" element={<ProtectedRoute><AppLayout><VIPPage /></AppLayout></ProtectedRoute>} />
        <Route path="/leaderboard" element={<ProtectedRoute><AppLayout><LeaderboardPage /></AppLayout></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><AppLayout><ProfilePage /></AppLayout></ProtectedRoute>} />
        <Route path="/team" element={<ProtectedRoute><AppLayout><TeamPage /></AppLayout></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><AppLayout><SettingsPage /></AppLayout></ProtectedRoute>} />
        <Route path="/kyc" element={<ProtectedRoute><AppLayout><KYCPage /></AppLayout></ProtectedRoute>} />
        <Route path="/support" element={<ProtectedRoute><AppLayout><CustomerSupportPage /></AppLayout></ProtectedRoute>} />
        <Route path="/how-it-works" element={<AppLayout><HowItWorksPage /></AppLayout>} />
        <Route path="/certificate" element={<ProtectedRoute><AppLayout><CertificatePage /></AppLayout></ProtectedRoute>} />
        <Route path="/payment-methods" element={<ProtectedRoute><AppLayout><PaymentMethodsPage /></AppLayout></ProtectedRoute>} />
        <Route path="/revenue-rules" element={<ProtectedRoute><AppLayout><RevenueRulesPage /></AppLayout></ProtectedRoute>} />
        <Route path="/tutorial" element={<ProtectedRoute><AppLayout><TutorialPage /></AppLayout></ProtectedRoute>} />
        <Route path="/help-center" element={<ProtectedRoute><AppLayout><HelpCenterPage /></AppLayout></ProtectedRoute>} />
        <Route path="/edit-profile" element={<ProtectedRoute><AppLayout><EditProfilePage /></AppLayout></ProtectedRoute>} />
      </Routes>
    </Suspense>
  );
}

function RouteLoading() {
  return (
    <div className="fixed inset-0 bg-[#050507] flex items-center justify-center z-[100]">
      <div className="relative flex flex-col items-center gap-4">
        <div className="relative">
          <svg width="56" height="56" viewBox="0 0 56 56" className="animate-spin" style={{ animationDuration: '1.2s' }}>
            <circle
              cx="28" cy="28" r="24"
              fill="none"
              stroke="rgba(212,168,67,0.15)"
              strokeWidth="2"
            />
            <circle
              cx="28" cy="28" r="24"
              fill="none"
              stroke="#D4A843"
              strokeWidth="2"
              strokeDasharray="60 92"
              strokeLinecap="round"
              strokeDashoffset="0"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span style={{ fontFamily: "'Syne', sans-serif", fontSize: '11px', fontWeight: 800, color: '#D4A843', letterSpacing: '0.12em' }}>MF</span>
          </div>
        </div>
        <p style={{ fontSize: '10px', fontWeight: 500, color: '#56566A', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Loading</p>
      </div>
    </div>
  );
}

function RouteHistoryTracker() {
  const location = useLocation();

  useEffect(() => {
    storeInternalRoute(getRoutePath(location));
  }, [location]);

  return null;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isLoggedIn } = useApp();
  if (!isLoggedIn && !getCaptureDemoUserFromUrl()) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isLoggedIn } = useApp();
  if (isLoggedIn) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAdmin = isAdminAuthenticated();
  if (!isAdmin) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

function getCaptureModeParams() {
  const query = window.location.hash.includes('?')
    ? window.location.hash.slice(window.location.hash.indexOf('?') + 1)
    : window.location.search.slice(1);
  const params = new URLSearchParams(query);
  return params.get('capture') === '1' ? params : null;
}

function getCaptureViewport(params: URLSearchParams | null) {
  const width = Math.max(320, Math.min(1200, Number(params?.get('captureWidth') || window.innerWidth || 390)));
  const height = Math.max(560, Math.min(1400, Number(params?.get('captureHeight') || window.innerHeight || 780)));
  return { width, height };
}

function getCaptureDemoParams() {
  const params = getCaptureModeParams();
  return params?.get('demoUserId') ? params : null;
}

function getCaptureDemoUserFromUrl(): User | null {
  const params = getCaptureDemoParams();
  if (!params) return null;

  const memberId = params.get('demoUserId') || 'demo';
  const storedKey = `mf_capture_demo_user_${memberId}`;
  const hasAdminSeed =
    params.has('demoBalance') ||
    params.has('demoUsername') ||
    params.has('demoVip') ||
    params.has('demoKycStatus') ||
    params.has('demoTotalProfit') ||
    params.has('demoTodayProfit') ||
    params.has('demoDailyScore') ||
    params.has('demoFrozenBalance') ||
    params.has('demoNegativeAmount') ||
    params.has('demoPriorityPosition') ||
    params.has('demoOperations') ||
    params.has('demoReviewCompleted') ||
    params.has('demoReviewTotal');

  if (!hasAdminSeed) {
    try {
      const stored = accountSessionStorage.getItem(storedKey);
      if (stored) return JSON.parse(stored);
    } catch {
      // Capture state is optional and never used for real authentication.
    }
  }

  const username = params.get('demoUsername') || 'Demo Dealer';
  const rawBalance = Number(params.get('demoBalance') || 0);
  const rawFrozenBalance = Number(params.get('demoFrozenBalance') || 0);
  const vipLevel = Number(params.get('demoVip') || 0);
  const totalProfit = Number(params.get('demoTotalProfit') || 0);
  const todayProfit = Number(params.get('demoTodayProfit') || 0);
  const dailyScore = Number(params.get('demoDailyScore') || 0);
  const captureTotalOperations = Number(params.get('demoOperations') || 0);
  const captureReviewCompleted = Number(params.get('demoReviewCompleted') ?? params.get('demoOrdersCompleted') ?? 0);
  const captureReviewTotal = Number(params.get('demoReviewTotal') ?? params.get('demoOrdersTotal') ?? 0);
  const captureNegativeAmount = Number(params.get('demoNegativeAmount') || 0);
  const capturePriorityPosition = Number(params.get('demoPriorityPosition') || 0);
  const parseCaptureMoneyList = (value: string | null) => String(value || '')
    .split(',')
    .map(item => Math.round((Number(item.trim()) || 0) * 100) / 100)
    .filter(amount => amount > 0);
  const captureDeposits = parseCaptureMoneyList(params.get('demoDeposits'));
  const captureWithdrawals = parseCaptureMoneyList(params.get('demoWithdrawals'));
  const balance = captureNegativeAmount > 0 ? -Math.abs(captureNegativeAmount) : rawBalance;
  const frozenBalance = captureNegativeAmount > 0 ? Math.max(rawFrozenBalance, rawBalance, 0) : rawFrozenBalance;
  const teamCode = params.get('teamCode') || 'DEMO';
  const kycStatus = params.get('demoKycStatus') || 'approved';

  const demoUser = {
    id: `capture-${memberId}`,
    name: username,
    username,
    legalName: username,
    email: `${username.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'demo'}@capture.marketflowing.com`,
    emailVerified: true,
    phone: '',
    vipLevel,
    balance,
    frozenBalance,
    totalProfit,
    todayProfit,
    dailyScore,
    captureWalletTransactions: [
      ...captureDeposits.map((amount, index) => ({
        id: `capture-deposit-${memberId}-${index}`,
        userId: `capture-${memberId}`,
        userName: username,
        email: `${username.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'demo'}@capture.marketflowing.com`,
        type: 'deposit' as const,
        status: 'approved' as const,
        amount,
        method: 'Capture deposit',
        description: 'Approved capture deposit',
        createdAt: new Date(Date.now() - (captureDeposits.length + captureWithdrawals.length - index) * 60_000).toISOString(),
      })),
      ...captureWithdrawals.map((amount, index) => ({
        id: `capture-withdrawal-${memberId}-${index}`,
        userId: `capture-${memberId}`,
        userName: username,
        email: `${username.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'demo'}@capture.marketflowing.com`,
        type: 'withdrawal' as const,
        status: 'approved' as const,
        amount,
        method: 'Capture payout',
        description: 'Approved capture withdrawal',
        createdAt: new Date(Date.now() - (captureWithdrawals.length - index) * 45_000).toISOString(),
      })),
    ],
    captureTotalOperations,
    captureReviewCompleted,
    captureReviewTotal,
    captureNegativeAmount,
    capturePriorityPosition,
    referralCode: teamCode,
    avatar: params.get('demoAvatar') || '',
    kycVerified: kycStatus === 'approved',
    kycStatus,
    isAdmin: false,
    isActive: true,
    twoFactorEnabled: false,
  };

  try {
    accountSessionStorage.setItem(storedKey, JSON.stringify(demoUser));
  } catch {
    // Ignore storage failures in capture mode.
  }

  return demoUser;
}

function AuthenticatedApp() {
  const copy = useTrainingCopy();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [contextBlocked, setContextBlocked] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    document.title = 'Marketflow | Vehicle Visibility and Dealer Promotion Platform';
    api.getPublicPlatformSettings?.()
      .then((settings: any) => {
        if (settings && Object.keys(settings).length > 0) {
          accountLocalStorage.setItem('mf_platform_settings', JSON.stringify(settings));
          window.dispatchEvent(new StorageEvent('storage', { key: 'mf_platform_settings' }));
          if (Array.isArray(settings.vehicleCatalog)) {
            accountLocalStorage.setItem('mf_admin_vehicle_catalog', JSON.stringify(settings.vehicleCatalog));
            window.dispatchEvent(new StorageEvent('storage', { key: 'mf_admin_vehicle_catalog' }));
          }
          if (Array.isArray(settings.dashboardVehicleIds)) {
            accountLocalStorage.setItem('mf_dashboard_vehicle_ids', JSON.stringify(settings.dashboardVehicleIds));
            window.dispatchEvent(new StorageEvent('storage', { key: 'mf_dashboard_vehicle_ids' }));
          }
          if (Array.isArray(settings.hiddenVehicleIds)) {
            accountLocalStorage.setItem('mf_hidden_vehicle_ids', JSON.stringify(settings.hiddenVehicleIds));
            window.dispatchEvent(new StorageEvent('storage', { key: 'mf_hidden_vehicle_ids' }));
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const captureParams = getCaptureModeParams();
    if (!captureParams) return;

    const viewport = getCaptureViewport(captureParams);
    const root = document.getElementById('root');
    const previousHtmlOverflowX = document.documentElement.style.overflowX;
    const previousBodyOverflowX = document.body.style.overflowX;
    const previousBodyWidth = document.body.style.width;
    const previousRootWidth = root?.style.width || '';
    const previousRootMaxWidth = root?.style.maxWidth || '';

    document.documentElement.style.overflowX = 'hidden';
    document.body.style.overflowX = 'hidden';
    document.body.style.width = `${viewport.width}px`;
    if (root) {
      root.style.width = `${viewport.width}px`;
      root.style.maxWidth = `${viewport.width}px`;
    }

    return () => {
      document.documentElement.style.overflowX = previousHtmlOverflowX;
      document.body.style.overflowX = previousBodyOverflowX;
      document.body.style.width = previousBodyWidth;
      if (root) {
        root.style.width = previousRootWidth;
        root.style.maxWidth = previousRootMaxWidth;
      }
    };
  }, []);

  useEffect(() => {
    const captureParams = getCaptureModeParams();
    if (!captureParams) return;
    const captureViewport = getCaptureViewport(captureParams);

    const handleCaptureRequest = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== 'marketflow:capture-request') return;
      const requestId = String(event.data?.requestId || '');
      if (!requestId || !event.source || typeof (event.source as Window).postMessage !== 'function') return;

      try {
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        const root = document.getElementById('root');
        if (!root) throw new Error('Capture root is unavailable');
        const canvas = await html2canvas(root, {
          backgroundColor: '#08060d',
          logging: false,
          useCORS: true,
          scale: 2,
          width: captureViewport.width,
          height: captureViewport.height,
          windowWidth: captureViewport.width,
          windowHeight: captureViewport.height,
        });
        (event.source as Window).postMessage({
          type: 'marketflow:capture-response',
          requestId,
          image: canvas.toDataURL('image/png'),
        }, event.origin);
      } catch (error) {
        (event.source as Window).postMessage({
          type: 'marketflow:capture-response',
          requestId,
          error: error instanceof Error ? error.message : 'Capture failed',
        }, event.origin);
      }
    };

    window.addEventListener('message', handleCaptureRequest);
    return () => window.removeEventListener('message', handleCaptureRequest);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const bootSession = async () => {
      setLoading(true);
      setSessionError('');
      try {
        const captureDemoUser = getCaptureDemoUserFromUrl();
        if (captureDemoUser) {
          if (!cancelled) {
            setUser(captureDemoUser);
            setNotifications([]);
          }
          return;
        }

        const trainingToken = await tokenStorage.get(TRAINING_ACCESS_TOKEN_KEY);
        const token = trainingToken || await tokenStorage.get(ACCESS_TOKEN_KEY);
        const refreshToken = token ? null : await tokenStorage.get(REFRESH_TOKEN_KEY);
        if (!token && !refreshToken) return;

        // Validate the server context before showing any cached account on startup.
        try {
          const data = await api.getMe();
          if (data && !cancelled) {
            setUser(data);
            tokenStorage.set(CACHED_USER_KEY, JSON.stringify(data)).catch(() => {});
            api.getNotifications().then((items) => setNotifications(items.map(normalizeNotification))).catch(() => {});
          }
        } catch (error) {
          if (error instanceof SessionExpiredError) {
            tokenStorage.remove(ACCESS_TOKEN_KEY).catch(() => {});
            tokenStorage.remove(TRAINING_ACCESS_TOKEN_KEY).catch(() => {});
            tokenStorage.remove(PERSONAL_ACCESS_TOKEN_KEY).catch(() => {});
            tokenStorage.remove(REFRESH_TOKEN_KEY).catch(() => {});
            tokenStorage.remove(CACHED_USER_KEY).catch(() => {});
            if (!cancelled) setUser(null);
          } else if (!cancelled) {
            setSessionError(error instanceof Error ? error.message : 'Unable to verify your session. Please retry.');
          }
        }
      } catch {
        if (!cancelled) setSessionError('Unable to restore your session. Please retry.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    bootSession();
    return () => {
      cancelled = true;
    };
  }, [sessionAttempt]);

  // ✅ Supprimé : plus de sync depuis localStorage (mf_user_profile / mf_user_balances).
  // Les données viennent exclusivement de l'API via getMe() et les appels explicites.

  // ✅ upsertAdminUser supprimé — les users sont gérés par le backend uniquement

  const login = useCallback(async (email: string, password: string) => {
    // ✅ API only — plus de credentials locaux ni de fallback offline
    const result = await api.login(email, password);
    if (result.accessToken) {
      await tokenStorage.set(ACCESS_TOKEN_KEY, result.accessToken);
      if ((result as any).refreshToken) {
        await tokenStorage.set(REFRESH_TOKEN_KEY, (result as any).refreshToken);
      }
      if (result.user?.isAdmin) {
        await tokenStorage.set(ADMIN_ACCESS_TOKEN_KEY, result.accessToken);
        setAdminSession({
          id: result.user.id,
        name: result.user.username || result.user.name || 'Administrator',
        email: result.user.email,
        role: 'admin',
        lastLogin: new Date().toISOString(),
      });
      }
    }
    if (result.user) {
      result.user = await api.getMe();
      setUser(result.user);
      await tokenStorage.set(CACHED_USER_KEY, JSON.stringify(result.user));
      api.getNotifications().then((items) => setNotifications(items.map(normalizeNotification))).catch(() => {});
      return result.user;
    }
  }, []);

  const register = useCallback(async (data: { username: string; email: string; password: string; phone?: string; referralCode: string }) => {
    const result = await api.register(data);
    if (result.requiresEmailVerification) {
      return result;
    }
    // ✅ Token only in token storage — no profile persistence.
    if (result.accessToken) {
      await tokenStorage.set(ACCESS_TOKEN_KEY, result.accessToken);
      if ((result as any).refreshToken) {
        await tokenStorage.set(REFRESH_TOKEN_KEY, (result as any).refreshToken);
      }
    }
    if (result.user) {
      result.user = await api.getMe();
      setUser(result.user);
      await tokenStorage.set(CACHED_USER_KEY, JSON.stringify(result.user));
      api.getNotifications().then((items) => setNotifications(items.map(normalizeNotification))).catch(() => {});
    }
  }, []);

  const logout = useCallback(() => {
    api.logout().catch(() => {});
    // ✅ Only auth tokens are cleared here — mf_user_profile no longer exists.
    tokenStorage.remove(ACCESS_TOKEN_KEY).catch(() => {});
    tokenStorage.remove(TRAINING_ACCESS_TOKEN_KEY).catch(() => {});
    tokenStorage.remove(PERSONAL_ACCESS_TOKEN_KEY).catch(() => {});
    tokenStorage.remove(REFRESH_TOKEN_KEY).catch(() => {});
    tokenStorage.remove(ADMIN_ACCESS_TOKEN_KEY).catch(() => {});
    clearAdminSession();
    tokenStorage.remove(CACHED_USER_KEY).catch(() => {});
    setUser(null);
    setNotifications([]);
  }, []);

  useEffect(() => {
    if (!user?.trainingEnabled) return;
    let cancelled = false;
    const verifyContext = async () => {
      if (getTrainingContext()) setContextBlocked(true);
      try {
        const state = await trainingApi.status();
        if (cancelled) return;
        const activeId = user?.isMentorAccount && state.session?.status === 'active' ? state.session.id : '';
        if (activeId !== getTrainingContext()) { reloadAccount(); return; }
        setContextBlocked(false);
      } catch { if (getTrainingContext() && !cancelled) setContextBlocked(true); }
    };
    const hide = () => { if (getTrainingContext() && document.visibilityState === 'hidden') setContextBlocked(true); };
    const transitioning = () => setContextBlocked(true);
    const timer = window.setInterval(verifyContext, 5000);
    window.addEventListener('focus', verifyContext);
    window.addEventListener('online', verifyContext);
    window.addEventListener('marketflow:context-changing', transitioning);
    document.addEventListener('visibilitychange', hide);
    return () => {
      cancelled = true; clearInterval(timer);
      window.removeEventListener('focus', verifyContext); window.removeEventListener('online', verifyContext);
      window.removeEventListener('marketflow:context-changing', transitioning);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [user?.id, user?.trainingEnabled]);

  const unreadCount = notifications.filter(n => !n.read).length;
  const markRead = useCallback((id: string) => {
    // ✅ Marquer comme lu (visible mais non-souligné), pas supprimer
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    api.markNotificationRead(id).catch(() => {});
  }, []);

  const deleteNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    api.deleteNotification(id).catch(() => {
      api.markNotificationRead(id).catch(() => {});
    });
  }, []);

  const clearNotifications = useCallback(() => {
    const ids = notifications.map(n => n.id);
    setNotifications([]);
    api.clearNotifications().catch(() => {
      ids.forEach(id => api.markNotificationRead(id).catch(() => {}));
    });
  }, [notifications]);

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'read' | 'createdAt'> & { id?: string; read?: boolean; createdAt?: string }) => {
    const item: Notification = {
      id: notification.id || `local-${Date.now()}`,
      title: notification.title,
      message: notification.message?.replace('while admin reviews it.', 'while your request is reviewed.'),
      type: notification.type,
      read: notification.read ?? false,
      createdAt: notification.createdAt || new Date().toISOString(),
      metadata: (notification as any).metadata,
    };
    setNotifications(prev => {
      if (prev.some(n => n.id === item.id)) return prev;
      return [item, ...prev];
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    if (String(user.id || '').startsWith('capture-')) return;
    let source: EventSource | null = null;
    let cancelled = false;

    api.getNotificationStreamUrl().then((streamUrl) => {
      if (cancelled || !streamUrl || typeof EventSource === 'undefined') return;

      source = new EventSource(streamUrl);
      source.onmessage = (event) => {
        try {
          const notification = normalizeNotification(JSON.parse(event.data));
          const action = notification.metadata?.action;
          const shouldRefreshUser = notification.metadata?.balanceRefresh === true
            || notification.metadata?.userRefresh === true
            || action === 'deposit_approved'
            || action === 'withdrawal_approved'
            || action === 'withdrawal_rejected'
            || action === 'trade_payout_approved'
            || action === 'vehicle_order_payout_approved'
            || action === 'vip_upgrade_approved';
          if (action === 'kyc_approved') {
            updateUser({ kycStatus: 'approved', kycVerified: true });
          } else if (action === 'kyc_rejected') {
            updateUser({ kycStatus: 'rejected', kycVerified: false });
          } else if (action === 'kyc_revoked') {
            updateUser({ kycStatus: 'not_submitted', kycVerified: false });
          } else if (action === 'admin_fulfillment_pending' || action === 'admin_vehicle_order_pending') {
            window.dispatchEvent(new CustomEvent('marketflow:admin-transactions-refresh'));
          } else if (action === 'admin_vip_upgrade_pending') {
            window.dispatchEvent(new CustomEvent('marketflow:admin-vip-upgrades-refresh'));
          } else if (action === 'order_sequence_reset') {
            bumpVehicleSequenceVersion(user?.id || user?.email || 'guest');
            window.dispatchEvent(new CustomEvent('marketflow:orders-reset'));
          }
          if (shouldRefreshUser) {
            api.getMe().then((freshUser) => {
              if (freshUser) setUser(freshUser);
            }).catch(() => {});
            window.dispatchEvent(new CustomEvent('marketflow:account-refresh'));
          }
          setNotifications(prev => {
            if (prev.some(item => item.id === notification.id)) return prev;
            return [notification, ...prev];
          });
        } catch {
          // Ignore malformed realtime payloads.
        }
      };
      source.onerror = () => {
        source?.close();
      };
    }).catch(() => {});

    // ✅ Polling fallback toutes les 30s — garantit que welcome, dépôt, retrait apparaissent
    // même si SSE est coupé ou que la notification est arrivée avant la connexion.
    const pollNotifications = () => {
      api.getNotifications().then((items: any[]) => {
        const normalized = items.map(normalizeNotification);
        setNotifications(prev => {
          const existingIds = new Set(prev.map(n => n.id));
          const newItems = normalized.filter(n => !existingIds.has(n.id));
          if (newItems.some(n => n.metadata?.action === 'order_sequence_reset')) {
            bumpVehicleSequenceVersion(user?.id || user?.email || 'guest');
            window.dispatchEvent(new CustomEvent('marketflow:orders-reset'));
          }
          if (newItems.some(n => n.metadata?.userRefresh === true || n.metadata?.action === 'vip_upgrade_approved')) {
            api.getMe().then((freshUser) => {
              if (freshUser) setUser(freshUser);
            }).catch(() => {});
            window.dispatchEvent(new CustomEvent('marketflow:account-refresh'));
          }
          if (newItems.length === 0) return prev;
          return [...newItems, ...prev];
        });
      }).catch(() => {});
    };
    const pollInterval = setInterval(pollNotifications, 30_000);

    return () => {
      cancelled = true;
      source?.close();
      clearInterval(pollInterval);
    };
  }, [user?.id]);

  const updateBalance = useCallback((amount: number) => {
    // ✅ Mise à jour optimiste du state React uniquement — la DB est la source de vérité
    setUser((prev: any) => {
      if (!prev) return null;
      const newBalance = (Number(prev.balance) || 0) + amount;
      const nextUser = { ...prev, balance: newBalance };
      if (String(nextUser.id || '').startsWith('capture-')) {
        accountSessionStorage.setItem(`mf_capture_demo_user_${String(nextUser.id).replace(/^capture-/, '')}`, JSON.stringify(nextUser));
      } else {
        tokenStorage.set(CACHED_USER_KEY, JSON.stringify(nextUser)).catch(() => {});
      }
      return nextUser;
    });
    // Note: la balance réelle est confirmée par l'API (deposit/withdraw/trade)
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const freshUser = await api.getMe();
      if (freshUser) {
        setUser(freshUser);
        tokenStorage.set(CACHED_USER_KEY, JSON.stringify(freshUser)).catch(() => {});
      }
      return freshUser || null;
    } catch {
      return null;
    }
  }, []);

  const updateUser = useCallback((data: Partial<User>) => {
    // ✅ Mise à jour optimiste du state React — plus d'écriture localStorage
    setUser((prev: any) => {
      if (!prev) return null;
      const nextUser = { ...prev, ...data };
      if (String(nextUser.id || '').startsWith('capture-')) {
        accountSessionStorage.setItem(`mf_capture_demo_user_${String(nextUser.id).replace(/^capture-/, '')}`, JSON.stringify(nextUser));
      } else {
        tokenStorage.set(CACHED_USER_KEY, JSON.stringify(nextUser)).catch(() => {});
      }
      return nextUser;
    });
    // Persistance côté serveur (appelé explicitement depuis EditProfile, etc.)
  }, []);

  const value: AppContextType = {
    user,
    isLoggedIn: !!user,
    isAdmin: user?.isAdmin || false,
    login,
    register,
    logout,
    notifications,
    unreadCount,
    markRead,
    deleteNotification,
    clearNotifications,
    addNotification,
    balance: user?.balance || 0,
    updateBalance,
    updateUser,
    refreshUser,
  };

  if (sessionError && !loading) {
    return <div className="fixed inset-0 bg-[#050507] flex items-center justify-center p-6">
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-xl font-bold">Marketflow</h1>
        <p role="alert">{sessionError}</p>
        <button className="btn-primary" onClick={() => setSessionAttempt(attempt => attempt + 1)}>{copy("Réessayer")}</button>
      </div>
    </div>;
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[#050507] flex items-center justify-center z-[100]">
        <div className="relative flex flex-col items-center gap-4">
          <div className="relative">
            <svg width="64" height="64" viewBox="0 0 64 64" style={{ animation: 'spin 1.2s linear infinite' }}>
              <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(212,168,67,0.12)" strokeWidth="2" />
              <circle cx="32" cy="32" r="28" fill="none" stroke="#D4A843" strokeWidth="2.5" strokeDasharray="70 106" strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span style={{ fontFamily: "'Syne', sans-serif", fontSize: '13px', fontWeight: 800, color: '#D4A843', letterSpacing: '0.12em' }}>MF</span>
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontFamily: "'Syne', sans-serif", fontSize: '14px', fontWeight: 700, color: '#EEEEF2', letterSpacing: '-0.01em', marginBottom: '3px' }}>Marketflow</p>
            <p style={{ fontSize: '10px', fontWeight: 500, color: '#56566A', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Digital Car Dealers</p>
          </div>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <AppContext.Provider value={value}>
      {contextBlocked && <div className="fixed inset-0 z-[9999] bg-[#050507] flex items-center justify-center p-6 text-center" role="status"><div><p>{copy("Vérification de votre accès à la formation…")}</p><p className="mt-3 text-sm">{copy("Une connexion est nécessaire pour continuer.")}</p></div></div>}
      <AppLockGate user={user}>
          <div className="min-h-screen text-white" style={{ background: "var(--bg-void, #050507)" }}>
            <RouteHistoryTracker />
            <AppRouter />
          </div>
      </AppLockGate>
    </AppContext.Provider>
  );
}

// Public recruitment must stay accessible even if a previous account session
// cannot refresh or the user's private application is locked.
function SiteEntry() {
  // Use the same location as Routes, including router-driven pushState updates.
  // A separate hash listener can lag behind and redirect login back to careers.
  const { pathname: path } = useLocation();
  if (path === '/' || /^\/careers(?:\/|$)/.test(path) || /^\/forms\/candidate-rater(?:\/status)?$/.test(path)) {
    return <Suspense fallback={<RouteLoading />}><Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/careers" element={<CareersPage />} />
      <Route path="/careers/privacy" element={<ApplicantPrivacyPage />} />
      <Route path="/careers/training" element={<CandidateTrainingPage />} />
      <Route path="/careers/:slug" element={<CareerJobPage />} />
      <Route path="/forms/candidate-rater" element={<Navigate to="/careers/dealership-promoter" replace />} />
      <Route path="/forms/candidate-rater/status" element={<CandidateStatusPage />} />
    </Routes></Suspense>;
  }
  return <AuthenticatedApp />;
}

function App() {
  return <SiteRouter><SiteEntry /></SiteRouter>;
}

export default App;
