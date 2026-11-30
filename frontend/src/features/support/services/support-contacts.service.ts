import { accountLocalStorage } from '@/services/account-context';
export type SupportContacts = {
  email: string;
  emailEnabled: boolean;
  emailResponse: string;
  liveChat: string;
  liveChatEnabled: boolean;
  liveChatResponse: string;
  phone: string;
  phoneHours: string;
  whatsappLabel: string;
  whatsappEnabled: boolean;
  whatsappUrl: string;
  telegramLabel: string;
  telegramEnabled: boolean;
  telegramUrl: string;
  faqEnabled: boolean;
};

const SUPPORT_CONTACTS_KEY = 'mf_support_contacts';
const CRISP_SCRIPT_ID = 'mf-crisp-client-script';
const DEFAULT_CRISP_WEBSITE_ID = '392e11f3-9b40-4f65-885b-9ddf32b391de';

export const DEFAULT_SUPPORT_CONTACTS: SupportContacts = {
  email: 'support@hallam.services',
  emailEnabled: false,
  emailResponse: '1-24 hours',
  liveChat: 'Open live chat',
  liveChatEnabled: false,
  liveChatResponse: 'Avg. 15 min',
  phone: '',
  phoneHours: '',
  whatsappLabel: 'WhatsApp Support',
  whatsappEnabled: false,
  whatsappUrl: '',
  telegramLabel: 'Telegram Support',
  telegramEnabled: false,
  telegramUrl: '',
  faqEnabled: false,
};

export function normalizeSupportContacts(input: Partial<SupportContacts> | null | undefined): SupportContacts {
  const contacts = { ...DEFAULT_SUPPORT_CONTACTS, ...(input || {}) };
  contacts.emailEnabled = contacts.emailEnabled === true && Boolean(contacts.email.trim());
  contacts.liveChatEnabled = contacts.liveChatEnabled === true && Boolean(contacts.liveChat.trim());
  contacts.whatsappEnabled = contacts.whatsappEnabled === true && Boolean(contacts.whatsappUrl.trim());
  contacts.telegramEnabled = contacts.telegramEnabled === true && Boolean(contacts.telegramUrl.trim());
  contacts.faqEnabled = contacts.faqEnabled === true;
  if (contacts.liveChat.toLowerCase().includes('crisp')) contacts.liveChat = 'Open live chat';
  return contacts;
}

export function getSupportContacts(): SupportContacts {
  try {
    const saved = accountLocalStorage.getItem(SUPPORT_CONTACTS_KEY);
    if (saved) {
      return normalizeSupportContacts(JSON.parse(saved));
    }
  } catch { /* ignore malformed saved settings */ }
  return DEFAULT_SUPPORT_CONTACTS;
}

export function saveSupportContacts(contacts: SupportContacts) {
  accountLocalStorage.setItem(SUPPORT_CONTACTS_KEY, JSON.stringify(normalizeSupportContacts(contacts)));
}

export function normalizeExternalUrl(url: string) {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

export function openSupportUrl(url: string) {
  const href = normalizeExternalUrl(url);
  if (!href) return;
  window.open(href, '_blank', 'noopener,noreferrer');
}

export function openEmailSupport(email: string) {
  const normalized = email.trim();
  if (!normalized) return;
  window.location.href = `mailto:${normalized}?subject=Hallam Station%20Support%20Request`;
}

export function openPhoneSupport(phone: string) {
  const normalized = phone.trim();
  if (!normalized) return;
  window.location.href = `tel:${normalized}`;
}

function isNativeMobileApp() {
  const w = window as any;
  return Boolean(w.Capacitor?.isNativePlatform?.() || w.Capacitor?.getPlatform?.() === 'android' || w.Capacitor?.getPlatform?.() === 'ios');
}

function isMobileViewport() {
  return window.matchMedia('(max-width: 767px)').matches;
}

function suppressNativeCrispLauncher(durationMs = 1800) {
  const selectors = [
    '.crisp-client .cc-tlyw',
    '.crisp-client .cc-kxkl',
    '.crisp-client .cc-1xry',
    '.crisp-client .cc-unoo',
  ];

  const hideLauncherNodes = () => {
    document.querySelectorAll<HTMLElement>(selectors.join(',')).forEach((element) => {
      if (element.querySelector('iframe')) return;

      const rect = element.getBoundingClientRect();
      const looksLikeLauncher = rect.width <= 140 && rect.height <= 140;
      const hasKnownLauncherClass = ['cc-tlyw', 'cc-kxkl', 'cc-1xry', 'cc-unoo'].some((className) => element.classList.contains(className));

      if (!looksLikeLauncher && !hasKnownLauncherClass) return;

      element.style.setProperty('opacity', '0', 'important');
      element.style.setProperty('visibility', 'hidden', 'important');
      element.style.setProperty('pointer-events', 'none', 'important');
      element.style.setProperty('transform', 'translate3d(-120vw, 0, 0)', 'important');
    });
  };

  hideLauncherNodes();

  const observer = new MutationObserver(hideLauncherNodes);
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
  window.setTimeout(() => {
    hideLauncherNodes();
    observer.disconnect();
  }, durationMs);
}

function ensureCrispLoaded(): Promise<boolean> {
  const w = window as any;
  const websiteId = import.meta.env.VITE_CRISP_WEBSITE_ID || DEFAULT_CRISP_WEBSITE_ID;
  if (!websiteId || String(websiteId).includes('%')) return Promise.resolve(false);

  w.$crisp = w.$crisp || [];
  w.CRISP_WEBSITE_ID = websiteId;

  const existing = document.getElementById(CRISP_SCRIPT_ID) as HTMLScriptElement | null;
  if (existing) {
    if (existing.dataset.loaded === 'true') return Promise.resolve(true);
    return new Promise(resolve => {
      const finish = () => resolve(true);
      existing.addEventListener('load', finish, { once: true });
      window.setTimeout(finish, 1800);
    });
  }

  return new Promise(resolve => {
    const script = document.createElement('script');
    script.id = CRISP_SCRIPT_ID;
    script.src = 'https://client.crisp.chat/l.js';
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve(true);
    };
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
    window.setTimeout(() => resolve(Boolean(document.getElementById(CRISP_SCRIPT_ID))), 2200);
  });
}

export async function openLiveChat() {
  const w = window as any;
  const scriptAvailable = await ensureCrispLoaded();
  if (!scriptAvailable) return false;

  w.$crisp = w.$crisp || [];
  const mobile = isNativeMobileApp() || isMobileViewport();
  if (mobile) {
    document.body.classList.add('mf-crisp-mobile-open');
    suppressNativeCrispLauncher();
    if (!document.body.dataset.crispCloseBound) {
      document.body.dataset.crispCloseBound = 'true';
      w.$crisp.push(['on', 'chat:closed', () => {
        document.body.classList.remove('mf-crisp-mobile-open');
        w.$crisp.push(['do', 'chat:hide']);
      }]);
    }
  }

  const open = () => {
    w.$crisp.push(['do', 'chat:show']);
    w.$crisp.push(['do', 'chat:open']);
  };
  open();
  window.setTimeout(open, 180);
  window.setTimeout(open, 650);
  if (mobile) window.setTimeout(() => suppressNativeCrispLauncher(1000), 120);
  return true;
}

export function openCrispAdminInbox() {
  window.open('https://app.crisp.chat/website/', '_blank', 'noopener,noreferrer');
}
