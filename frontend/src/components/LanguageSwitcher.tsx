import { useTranslation, type Lang } from '@/hooks/useTranslation';

export function LanguageSwitcher() {
  const { lang, setLang, t } = useTranslation();
  return <div className="flex items-center rounded-lg border border-white/10 bg-white/[0.04] p-0.5" role="group" aria-label={t('language')}>
    {(['en', 'fr', 'es'] as Lang[]).map(code => <button type="button" key={code} onClick={() => setLang(code)} className={`rounded-md px-2 py-1 text-[10px] font-bold uppercase transition-colors ${lang === code ? 'bg-[var(--accent-primary)] text-black' : 'text-[var(--text-secondary)] hover:text-white'}`} aria-label={{ en: 'English', fr: 'Français', es: 'Español' }[code]} aria-pressed={lang === code}>{code}</button>)}
  </div>;
}
