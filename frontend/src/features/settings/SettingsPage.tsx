import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  UserIcon,
  Mail,
  Lock,
  Bell,
  CreditCard,
  Shield,
  MessageCircle,
  HelpCircle,
  BookOpen,
  Globe,
  FileText,
  CircleHelp,
  LogOut,
  CheckCircle,
  Trash2,
  Fingerprint,
} from 'lucide-react';
import { useApp } from '@/hooks/useApp';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useTranslation } from '@/hooks/useTranslation';
import { api } from '@/lib/api';
import { validatePassword, validateEmail } from '@/data/store';
import { appLockService, type AppLockAvailability } from '@/services/app-lock.service';

type SettingsMenuItem = {
  icon: React.ElementType;
  label: string;
  path?: string;
  action?: () => void;
  toggle?: boolean;
  value?: string | boolean;
};

export default function SettingsPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');
  const { logout, user, updateUser } = useApp();
  const { t, lang, setLang } = useTranslation();

  const [showLangModal, setShowLangModal] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [appLockEnabled, setAppLockEnabled] = useState(false);
  const [appLockAvailability, setAppLockAvailability] = useState<AppLockAvailability | null>(null);
  const [appLockLoading, setAppLockLoading] = useState(false);
  const [appLockMessage, setAppLockMessage] = useState('');
  const [appLockError, setAppLockError] = useState('');

  const [pwdForm, setPwdForm] = useState({
    current: '',
    new: '',
    confirm: '',
    twoFactorCode: '',
  });
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [pwdSuccessMessage, setPwdSuccessMessage] = useState('');
  const [pwdNeedsTwoFactor, setPwdNeedsTwoFactor] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);

  const [securityForm, setSecurityForm] = useState({
    email: user?.email || '',
    phone: user?.phone || '',
    currentPassword: '',
    twoFactorCode: '',
  });
  const [securityError, setSecurityError] = useState('');
  const [securitySuccess, setSecuritySuccess] = useState('');
  const [securityLoading, setSecurityLoading] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [twoFactorSetup, setTwoFactorSetup] = useState<{
    qrCodeDataUrl: string;
    manualEntryKey: string;
    otpauthUrl: string;
  } | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');
  const [twoFactorSuccess, setTwoFactorSuccess] = useState('');
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      appLockService.getEnabled(),
      appLockService.getAvailability(),
    ]).then(([enabled, availability]) => {
      if (cancelled) return;
      setAppLockEnabled(enabled);
      setAppLockAvailability(availability);
    }).catch(() => {
      if (!cancelled) {
        setAppLockEnabled(false);
        setAppLockAvailability(null);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!showSecurityModal) return;

    setSecurityForm({
      email: user?.email || '',
      phone: user?.phone || '',
      currentPassword: '',
      twoFactorCode: '',
    });
    setSecurityError('');
    setSecuritySuccess('');
  }, [showSecurityModal, user?.email, user?.phone]);

  const handleChangePassword = async () => {
    setPwdError('');
    setPwdSuccessMessage('');

    if (!pwdForm.current || !pwdForm.new || !pwdForm.confirm) {
      setPwdError('All fields are required');
      return;
    }

    const check = validatePassword(pwdForm.new);

    if (!check.valid) {
      setPwdError('Password must: ' + check.errors.join(', '));
      return;
    }

    if (pwdForm.new !== pwdForm.confirm) {
      setPwdError('Passwords do not match');
      return;
    }

    if (pwdNeedsTwoFactor && !pwdForm.twoFactorCode.trim()) {
      setPwdError('Enter your authenticator code to continue.');
      return;
    }

    setPwdLoading(true);

    try {
      const result = await api.requestPasswordChange({
        currentPassword: pwdForm.current,
        newPassword: pwdForm.new,
        twoFactorCode: pwdForm.twoFactorCode.trim() || undefined,
      });

      if (result.requiresTwoFactor) {
        setPwdNeedsTwoFactor(true);
        setPwdError(result.message || 'Email verification is unavailable. Enter your authenticator code.');
        return;
      }

      setPwdSuccessMessage(result.message || 'Check your email to confirm the password change.');
      setPwdSuccess(true);
      setPwdNeedsTwoFactor(false);

      setTimeout(() => {
        setShowPasswordModal(false);
        setPwdSuccess(false);
        setPwdForm({ current: '', new: '', confirm: '', twoFactorCode: '' });
      }, 2200);
    } catch (err) {
      setPwdError(err instanceof Error ? err.message : 'Unable to request password change');
    } finally {
      setPwdLoading(false);
    }
  };

  const closePasswordModal = () => {
    setShowPasswordModal(false);
    setPwdError('');
    setPwdSuccess(false);
    setPwdSuccessMessage('');
    setPwdNeedsTwoFactor(false);
    setPwdLoading(false);
    setPwdForm({ current: '', new: '', confirm: '', twoFactorCode: '' });
  };

  const openTwoFactorModal = async () => {
    setShow2FAModal(true);
    setTwoFactorCode('');
    setTwoFactorError('');
    setTwoFactorSuccess('');

    if (user?.twoFactorEnabled) {
      setTwoFactorSetup(null);
      return;
    }

    setTwoFactorLoading(true);

    try {
      const setup = await api.setup2FA();
      setTwoFactorSetup(setup);
    } catch (err) {
      setTwoFactorError(err instanceof Error ? err.message : 'Unable to start 2FA setup');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const closeTwoFactorModal = () => {
    setShow2FAModal(false);
    setTwoFactorSetup(null);
    setTwoFactorCode('');
    setTwoFactorError('');
    setTwoFactorSuccess('');
    setTwoFactorLoading(false);
  };

  const handleEnableTwoFactor = async () => {
    setTwoFactorError('');
    setTwoFactorSuccess('');

    if (!twoFactorCode.trim()) {
      setTwoFactorError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setTwoFactorLoading(true);

    try {
      const result = await api.enable2FA(twoFactorCode.trim());
      updateUser({ twoFactorEnabled: result.twoFactorEnabled });
      setTwoFactorSuccess('2FA enabled. Withdrawals and sensitive changes are now protected.');
      setTwoFactorCode('');
      setTwoFactorSetup(null);
    } catch (err) {
      setTwoFactorError(err instanceof Error ? err.message : 'Invalid authenticator code');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleDisableTwoFactor = async () => {
    setTwoFactorError('');
    setTwoFactorSuccess('');

    if (!twoFactorCode.trim()) {
      setTwoFactorError('Enter your authenticator code to disable 2FA.');
      return;
    }

    setTwoFactorLoading(true);

    try {
      const result = await api.disable2FA(twoFactorCode.trim());
      updateUser({ twoFactorEnabled: result.twoFactorEnabled });
      setTwoFactorSuccess('2FA disabled.');
      setTwoFactorCode('');
    } catch (err) {
      setTwoFactorError(err instanceof Error ? err.message : 'Unable to disable 2FA');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleSecurityContactUpdate = async () => {
    setSecurityError('');
    setSecuritySuccess('');

    if (!user?.twoFactorEnabled) {
      setSecurityError('Enable 2FA first. Email and phone changes require an authenticator code.');
      return;
    }

    if (!securityForm.currentPassword || !securityForm.twoFactorCode) {
      setSecurityError('Current password and authenticator code are required.');
      return;
    }

    if (securityForm.email && !validateEmail(securityForm.email)) {
      setSecurityError('Enter a valid email address.');
      return;
    }

    setSecurityLoading(true);

    try {
      const result = await api.updateSecurityContact({
        email: securityForm.email.trim(),
        phone: securityForm.phone.trim(),
        currentPassword: securityForm.currentPassword,
        twoFactorCode: securityForm.twoFactorCode.trim(),
      });

      if (result.user) {
        updateUser({
          email: result.user.email,
          phone: result.user.phone,
          twoFactorEnabled: result.user.twoFactorEnabled,
        });
      }

      setSecuritySuccess(result.message || 'Security contact details updated.');
      setSecurityForm(prev => ({ ...prev, currentPassword: '', twoFactorCode: '' }));
    } catch (err) {
      setSecurityError(err instanceof Error ? err.message : 'Unable to update security contact details');
    } finally {
      setSecurityLoading(false);
    }
  };

  const closeDeleteAccountModal = () => {
    setShowDeleteAccountModal(false);
    setDeletePassword('');
    setDeleteConfirmText('');
    setDeleteError('');
    setDeleteLoading(false);
  };

  const handleDeleteAccount = async () => {
    setDeleteError('');

    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setDeleteError('Type DELETE to confirm account deletion.');
      return;
    }

    if (!deletePassword) {
      setDeleteError('Enter your password to delete your account.');
      return;
    }

    setDeleteLoading(true);

    try {
      await api.deleteAccount(deletePassword);
      closeDeleteAccountModal();
      logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete account');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleAppLockToggle = async () => {
    setAppLockError('');
    setAppLockMessage('');
    setAppLockLoading(true);

    try {
      if (appLockEnabled) {
        await appLockService.disable();
        setAppLockEnabled(false);
        window.dispatchEvent(new CustomEvent('marketflow:app-lock-changed', { detail: { enabled: false } }));
        setAppLockMessage('App Lock disabled.');
      } else {
        await appLockService.enable();
        setAppLockEnabled(true);
        window.dispatchEvent(new CustomEvent('marketflow:app-lock-changed', { detail: { enabled: true } }));
        setAppLockMessage('App Lock enabled. Hallam Station will lock after startup or 5 minutes in background.');
      }
      setAppLockAvailability(await appLockService.getAvailability());
    } catch (err) {
      setAppLockError(err instanceof Error ? err.message : 'Unable to update App Lock.');
    } finally {
      setAppLockLoading(false);
    }
  };

  const menuItems: SettingsMenuItem[] = [
    { icon: UserIcon, label: t('editProfile'), path: '/edit-profile' },
    { icon: Mail, label: t('accountSecurity'), action: () => setShowSecurityModal(true) },
    { icon: Lock, label: t('changePassword'), action: () => setShowPasswordModal(true) },
    {
      icon: Bell,
      label: t('notifications'),
      toggle: true,
      value: notifEnabled,
      action: () => setNotifEnabled(!notifEnabled),
    },
    { icon: CreditCard, label: t('paymentMethods'), path: '/payment-methods' },
    { icon: Shield, label: t('twoFactor'), action: openTwoFactorModal },
    {
      icon: Fingerprint,
      label: 'App Lock',
      toggle: true,
      value: appLockEnabled,
      action: handleAppLockToggle,
    },
    { icon: MessageCircle, label: t('customerSupport'), path: '/support' },
    { icon: HelpCircle, label: t('howItWorks'), path: '/how-it-works' },
    { icon: BookOpen, label: t('tutorial'), action: () => setShowTutorial(true) },
    { icon: Globe, label: t('language'), value: lang.toUpperCase(), action: () => setShowLangModal(true) },
    { icon: FileText, label: t('termsOfService'), path: '/terms-of-service' },
    { icon: FileText, label: t('privacyPolicy'), path: '/privacy-policy' },
    { icon: CircleHelp, label: t('helpCenter'), path: '/help-center' },
    { icon: Trash2, label: 'Delete Account', action: () => setShowDeleteAccountModal(true) },
  ];

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('settings')}</h1>
      </div>

      <div className="glass-card divide-y divide-white/5">
        {menuItems.map((item, i) => (
          <button
            key={i}
            onClick={() => (item.path ? navigate(item.path) : item.action ? item.action() : undefined)}
            className="w-full flex items-center gap-3 p-4 hover:bg-white/5 transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-[var(--bg-input)] flex items-center justify-center">
              <item.icon size={18} className="text-[var(--text-secondary)]" />
            </div>

            <span className="flex-1 text-sm">{item.label}</span>

            {item.value !== undefined && !item.toggle && (
              <span className="text-xs text-[var(--text-secondary)]">{String(item.value)}</span>
            )}

            {item.toggle && (
              <div
                className={`w-10 h-6 rounded-full p-0.5 transition-colors ${
                  item.value ? 'bg-[var(--accent-primary)]' : 'bg-white/20'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    item.value ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            )}

            {!item.toggle && <ChevronRight size={16} className="text-[var(--text-muted)]" />}
          </button>
        ))}
      </div>

      {(appLockMessage || appLockError || (appLockAvailability && !appLockAvailability.native)) && (
        <div className={`rounded-xl border p-3 text-xs ${
          appLockError
            ? 'border-[#ff4c56]/20 bg-[#ff4c56]/10 text-[#ff4c56]'
            : 'border-[var(--accent-primary)]/20 bg-[var(--accent-primary)]/10 text-[var(--accent-primary-light)]'
        }`}>
          {appLockError || appLockMessage || 'App Lock is available in the Android app.'}
        </div>
      )}

      {appLockLoading && (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-[var(--text-secondary)]">
          Waiting for device authentication...
        </div>
      )}

      <button
        onClick={logout}
        className="w-full glass-card p-4 flex items-center gap-3 text-[#ff4c56] hover:bg-[#ff4c56]/10 transition-colors"
      >
        <LogOut size={18} />
        <span className="text-sm font-medium">{t('logout')}</span>
      </button>

      {/* Language Modal */}
      <AnimatePresence>
        {showLangModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={() => setShowLangModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="glass-card p-5 w-full max-w-sm"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="font-bold mb-4">{t('language')}</h3>

              <div className="space-y-2">
                <button
                  onClick={() => {
                    setLang('en');
                    setShowLangModal(false);
                  }}
                  className="w-full p-3 rounded-xl bg-[var(--bg-input)] hover:bg-white/10 text-left text-sm"
                >
                  English
                </button>

                <button
                  onClick={() => {
                    setLang('fr');
                    setShowLangModal(false);
                  }}
                  className="w-full p-3 rounded-xl bg-[var(--bg-input)] hover:bg-white/10 text-left text-sm"
                >
                  Français
                </button>

                <button
                  onClick={() => {
                    setLang('es');
                    setShowLangModal(false);
                  }}
                  className="w-full p-3 rounded-xl bg-[var(--bg-input)] hover:bg-white/10 text-left text-sm"
                >
                  Español
                </button>
              </div>

              <button onClick={() => setShowLangModal(false)} className="btn-outline w-full text-xs mt-4">
                {t('cancel')}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tutorial Modal */}
      <AnimatePresence>
        {showTutorial && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={() => setShowTutorial(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="glass-card p-5 w-full max-w-sm"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="font-bold mb-3">{t('tutorial')}</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Learn how to use Hallam Station, complete KYC, evaluate merchants, complete product data tasks, and track account results.
              </p>

              <button
                onClick={() => {
                  setShowTutorial(false);
                  navigate('/tutorial');
                }}
                className="btn-primary w-full text-xs mt-4"
              >
                Open Tutorial
              </button>

              <button onClick={() => setShowTutorial(false)} className="btn-outline w-full text-xs mt-2">
                {t('cancel')}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Change Password Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={closePasswordModal}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="glass-card p-5 w-full max-w-sm"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="font-bold mb-4">{t('changePassword')}</h3>

              {pwdSuccess ? (
                <div className="text-center py-4">
                  <CheckCircle size={40} className="text-[var(--success-green)] mx-auto mb-2" />
                  <p className="text-sm text-[var(--success-green)]">{pwdSuccessMessage}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    For security, Hallam Station will send a confirmation email before applying the new password.
                    If email delivery is unavailable and 2FA is enabled, use your authenticator code.
                  </p>

                  <input
                    type="password"
                    value={pwdForm.current}
                    onChange={e => setPwdForm({ ...pwdForm, current: e.target.value })}
                    placeholder="Current password"
                    className="w-full px-4 py-3 text-sm"
                  />

                  <input
                    type="password"
                    value={pwdForm.new}
                    onChange={e => setPwdForm({ ...pwdForm, new: e.target.value })}
                    placeholder="New password (8+ chars, A-Z, a-z, 0-9, symbol)"
                    className="w-full px-4 py-3 text-sm"
                  />

                  <input
                    type="password"
                    value={pwdForm.confirm}
                    onChange={e => setPwdForm({ ...pwdForm, confirm: e.target.value })}
                    placeholder="Confirm new password"
                    className="w-full px-4 py-3 text-sm"
                  />

                  {(pwdNeedsTwoFactor || user?.twoFactorEnabled) && (
                    <input
                      inputMode="numeric"
                      value={pwdForm.twoFactorCode}
                      onChange={e => setPwdForm({ ...pwdForm, twoFactorCode: e.target.value })}
                      placeholder="Authenticator code"
                      className="w-full px-4 py-3 text-sm"
                    />
                  )}

                  {pwdError && <p className="text-xs text-[#ff4c56]">{pwdError}</p>}

                  <div className="flex gap-2">
                    <button onClick={closePasswordModal} className="btn-outline flex-1 text-xs">
                      {t('cancel')}
                    </button>
                    <button
                      onClick={handleChangePassword}
                      disabled={pwdLoading}
                      className="btn-primary flex-1 text-xs disabled:opacity-60"
                    >
                      {pwdLoading ? 'Sending...' : 'Continue'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Account Security Modal */}
      <AnimatePresence>
        {showSecurityModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={() => setShowSecurityModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="glass-card p-5 w-full max-w-sm"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="font-bold mb-1">{t('accountSecurity')}</h3>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">
                Email and phone changes require your current password and a 2FA authenticator code.
              </p>

              {!user?.twoFactorEnabled && (
                <div className="bg-[#ffd700]/10 border border-[#ffd700]/20 rounded-xl p-3 mb-4">
                  <p className="text-xs text-[#ffd700] mb-3">
                    Set up 2FA before changing email or phone.
                  </p>
                  <button
                    onClick={() => {
                      setShowSecurityModal(false);
                      openTwoFactorModal();
                    }}
                    className="btn-primary w-full text-xs"
                  >
                    Set Up 2FA
                  </button>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] text-[var(--text-muted)] mb-1 block">{t('email')}</label>
                  <input
                    type="email"
                    value={securityForm.email}
                    onChange={e => setSecurityForm({ ...securityForm, email: e.target.value })}
                    className="w-full px-4 py-3 text-sm"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-[var(--text-muted)] mb-1 block">
                    {t('phone')}
                  </label>
                  <input
                    value={securityForm.phone}
                    onChange={e => setSecurityForm({ ...securityForm, phone: e.target.value })}
                    placeholder="+1234567890"
                    className="w-full px-4 py-3 text-sm"
                  />
                </div>

                <input
                  type="password"
                  value={securityForm.currentPassword}
                  onChange={e => setSecurityForm({ ...securityForm, currentPassword: e.target.value })}
                  placeholder="Current password"
                  className="w-full px-4 py-3 text-sm"
                  disabled={!user?.twoFactorEnabled}
                />

                <input
                  inputMode="numeric"
                  value={securityForm.twoFactorCode}
                  onChange={e => setSecurityForm({ ...securityForm, twoFactorCode: e.target.value })}
                  placeholder="Authenticator code"
                  className="w-full px-4 py-3 text-sm"
                  disabled={!user?.twoFactorEnabled}
                />

                {securityError && <p className="text-xs text-[#ff4c56]">{securityError}</p>}
                {securitySuccess && <p className="text-xs text-[var(--success-green)]">{securitySuccess}</p>}

                <div className="flex gap-2 pt-1">
                  <button onClick={() => setShowSecurityModal(false)} className="btn-outline flex-1 text-xs">
                    {t('cancel')}
                  </button>

                  <button
                    onClick={handleSecurityContactUpdate}
                    disabled={securityLoading || !user?.twoFactorEnabled}
                    className="btn-primary flex-1 text-xs disabled:opacity-60"
                  >
                    {securityLoading ? 'Saving...' : t('save')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2FA Modal */}
      <AnimatePresence>
        {show2FAModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={closeTwoFactorModal}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="glass-card p-5 w-full max-w-sm"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="font-bold mb-1">{t('twoFactor')}</h3>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">
                Use Google Authenticator, Microsoft Authenticator, 1Password, Authy, or any TOTP app.
                2FA is required for withdrawals and sensitive account changes.
              </p>

              {user?.twoFactorEnabled ? (
                <div className="space-y-3">
                  <div className="bg-[#00f5be]/10 border border-[#00f5be]/20 rounded-xl p-3 flex items-start gap-3">
                    <CheckCircle size={18} className="text-[#00f5be] mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-[#00f5be]">2FA is enabled</p>
                      <p className="text-[10px] text-[var(--text-secondary)]">
                        Enter your current code only if you want to disable it.
                      </p>
                    </div>
                  </div>

                  <input
                    inputMode="numeric"
                    value={twoFactorCode}
                    onChange={e => setTwoFactorCode(e.target.value)}
                    placeholder="Authenticator code"
                    className="w-full px-4 py-3 text-sm"
                  />

                  {twoFactorError && <p className="text-xs text-[#ff4c56]">{twoFactorError}</p>}
                  {twoFactorSuccess && <p className="text-xs text-[var(--success-green)]">{twoFactorSuccess}</p>}

                  <div className="flex gap-2">
                    <button onClick={closeTwoFactorModal} className="btn-outline flex-1 text-xs">
                      {t('cancel')}
                    </button>
                    <button
                      onClick={handleDisableTwoFactor}
                      disabled={twoFactorLoading}
                      className="btn-primary flex-1 text-xs disabled:opacity-60"
                    >
                      {twoFactorLoading ? 'Checking...' : 'Disable 2FA'}
                    </button>
                  </div>
                </div>
              ) : twoFactorLoading && !twoFactorSetup ? (
                <div className="text-center py-6">
                  <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-xs text-[var(--text-secondary)]">Generating QR code...</p>
                </div>
              ) : twoFactorSetup ? (
                <div className="space-y-3">
                  <div className="bg-white rounded-xl p-3 flex justify-center">
                    <img src={twoFactorSetup.qrCodeDataUrl} alt="2FA QR Code" className="w-48 h-48" />
                  </div>

                  <p className="text-[10px] text-[var(--text-muted)] text-center">
                    Scan this QR code with your authenticator app
                  </p>

                  <div className="bg-[var(--bg-input)] rounded-lg p-3">
                    <p className="text-[10px] text-[var(--text-muted)] mb-1">Manual entry key:</p>
                    <p className="text-xs font-mono text-[var(--text-secondary)] break-all select-all">
                      {twoFactorSetup.manualEntryKey}
                    </p>
                  </div>

                  <input
                    inputMode="numeric"
                    value={twoFactorCode}
                    onChange={e => setTwoFactorCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full px-4 py-3 text-sm"
                  />

                  {twoFactorError && <p className="text-xs text-[#ff4c56]">{twoFactorError}</p>}
                  {twoFactorSuccess && <p className="text-xs text-[var(--success-green)]">{twoFactorSuccess}</p>}

                  <div className="flex gap-2">
                    <button onClick={closeTwoFactorModal} className="btn-outline flex-1 text-xs">
                      {t('cancel')}
                    </button>
                    <button
                      onClick={handleEnableTwoFactor}
                      disabled={twoFactorLoading}
                      className="btn-primary flex-1 text-xs disabled:opacity-60"
                    >
                      {twoFactorLoading ? 'Verifying...' : 'Enable 2FA'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-xs text-[var(--text-secondary)]">
                    Failed to load 2FA setup. Try again.
                  </p>
                  <button onClick={closeTwoFactorModal} className="btn-outline text-xs mt-3">
                    Close
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Account Modal */}
      <AnimatePresence>
        {showDeleteAccountModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
            onClick={closeDeleteAccountModal}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="glass-card p-5 w-full max-w-sm"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-[#ff4c56]/15 flex items-center justify-center">
                  <Trash2 size={18} className="text-[#ff4c56]" />
                </div>
                <div>
                  <h3 className="font-bold">Delete Account</h3>
                  <p className="text-[10px] text-[var(--text-muted)]">Permanent account closure</p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Deleting your account will remove or anonymize your personal profile data and sign you out.
                  Some transaction records may be retained where required for security, fraud prevention,
                  dispute handling, or legal compliance.
                </p>

                <input
                  type="password"
                  value={deletePassword}
                  onChange={e => setDeletePassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-4 py-3 text-sm"
                />

                <input
                  value={deleteConfirmText}
                  onChange={e => setDeleteConfirmText(e.target.value)}
                  placeholder="Type DELETE to confirm"
                  className="w-full px-4 py-3 text-sm"
                />

                {deleteError && <p className="text-xs text-[#ff4c56]">{deleteError}</p>}

                <div className="flex gap-2">
                  <button onClick={closeDeleteAccountModal} className="btn-outline flex-1 text-xs">
                    {t('cancel')}
                  </button>
                  <button
                    onClick={handleDeleteAccount}
                    disabled={deleteLoading}
                    className="flex-1 text-xs rounded-lg bg-[#ff4c56] text-black font-semibold py-3 disabled:opacity-60"
                  >
                    {deleteLoading ? 'Deleting...' : 'Delete Account'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
