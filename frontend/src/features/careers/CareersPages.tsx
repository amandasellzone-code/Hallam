import { DEFAULT_CAREER_QUESTIONS, questionLimit, questionMinimum } from './career-questions';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Check, CheckCircle2, ChevronLeft, Clock3, FileText, Mail, MapPin, Menu, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { careersApi, type CareerApplication, type CareerJob } from './careers-api';
import './careers.css';
import './premium.css';
import { SiteContentProvider, useSiteText } from './site-content';
import { EditorialHero, HomeEditorial, CareerIntro, RecruitmentEditorial, ContactDetails } from './SiteEditorial';

function useCopy() {
  const { lang } = useTranslation();
  return (en: string, fr: string) => lang === 'fr' ? fr : en;
}

function usePageTitle(title: string, path: string) {
  useEffect(() => {
    const previous = document.title;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const oldHref = canonical?.href;
    document.title = `${title} | Marketflow`;
    if (canonical) canonical.href = `https://www.marketflowing.com${path}`;
    return () => { document.title = previous; if (canonical && oldHref) canonical.href = oldHref; };
  }, [title, path]);
}

export function PublicSite(props: { children: ReactNode; active?: string }) {
  return <SiteContentProvider><SiteFrame {...props} /></SiteContentProvider>;
}

