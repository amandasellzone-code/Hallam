import { useTrainingCopy } from './training-copy';
import { useEffect, useState } from 'react';
import { Clock3, GraduationCap, RefreshCw } from 'lucide-react';
import { useApp } from '@/hooks/useApp';
import { reloadAccount } from '@/services/account-context';
import { trainingApi, type Mentor, type TrainingStatus } from './training-api';
import { apiFetch } from '@/services/http';
import { ACCESS_TOKEN_KEY, PERSONAL_ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, TRAINING_ACCESS_TOKEN_KEY, tokenStorage } from '@/services/token-storage.service';

export default function TrainingPage() {
  const copy = useTrainingCopy();
  const { user } = useApp();
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [status, setStatus] = useState<TrainingStatus | null>(null);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const current = await trainingApi.status(); setStatus(current);
    if (current.enabled) setMentors(await trainingApi.mentors());
  };
  useEffect(() => { void load().catch(e => setError(e.message)); }, []);
  const run = async (action: () => Promise<unknown>, switchAccount = false) => {
    setBusy(true); setError('');
    try {
      const result: any = await action();
      if (result?.mode === 'mentor') {
        const personal = await tokenStorage.get(ACCESS_TOKEN_KEY);
        if (personal) await tokenStorage.set(PERSONAL_ACCESS_TOKEN_KEY, personal);
        await tokenStorage.set(TRAINING_ACCESS_TOKEN_KEY, result.accessToken);
        await tokenStorage.remove(ACCESS_TOKEN_KEY);
        reloadAccount();
      } else if (result?.mode === 'personal-return') {
        if (result.accessToken) await tokenStorage.set(ACCESS_TOKEN_KEY, result.accessToken);
        await tokenStorage.remove(TRAINING_ACCESS_TOKEN_KEY);
        reloadAccount();
      } else if (result?.mode === 'personal') {
        await tokenStorage.remove(ACCESS_TOKEN_KEY);
        await tokenStorage.remove(REFRESH_TOKEN_KEY);
        await tokenStorage.remove('mf_cached_user');
        await tokenStorage.remove(PERSONAL_ACCESS_TOKEN_KEY);
        await tokenStorage.remove(TRAINING_ACCESS_TOKEN_KEY);
        window.location.replace(`${window.location.pathname}#/login`);
        window.location.reload();
      } else if (switchAccount) reloadAccount(); else await load();
    }
    catch (e) { setError(e instanceof Error ? e.message : copy("Impossible de traiter la demande")); }
    finally { setBusy(false); }
  };
  const session = status?.session;
  const selectedMentor = mentors.find(mentor => mentor.id === session?.mentorId);
  const cancelRequest = async () => {
    if (!session) return;
    setBusy(true); setError('');
    try {
      await trainingApi.cancel(session.id);
      setSelected('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : copy("Impossible d’annuler la demande."));
      // Approval may have won the race with cancellation: refresh the actual state.
      await load().catch(() => {});
    } finally { setBusy(false); }
  };
  const startCodeLogin = async () => {
    if (!session || !status?.accessCode) return;
    setBusy(true); setError('');
    try {
    await apiFetch('/auth/logout', { method: 'POST', skipAuth: true });
    await tokenStorage.remove(PERSONAL_ACCESS_TOKEN_KEY);
    await tokenStorage.remove(ACCESS_TOKEN_KEY);
    await tokenStorage.remove(TRAINING_ACCESS_TOKEN_KEY);
    await tokenStorage.remove(REFRESH_TOKEN_KEY);
    await tokenStorage.remove('mf_cached_user');
    window.location.replace(`${window.location.pathname}${window.location.search}#/training-login`);
    window.location.reload();
    } catch {
      setError(copy('Unable to process the request'));
      setBusy(false);
    }
  };
  return <section className="mx-auto max-w-3xl p-4 space-y-4">
    <h1 className="text-2xl font-bold">{user?.trainingSessionId ? copy("Ma formation") : copy("Start my training")}</h1>
    {error && <p role="alert" className="rounded-xl bg-[#ff4c56]/10 p-3 text-[#ff4c56]">{error}</p>}
    {!status && !error && <p>{copy("Chargement…")}</p>}
    {status && !status.enabled && <p>{copy("Les formations ne sont pas encore disponibles.")}</p>}
    {status?.completed && <p>{copy("Votre formation est clôturée. Vous avez retrouvé votre compte personnel.")}</p>}
    {session?.status === 'pending' && <section className="overflow-hidden rounded-2xl border border-[#9130ff]/20 bg-gradient-to-br from-[#9130ff]/10 via-[#2b2529] to-[#1c181b] shadow-lg">
      <div className="p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl border border-[#9130ff]/20 bg-[#9130ff]/10 p-3 text-[#9130ff]/90"><GraduationCap size={24} aria-hidden="true" /></div>
          <div><p className="text-xs text-[#9130ff]/70">{copy("Votre mentor")}</p><p className="font-semibold text-white">{selectedMentor?.name || copy("Mentor sélectionné")}</p></div>
          <span className="ml-auto flex items-center gap-1.5 rounded-full border border-[#ffd700]/20 bg-[#ffd700]/10 px-3 py-1 text-xs text-[#ffd700]/90"><Clock3 size={13} aria-hidden="true" />{copy("En attente")}</span>
        </div>
        <div role="status"><h2 className="text-lg font-semibold text-white">{copy("Awaiting mentor approval")}</h2>
          <p className="mt-2 text-sm leading-6 text-[#9130ff]/75">{copy("Votre demande a bien été transmise. Patientez pendant que votre mentor autorise l’accès à son compte. Vous pourrez commencer votre formation dès son accord.")}</p></div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button disabled={busy} onClick={() => run(async () => {})} className="flex items-center gap-2 rounded-xl border border-[#9130ff]/20 bg-white/5 px-4 py-2.5 text-sm text-[#9130ff]/80 hover:bg-white/10 disabled:opacity-50"><RefreshCw size={15} aria-hidden="true" />{copy("Actualiser le statut")}</button>
          <button disabled={busy} onClick={cancelRequest} className="rounded-xl px-4 py-2.5 text-sm text-[#9130ff]/80 underline-offset-4 hover:text-white hover:underline disabled:opacity-50">{busy ? copy("Veuillez patienter…") : copy("Annuler la demande")}</button>
        </div>
      </div>
      <p className="border-t border-white/5 bg-black/10 px-5 py-3 text-xs leading-5 text-[#9130ff]/60 sm:px-6">{copy("Vous avez choisi le mauvais mentor ? Annulez votre demande pour revenir à la liste et en sélectionner un autre.")}</p>
    </section>}
    {session?.status === 'approved' && <div className="glass-card p-4 space-y-3"><p>{copy("Access approved. Copy your training access code, then use it to open your mentor’s account.")}</p><div className="rounded-xl border border-[#9130ff]/20 bg-black/20 p-3 font-mono text-lg tracking-widest text-[#9130ff]/80">{status.accessCode || copy("Code unavailable")}</div><div className="flex flex-wrap gap-3"><button className="btn-secondary" disabled={!status.accessCode || busy} onClick={() => status.accessCode && navigator.clipboard?.writeText(status.accessCode)}>{copy("Copy access code")}</button><button className="btn-primary" disabled={!status.accessCode || busy} onClick={() => void startCodeLogin()}>{copy("Start my training")}</button></div></div>}
    {session?.status === 'active' && !user?.isMentorAccount && <div className="glass-card p-4 space-y-3">
      <p>{copy("Your mentor training is active. Your personal account remains available while the training is in progress.")}</p>
      <p className="break-all font-mono select-all">{status?.accessCode}</p>
      <button className="btn-primary" disabled={busy} onClick={() => void startCodeLogin()}>{copy("Continue my training")}</button>
    </div>}
    {session?.status === 'active' && user?.isMentorAccount && <div className="glass-card p-4 space-y-3">
      <p>{copy("Vous utilisez le compte de votre mentor. Les destinations de retrait sont configurées pour votre formation.")}</p>
      <p>{copy("Après le retrait de la totalité du solde et le traitement des opérations, vous pouvez clôturer votre formation. Cette action est définitive.")}</p>
      <a href="#/login" className="btn-secondary" onClick={async e => { e.preventDefault(); await tokenStorage.remove(TRAINING_ACCESS_TOKEN_KEY); await tokenStorage.remove('mf_cached_user'); window.location.replace(`${window.location.pathname}#/login`); window.location.reload(); }}>{copy("Return to my main account")}</a>
      <button className="btn-primary" disabled={busy} onClick={() => { if (window.confirm(copy("Clôturer définitivement la formation et revenir à votre compte personnel ?"))) void run(() => trainingApi.action(session.id, 'close'), true); }}>{copy("Clôturer ma formation")}</button>
    </div>}
    {status?.enabled && status.eligible !== false && !session && mentors.length === 0 && <p>{copy("Aucun mentor disponible pour le moment.")}</p>}
    {status?.enabled && status.eligible !== false && !session && mentors.map(mentor => <article key={mentor.id} className="glass-card p-4 space-y-3">
      <button className="text-lg font-bold text-[var(--accent-primary)]" onClick={() => setSelected(selected === mentor.id ? '' : mentor.id)}>{mentor.name}</button>
      <p>{mentor.country} · {mentor.experienceYears} {copy("an(s) d’expérience")}</p><p className="text-[#ffd700]" aria-label={`${mentor.rating} étoiles`}>{[0, 1, 2, 3, 4].map(i => <span key={i}>{i + 0.5 <= mentor.rating ? '★' : '☆'}</span>)} <span className="text-xs text-white/60">{mentor.rating}/5</span></p>
      <p className="text-sm text-[var(--text-secondary)]">{mentor.trainees} {copy("filleul(s)")} · {mentor.occupied ? copy("Compte actuellement occupé") : copy("Compte disponible")}</p>
      {selected === mentor.id && <div className="border-t border-white/10 pt-3 space-y-3"><p>{copy("Compte")} {copy(mentor.accountLabel)}</p><button disabled={busy} className="btn-primary" onClick={() => run(() => trainingApi.request(mentor.id))}>{copy("Demander l’accès")}</button></div>}
    </article>)}
  </section>;
}
