import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const APP_LOCK_ENABLED_KEY = 'mf_app_lock_enabled';
const APP_LOCK_BACKGROUND_AT_KEY = 'mf_app_lock_background_at';
const LOCK_AFTER_MS = 5 * 60 * 1000;

export type AppLockAvailability = {
  native: boolean;
  available: boolean;
  deviceSecure: boolean;
  biometricAvailable: boolean;
  strongBiometricAvailable: boolean;
  reason: string;
};

function isNativeApp() {
  return Capacitor.isNativePlatform();
}

// Lazy-load biometric auth to prevent web crashes
let biometricModule: typeof import('@aparajita/capacitor-biometric-auth') | null = null;
const getBiometricModule = async () => {
  if (!isNativeApp()) return null;
  if (biometricModule) return biometricModule;
  try {
    biometricModule = await import('@aparajita/capacitor-biometric-auth');
    return biometricModule;
  } catch {
    return null;
  }
};

type BiometryInfo = {
  deviceIsSecure?: boolean;
  isAvailable?: boolean;
  strongBiometryIsAvailable?: boolean;
  reason?: string;
};

function normalizeAvailability(info?: BiometryInfo): AppLockAvailability {
  const native = isNativeApp();
  return {
    native,
    available: native && Boolean(info?.deviceIsSecure),
    deviceSecure: Boolean(info?.deviceIsSecure),
    biometricAvailable: Boolean(info?.isAvailable),
    strongBiometricAvailable: Boolean(info?.strongBiometryIsAvailable),
    reason: info?.reason || '',
  };
}

export const appLockService = {
  lockAfterMs: LOCK_AFTER_MS,

  isNativeApp,

  async getEnabled() {
    const { value } = await Preferences.get({ key: APP_LOCK_ENABLED_KEY });
    return value === 'true';
  },

  async setEnabled(enabled: boolean) {
    await Preferences.set({ key: APP_LOCK_ENABLED_KEY, value: String(enabled) });
  },

  async getAvailability(): Promise<AppLockAvailability> {
    if (!isNativeApp()) {
      return normalizeAvailability();
    }

    const mod = await getBiometricModule();
    if (!mod) {
      return normalizeAvailability();
    }

    try {
      const info = await mod.BiometricAuth.checkBiometry();
      return normalizeAvailability(info);
    } catch (error) {
      return {
        native: true,
        available: false,
        deviceSecure: false,
        biometricAvailable: false,
        strongBiometricAvailable: false,
        reason: error instanceof Error ? error.message : 'Unable to check device security',
      };
    }
  },

  async authenticate(reason = 'Unlock Hallam Station to continue') {
    if (!isNativeApp()) return true;

    const availability = await this.getAvailability();
    if (!availability.deviceSecure) {
      throw new Error('Set up a phone screen lock first, then enable App Lock.');
    }

    const mod = await getBiometricModule();
    if (!mod) {
      throw new Error('Biometric authentication not available.');
    }

    try {
      await mod.BiometricAuth.authenticate({
        reason,
        cancelTitle: 'Cancel',
        allowDeviceCredential: true,
        iosFallbackTitle: 'Use passcode',
        androidTitle: 'Unlock Hallam Station',
        androidSubtitle: 'Use fingerprint, face unlock, PIN, pattern, or password',
        androidConfirmationRequired: false,
        androidBiometryStrength: mod.AndroidBiometryStrength.weak,
      });
      return true;
    } catch (error) {
      if (error instanceof mod.BiometryError && error.code === mod.BiometryErrorType.userCancel) {
        throw new Error('Authentication cancelled.');
      }
      throw error instanceof Error ? error : new Error('Authentication failed.');
    }
  },

  async enable() {
    const availability = await this.getAvailability();
    if (!availability.native) {
      throw new Error('App Lock is available in the Android app.');
    }
    if (!availability.deviceSecure) {
      throw new Error('Set up a phone screen lock first, then enable App Lock.');
    }
    await this.authenticate('Confirm your identity to enable App Lock');
    await this.setEnabled(true);
  },

  async disable() {
    await this.authenticate('Confirm your identity to disable App Lock');
    await this.setEnabled(false);
  },

  async markBackgrounded() {
    await Preferences.set({ key: APP_LOCK_BACKGROUND_AT_KEY, value: String(Date.now()) });
  },

  async shouldLockAfterResume() {
    if (!(await this.getEnabled())) return false;
    const { value } = await Preferences.get({ key: APP_LOCK_BACKGROUND_AT_KEY });
    const backgroundedAt = Number(value || 0);
    return backgroundedAt > 0 && Date.now() - backgroundedAt >= LOCK_AFTER_MS;
  },
};