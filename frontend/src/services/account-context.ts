// A training context lives only in this document, never in phone preferences/cookies.
let trainingSessionId = '';
let initialized = false;
let transitioning = false;
const ephemeral = new Map<string, string>();
const publicKeys = new Set([
  'mf_platform_settings', 'mf_admin_vehicle_catalog', 'mf_dashboard_vehicle_ids',
  'mf_hidden_vehicle_ids', 'mf_admin_payment_methods', 'mf_support_contacts',
  'mf_vip_levels', 'mf_profit_policy', 'i18nextLng', 'mf_language', 'theme',
]);

export function getTrainingContext() { return trainingSessionId; }
export function isAccountTransitioning() { return transitioning; }

export function reloadAccount() {
  if (transitioning) return;
  transitioning = true;
  ephemeral.clear();
  window.dispatchEvent(new Event('marketflow:context-changing'));
  window.location.replace(`${window.location.pathname}${window.location.search}#/dashboard`);
  window.location.reload();
}

export function acceptAccountContext(user: { trainingSessionId?: string | null }) {
  const next = user.trainingSessionId || '';
  if (initialized && next !== trainingSessionId) {
    reloadAccount();
    throw new Error('Account changed. Reloading.');
  }
  trainingSessionId = next;
  initialized = true;
}

function wrapStorage(getStorage: () => Storage, namespace: string) {
  return {
    getItem(key: string): string | null {
      if (trainingSessionId && !publicKeys.has(key)) return ephemeral.get(`${namespace}:${trainingSessionId}:${key}`) ?? null;
      return getStorage().getItem(key);
    },
    setItem(key: string, value: string) {
      if (transitioning) return;
      if (trainingSessionId && !publicKeys.has(key)) { ephemeral.set(`${namespace}:${trainingSessionId}:${key}`, String(value)); return; }
      getStorage().setItem(key, value);
    },
    removeItem(key: string) {
      if (trainingSessionId && !publicKeys.has(key)) { ephemeral.delete(`${namespace}:${trainingSessionId}:${key}`); return; }
      getStorage().removeItem(key);
    },
  };
}

export const accountLocalStorage = wrapStorage(() => localStorage, 'local');
export const accountSessionStorage = wrapStorage(() => sessionStorage, 'session');