function SiteFrame({ children, active = 'careers' }: { children: ReactNode; active?: string }) {
  const text = useSiteText();
  const t = useCopy();
  const { lang, setLang } = useTranslation();
  const [open, setOpen] = useState(false);
  const site = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const section = new URLSearchParams(window.location.search).get('section');
    if (active !== 'home' || !section || !['about-us', 'contact'].includes(section)) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(section);
      target?.scrollIntoView({ behavior: 'instant', block: 'start' });
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [active]);
  useEffect(() => {
    if (!site.current || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.setAttribute('data-reveal', 'visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.08 });
    site.current.querySelectorAll('.mf-section, .mf-principles').forEach(element => { element.setAttribute('data-reveal', 'waiting'); observer.observe(element); });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  return <div className={`mf-site mf-premium mf-page-${active}`} ref={site}>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,500;1,600&display=swap" />
    <a className="mf-skip" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>{t('Skip to content', 'Aller au contenu')}</a>
    <header className="mf-header">
      <a href="/" className="mf-brand" aria-label="Marketflow home"><img src="/images/marketflow-logo.png" alt="" /><span>Market<span className="mf-brand-accent">flow</span></span></a>
      <button className="mf-menu-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="public-navigation" aria-label={t('Toggle navigation', 'Ouvrir le menu')}>{open ? <X /> : <Menu />}</button>
      <nav id="public-navigation" className={open ? 'mf-nav is-open' : 'mf-nav'} aria-label={t('Main navigation', 'Navigation principale')}>
        <a href="/" aria-current={active === 'home' ? 'page' : undefined}>{t('Overview', 'Présentation')}</a>
        <a href="/careers" aria-current={active === 'careers' ? 'page' : undefined}>{t('Careers', 'Carrières')}</a>
        <a href="/careers/training" aria-current={active === 'training' ? 'page' : undefined}>{t('Training', 'Formation')}</a>
        <a href="mailto:hr@marketflowing.com">{t('Contact HR', 'Contacter les RH')}</a>
        <div className="mf-language" aria-label="Language"><button aria-pressed={lang !== 'fr'} onClick={() => setLang('en')}>EN</button><span>/</span><button aria-pressed={lang === 'fr'} onClick={() => setLang('fr')}>FR</button></div>
        <a href="/#/login">{t('Sign in', 'Connexion')}</a>
        <a href="/#/register" className="mf-button mf-button-small">{t('Create account', 'Créer un compte')} <ArrowUpRight size={15} /></a>
      </nav>
    </header>
    <main id="main-content" tabIndex={-1}>{children}</main>
    <footer className="mf-footer">
      <div className="mf-footer-signature"><p className="mf-eyebrow">{text('footerEyebrow')}</p><a href="/careers" className="mf-footer-invitation">{text('footerTitle')} <em>{text('footerAccent')}</em><ArrowUpRight aria-hidden="true" /></a><a href="/" className="mf-brand"><img src="/images/marketflow-logo.png" alt="" /><span>Market<span className="mf-brand-accent">flow</span></span></a><p>{text('footerBody')}</p></div>
      <div className="mf-footer-links"><a href="/?section=about-us">{text('footerAboutLabel')}</a><a href="/?section=contact">{text('footerContactLabel')}</a><a href="/careers">{text('footerCareersLabel')}</a><a href="/careers/privacy">{text('footerPrivacyLabel')}</a><a href="/#/terms-of-service">{text('footerTermsLabel')}</a><ContactDetails /></div>
      <div className="mf-footer-bottom">© {new Date().getFullYear()} Marketflow <span>{t('A clearer road ahead.', 'Une direction plus claire.')}</span></div>
    </footer>
  </div>;
}

function BrandHero({ home = false }: { home?: boolean }) { return <EditorialHero home={home} />; }

function CareerManifesto() { return <CareerIntro />; }

export function CorporateHomePage() {
  const t = useCopy();
  usePageTitle(t('Dealer promotion & careers', 'Promotion automobile et carrières'), '/');
  return <PublicSite active="home"><BrandHero home /><HomeEditorial /></PublicSite>;
}

export function CareersPage() {
  return <PublicSite><CareersContent /></PublicSite>;
}

function CareersContent() {
  const text = useSiteText();
  const t = useCopy();
  const [jobs, setJobs] = useState<CareerJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);
  usePageTitle(t('Careers', 'Carrières'), '/careers');
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    careersApi.jobs().then(data => { if (active) setJobs(data); }).catch(() => { if (active) setError('load'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);
  const visible = jobs.filter(job => `${job.title} ${job.department} ${job.location}`.toLowerCase().includes(query.toLowerCase()));
  return <>
    <BrandHero />
    <CareerManifesto />
    <div className="mf-principles"><span><Check size={16} />{t('Clear role descriptions', 'Des missions définies')}</span><span><Check size={16} />{t('Terms agreed before starting', 'Des conditions convenues au préalable')}</span><span><Check size={16} />{t('Direct contact with recruitment', 'Un contact direct avec les RH')}</span></div>
    <section className="mf-section" id="opportunities"><div className="mf-section-heading"><div><p className="mf-eyebrow">{text('jobsEyebrow')}</p><h2>{text('jobsTitle')}<span className="mf-count">{loading ? '…' : jobs.length}</span></h2></div><label className="mf-search"><span className="mf-sr-only">{t('Search opportunities', 'Rechercher une offre')}</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('Search a role or location…', 'Rechercher un poste ou un lieu…')} /></label></div>
      {loading ? <p className="mf-empty" role="status">{t('Loading opportunities…', 'Chargement des offres…')}</p> : error ? <div className="mf-empty" role="alert"><p>{t('We could not load the vacancies. Please try again.', 'Les offres n’ont pas pu être chargées. Veuillez réessayer.')}</p><button className="mf-text-link" onClick={() => setAttempt(attempt + 1)}>{t('Try again', 'Réessayer')}</button></div> : visible.length === 0 ? <p className="mf-empty">{jobs.length ? t('No roles match your search.', 'Aucun poste ne correspond à votre recherche.') : t('There are no open positions at the moment. Please check back soon.', 'Aucune offre n’est ouverte pour le moment. Revenez prochainement.')}</p> : <div className="mf-jobs">{visible.map(job => <a key={job.id} className="mf-job-card" href={`/careers/${job.slug}`}><div><span className="mf-tag">{job.department}</span><h3>{job.title}</h3><p>{job.summary}</p><div className="mf-job-meta"><span><MapPin size={15} />{job.location}</span><span><BriefcaseBusiness size={15} />{job.contract}</span></div></div><span className="mf-job-arrow" aria-label={t('View role', 'Voir le poste')}><ArrowUpRight size={25} /></span></a>)}</div>}
    </section>
    <RecruitmentEditorial />
  </>;
}

export function CareerJobPage() {
  const { slug = '' } = useParams();
  const t = useCopy();
  const [job, setJob] = useState<CareerJob | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  usePageTitle(job?.title || t('Opportunity', 'Opportunité'), `/careers/${slug}`);
  useEffect(() => {
    let active = true; setJob(null); setError(false);
    careersApi.job(slug).then(data => { if (active) setJob(data); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [slug, attempt]);
  const apply = () => { document.getElementById('application')?.scrollIntoView({ behavior: 'smooth' }); document.getElementById('applicant-name')?.focus({ preventScroll: true }); };
  return <PublicSite><section className="mf-section mf-job-page"><a href="/careers" className="mf-back"><ChevronLeft size={16} />{t('All opportunities', 'Toutes les offres')}</a>
    {error ? <div className="mf-empty" role="alert"><h1>{t('Opportunity unavailable', 'Offre indisponible')}</h1><p>{t('This role may be closed, or the connection was interrupted.', 'Ce poste est peut-être fermé, ou la connexion a été interrompue.')}</p><button className="mf-button" onClick={() => setAttempt(attempt + 1)}>{t('Try again', 'Réessayer')}</button></div> : !job ? <p className="mf-empty" role="status">{t('Loading role…', 'Chargement du poste…')}</p> : <>
      <header className="mf-job-heading"><p className="mf-eyebrow">{job.department}</p><h1>{job.title}</h1><p className="mf-lead">{job.summary}</p><div className="mf-job-meta"><span><MapPin size={16} />{job.location}</span><span><Clock3 size={16} />{job.schedule}</span></div></header>
      <div className="mf-job-layout"><div className="mf-job-body">{[[t('What you’ll do', 'Vos missions'), job.responsibilities], [t('What you’ll bring', 'Votre profil'), job.requirements], [t('Working conditions', 'Les conditions'), job.conditions], [t('The recruitment process', 'Le recrutement'), job.process]].map(([title, body]) => <section key={title}><h2>{title}</h2><ul>{body.split('\n').filter(Boolean).map((line, index) => <li key={index}>{line}</li>)}</ul></section>)}</div><aside className="mf-role-summary"><p className="mf-eyebrow">{t('AT A GLANCE', 'EN BREF')}</p><h3>{t('Your next opportunity', 'Votre prochaine opportunité')}</h3><dl><dt>{t('Engagement', 'Collaboration')}</dt><dd>{job.contract}</dd><dt>{t('Schedule', 'Horaires')}</dt><dd>{job.schedule}</dd><dt>{t('Compensation', 'Rémunération')}</dt><dd>{job.compensation}</dd></dl><button className="mf-button" onClick={apply}>{t('Apply for this role', 'Postuler à cette offre')} <ArrowUpRight size={18} /></button><p className="mf-small">{t('No account needed to apply.', 'Aucun compte nécessaire pour postuler.')}</p></aside></div>
      <ApplicationForm key={job.id} job={job} />
    </>}
  </section></PublicSite>;
}

export function ApplicationForm({ job }: { job: CareerJob }) {
  const t = useCopy();
  const [form, setForm] = useState<CareerApplication>(() => ({ requestId: crypto.randomUUID(), fullName: '', email: '', phone: '', country: '', availability: '', experience: '', consent: false, website: '' }));
  const [status, setStatus] = useState<'idle' | 'sending' | 'success'>('idle');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [fileError, setFileError] = useState('');
  const [reading, setReading] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileVersion = useRef(0);
  const submitting = useRef(false);
  const update = (key: keyof CareerApplication, value: string | boolean) => setForm(prev => ({ ...prev, [key]: value }));
  const readResume = async (file?: File) => {
    const version = ++fileVersion.current;
    setFileError(''); setForm(prev => ({ ...prev, resumeName: undefined, resumeBase64: undefined }));
    if (!file) { setReading(false); return; }
    if (!/\.pdf$/i.test(file.name) || file.size > 2 * 1024 * 1024) { setReading(false); setFileError(t('Choose a PDF file of 2 MB or less.', 'Choisissez un PDF de 2 Mo maximum.')); return; }
    setReading(true);
    try {
      const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(file); });
      if (version === fileVersion.current) setForm(prev => ({ ...prev, resumeName: file.name, resumeBase64: data }));
    } catch { if (version === fileVersion.current) setFileError(t('This file could not be read.', 'Ce fichier n’a pas pu être lu.')); }
    finally { if (version === fileVersion.current) setReading(false); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting.current || reading || fileError || !form.consent) return;
    submitting.current = true; setStatus('sending'); setError('');
    try { const result = await careersApi.apply(job.slug, form); setCode(result.applicationCode); setStatus('success'); }
    catch (err) { setError(err instanceof Error ? err.message : t('Submission failed. Please try again.', 'L’envoi a échoué. Veuillez réessayer.')); setStatus('idle'); }
    finally { submitting.current = false; }
  };
  if (status === 'success') return <section id="application" className="mf-application mf-success" role="status"><CheckCircle2 size={42} /><p className="mf-eyebrow">{t('APPLICATION RECEIVED', 'CANDIDATURE REÇUE')}</p><h2>{t('Thank you for introducing yourself.', 'Merci pour votre candidature.')}</h2><p>{t('Your application has been saved for our recruitment team. Keep this private reference to follow its progress.', 'Votre candidature a été enregistrée pour notre équipe RH. Conservez cette référence personnelle pour suivre son traitement.')}</p><div className="mf-reference"><code>{code}</code><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(code); setCopied(true); } catch { setCopied(false); } }}>{copied ? t('Copied', 'Copié') : t('Copy', 'Copier')}</button></div><div className="mf-actions"><a href="/#/forms/candidate-rater/status" className="mf-button">{t('Track my application', 'Suivre ma candidature')} <ArrowRight size={17} /></a><a href="/careers/training" className="mf-text-link">{t('Training access', 'Accès à la formation')} <ArrowRight size={17} /></a></div><p className="mf-small">{t('This confirms receipt of your application, not a job offer.', 'Cette confirmation atteste de la réception de votre candidature, pas d’une offre de travail.')}</p></section>;
  return <section id="application" className="mf-application"><div className="mf-application-intro"><p className="mf-eyebrow">{t('MAKE YOUR INTRODUCTION', 'FAISONS CONNAISSANCE')}</p><h2>{t('Let’s get to know you.', 'Parlons de votre parcours.')}</h2><p>{t('Applying for', 'Candidature pour')} <strong>{job.title}</strong></p><p className="mf-small">{t('Fields marked * are required. A CV is optional.', 'Les champs marqués * sont obligatoires. Le CV est facultatif.')}</p></div>
    <form onSubmit={submit}><fieldset disabled={status === 'sending'}><div className="mf-form-grid">
      <label>{t('Full name', 'Nom complet')} *<input id="applicant-name" autoComplete="name" value={form.fullName} onChange={e => update('fullName', e.target.value)} required minLength={2} maxLength={120} /></label>
      <label>{t('Email address', 'Adresse email')} *<input type="email" autoComplete="email" value={form.email} onChange={e => update('email', e.target.value)} required maxLength={254} /></label>
      {(job.questions ?? DEFAULT_CAREER_QUESTIONS).map(q => {
        const label = t(q.label, q.labelFr || q.label);
        const placeholder = t(q.placeholder || '', q.placeholderFr || q.placeholder || '');
        const value = q.id.startsWith('q_') ? form.answers?.[q.id] || '' : String(form[q.id as keyof CareerApplication] || '');
        const change = (value: string) => q.id.startsWith('q_') ? setForm(prev => ({ ...prev, answers: { ...prev.answers, [q.id]: value } })) : update(q.id as keyof CareerApplication, value);
        const props = { value, required: q.required, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => change(e.target.value) };
        return <label key={q.id} className={['country', 'phone'].includes(q.id) ? undefined : 'mf-form-wide'}>{label}{q.required ? ' *' : ''}
          {q.type === 'select' ? <select {...props}><option value="">{t('Select an answer', 'Choisissez une réponse')}</option>{q.options?.map(o => <option key={o} value={o}>{o}</option>)}</select> : q.type === 'textarea' ? <textarea {...props} placeholder={placeholder} minLength={questionMinimum(q.id)} maxLength={questionLimit(q.id)} rows={5} /> : <input {...props} type={q.id === 'phone' ? 'tel' : 'text'} autoComplete={q.id === 'phone' ? 'tel' : q.id === 'country' ? 'country-name' : 'off'} placeholder={placeholder} minLength={questionMinimum(q.id)} maxLength={questionLimit(q.id)} />}
        </label>;
      })}
      <label className="mf-form-wide mf-file-field"><span><FileText size={18} />{t('Attach your CV (optional)', 'Joindre votre CV (facultatif)')}</span><input type="file" accept=".pdf,application/pdf" onChange={e => void readResume(e.target.files?.[0])} /><span className="mf-small">PDF · 2 MB max</span>{fileError && <span className="mf-error" role="alert">{fileError}</span>}</label>
      <label className="mf-honeypot" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e => update('website', e.target.value)} /></label>
    </div><label className="mf-consent"><input type="checkbox" checked={form.consent} onChange={e => update('consent', e.target.checked)} required /><span>{t('I have read the ', 'J’ai lu la ')}<a href="/careers/privacy" target="_blank" rel="noreferrer">{t('applicant privacy notice', 'notice de confidentialité des candidatures')}</a>{t(' and agree that Marketflow may use my details to assess this application and contact me about recruitment.', ' et j’accepte que Marketflow utilise mes informations pour examiner cette candidature et me contacter au sujet du recrutement.')}</span></label>
      {error && <p className="mf-error" role="alert">{error}</p>}<button className="mf-button" type="submit" disabled={reading || !!fileError || status === 'sending'}>{status === 'sending' ? t('Submitting…', 'Envoi en cours…') : t('Submit application', 'Envoyer ma candidature')} <ArrowUpRight size={18} /></button>
    </fieldset></form>
  </section>;
}

