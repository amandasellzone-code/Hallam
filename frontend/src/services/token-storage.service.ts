import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export const ACCESS_TOKEN_KEY = 'access_token';
export const REFRESH_TOKEN_KEY = 'refresh_token';
export const ADMIN_ACCESS_TOKEN_KEY = 'admin_access_token';
export const ADMIN_REFRESH_TOKEN_KEY = 'admin_refresh_token';
export const TRAINING_ACCESS_TOKEN_KEY = 'training_access_token';
export const PERSONAL_ACCESS_TOKEN_KEY = 'training_personal_access_token';

const isNative = () => Capacitor.isNativePlatform();
let secureStorageReady = false;

// Lazy-load the native-only secure storage module to prevent web crashes
let secureStorageModule: typeof import('@aparajita/capacitor-secure-storage') | null = null;
const getSecureStorage = async () => {
  if (!isNative()) return null;
  if (secureStorageModule) return secureStorageModule;
  try {
    secureStorageModule = await import('@aparajita/capacitor-secure-storage');
    return secureStorageModule;
  } catch {
    return null;
  }
};

const initializeSecureStorage = async () => {
  if (!isNative() || secureStorageReady) return;
  const mod = await getSecureStorage();
  if (!mod) return;
  await mod.SecureStorage.setKeyPrefix('marketflow_secure_');
  await mod.SecureStorage.setDefaultKeychainAccess(mod.KeychainAccess.whenUnlocked);
  secureStorageReady = true;
};

const getLegacyPreference = async (key: string) => {
  const result = await Preferences.get({ key });
  return result.value;
};

const clearWebTokenCopy = async (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Native WebView localStorage may be unavailable during early startup.
  }
};

const setLegacyPreference = async (key: string, value: string) => {
  try {
    await Preferences.set({ key, value });
    return true;
  } catch {
    return false;
  }
};

/**
 * Writes to the Keychain/Keystore and confirms the value can be read back.
 * Some devices accept the call but drop the entry, so the read-back is what
 * decides whether the value is really persisted.
 */
const storeSecureValue = async (key: string, value: string) => {
  try {
    await initializeSecureStorage();
    const mod = await getSecureStorage();
    if (!mod) return false;
    await mod.SecureStorage.setItem(key, value);
    const readBack = await mod.SecureStorage.getItem(key);
    return readBack === value;
  } catch {
    return false;
  }
};

const getCookieKey = (key: string) => `mf_${key}`;

const readCookie = (key: string) => {
  if (typeof document === 'undefined') return null;
  const cookieKey = `${encodeURIComponent(getCookieKey(key))}=`;
  const match = document.cookie
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(cookieKey));
  if (!match) return null;
  try {
    return decodeURIComponent(match.slice(cookieKey.length));
  } catch {
    return null;
  }
};

const writeCookie = (key: string, value: string) => {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${encodeURIComponent(getCookieKey(key))}=${encodeURIComponent(value)}; Max-Age=2592000; Path=/; SameSite=Lax${secure}`;
};

const removeCookie = (key: string) => {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${encodeURIComponent(getCookieKey(key))}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
};

const readWebStorage = async (key: string) => {
  try {
    const value = localStorage.getItem(key);
    if (value) return value;
  } catch {
    // Safari private/low-storage modes can throw on storage access.
  }

  try {
    const value = sessionStorage.getItem(key);
    if (value) return value;
  } catch {
    // Keep the fallback chain alive.
  }

  const cookieValue = readCookie(key);
  if (cookieValue) return cookieValue;

  return getLegacyPreference(key).catch(() => null);
};

const writeWebStorage = async (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Session storage still keeps the current tab alive if localStorage is blocked.
  }
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Ignore.
  }
  writeCookie(key, value);
  await setLegacyPreference(key, value);
};

const removeWebStorage = async (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore.
  }
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Ignore.
  }
  removeCookie(key);
  await Preferences.remove({ key }).catch(() => {});
};

export const tokenStorage = {
  async get(key: string) {
    if (isNative()) {
      try {
        await initializeSecureStorage();
        const mod = await getSecureStorage();
        if (mod) {
          const secureValue = await mod.SecureStorage.getItem(key);
          if (secureValue) return secureValue;
        }
      } catch {
        // Keep legacy migration path available if secure storage is temporarily unavailable.
      }

      const legacyValue = await getLegacyPreference(key);
      if (legacyValue) {
        try {
          await initializeSecureStorage();
          const mod = await getSecureStorage();
          if (mod) {
            await mod.SecureStorage.setItem(key, legacyValue);
          }
          await clearWebTokenCopy(key);
        } catch {
          // If secure storage fails, return the legacy token for this session only.
        }
      }
      return legacyValue;
    }

    return readWebStorage(key);
  },

  async set(key: string, value: string) {
    if (key === 'mf_cached_user') {
      try { if (JSON.parse(value)?.trainingSessionId) return; } catch { return; }
    }
    if (isNative()) {
      // The secure store is written first. The plaintext copy only exists as a
      // fallback: a failed Keychain/Keystore write must never cost the user
      // their session on the next app start.
      const storedSecurely = await storeSecureValue(key, value);
      if (!storedSecurely) {
        await setLegacyPreference(key, value);
      } else {
        await Preferences.remove({ key }).catch(() => {});
      }
      await clearWebTokenCopy(key);
      return;
    }

    await writeWebStorage(key, value);
  },

  async remove(key: string) {
    if (isNative()) {
      try {
        await initializeSecureStorage();
        const mod = await getSecureStorage();
        if (mod) {
          await mod.SecureStorage.removeItem(key).catch(() => {});
        }
      } catch {
        // Continue with legacy cleanup.
      }
      await Preferences.remove({ key }).catch(() => {});
      await clearWebTokenCopy(key);
      return;
    }

    await removeWebStorage(key);
  },

  getWebFallback(key: string) {
    try {
      return localStorage.getItem(key) || sessionStorage.getItem(key) || readCookie(key);
    } catch {
      try {
        return sessionStorage.getItem(key) || readCookie(key);
      } catch {
        return readCookie(key);
      }
    }
  },
};
