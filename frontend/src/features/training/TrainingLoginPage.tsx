import { useState, type FormEvent } from 'react';
import { GraduationCap, ShieldCheck } from 'lucide-react';
import { trainingApi } from './training-api';
import { tokenStorage, ACCESS_TOKEN_KEY, PERSONAL_ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, TRAINING_ACCESS_TOKEN_KEY } from '@/services/token-storage.service';
import { useTrainingCopy } from './training-copy';

export default function TrainingLoginPage() {
  const copy = useTrainingCopy();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const result = await trainingApi.loginWithCode(code);
      if (!result?.accessToken) throw new Error(copy('The training access code could not be accepted.'));
      await tokenStorage.set(TRAINING_ACCESS_TOKEN_KEY, result.accessToken);
      await tokenStorage.remove(ACCESS_TOKEN_KEY);
      await tokenStorage.remove(REFRESH_TOKEN_KEY);
      await tokenStorage.remove(PERSONAL_ACCESS_TOKEN_KEY);
      window.location.replace(`${window.location.pathname}${window.location.search}#/dashboard`);
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : copy('The training access code could not be accepted.'));
    } finally { setBusy(false); }
  };
  return <main className="min-h-screen bg-[#161215] px-4 py-10 text-white">
    <section className="mx-auto max-w-md rounded-2xl border border-[#9130ff]/20 bg-[#2b2529] p-6 shadow-2xl">
      <div className="mb-6 flex items-center gap-3"><div className="rounded-xl bg-[#9130ff]/15 p-3 text-[#9130ff]/90"><GraduationCap size={26} /></div><div><h1 className="text-xl font-bold">{copy('Training sign-in')}</h1><p className="text-sm text-white/60">{copy('Use the access code issued after your mentor approved your request.')}</p></div></div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-[#ff4c56]/10 p-3 text-sm text-[#ff4c56]">{error}</p>}
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium text-white/80">{copy('Training access code')}<input required autoFocus value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="MF-XXXXXXXXXX" className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 font-mono tracking-widest outline-none focus:border-[#9130ff]/60" /></label>
        <button disabled={busy} className="btn-primary flex w-full items-center justify-center gap-2" type="submit"><ShieldCheck size={17} />{busy ? copy('Checking code…') : copy('Connect to training account')}</button>
      </form>
      <p className="mt-5 text-xs leading-5 text-white/45">{copy('Your personal account remains separate. Training access may end at any time.')}</p>
    </section>
  </main>;
}
