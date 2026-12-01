import { useCallback, useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import type { User } from '@/types';
import { appLockService } from '@/services/app-lock.service';

type AppLockGateProps = {
  user: User | null;
  children: React.ReactNode;
};

export function AppLockGate({ user, children }: AppLockGateProps) {
  const [enabled, setEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [authenticating, setAuthenticating] = useState(false);
  const [error, setError] = useState('');

  const unlock = useCallback(async () => {
    if (!user || !enabled || authenticating) return;
    setAuthenticating(true);
    setError('');

    try {
      await appLockService.authenticate('Unlock Hallam Station to continue');
      setLocked(false);
    } catch (err) {
      setLocked(true);
      setError(err instanceof Error ? err.message : 'Unable to unlock Hallam Station.');
    } finally {
      setAuthenticating(false);
    }
  }, [authenticating, enabled, user]);

  useEffect(() => {
    let cancelled = false;
    const handleAppLockChanged = (event: Event) => {
      const enabledValue = Boolean((event as CustomEvent<{ enabled: boolean }>).detail?.enabled);
      setEnabled(enabledValue);
      if (!enabledValue) {
        setLocked(false);
      }
    };

    window.addEventListener('marketflow:app-lock-changed', handleAppLockChanged);

    appLockService.getEnabled()
      .then((isEnabled) => {
        if (cancelled) return;
        setEnabled(isEnabled);
        setLocked(Boolean(user && isEnabled && appLockService.isNativeApp()));
      })
      .catch(() => {
        if (!cancelled) {
          setEnabled(false);
          setLocked(false);
        }
      });

    return () => {
      cancelled = true;
      window.removeEventListener('marketflow:app-lock-changed', handleAppLockChanged);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user || !enabled || !locked) return;
    unlock();
  }, [enabled, locked, unlock, user]);

  useEffect(() => {
    if (!user || !appLockService.isNativeApp()) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        appLockService.markBackgrounded().catch(() => {});
        return;
      }

      appLockService.shouldLockAfterResume()
        .then((shouldLock) => {
          if (shouldLock) setLocked(true);
        })
        .catch(() => {});
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [enabled, user]);

  if (!user || !enabled || !locked) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#231e22] text-white">
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-[var(--accent-primary)]/25 bg-[var(--accent-primary)]/10">
          <Lock size={34} className="text-[var(--accent-primary)]" />
        </div>
        <h1 className="text-2xl font-black tracking-tight">Hallam Station Locked</h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-[var(--text-secondary)]">
          Use your fingerprint, face unlock, PIN, pattern, or password to continue.
        </p>

        {error && (
          <div className="mt-5 max-w-xs rounded-2xl border border-[#ff4c56]/20 bg-[#ff4c56]/10 p-3 text-xs text-[#ff4c56]/90">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={unlock}
          disabled={authenticating}
          className="mt-7 inline-flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-bold text-black transition active:scale-95 disabled:opacity-60"
        >
          <ShieldCheck size={18} />
          {authenticating ? 'Authenticating...' : 'Unlock App'}
        </button>
      </div>
    </div>
  );
}
