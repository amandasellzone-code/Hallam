import { useEffect, useState } from 'react';
import { ArrowUpRight, Eye, Save, Upload } from 'lucide-react';
import { defaultSiteContent, siteContentApi, siteFields, SiteContentProvider, type SiteContent, type SiteContentState } from './site-content';
import { EditorialHero, HomeEditorial, CareerIntro, RecruitmentEditorial } from './SiteEditorial';
import './careers.css';
import './premium.css';

const merge = (content: SiteContent): SiteContent => ({ en: { ...defaultSiteContent.en, ...content.en }, fr: { ...defaultSiteContent.fr, ...content.fr } });
const control = 'mt-2 w-full rounded-lg border border-white/15 bg-[#1c181b] px-3 py-2 text-sm text-white focus:border-[#9130ff]/60';

export function AdminSiteContent() {
  const [state, setState] = useState<SiteContentState | null>(null);
  const [draft, setDraft] = useState<SiteContent>(defaultSiteContent);
  const [language, setLanguage] = useState<'fr' | 'en'>('fr');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState(false);
  const [page, setPage] = useState<'home' | 'careers'>('home');
  const load = async () => {
    setError(''); setBusy(true);
    try { const value = await siteContentApi.admin(); setState(value); setDraft(merge(value.draft)); setDirty(false); }
    catch (e) { setError(e instanceof Error ? e.message : 'Chargement impossible. Réessayez.'); }
    finally { setBusy(false); }
  };
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const save = async (publish: boolean) => {
    if (!state || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await siteContentApi.save(state.revision, draft, publish);
      setState(result); setDraft(merge(result.draft)); setDirty(false);
      setNotice(publish ? 'Contenus publiés. Ils seront visibles au prochain chargement du site.' : 'Brouillon enregistré. Le site public reste sur sa version publiée.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Enregistrement impossible. Vos modifications sont conservées.'); }
    finally { setBusy(false); }
  };
  return <section className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-bold">Site public · Contenus</h2><p className="mt-2 max-w-2xl text-sm text-white/60">Personnalisez l’accueil, les Carrières et la FAQ en français et en anglais. Les offres et leurs conditions restent dans « Careers & offers ».</p></div><a className="admin-btn bg-white/10" href="/" target="_blank" rel="noreferrer">Voir le site <ArrowUpRight size={14} /></a></header>
    {error && <p role="alert" className="rounded-xl bg-[#ff4c56]/10 p-4 text-sm text-[#ff4c56]/90">{error}</p>}
    {notice && <p role="status" className="rounded-xl bg-[#00f5be]/10 p-4 text-sm text-[#00f5be]/90">{notice}</p>}
    {!state ? <div><p>{busy ? 'Chargement des contenus…' : 'Les contenus n’ont pas pu être chargés.'}</p><button className="admin-btn bg-white/10 mt-3" disabled={busy} onClick={() => void load()}>Réessayer</button></div> : <>
      <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm"><p>{dirty ? 'Modifications non enregistrées' : `Brouillon enregistré · version ${state.revision}`} · {state.publishedAt ? `Dernière publication : ${new Date(state.publishedAt).toLocaleString('fr-FR')}` : 'Le site affiche les contenus initiaux.'}</p><p className="mt-2 text-xs text-white/55">Enregistrer garde vos changements en brouillon. Publier met les deux langues en ligne. Les champs laissés vides reprennent le texte initial. Enregistrez avant de quitter cet onglet.</p></div>
      <fieldset disabled={busy} className="space-y-5">
        <div className="flex flex-wrap items-center gap-3"><label className="text-sm">Langue du contenu<select className={control} value={language} onChange={e => setLanguage(e.target.value as 'fr' | 'en')}><option value="fr">Français</option><option value="en">English</option></select></label><button type="button" className="admin-btn bg-white/10" onClick={() => setPreview(!preview)}><Eye size={14} />{preview ? 'Masquer l’aperçu' : 'Aperçu du brouillon'}</button><button type="button" className="admin-btn bg-white/10" onClick={() => { setDraft(merge(state.published)); setDirty(true); setNotice('Version publiée reprise dans l’éditeur. Enregistrez pour remplacer le brouillon.'); }}>Reprendre la version publiée</button></div>
        {preview && <div><label className="text-sm">Page de l’aperçu<select className={control} value={page} onChange={e => setPage(e.target.value as 'home' | 'careers')}><option value="home">Accueil</option><option value="careers">Carrières</option></select></label><p className="my-3 text-xs text-white/60">Aperçu du contenu éditorial, liens désactivés. Les offres et les formulaires utilisent leurs données habituelles sur le site.</p><div className="mf-editor-preview" onClick={event => { if ((event.target as Element).closest('a')) event.preventDefault(); }}><SiteContentProvider value={draft} language={language}><div className="mf-site mf-premium"><EditorialHero home={page === 'home'} />{page === 'home' ? <HomeEditorial preview /> : <><CareerIntro /><RecruitmentEditorial /></>}</div></SiteContentProvider></div></div>}
        {Array.from(new Set(siteFields.map(([group]) => group))).map(group => <details key={group} className="rounded-xl border border-white/10 bg-[#221d21] p-5" open={group === 'Accueil'}><summary className="cursor-pointer font-semibold">{group}</summary><div className="mt-5 grid gap-5 md:grid-cols-2">{siteFields.filter(([section]) => section === group).map(([, key, label]) => <label className="text-xs text-white/70" key={key}>{label}<textarea className={control} rows={/Body|Detail|Answer/.test(key) ? 5 : 2} maxLength={4000} value={draft[language][key] || ''} placeholder={defaultSiteContent[language][key]} onChange={e => { setDraft({ ...draft, [language]: { ...draft[language], [key]: e.target.value } }); setDirty(true); setNotice(''); }} />{key === 'contactAddress' && <span className="mt-2 block text-white/45">Première ligne : adresse complète avec ville et pays (utilisée pour la carte). Lignes suivantes : étage et bureau.</span>}{key.endsWith('Image') && <span className="mt-2 block text-white/45">Utilisez une image que vous avez le droit de publier. Collez son adresse HTTPS ; l’envoi de fichier n’est pas proposé ici.</span>}</label>)}</div></details>)}
        <div className="flex flex-wrap gap-3 rounded-xl border border-white/10 bg-[#221d21] p-4"><button type="button" className="admin-btn bg-white/10" onClick={() => void save(false)}><Save size={14} />Enregistrer le brouillon</button><button type="button" className="admin-btn bg-[#9130ff]/25 text-[#9130ff]/80" onClick={() => void save(true)}><Upload size={14} />Publier les contenus</button>{busy && <span role="status">Enregistrement…</span>}</div>
      </fieldset>
    </>}
  </section>;
}
