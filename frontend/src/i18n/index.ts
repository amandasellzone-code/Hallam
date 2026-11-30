import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import fr from './locales/fr.json';
import es from './locales/es.json';

const resources = {
  en: { translation: en },
  fr: { translation: fr },
  es: { translation: es },
};

const savedLanguage = (() => {
  try { return localStorage.getItem('mf_language'); } catch { return null; }
})();

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: savedLanguage && ['en', 'fr', 'es'].includes(savedLanguage) ? savedLanguage : 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
