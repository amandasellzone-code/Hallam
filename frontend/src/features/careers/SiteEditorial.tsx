import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Mail, MapPin } from 'lucide-react';
import { useSiteText } from './site-content';
import { careersApi, type CareerJob } from './careers-api';
import { useTranslation } from '@/hooks/useTranslation';
import './editorial.css';

export function EditorialHero({ home = false }: { home?: boolean }) {
  const text = useSiteText();
  const prefix = home ? 'home' : 'careers';
  return <section className="mf-brand-hero mf-editorial-hero">
    <div className="mf-hero-photo" aria-hidden="true"><img src={text(`${prefix}Image`)} alt="" fetchPriority="high" onError={event => { if (!event.currentTarget.src.endsWith('/images/hallam-brand-card.jpg')) event.currentTarget.src = '/images/hallam-brand-card.jpg'; }} /></div>
    <div className="mf-hero-grid" aria-hidden="true" />
    <div className="mf-hero-content"><p className="mf-eyebrow"><span />{text(`${prefix}Eyebrow`)}</p><h1>{text(`${prefix}Title`)}<em>{text(`${prefix}Accent`)}</em></h1><p className="mf-lead">{text(`${prefix}Body`)}</p>
      <div className="mf-actions"><a className="mf-button" href={home ? '/careers' : '#opportunities'} onClick={home ? undefined : event => { event.preventDefault(); document.getElementById('opportunities')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }}>{text(`${prefix}Button`)}<ArrowUpRight size={19} /></a><a className="mf-hero-secondary" href={home ? '/app.html#/login' : 'mailto:hr@hallam.services'}>{text(`${prefix}Secondary`)}<ArrowRight size={17} /></a></div>
    </div><div className="mf-hero-bottom"><span>HALLAM / {home ? 'OVERVIEW' : 'CAREERS'}</span><ArrowDown size={16} aria-hidden="true" /></div>
  </section>;
}

export function CompanyContact() {
  const text = useSiteText();
  return <section className="mf-section mf-company" id="contact" tabIndex={-1}><div><p className="mf-eyebrow">{text('companyEyebrow')}</p><h2>{text('companyTitle')}</h2><p className="mf-lead">{text('companyBody')}</p></div><aside><Mail size={28} strokeWidth={1} /><p>HALLAM · CONTACT</p><ContactDetails /><p>{text('companySignature')}</p></aside><ContactMap /></section>;
}

// The first address line identifies the building; subsequent lines contain office details.
function mapQuery(address: string) {
  return encodeURIComponent(address.split('\n')[0].trim());
}

export function ContactDetails() {
  const text = useSiteText();
  const address = text('contactAddress');
  const { lang } = useTranslation();
  return <div className="mf-contact-details">
    <a href={`mailto:${encodeURIComponent(text('contactEmail'))}`}>{text('contactEmail')}</a>
    {text('contactPhone') && <p>{text('contactPhone')}</p>}
    {address && <><address>{address}</address><a className="mf-map-link" href={`https://www.google.com/maps/search/?api=1&query=${mapQuery(address)}`} target="_blank" rel="noopener noreferrer"><MapPin size={16} aria-hidden="true" />{lang === 'fr' ? 'Voir sur Google Maps' : 'View on Google Maps'}<ArrowUpRight size={15} aria-hidden="true" /></a></>}
  </div>;
}

function ContactMap() {
  const text = useSiteText();
  const address = text('contactAddress');
  const { lang } = useTranslation();
  if (!address) return null;
  return <div className="mf-contact-map"><iframe
    title={lang === 'fr' ? `Carte : ${address}` : `Map: ${address}`}
    src={`https://www.google.com/maps?q=${mapQuery(address)}&output=embed`}
    loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen
  /></div>;
}

export function AboutCompany() {
  const text = useSiteText();
  return <section className="mf-section mf-about" id="about-us" tabIndex={-1}><div><p className="mf-eyebrow">HALLAM</p><h2>{text('aboutCompanyTitle')}</h2></div><p className="mf-lead mf-company-story">{text('aboutCompanyBody')}</p></section>;
}

export function HomeEditorial({ preview = false }: { preview?: boolean }) {
  const text = useSiteText();
  const { lang } = useTranslation();
  const [jobs, setJobs] = useState<CareerJob[]>([]);
  useEffect(() => {
    if (preview) return;
    let active = true;
    careersApi.jobs().then(value => { if (active) setJobs(value.slice(0, 2)); }).catch(() => {});
    return () => { active = false; };
  }, [preview]);
  return <>
    <section className="mf-section mf-about"><div><p className="mf-eyebrow">{text('aboutEyebrow')}</p><h2>{text('aboutTitle')}</h2></div><div><p className="mf-lead">{text('aboutBody')}</p><p>{text('aboutDetail')}</p></div></section>
    <section className="mf-section mf-values">{(['One', 'Two', 'Three'] as const).map((n, index) => <article key={n}><span className="mf-step-number">0{index + 1}</span><h3>{text(`value${n}Title`)}</h3><p>{text(`value${n}Body`)}</p></article>)}</section>
    <section className="mf-section mf-home-opportunities"><div className="mf-section-heading"><div><p className="mf-eyebrow">{text('jobsEyebrow')}</p><h2>{text('jobsTitle')}</h2><p>{text('jobsBody')}</p></div><a className="mf-button" href="/careers">{text('jobsButton')}<ArrowUpRight size={18} /></a></div>{jobs.length > 0 && <div className="mf-jobs">{jobs.map(job => <a className="mf-job-card" key={job.id} href={`/careers/${job.slug}`}><div><span className="mf-tag">{job.department}</span><h3>{job.title}</h3><p>{job.summary}</p><div className="mf-job-meta"><span><MapPin size={15} />{job.location}</span><span>{job.contract}</span></div></div><span className="mf-job-arrow" aria-label={lang === 'fr' ? 'Voir le poste' : 'View role'}><ArrowUpRight size={24} /></span></a>)}</div>}</section>
    <AboutCompany />
    <CompanyContact />
  </>;
}

export function CareerIntro() {
  const text = useSiteText();
  return <section className="mf-section mf-about"><div><p className="mf-eyebrow">{text('introEyebrow')}</p><h2>{text('introTitle')}</h2></div><p className="mf-lead">{text('introBody')}</p></section>;
}

export function RecruitmentEditorial() {
  const text = useSiteText();
  return <>
    <section className="mf-section mf-process"><div><p className="mf-eyebrow">{text('processEyebrow')}</p><h2>{text('processTitle')}</h2><p>{text('processBody')}</p></div><div className="mf-process-steps">{(['One', 'Two', 'Three'] as const).map((n, index) => <article key={n}><span>0{index + 1}</span><div><h3>{text(`step${n}Title`)}</h3><p>{text(`step${n}Body`)}</p></div></article>)}</div></section>
    <section className="mf-section mf-faq"><div><p className="mf-eyebrow">{text('faqEyebrow')}</p><h2>{text('faqTitle')}</h2></div><div>{(['One', 'Two', 'Three', 'Four'] as const).map(n => <details key={n}><summary>{text(`faq${n}Question`)}</summary><p>{text(`faq${n}Answer`)}</p></details>)}</div></section>
    <CompanyContact />
  </>;
}
