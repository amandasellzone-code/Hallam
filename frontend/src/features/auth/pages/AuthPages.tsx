import { useState } from 'react';
import type * as React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { z } from 'zod';
import {
  AlertTriangle, CheckCircle, ChevronRight, Crown, DollarSign, Eye, EyeOff, Globe, Headphones, Lock, Mail,
  Shield, Smartphone, User as UserIcon, Wallet, Zap,
} from 'lucide-react';
import { getProductCatalog } from '@/data/product-lot-catalog';
import { api } from '@/lib/api';
import { validatePassword } from '@/data/store';
import { useApp } from '@/hooks/useApp';
import { useTranslation } from '@/hooks/useTranslation';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/[0-9]/, 'Password must include a number')
  .regex(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/, 'Password must include a symbol');

const loginSchema = z.object({
  email: z.string().trim().min(3, 'Please enter your username or email'),
  password: z.string().min(1, 'Please enter your password'),
});

const registerSchema = z.object({
  username: z.string().trim().min(2, 'Username must be at least 2 characters').max(40, 'Username is too long'),
  email: z.string().trim().email('Please enter a valid email address'),
  password: passwordSchema,
  confirmPassword: z.string(),
  referralCode: z.string().trim().min(2, 'Referral code is required').max(32, 'Referral code is too long'),
  phone: z.string().trim().max(32, 'Phone number is too long').optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const passwordResetSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  newPassword: passwordSchema,
  confirmPassword: z.string(),
  twoFactorCode: z.string().trim().optional(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const ZOD_MESSAGE_KEYS: Record<string, string> = {
  'Password must be at least 8 characters': 'authMsgPasswordMin8',
  'Password must include an uppercase letter': 'authMsgPasswordUppercase',
  'Password must include a lowercase letter': 'authMsgPasswordLowercase',
  'Password must include a number': 'authMsgPasswordNumber',
  'Password must include a symbol': 'authMsgPasswordSymbol',
  'Please enter your username or email': 'authMsgEnterUsernameOrEmail',
  'Please enter your password': 'authMsgEnterPassword',
  'Username must be at least 2 characters': 'authMsgUsernameMin',
  'Username is too long': 'authMsgUsernameTooLong',
  'Please enter a valid email address': 'authMsgValidEmail',
  'Referral code is required': 'authMsgReferralRequired',
  'Referral code is too long': 'authMsgReferralTooLong',
  'Phone number is too long': 'authMsgPhoneTooLong',
  'Passwords do not match': 'authMsgPasswordsMismatch',
};

const getZodError = (error: unknown, t: (key: string) => string) => {
  const message = error instanceof z.ZodError ? error.issues[0]?.message : undefined;
  if (!message) return t('authMsgInvalidFormData');
  const key = ZOD_MESSAGE_KEYS[message];
  return key ? t(key) : message;
};

/* Visuel de marque Hallam (carte sociale officielle du site hallam.agency) :
   fond charbon, logo et signature "Performance with purpose." */
const HALLAM_BRAND_IMAGE = '/images/hallam-brand-card.jpg';
const LANDING_HERO_FALLBACK_IMAGE = HALLAM_BRAND_IMAGE;
const LANDING_HERO_IMAGE = HALLAM_BRAND_IMAGE;
const AUTH_BRAND_IMAGE = HALLAM_BRAND_IMAGE;
const PREVIEW_BRAND_IMAGE = HALLAM_BRAND_IMAGE;



/* â”€â”€â”€ Floating Particles (pre-calculated positions) â”€â”€â”€ */
export function FloatingParticles({ count }: { count: number }) {
  const [particles] = useState(() =>
    Array.from({ length: count }, () => ({
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      duration: 3 + Math.random() * 2,
      delay: Math.random() * 2,
    })));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-[var(--accent-primary)] rounded-full"
          style={{ left: p.left, top: p.top }}
          animate={{ y: [0, -30, 0], opacity: [0.2, 0.8, 0.2] }}
          transition={{ duration: p.duration, repeat: Infinity, delay: p.delay }}
        />
      ))}
    </div>
  );
}



