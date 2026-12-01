import { usePendingCount } from '../admin/usePendingCount';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '@/services/http';
import { trainingApi, type Mentor, type TrainingSession } from './training-api';
import { useTrainingCopy } from './training-copy';

const empty = { name: '', experience: '', category: '', rating: 0, experienceYears: 0, country: '', accountLabel: 'formation', active: true };
const emptyPayout = { label: '', coin: 'USDT', network: '', address: '' };
export default function AdminTrainingPage() {
  const copy = useTrainingCopy();
  const pendingCount = usePendingCount('training');
  const [requestTab, setRequestTab] = useState<'pending' | 'ongoing' | 'history'>('pending');
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const visibleSessions = sessions.filter(session => requestTab === 'pending' ? session.status === 'pending' : requestTab === 'ongoing' ? ['approved', 'active', 'closing'].includes(session.status) : ['completed', 'rejected'].includes(session.status));
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string>();
  const [payoutMentor, setPayoutMentor] = useState('');
  const [payout, setPayout] = useState(emptyPayout);
  const [globalPayout, setGlobalPayout] = useState(emptyPayout);
  const [showEditor, setShowEditor] = useState(false);
  const actionLock = useRef(false);
  const loadVersion = useRef(0);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [globalPayouts, setGlobalPayouts] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState<{ id: string; pending: boolean; error?: string; message?: string }>();
  const [enabled, setEnabled] = useState(true);
  const load = async () => {
    const version = ++loadVersion.current;
    const [settings, saved, m, s] = await Promise.all([
      apiFetch<any>('/admin/platform-settings', { admin: true }),
      trainingApi.globalPayouts(), trainingApi.mentors(true), trainingApi.sessions(),
    ]);
    if (version !== loadVersion.current) return;
    setEnabled(settings?.mentorTrainingEnabled !== false);
    setGlobalPayouts(saved.methods || []);
    setMentors(m); setSessions(s); setError('');
  };
  useEffect(() => {
    const refresh = () => { if (!actionLock.current) void load().catch(e => setError(e.message)); };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await work(); await load(); } catch (e) { setError(e instanceof Error ? e.message : copy("Action impossible")); } finally { setBusy(false); }
  };
  const reviewRequest = async (session: TrainingSession, action: 'approve' | 'reject') => {
    if (busy || actionLock.current) return;
    actionLock.current = true;
    ++loadVersion.current;
    setBusy(true);
    setRequestFeedback({ id: session.id, pending: true });
    try {
      const updated = await trainingApi.action(session.id, action, true);
      if (updated?.id !== session.id || updated.status !== (action === 'approve' ? 'approved' : 'rejected')) {
        throw new Error('The request could not be confirmed. Refresh its status before trying again.');
      }
      setRequestTab(action === 'approve' ? 'ongoing' : 'history');
      setSessions(items => items.map(item => item.id === session.id ? { ...item, ...updated } : item));
      setRequestFeedback({ id: session.id, pending: false, message: action === 'approve' ? 'Access approved.' : 'Request declined.' });
      window.dispatchEvent(new Event('marketflow:admin-transactions-refresh'));
      // A failed refresh must not make a successful approval look unsuccessful.
      void load().catch(e => setError(e.message));
    } catch (e) {
      setRequestFeedback({ id: session.id, pending: false, error: e instanceof Error ? e.message : 'The request could not be processed. Please try again.' });
    } finally { actionLock.current = false; setBusy(false); }
  };
  return <section className="space-y-5 p-4">
    <h1 className="text-xl font-bold">{copy("Mentors et formations")}</h1>
    <button className={`rounded-xl px-4 py-2 font-bold ${enabled ? 'bg-[#00f5be] text-black' : 'bg-[#ff4c56] text-white'}`} disabled={busy} onClick={() => run(async () => { const next = !enabled; await apiFetch('/admin/platform-settings', { admin: true, method: 'PUT', body: JSON.stringify({ mentorTrainingEnabled: next }) }); setEnabled(next); })}>{enabled ? copy("Mentor training activé") : copy("Mentor training désactivé")}{copy(" — cliquer pour changer")}</button>
    <div className="glass-card p-4 space-y-4"><div className="flex justify-between"><h2 className="font-bold">{copy("Demandes et formations")} <span className="ml-2 rounded-full bg-[#ffd700]/20 px-3 py-1 text-[#ffd700]/90">{pendingCount ?? "—"} {copy("En attente")}</span></h2><button disabled={busy} onClick={() => run(load)}>{copy("Actualiser")}</button></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Request status">
        {(['pending', 'ongoing', 'history'] as const).map(tab => <button key={tab} aria-pressed={requestTab === tab} className={`rounded-lg px-4 py-2 text-sm ${requestTab === tab ? 'bg-[#ffd700]/20 text-[#ffd700]/90' : 'bg-white/5 text-white/60'}`} onClick={() => setRequestTab(tab)}>{tab === 'pending' ? copy("En attente") : tab === 'ongoing' ? copy("En formation") : 'History'}</button>)}
      </div>
      {visibleSessions.length === 0 && <p>{copy("Aucune demande.")}</p>}
      {visibleSessions.map(session => <article key={session.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
        {requestFeedback?.id === session.id && <p role={requestFeedback.error ? 'alert' : 'status'} className={`rounded-xl border p-3 text-sm ${requestFeedback.error ? 'border-[#ff4c56]/30 bg-[#ff4c56]/10 text-[#ff4c56]/90' : 'border-[#00f5be]/30 bg-[#00f5be]/10 text-[#00f5be]/90'}`}>{requestFeedback.pending ? 'Processing request…' : requestFeedback.error || requestFeedback.message}</p>}
        <p>{session.student?.username || session.student?.name || session.studentId} · {session.student?.email}</p>
        {session.accessCode && <p className="break-all font-mono select-all">{copy('Training access code')}: {session.accessCode}</p>}
        <p>{mentors.find(m => m.id === session.mentorId)?.name} · {({ pending: copy("En attente"), approved: copy("Autorisé"), active: copy("En formation"), rejected: copy("Refusé"), closing: copy("Clôturé — opérations à résoudre"), completed: copy("Terminé — compte réinitialisé") })[session.status]}</p>
        <div className="flex flex-wrap gap-3 text-sm text-[var(--accent-primary)]">
          {session.status === 'pending' && <><button className="rounded-lg border border-current px-4 py-2 font-semibold disabled:opacity-50" type="button" disabled={busy} onClick={() => void reviewRequest(session, 'approve')}>{copy("Approuver")}</button><button className="rounded-lg border border-current px-4 py-2 font-semibold disabled:opacity-50" type="button" disabled={busy} onClick={() => void reviewRequest(session, 'reject')}>{copy("Refuser")}</button></>}
          {['approved', 'active'].includes(session.status) && <button disabled={busy} onClick={() => { if (confirm(copy("Clôturer définitivement cette formation et retirer immédiatement l’accès de l’élève ?"))) void run(() => trainingApi.action(session.id, 'close', true)); }}>{copy("Clôturer la formation")}</button>}
          {session.status === 'closing' && <><Link to={`/admin/users?userId=${session.accountId}`}>{copy("Traiter les opérations restantes")}</Link><button disabled={busy} onClick={() => run(() => trainingApi.action(session.id, 'reset', true))}>{copy("Réinitialiser après résolution")}</button></>}
        </div>
      </article>)}
    </div>
    {error && <p role="alert" className="text-[#ff4c56]">{error}</p>}
    <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Mentors ({mentors.length})</h2><button className="btn-primary" onClick={() => { setEditing(undefined); setForm(empty); setShowEditor(true); }}>{copy("Ajouter un compte mentor")}</button></div>
    {showEditor && <div id="mentor-editor"><form className="glass-card p-4 space-y-3" onSubmit={e => { e.preventDefault(); void run(async () => { await trainingApi.save(form, editing); setForm(empty); setEditing(undefined); setShowEditor(false); }); }}>
      <h2 className="font-semibold">{editing ? copy("Modifier le mentor") : copy("Ajouter un compte mentor")}</h2>
      {(['name', 'experienceYears', 'rating', 'country'] as const).map((key, index) => <label key={key} className="block text-sm">{[copy("Nom"), copy("Expérience (années)"), copy("Note (étoiles sur 5)"), copy("Pays")][index]}<input className="block w-full" type={key === 'name' || key === 'country' ? 'text' : 'number'} required={key === 'name'} min={key === 'rating' ? 0 : key === 'experienceYears' ? 0 : undefined} max={key === 'rating' ? 5 : key === 'experienceYears' ? 100 : undefined} step={key === 'rating' || key === 'experienceYears' ? 0.5 : undefined} value={form[key]} onChange={e => setForm({ ...form, [key]: key === 'name' || key === 'country' ? e.target.value : Number(e.target.value) })} /></label>)}
      <label className="block">{copy("Type de compte ")}<select value={form.accountLabel} onChange={e => setForm({ ...form, accountLabel: e.target.value })}><option value="formation">{copy("Formation")}</option><option value="principal">{copy("Principal")}</option></select></label>
      <label className="flex gap-2"><input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />{copy("Visible dans le catalogue")}</label>
      <button disabled={busy} className="btn-primary">{copy("Enregistrer")}</button>
      {<button type="button" className="ml-3" onClick={() => { setForm(empty); setEditing(undefined); setShowEditor(false); }}>{copy("Annuler")}</button>}
    </form></div>}
    <div className="grid gap-3 md:grid-cols-2">{mentors.map(mentor => <details key={mentor.id} className="glass-card p-4"><summary className="cursor-pointer font-bold">{mentor.name} <span className="ml-2 text-xs font-normal text-white/60">{mentor.occupied ? copy("Occupé") : copy("Disponible")}</span></summary><div className="mt-4 space-y-3 border-t border-white/10 pt-4">
      <h2 className="font-bold">{mentor.name} — {copy(mentor.accountLabel)}</h2><p className="text-[#ffd700]">{'★'.repeat(Math.floor(mentor.rating))}{mentor.rating % 1 ? '½' : ''} <span className="text-white/60">{mentor.rating}/5</span></p><p>{mentor.experienceYears} {copy("an(s) d’expérience")} · {mentor.occupied ? copy("Occupé") : copy("Disponible")} · {mentor.trainees} {copy("filleul(s)")} · {mentor.active ? copy("Visible") : copy("Masqué")}</p>
      <div className="flex flex-wrap gap-3 text-sm text-[var(--accent-primary)]"><button onClick={() => { setShowEditor(true); setTimeout(() => document.getElementById("mentor-editor")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0); setEditing(mentor.id); setForm({ name: mentor.name, experience: mentor.experience, rating: mentor.rating, experienceYears: mentor.experienceYears, country: mentor.country, category: mentor.category || '', accountLabel: mentor.accountLabel, active: mentor.active }); }}>{copy("Modifier")}</button>
        <button onClick={() => run(async () => { const items = await trainingApi.payouts(mentor.id); setPayoutMentor(mentor.id); setPayouts(items); setPayout(emptyPayout); })}>{copy("Destinations de retrait")}</button>
        <Link to={`/admin/users?userId=${mentor.accountId}`}>{copy("Finances et campagnes")}</Link></div>
    </div></details>)}</div>
    {payoutMentor && <form className="glass-card p-4 space-y-3" onSubmit={e => { e.preventDefault(); void run(async () => { await trainingApi.addPayout(payoutMentor, payout); setPayouts(await trainingApi.payouts(payoutMentor)); setPayout(emptyPayout); }); }}>
      <h2 className="font-bold">{copy("Destinations — ")}{mentors.find(m => m.id === payoutMentor)?.name}</h2>
      {payouts.map(item => <div key={item.id} className="break-all text-sm">{item.label} · {item.details?.coin} · {item.details?.network} · {item.details?.address || item.details?.walletAddress}<button type="button" className="ml-3 text-[#ff4c56]" disabled={busy} onClick={() => { if (confirm(copy("Supprimer cette destination ?"))) void run(async () => { const mentor = mentors.find(m => m.id === payoutMentor)!; await apiFetch(`/admin/users/${mentor.accountId}/payment-methods/${item.id}`, { method: 'DELETE', admin: true }); setPayouts(await trainingApi.payouts(payoutMentor)); }); }}>{copy("Supprimer")}</button></div>)}
      {(['label', 'coin', 'network', 'address'] as const).map((key, index) => <label key={key} className="block text-sm">{[copy("Libellé"), copy("Devise"), copy("Réseau"), copy("Adresse wallet")][index]}<input className="block w-full" required value={payout[key]} onChange={e => setPayout({ ...payout, [key]: e.target.value })} /></label>)}
      <button disabled={busy} className="btn-primary">{copy("Ajouter la destination")}</button><button type="button" className="ml-3" onClick={() => setPayoutMentor('')}>{copy("Fermer")}</button>
    </form>}

    <details className="glass-card p-4"><summary className="cursor-pointer font-semibold">{copy("Global mentor payout destinations")} ({globalPayouts.length})</summary><div className="mt-4"><form className="glass-card border border-[#ffd700]/20 p-4 space-y-3" onSubmit={e => { e.preventDefault(); void run(async () => { await trainingApi.addGlobalPayout(globalPayout); setGlobalPayout(emptyPayout); }); }}>
      <h2 className="font-semibold">{copy('Global mentor payout destinations')}</h2><p className="text-xs text-white/60">{copy('These destinations are copied to every mentor training account and cannot be edited by users.')}</p>
      {globalPayouts.map((item, index) => <p key={`${item.address}-${index}`} className="break-all text-sm">{item.label} · {item.coin} · {item.network} · {item.address}</p>)}
      {(['label', 'coin', 'network', 'address'] as const).map((key, index) => <label key={key} className="block text-sm">{[copy("Libellé"), copy("Devise"), copy("Réseau"), copy("Adresse wallet")][index]}<input className="block w-full" required value={globalPayout[key]} onChange={e => setGlobalPayout({ ...globalPayout, [key]: e.target.value })} /></label>)}
      <button disabled={busy} className="btn-primary">{copy('Save global destination')}</button>
    </form></div></details>
  </section>;
}