export function ApplicantPrivacyPage() {
  const t = useCopy();
  usePageTitle(t('Applicant privacy', 'Confidentialité des candidatures'), '/careers/privacy');
  return <PublicSite><section className="mf-section mf-privacy"><a href="/careers" className="mf-back"><ChevronLeft size={16} />{t('Careers', 'Carrières')}</a><p className="mf-eyebrow">MARKETFLOW · RECRUITMENT</p><h1>{t('Your application. Your information.', 'Votre candidature. Vos informations.')}</h1><p className="mf-lead">{t('When you apply, Marketflow uses the information you provide to assess your suitability for the selected role and to contact you about the recruitment process.', 'Lorsque vous postulez, Marketflow utilise vos informations pour examiner votre profil pour le poste choisi et vous contacter au sujet du recrutement.')}</p>
    <h2>{t('What you share', 'Les informations transmises')}</h2><p>{t('Your name, email and answers to the questions shown on the application form, plus a phone number and PDF CV if you choose to provide them. Your acceptance of this notice and the time of application are also recorded.', 'Votre nom, votre email et vos réponses aux questions affichées dans le formulaire, ainsi qu’un téléphone et un CV PDF si vous choisissez de les fournir. Votre acceptation de cette notice et la date de candidature sont également enregistrées.')}</p>
    <h2>{t('How it is handled', 'Le traitement de votre candidature')}</h2><p>{t('Applications are stored in Marketflow and made available to authorised administrators. A notification containing application details is sent to hr@marketflowing.com through our email delivery provider, Resend; the receiving mailbox is hosted by Zoho Mail. CVs are available through authenticated administration access. You may also receive a receipt by email.', 'Les candidatures sont enregistrées dans Marketflow et accessibles aux administrateurs autorisés. Une notification contenant les informations de candidature est envoyée à hr@marketflowing.com via notre prestataire d’envoi Resend ; la boîte de réception est hébergée par Zoho Mail. Les CV sont accessibles dans l’administration authentifiée. Un accusé de réception peut également vous être envoyé par email.')}</p>
    <h2>{t('Questions and requests', 'Questions et demandes')}</h2><p>{t('For questions about access, corrections, deletion, retention or how your application is used, contact our recruitment team. Keep your application reference private and include it when contacting us. Avoid including identity documents, banking details or other unnecessary sensitive information in your CV.', 'Pour toute question concernant l’accès, la rectification, la suppression, la conservation ou l’utilisation de votre candidature, contactez notre équipe RH. Gardez votre référence confidentielle et indiquez-la lors de vos échanges. Évitez d’inclure des pièces d’identité, des coordonnées bancaires ou d’autres informations sensibles inutiles dans votre CV.')}</p><a className="mf-text-link" href="mailto:hr@marketflowing.com"><Mail size={18} />hr@marketflowing.com</a>
  </section></PublicSite>;
}
