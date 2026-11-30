import { useCallback, useEffect, useState } from 'react';
import { compressImageToDataUrl, validateProfileAvatar } from '@/services/file-upload.service';

export function useAvatarUpload(initialAvatar?: string | null) {
  const [avatar, setAvatar] = useState<string | null>(initialAvatar || null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  // ✅ Sync avatar when user.avatar arrives asynchronously (e.g. after getMe() resolves).
  // Only apply if the user hasn't already selected a new file draft.
  useEffect(() => {
    if (!avatarFile) {
      setAvatar(initialAvatar || null);
    }
  }, [initialAvatar, avatarFile]);

  const selectAvatar = useCallback(async (file: File | null) => {
    const validation = validateProfileAvatar(file);
    if (!validation.ok || !file) return validation;

    const preview = await compressImageToDataUrl(file, 480, 0.78);
    setAvatar(preview);
    setAvatarFile(file);
    return { ok: true };
  }, []);

  const resetAvatarDraft = useCallback((nextAvatar?: string | null) => {
    setAvatar(nextAvatar || null);
    setAvatarFile(null);
  }, []);

  return {
    avatar,
    avatarFile,
    selectAvatar,
    resetAvatarDraft,
  };
}