/* â”€â”€â”€ Security Ticker â”€â”€â”€ */
export function SecurityTicker() {
  const { t } = useTranslation();
  const text = t('authSecurityTicker');
  return (
    <div className="bg-[#10346f] border-b border-white/10 py-1.5 overflow-hidden whitespace-nowrap">
      <div className="animate-ticker inline-flex">
        <span className="text-[11px] text-white/80 px-4">{text}</span>
        <span className="text-[11px] text-white/80 px-4">{text}</span>
        <span className="text-[11px] text-white/80 px-4">{text}</span>
        <span className="text-[11px] text-white/80 px-4">{text}</span>
      </div>
    </div>
  );
}



/* â”€â”€â”€ Landing Page â”€â”€â”€ */
export function LandingPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const featuredLots = getProductCatalog()
    .filter(product => product.demand.vipRequired >= 2 || ['WATCHES', 'JEWELRIES'].includes(String(product.demand.category || '').toUpperCase()))
    .filter((product, index, items) => {
      const modelKey = product.demand.title.replace(/\s+DrivePoint\s+\d+$/i, '').replace(/^\d+\s+/, '');
      return items.findIndex(item => item.demand.title.replace(/\s+Lot\s+\d+$/i, '').replace(/^\d+\s+/, '') === modelKey) === index;
    })
    .slice(0, 4);
  const features = [
    { icon: Zap, title: t('authFeature1Title'), desc: t('authFeature1Desc') },
    { icon: Shield, title: t('authFeature2Title'), desc: t('authFeature2Desc') },
    { icon: Crown, title: t('authFeature3Title'), desc: t('authFeature3Desc') },
    { icon: Wallet, title: t('authFeature4Title'), desc: t('authFeature4Desc') },
  ];

  const stats = [
    { label: t('authStatLots'), value: '5,000+' },
    { label: t('authStatProfiles'), value: '120+' },
    { label: t('authStatBenchmarks'), value: '100+' },
    { label: t('authStatWorkflow'), value: t('authStatWorkflowValue') },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <SecurityTicker />

      {/* Hero */}
      <section className="relative min-h-[92vh] flex flex-col items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={LANDING_HERO_IMAGE}
            alt="Hallam Station partner workspace with a merchant product catalogue"
            className="w-full h-full object-cover opacity-75"
            onError={e => { (e.target as HTMLImageElement).src = LANDING_HERO_FALLBACK_IMAGE; }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,102,255,0.18),transparent_32%),linear-gradient(180deg,rgba(35,30,34,0.32)_0%,rgba(35,30,34,0.68)_48%,var(--bg-primary)_100%)]" />
        </div>

        {/* Floating particles */}
        <FloatingParticles count={12} />

        <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
          <LanguageSwitcher />
        </div>

        <div className="relative z-10 text-center px-6 max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex items-center justify-center gap-3 mb-6"
          >
            <img src="/images/hallam-logo.svg" alt="Hallam" className="h-12 w-auto drop-shadow-[0_0_28px_rgba(255, 215, 0, 0.45)]" />
            <span className="text-4xl font-black tracking-tight accent-text-gradient">Hallam</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl font-black text-white mb-5 leading-[0.9] tracking-tight"
          >
            {t('authHeroLine1')}
            <span className="block accent-text-gradient">{t('authHeroLine2')}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mx-auto max-w-xl text-[var(--text-secondary)] text-lg md:text-xl mb-8 leading-relaxed"
          >
            {t('authHeroDesc')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="glass-card glass-card--accent p-4 mb-8 inline-flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-full bg-[var(--success-green)]/20 flex items-center justify-center">
              <DollarSign size={18} className="text-[var(--success-green)]" />
            </div>
            <div className="text-left">
              <p className="text-sm text-[var(--text-secondary)]">{t('authDealerVisibilityVolume')}</p>
              <p className="text-xl font-bold accent-text-gradient">$75.5M+</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mx-auto flex max-w-lg flex-col gap-4"
          >
            <button onClick={() => navigate('/register')} className="btn-primary w-full text-base">
              {t('authGetStarted')}
            </button>
            <button onClick={() => navigate('/login')} className="btn-outline w-full text-base">
              {t('authAlreadyHaveAccount')}
            </button>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="px-6 py-10">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-4 text-center"
            >
              <p className="text-2xl font-bold accent-text-gradient">{stat.value}</p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Video + Offers Section Side by Side */}
      <section className="mx-auto max-w-6xl px-6 py-6">
        <motion.h2
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-lg font-bold text-center mb-4"
        >
          {t('authPremiumPrefix')} <span className="accent-text-gradient">{t('authDealerReputation')}</span> {t('authPreviewSuffix')}
        </motion.h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Video */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="glass-card overflow-hidden"
          >
            <div className="relative aspect-[9/16] max-h-[400px] bg-gradient-to-b from-[var(--bg-secondary)] to-black overflow-hidden">
              <img src={PREVIEW_BRAND_IMAGE} alt="Hallam — Performance with purpose" className="w-full h-full object-cover opacity-80" onError={e => { (e.target as HTMLImageElement).src = '/images/hallam-brand-card.jpg'; }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-[var(--accent-primary)]/20 flex items-center justify-center mx-auto mb-3 animate-pulse-glow">
                    <Zap size={28} className="text-[var(--accent-primary)]" />
                  </div>
                  <p className="text-sm font-semibold">{t('authDealerWorkflowPreview')}</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">{t('authStructuredRatingActivity')}</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Offers Preview */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="glass-card p-4 max-h-[400px] overflow-y-auto no-scrollbar"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm">{t('authFeaturedCampaigns')}</h3>
              <button onClick={() => navigate('/register')} className="text-[10px] text-[var(--accent-primary)] hover:underline">
                {t('authViewAll')}
              </button>
            </div>
            <div className="space-y-3">
              {featuredLots.map((trade, i) => (
                <motion.div
                  key={trade.id}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-3 p-2 rounded-xl bg-[var(--bg-input)]/50 hover:bg-[var(--bg-input)] transition-all cursor-pointer group"
                  onClick={() => navigate('/register')}
                >
                  <img src={trade.demand.image || '/images/hallam-brand-card.jpg'} alt={trade.demand.title} className="w-14 h-14 rounded-lg object-cover flex-shrink-0" onError={e => { (e.target as HTMLImageElement).src = '/images/hallam-brand-card.jpg'; }} />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-semibold truncate group-hover:text-[var(--accent-primary)] transition-colors">{trade.demand.title}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-[var(--success-green)]">{t('authRatingReady')}</span>
                      <span className="text-[10px] text-[var(--text-muted)]">|</span>
                      <span className="text-[10px] text-[var(--text-muted)]">{trade.demand.category}</span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">VIP{trade.demand.vipRequired}+</span>
                      <span className="text-[9px] text-[var(--text-muted)]">{t('authOfficialSource')}</span>
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors flex-shrink-0" />
                </motion.div>
              ))}
            </div>
            <button onClick={() => navigate('/register')} className="btn-primary w-full mt-3 text-xs py-2.5">
              {t('authCreateAccountToAccess')}
            </button>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-8">
        <motion.h2
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-xl font-bold text-center mb-6"
        >
          {t('authWhyChoosePrefix')} <span className="accent-text-gradient">Hallam Station</span>
        </motion.h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feat, i) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-4 hover:border-[var(--accent-primary)]/30 transition-all cursor-default"
            >
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary)]/10 flex items-center justify-center mb-3">
                <feat.icon size={20} className="text-[var(--accent-primary)]" />
              </div>
              <h3 className="text-sm font-semibold mb-1">{feat.title}</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* VIP Preview */}
      <section className="mx-auto max-w-3xl px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass-card overflow-hidden relative"
        >
          <img src="/images/banner-vip.jpg" alt="VIP" className="w-full h-40 object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-card)] to-transparent" />
          <div className="relative p-4 -mt-12">
            <h3 className="text-lg font-bold mb-1">{t('authUnlockVipCapacity')}</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-3">{t('authVipCapacityDesc')}</p>
            <button onClick={() => navigate('/register')} className="btn-primary text-sm w-full">
              {t('authUpgradeToVip')}
            </button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 border-t border-white/5">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <img src="/images/hallam-logo.svg" alt="Hallam" className="h-4 w-auto" />
            <span className="font-bold accent-text-gradient">Hallam</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">{t('authFooterTagline')}</p>
          <div className="flex items-center justify-center gap-4 mt-4">
            <Globe size={16} className="text-[var(--text-secondary)]" />
            <Smartphone size={16} className="text-[var(--text-secondary)]" />
            <Headphones size={16} className="text-[var(--text-secondary)]" />
          </div>
          <p className="text-[10px] text-[var(--text-muted)] mt-4">{t('authCopyright')}</p>
        </div>
      </footer>
    </div>
  );
}



