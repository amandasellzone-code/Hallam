import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, Eye, EyeOff, Lock, Mail, Shield } from 'lucide-react';
import { api } from '@/lib/api';

export function AdminSecurityPage() {
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState<'success' | 'error'>('success');

  useEffect(() => {
    api.getAdminProfile()
      .then(profile => setEmail(profile.email || ''))
      .catch(error => {
        setMsgType('error');
        setMsg(error instanceof Error ? error.message : 'Unable to load the admin profile.');
      });
  }, []);

  const handleSave = async () => {
    setMsg('');
    if (!currentPassword) {
      setMsgType('error');
      setMsg('Enter the current admin password.');
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setMsgType('error');
      setMsg('New password and confirmation do not match.');
      return;
    }
    if (newPassword && !isStrongAdminPassword(newPassword)) {
      setMsgType('error');
      setMsg('Use at least 12 characters with uppercase, lowercase, number, and symbol.');
      return;
    }

    setLoading(true);
    try {
      await api.updateAdminCredentials({
        currentPassword,
        email: email.trim(),
        newPassword: newPassword || undefined,
      });
      setMsgType('success');
      setMsg('Credentials updated. All previous admin sessions were revoked. Redirecting to secure login...');
      window.setTimeout(() => {
        window.location.hash = '#/admin/login';
        window.location.reload();
      }, 1200);
    } catch (error) {
      setMsgType('error');
      setMsg(error instanceof Error ? error.message : 'Unable to update admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 max-w-xl">
      <div className="bg-[#221d21] border border-white/[0.06] rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-1 flex items-center gap-2">
          <Shield size={16} className="text-[var(--accent-primary)]" /> Admin Access Security
        </h3>
        <p className="text-[11px] text-[var(--text-muted)] mb-4 leading-relaxed">
          Changes are applied to the production admin account. Saving revokes every existing admin access and refresh token, including sessions on other devices.
        </p>

        {msg && (
          <div className={`mb-4 p-3 rounded-lg text-xs flex items-start gap-2 ${msgType === 'success' ? 'bg-[#00f5be]/10 text-[#00f5be] border border-[#00f5be]/20' : 'bg-[#ff4c56]/10 text-[#ff4c56] border border-[#ff4c56]/20'}`}>
            {msgType === 'success' ? <CheckCircle size={14} className="mt-0.5 shrink-0" /> : <AlertCircle size={14} className="mt-0.5 shrink-0" />}
            {msg}
          </div>
        )}

        <div className="space-y-4">
          <Field label="Admin Email" icon={<Mail size={15} />} >
            <input
              type="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              className="w-full bg-transparent text-sm outline-none"
              placeholder="official@hallam.services"
              autoComplete="email"
            />
          </Field>

          <PasswordField
            label="Current Password"
            value={currentPassword}
            onChange={setCurrentPassword}
            visible={showCurrent}
            onToggle={() => setShowCurrent(value => !value)}
            autoComplete="current-password"
          />

          <div className="border-t border-white/[0.06] pt-4">
            <p className="text-[11px] text-[var(--text-muted)] mb-3">
              Leave both new-password fields empty when changing only the email.
            </p>
            <div className="space-y-3">
              <PasswordField
                label="New Password"
                value={newPassword}
                onChange={setNewPassword}
                visible={showNew}
                onToggle={() => setShowNew(value => !value)}
                autoComplete="new-password"
              />
              <PasswordField
                label="Confirm New Password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                visible={showConfirm}
                onToggle={() => setShowConfirm(value => !value)}
                autoComplete="new-password"
              />
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={loading}
            className="btn-primary w-full text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Lock size={16} /> {loading ? 'Securing Account...' : 'Update Credentials & Revoke Sessions'}
          </button>
        </div>
      </div>

      <div className="bg-[#ffd700]/[0.06] border border-[#ffd700]/15 rounded-xl p-4">
        <h3 className="text-xs font-semibold mb-1 text-[#ffd700]">Security behavior</h3>
        <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
          Old credentials stop working immediately. Existing admin tokens are rejected by the backend, and the current browser must sign in again with the new credentials.
        </p>
      </div>
    </div>
  );
}

function Field({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-[var(--text-muted)] block mb-1.5">{label}</span>
      <span className="flex items-center gap-3 bg-[#262124] border border-white/[0.08] rounded-lg px-3 py-2.5 focus-within:border-[var(--accent-primary)]/40">
        <span className="text-[var(--accent-primary)]">{icon}</span>
        {children}
      </span>
    </label>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  autoComplete: string;
}) {
  return (
    <Field label={label} icon={<Lock size={15} />}>
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={event => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        autoComplete={autoComplete}
      />
      <button type="button" onClick={onToggle} className="text-[var(--text-muted)] hover:text-white" aria-label={visible ? `Hide ${label}` : `Show ${label}`}>
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </Field>
  );
}

function isStrongAdminPassword(password: string) {
  return password.length >= 12
    && /[A-Z]/.test(password)
    && /[a-z]/.test(password)
    && /[0-9]/.test(password)
    && /[^A-Za-z0-9]/.test(password);
}
