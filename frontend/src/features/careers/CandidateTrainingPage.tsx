import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, BadgeCheck, BookOpen, CircleAlert, Clock3, LoaderCircle } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { PublicSite } from './CareersPages';
import { careersApi, type CandidateTrainingAccess } from './careers-api';
import './candidate-training.css';

function secureSessionUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export default function CandidateTrainingPage() {
  const { lang } = useTranslation();
  const t = (en: string, fr: string) => lang === 'fr' ? fr : en;
  const [code, setCode] = useState('');
  const [result, setResult] = useState<CandidateTrainingAccess | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    const previous = document.title;
    document.title = `${lang === 'fr' ? 'Formation' : 'Training'} | Marketflow`;
    return () => { document.title = previous; };
  }, [lang]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setResult(null);
    setError(false);
    const reference = code.trim().toUpperCase();
    if (!/^MFR-[A-Z0-9]{8,32}$/.test(reference)) {
      setResult({ state: 'invalid' });
      return;
    }
    setBusy(true);
    try {
      const response = await careersApi.trainingAccess(reference);
      if (!['ready', 'invalid', 'pending', 'unavailable', 'awaiting_session'].includes(response?.state)) throw new Error('Unexpected response');
      setResult(response);
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  const joinUrl = result?.state === 'ready' ? secureSessionUrl(result.session?.url) : null;
  const ready = result?.state === 'ready' && !!joinUrl;
  const invalid = result?.state === 'invalid';
  const unavailable = result?.state === 'unavailable';
  const pending = result?.state === 'pending';
  return <PublicSite active="training"><section className="mf-section mf-training">
    <div className="mf-training-main">
      <p className="mf-eyebrow"><BookOpen size={16} aria-hidden="true" /> MARKETFLOW</p>
      <h1>{t('Training', 'Formation')}</h1>
      <p className="mf-training-intro">{t('Access your assigned training session.', 'Accédez à votre session de formation.')}</p>
      <form onSubmit={submit} className="mf-training-form">
        <label htmlFor="training-reference">{t('Application number', 'Référence de candidature')}</label>
        <div className="mf-training-controls">
          <input id="training-reference" value={code} onChange={event => { setCode(event.target.value); setResult(null); setError(false); }}
            placeholder="MFR-…" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={64} required disabled={busy} />
          <button className="mf-button" type="submit" disabled={busy}>
            {busy ? <LoaderCircle className="mf-training-spinner" size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
            {busy ? t('Checking…', 'Vérification…') : t('Check application', 'Vérifier ma candidature')}
          </button>
        </div>
      </form>
      <div className="mf-training-result" role="status" aria-live="polite" aria-atomic="true" aria-busy={busy}>
        {error ? <><CircleAlert size={25} aria-hidden="true" /><h2>{t('Unable to check your application', 'Vérification indisponible')}</h2><p>{t('Please try again shortly. If you have made several attempts, wait a few minutes.', 'Veuillez réessayer dans quelques instants. Après plusieurs tentatives, patientez quelques minutes.')}</p></> : result && <>
          {ready ? <BadgeCheck size={28} aria-hidden="true" /> : invalid || unavailable ? <CircleAlert size={25} aria-hidden="true" /> : <Clock3 size={25} aria-hidden="true" />}
          <h2>{ready ? t('Your training session is ready.', 'Votre session de formation est prête.')
            : invalid ? t('Application number not recognised', 'Référence de candidature non reconnue')
            : unavailable ? t('Training access is not available', 'Accès à la formation indisponible')
            : pending ? t('Your application is under review', 'Votre candidature est en cours d’examen')
            : t('Your training session is being arranged', 'Votre session de formation est en préparation')}</h2>
          <p>{ready ? t('Your application reference has been verified. Join your assigned session below.', 'Votre référence a été vérifiée. Vous pouvez rejoindre la session qui vous a été attribuée.')
            : invalid ? t('Check the private reference in your application confirmation.', 'Vérifiez la référence personnelle figurant sur votre confirmation de candidature.')
            : unavailable ? t('Contact our recruitment team about the next steps.', 'Contactez notre équipe de recrutement pour connaître la suite.')
            : pending ? t('Training access will be available once recruitment approves your application and assigns an active session.', 'L’accès sera disponible après validation de votre candidature et attribution d’une session active par le recrutement.')
            : t('Your application is approved. Please check back when your session is available.', 'Votre candidature est validée. Revenez lorsque votre session sera disponible.')}</p>
          {ready && result.state === 'ready' && <div className="mf-training-session"><p>{result.session.name}</p><a className="mf-button" href={joinUrl!} target="_blank" rel="noopener noreferrer">{t('Join training', 'Rejoindre la formation')}<ArrowUpRight size={18} aria-hidden="true" /></a></div>}
        </>}
      </div>
      <a className="mf-text-link" href="mailto:hr@marketflowing.com">{t('Contact recruitment', 'Contacter le recrutement')} <ArrowUpRight size={15} aria-hidden="true" /></a>
    </div>
    <figure className="mf-training-photo"><img src="/images/login-showroom.jpg" alt={t('Vehicles in an automotive showroom', 'Véhicules dans un showroom automobile')} /></figure>
  </section></PublicSite>;
}
