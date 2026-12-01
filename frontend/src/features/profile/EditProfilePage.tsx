import { useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Camera, Lock, Shield } from 'lucide-react';
import { useApp } from '@/hooks/useApp';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useTranslation } from '@/hooks/useTranslation';
import { useAvatarUpload } from '@/features/profile/hooks/useAvatarUpload';
import { api } from '@/lib/api';
import { CameraSource, captureImageFile, isNativeCameraAvailable } from '@/services/native-camera.service';

// ─────────────────────────────────────────────────────────────────────────────
// compressImageToBase64
//
// Resizes to max 300×300px, JPEG 80%.
// Result stored directly in DB User.avatar → 100% persistent, no filesystem.
// ─────────────────────────────────────────────────────────────────────────────
async function compressImageToBase64(file: File, maxPx = 300, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const ratio = Math.min(maxPx / img.width, maxPx / img.height, 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('Canvas not supported')); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not load image')); };
    img.src = url;
  });
}

export default function EditProfilePage() {
  const { user, updateUser } = useApp();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/profile');

  const [form, setForm] = useState({
    username: user?.username || user?.name || user?.email?.split('@')[0] || '',
  });

  const { avatar, avatarFile, selectAvatar, resetAvatarDraft } = useAvatarUpload(user?.avatar || null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setError('File too large (max 10 MB).'); return; }
    try {
      const result = await selectAvatar(file);
      if (!result.ok) setError(result.message || 'Please select a valid image.');
      else setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to preview this image.');
    }
  };

  const handleNativeAvatarUpload = async (source: CameraSource) => {
    try {
      const file = await captureImageFile({ source, quality: 78, width: 900, height: 900 });
      if (!file) return;
      const result = await selectAvatar(file);
      if (!result.ok) setError(result.message || 'Please select a valid image.');
      else setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open camera.');
    }
  };

  const handleSave = async () => {
    if (saving) return;
    const username = form.username.trim();
    if (username.length < 3) { setError('Username must be at least 3 characters.'); return; }
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, string> = { username };
      if (avatarFile) {
        try {
          // Compress → base64 → stored in DB → persistent across redeployments
          payload.avatar = await compressImageToBase64(avatarFile, 300, 0.8);
        } catch {
          console.warn('Avatar compression failed — saving profile without avatar change.');
        }
      }
      const updated = await api.updateProfile(payload);
      updateUser({
        username: updated.username || username,
        name: updated.username || username,
        avatar: updated.avatar ?? user?.avatar ?? '',
      });
      resetAvatarDraft(updated.avatar ?? user?.avatar ?? null);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profile update failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">{t('editProfile')}</h1>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 text-center">
        <div className="relative w-24 h-24 mx-auto mb-4">
          <div className="w-24 h-24 rounded-full accent-gradient flex items-center justify-center text-black font-bold text-3xl overflow-hidden">
            {avatar ? (
              <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              form.username.charAt(0).toUpperCase() || 'U'
            )}
          </div>
          <button
            type="button"
            onClick={() => handleNativeAvatarUpload(CameraSource.Prompt)}
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[var(--accent-primary)] flex items-center justify-center cursor-pointer shadow-lg hover:opacity-90 transition-opacity"
            aria-label="Change profile photo"
          >
            <Camera size={14} className="text-black" />
          </button>
        </div>
        {!isNativeCameraAvailable() && (
          <label className="mx-auto mb-2 flex w-fit cursor-pointer items-center justify-center rounded-lg border border-white/10 px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-white/5">
            Upload from computer
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleAvatarUpload} className="hidden" />
          </label>
        )}
        <p className="text-xs text-[var(--text-secondary)]">{t('tapCameraUpload')}</p>
        <p className="text-[10px] text-[var(--text-muted)] mt-1">JPG, PNG, WEBP · max 10 MB · saved permanently in your account</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-4 space-y-3">
        <div>
          <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('username')}</label>
          <input value={form.username} onChange={e => { setForm({ ...form, username: e.target.value }); setError(''); }} className="w-full px-4 py-3 text-sm" placeholder="Choose a username" />
          <p className="mt-1 text-[10px] text-[var(--text-muted)]">Your legal name is collected only during KYC.</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[var(--text-secondary)]">{t('email')}</p>
              <p className="truncate text-sm font-medium">{user?.email}</p>
            </div>
            <Lock size={16} className="text-[var(--accent-primary)]" />
          </div>
          <p className="mt-2 text-[10px] text-[var(--text-muted)]">Email changes require security verification.</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[var(--text-secondary)]">{t('phone')}</p>
              <p className="truncate text-sm font-medium">{user?.phone || t('notSet')}</p>
            </div>
            <Shield size={16} className="text-[var(--accent-primary)]" />
          </div>
          <p className="mt-2 text-[10px] text-[var(--text-muted)]">Phone number is managed through KYC/security verification.</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => navigate('/settings')} className="btn-secondary text-xs">{t('security')}</button>
          <button onClick={() => navigate('/kyc')} className="btn-secondary text-xs">KYC</button>
        </div>

        {error && (
          <p className="text-xs text-[#ff4c56] bg-[#ff4c56]/10 border border-[#ff4c56]/20 rounded-xl px-3 py-2">{error}</p>
        )}

        <button onClick={handleSave} disabled={saving} className="btn-primary w-full text-xs disabled:opacity-50">
          {saving ? 'Saving…' : saved ? `✓ ${t('saved')}` : t('save')}
        </button>
      </motion.div>
    </div>
  );
}