/* â”€â”€â”€ Login Page â”€â”€â”€ */
function AuthVisualPanel() {
  const { t } = useTranslation();
  return (
    <div className="relative hidden min-h-[720px] overflow-hidden rounded-[28px] border border-[var(--border-accent)] bg-[#1c181b] shadow-[0_30px_90px_rgba(15, 13, 14, 0.58)] lg:block">
      <img src={AUTH_BRAND_IMAGE} alt="Hallam — Performance with purpose" className="absolute inset-0 h-full w-full object-cover opacity-80" onError={e => { (e.target as HTMLImageElement).src = '/images/hallam-brand-card.jpg'; }} />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,13,14,0.12)_0%,rgba(15,13,14,0.78)_100%)]" />
      <div className="absolute inset-x-6 bottom-6 rounded-[28px] border border-white/10 bg-black/45 p-6 backdrop-blur-xl">
        <p className="text-[11px] font-black uppercase tracking-[0.28em] text-[var(--accent-cyan)]">{t('dashVisibilityCenter')}</p>
        <h2 className="mt-2 text-4xl font-black leading-none text-white">{t('authVisualPanelTitle')}</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/70">{t('authVisualPanelDesc')}</p>
      </div>
    </div>
  );
}

function AuthFrame({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  return (
    <div className="min-h-screen overflow-hidden bg-[var(--bg-primary)]">
      <SecurityTicker />
      <div className="relative min-h-[calc(100vh-34px)] px-5 py-6 md:px-8 lg:px-10">
        <img src={AUTH_BRAND_IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25 lg:hidden" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,13,14,0.58),rgba(15,13,14,0.94))] lg:hidden" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(0,102,255,0.2),transparent_32%),radial-gradient(circle_at_90%_10%,rgba(0,245,190,0.1),transparent_28%)]" />
        <div className="relative z-10 mb-4 flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="relative mx-auto grid min-h-[calc(100vh-82px)] max-w-6xl items-center gap-8 lg:grid-cols-[1.08fr_0.92fr]">
          <AuthVisualPanel />
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mx-auto w-full max-w-md rounded-[26px] border border-[#06daf6]/15 bg-[linear-gradient(145deg,rgba(35,30,34,0.96),rgba(35,30,34,0.99))] ${compact ? 'p-5 md:p-6' : 'p-6 md:p-8'} shadow-[0_28px_90px_rgba(15, 13, 14, 0.5),inset_0_1px_0_rgba(255,255,255,0.055)]`}
          >
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useApp();
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const handleLogin = async () => {
    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      setError(getZodError(parsed.error, t));
      return;
    }
    try {
      setError('');
      const loggedInUser = await login(parsed.data.email, parsed.data.password);
      navigate(loggedInUser?.isAdmin ? '/admin' : '/dashboard');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('authErrLoginFailed'));
    }
  };

  return (
    <AuthFrame>
          <div className="text-center mb-8">
            <img src="/images/hallam-logo.svg" alt="Hallam" className="h-14 w-auto mx-auto mb-5 drop-shadow-[0_0_30px_rgba(255, 215, 0, 0.42)]" />
            
            <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[var(--accent-cyan)]">{t('authVehiclePromoterAccess')}</p>
            <h1 className="mt-2 text-4xl font-black leading-none tracking-tight text-white">{t('authWelcomeBack')}</h1>
              <p className="text-base text-[var(--text-secondary)] mt-3 leading-relaxed">{t('authSignInDesc')}</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)] mb-2 block">{t('authUsernameEmailLabel')}</label>
              <div className="relative">
                <UserIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--accent-cyan)]" />
                <input
                  type="text"
                  autoCapitalize="none"
                  autoComplete="username"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder={t('authUsernameEmailPlaceholder')}
                  className="w-full pl-12 pr-4 py-4 text-base rounded-2xl border-white/10 bg-white/[0.06]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)] mb-2 block">{t('authPasswordLabel')}</label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--accent-cyan)]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder={t('authPasswordPlaceholder')}
                  className="w-full pl-12 pr-12 py-4 text-base rounded-2xl border-white/10 bg-white/[0.06]"
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-[#ff4c56]/20 bg-[#ff4c56]/10 p-3 text-xs text-[#ff4c56]">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
                  <div>
                    <p>{error}</p>
                    {/suspended/i.test(error) && (
                      <a
                        href="mailto:official@hallam.services?subject=Account%20Suspended%20Support"
                        className="mt-2 inline-block text-[var(--accent-primary)] hover:underline"
                      >
                        {t('authContactCustomerService')}
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            <button onClick={handleLogin} className="btn-primary w-full mt-3 text-base">
              {t('authSignInBtn')}
            </button>

            <div className="flex items-center justify-between text-sm">
              <button onClick={() => navigate('/forgot')} className="text-[var(--accent-primary)] hover:underline text-xs">
                {t('authForgotPassword')}
              </button>
              <button onClick={() => navigate('/register')} className="text-[var(--accent-primary)] hover:underline text-xs">
                {t('authCreateAccount')}
              </button>
            </div>
            <p className="text-center text-[10px] text-[var(--text-muted)]">{t('authCopyright')}</p>

          </div>
    </AuthFrame>
  );
}



/* â”€â”€â”€ Register Page â”€â”€â”€ */
export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: '', newPassword: '', confirmPassword: '', twoFactorCode: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    const parsed = passwordResetSchema.safeParse(form);
    if (!parsed.success) {
      setError(getZodError(parsed.error, t));
      return;
    }
    if (needsTwoFactor && !form.twoFactorCode.trim()) {
      setError(t('authErrEnterAuthCode'));
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');
      const result = await api.requestPasswordReset({
        email: parsed.data.email,
        newPassword: parsed.data.newPassword,
        ...(parsed.data.twoFactorCode ? { twoFactorCode: parsed.data.twoFactorCode } : {}),
      });
      if (result.requiresTwoFactor) {
        setNeedsTwoFactor(true);
        setError(result.message || t('authEnterAuthCodeToReset'));
        return;
      }
      setSuccess(result.message || t('authConfirmationLinkSent'));
    } catch (e) {
      setError(e instanceof Error ? e.message : t('authErrResetFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col">
      <SecurityTicker />
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
          <div className="mb-4 flex justify-end">
            <LanguageSwitcher />
          </div>
          <div className="text-center mb-6">
            <img src="/images/hallam-logo.svg" alt="Hallam" className="h-10 w-auto mx-auto mb-3 drop-shadow-[0_0_15px_rgba(201, 162, 39, 0.4)]" />
            <h1 className="text-2xl font-bold accent-text-gradient">{t('authResetPasswordTitle')}</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">{t('authResetPasswordDesc')}</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('authEmailLabel')}</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder={t('authEmailPlaceholder')} className="w-full px-4 py-3 text-sm" />
            </div>
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('authNewPasswordLabel')}</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} value={form.newPassword} onChange={e => setForm({ ...form, newPassword: e.target.value })} placeholder={t('authPasswordHintPlaceholder')} className="w-full px-4 pr-10 py-3 text-sm" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('authConfirmNewPasswordLabel')}</label>
              <input type="password" value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} placeholder={t('authConfirmNewPasswordPlaceholder')} className="w-full px-4 py-3 text-sm" />
            </div>
            {needsTwoFactor && (
              <div>
                <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('authAuthenticatorCodeLabel')}</label>
                <input value={form.twoFactorCode} onChange={e => setForm({ ...form, twoFactorCode: e.target.value })} placeholder="123456" className="w-full px-4 py-3 text-sm" />
              </div>
            )}
            <div className="rounded-xl border border-[var(--accent-primary)]/20 bg-[var(--accent-primary)]/5 p-3">
              <p className="text-[10px] text-[var(--text-secondary)]">{t('authResetSecurityNote')}</p>
            </div>
            {error && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-[#ff4c56] flex items-center gap-1"><AlertTriangle size={12} /> {error}</motion.p>}
            {success && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-[#00f5be] flex items-center gap-1"><CheckCircle size={12} /> {success}</motion.p>}
            <button onClick={handleReset} disabled={loading} className="btn-primary w-full mt-2 disabled:opacity-60">
              {loading ? t('authSending') : needsTwoFactor ? t('authResetWith2fa') : t('authSendConfirmationEmail')}
            </button>
            <button onClick={() => navigate('/login')} className="w-full text-center text-sm text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors py-2">
              {t('authReturnToLogin')}
            </button>
            <p className="text-center text-[10px] text-[var(--text-muted)]">{t('authCopyright')}</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}



export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useApp();
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '', referralCode: '', phone: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [passwordStrength, setPasswordStrength] = useState(0);

  const checkPassword = (pwd: string) => {
    const result = validatePassword(pwd);
    setPasswordStrength(5 - result.errors.length);
    return result.valid;
  };

  const handleRegister = async () => {
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      setError(getZodError(parsed.error, t));
      return;
    }
    checkPassword(parsed.data.password);
    if (!agreed) {
      setError(t('authErrAgreeTerms'));
      return;
    }
    try {
      setError('');
      setSuccess('');
      const result = await register({
        username: parsed.data.username,
        email: parsed.data.email,
        password: parsed.data.password,
        phone: parsed.data.phone || undefined,
        referralCode: parsed.data.referralCode,
      });
      if (result?.requiresEmailVerification) {
        navigate('/registration-success', {
          replace: true,
          state: { email: result.email || form.email },
        });
        return;
      }
      navigate('/dashboard');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('authErrRegistrationFailed'));
    }
  };

  return (
    <AuthFrame compact>
          <div className="text-center mb-6">
            <img src="/images/hallam-logo.svg" alt="Hallam" className="h-12 w-auto mx-auto mb-4 drop-shadow-[0_0_30px_rgba(255, 215, 0, 0.42)]" />
            
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[var(--accent-cyan)]">{t('authStartProfile')}</p>
            <h1 className="mt-2 text-4xl font-black leading-none tracking-tight text-white">{t('authCreateAccount')}</h1>
            <p className="text-base text-[var(--text-secondary)] mt-3 leading-relaxed">{t('authRegisterDesc')}</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('authUsernameLabel')}</label>
              <input
                type="text"
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
                placeholder={t('authUsernamePlaceholder')}
                className="w-full px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('authEmailLabel')}</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder={t('authEmailPlaceholder')}
                className="w-full px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('authPasswordLabel')}</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => {
                    setForm({ ...form, password: e.target.value });
                    if (e.target.value) checkPassword(e.target.value);
                  }}
                  placeholder={t('authPasswordHintPlaceholder')}
                  className="w-full px-4 pr-10 py-3 text-sm"
                />
                <button onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {/* Password Strength Bar */}
              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {[1, 2, 3, 4, 5].map(level => (
                      <div key={level} className={`h-1 flex-1 rounded-full transition-colors ${level <= passwordStrength ? passwordStrength >= 4 ? 'bg-[#00f5be]' : passwordStrength >= 3 ? 'bg-[var(--accent-primary)]' : 'bg-[#ff4c56]' : 'bg-[var(--bg-input)]'}`} />
                    ))}
                  </div>
                  <p className="text-[10px] text-[var(--text-secondary)] mb-1">
                    {passwordStrength === 5 ? t('authStrongPassword') : passwordStrength >= 3 ? t('authMediumStrength') : t('authWeakPassword')}
                  </p>
                  <div className="space-y-1">
                    {[
                      { rule: t('authRuleMinChars'), check: form.password.length >= 8 },
                      { rule: t('authRuleUppercase'), check: /[A-Z]/.test(form.password) },
                      { rule: t('authRuleLowercase'), check: /[a-z]/.test(form.password) },
                      { rule: t('authRuleNumber'), check: /[0-9]/.test(form.password) },
                      { rule: t('authRuleSymbol'), check: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(form.password) },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <div className={`w-3 h-3 rounded-full flex items-center justify-center ${item.check ? 'bg-[#00f5be]/20' : 'bg-[var(--bg-input)]'}`}>
                          {item.check && <CheckCircle size={10} className="text-[#00f5be]" />}
                        </div>
                        <span className={`text-[10px] ${item.check ? 'text-[#00f5be]' : 'text-[var(--text-muted)]'}`}>{item.rule}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('authConfirmPasswordLabel')}</label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder={t('authConfirmPasswordPlaceholder')}
                className="w-full px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('authReferralCodeLabel')}</label>
              <input
                type="text"
                value={form.referralCode}
                onChange={e => setForm({ ...form, referralCode: e.target.value })}
                placeholder={t('authReferralCodePlaceholder')}
                className="w-full px-4 py-3 text-sm"
                required
              />
            </div>

            <label className="flex items-start gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreed}
                onChange={e => {
                  setAgreed(e.target.checked);
                  if (e.target.checked && error === t('authErrAgreeTerms')) setError('');
                }}
                className="mt-0.5 h-5 w-5 flex-shrink-0 accent-[var(--accent-primary)]"
                aria-label={t('authAgreeAriaLabel')}
              />
              <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t('authAgreePrefix')}{' '}
                <button type="button" onClick={e => { e.preventDefault(); navigate('/terms-of-service'); }} className="text-[var(--accent-primary)] hover:underline">{t('authTermsOfService')}</button>
                {' '}{t('authAgreeAnd')}{' '}
                <button type="button" onClick={e => { e.preventDefault(); navigate('/privacy-policy'); }} className="text-[var(--accent-primary)] hover:underline">{t('authPrivacyPolicy')}</button>
              </span>
            </label>

            {error && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-[#ff4c56] flex items-center gap-1">
                <AlertTriangle size={12} /> {error}
              </motion.p>
            )}

            {success && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-[#00f5be] flex items-center gap-1">
                <CheckCircle size={12} /> {success}
              </motion.p>
            )}

            <button type="button" onClick={handleRegister} className="btn-primary w-full mt-2">
              {t('authCreateAccount')}
            </button>

            <button onClick={() => navigate('/login')} className="w-full text-center text-sm text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors py-2">
              {t('authReturnToLogin')}
            </button>
            <p className="text-center text-[10px] text-[var(--text-muted)]">{t('authCopyright')}</p>
          </div>
    </AuthFrame>
  );
}

export function RegistrationSuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const email = (location.state as { email?: string } | null)?.email;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col">
      <SecurityTicker />
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm glass-card p-6 text-center"
        >
          <div className="mb-4 flex justify-end">
            <LanguageSwitcher />
          </div>
          <div className="w-16 h-16 rounded-full bg-[#00f5be]/15 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={30} className="text-[#00f5be]" />
          </div>
          <h1 className="text-2xl font-bold accent-text-gradient">{t('authRegistrationReceived')}</h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {t('authRegistrationReceivedDesc')}
          </p>
          {email && (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">{t('authConfirmationSentTo')}</p>
              <p className="mt-1 text-sm font-semibold break-words">{email}</p>
            </div>
          )}
          <p className="mt-4 text-xs leading-relaxed text-[var(--text-muted)]">
            {t('authCheckSpamFolder')}
          </p>
          <button onClick={() => navigate('/login')} className="btn-primary w-full mt-5">
            {t('authGoToLogin')}
          </button>
          <p className="mt-5 text-center text-[10px] text-[var(--text-muted)]">{t('authCopyright')}</p>
        </motion.div>
      </div>
    </div>
  );
}

