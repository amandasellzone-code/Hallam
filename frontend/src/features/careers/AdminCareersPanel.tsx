import { CareerQuestionsEditor } from './CareerQuestionsEditor';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, Download, Plus, RefreshCw, Save } from 'lucide-react';
import { careersApi, type CareerEmail, type CareerJob } from './careers-api';

const control = 'mt-1 w-full rounded-lg border border-white/15 bg-[#1c181b] px-3 py-2 text-sm text-white outline-none focus:border-[#9130ff]/60';
const labels: Record<string, string> = {
  title: 'Job title', slug: 'URL slug', department: 'Department', location: 'Location / eligibility',
  contract: 'Contract / engagement', schedule: 'Hours / schedule', compensation: 'Compensation',
  summary: 'Introduction', responsibilities: 'Responsibilities (one per line)', requirements: 'Requirements (one per line)',
  conditions: 'Conditions (one per line)', process: 'Recruitment process (one step per line)',
};
const limits: Record<string, number> = { title: 120, slug: 80, department: 120, location: 200, contract: 200, schedule: 200, compensation: 2000, summary: 3000, responsibilities: 6000, requirements: 6000, conditions: 6000, process: 6000 };
const blankJob = (): CareerJob => ({ id: '', slug: '', title: '', department: '', location: '', contract: '', schedule: '', compensation: '', summary: '', responsibilities: '', requirements: '', conditions: '', process: '', status: 'draft' });

export function AdminCareersPanel() {
  const [jobs, setJobs] = useState<CareerJob[]>([]);
  const [job, setJob] = useState<CareerJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [emailInfo, setEmailInfo] = useState<{ configured: boolean; recipient: string; emails: CareerEmail[] } | null>(null);
  const [retrying, setRetrying] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try { const [nextJobs, nextEmails] = await Promise.all([careersApi.adminJobs(), careersApi.emails()]); setJobs(nextJobs); setEmailInfo(nextEmails); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to load careers.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (!job || saving) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const updated = await careersApi.saveJob(job); setJob(updated);
      setJobs(previous => [updated, ...previous.filter(item => item.id !== updated.id)]);
      setNotice(updated.status === 'published' ? 'Saved. The offer is now visible on the careers page.' : 'Saved. This offer is not accepting public applications.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to save the vacancy.'); }
    finally { setSaving(false); }
  };
  const retry = async (id: string) => {
    setRetrying(id); setError('');
    try { await careersApi.retryEmail(id); setEmailInfo(await careersApi.emails()); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to retry email.'); }
    finally { setRetrying(''); }
  };
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Careers & recruitment</h2><p className="mt-1 text-sm text-white/60">Edit the offers and working conditions published on your website. Applications appear in Submissions.</p></div><div className="flex flex-wrap gap-2"><a href="/careers" target="_blank" rel="noreferrer" className="admin-btn bg-white/10">View careers <ArrowUpRight size={14} /></a><button className="admin-btn bg-white/10" onClick={() => void load()} disabled={loading}><RefreshCw size={14} /> Refresh</button><button className="admin-btn bg-[#9130ff]/20 text-[#9130ff]/90" onClick={() => { setJob(blankJob()); setNotice(''); }}><Plus size={14} /> New offer</button></div></div>
    {error && <p role="alert" className="rounded-lg bg-[#ff4c56]/10 p-3 text-sm text-[#ff4c56]/90">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-[#00f5be]/10 p-3 text-sm text-[#00f5be]/90">{notice}</p>}
    {loading ? <p role="status">Loading careers…</p> : <div className="grid gap-3 md:grid-cols-2">{jobs.map(item => <button key={item.id} onClick={() => { setJob(item); setNotice(''); }} className={`rounded-xl border p-4 text-left ${job?.id === item.id ? 'border-[#9130ff]/60 bg-[#9130ff]/10' : 'border-white/10 bg-white/5'}`}><span className="text-[10px] uppercase tracking-wider text-[#9130ff]/90">{item.status}</span><h3 className="mt-2 font-bold">{item.title}</h3><p className="mt-1 text-xs text-white/50">/careers/{item.slug}</p></button>)}</div>}
    {job && <form onSubmit={save} className="rounded-xl border border-white/10 bg-[#221d21] p-5"><fieldset disabled={saving}><div className="mb-5 flex flex-wrap items-center justify-between gap-4"><h3 className="font-bold">{job.id ? 'Edit offer' : 'Create offer'}</h3><label className="text-xs">Visibility<select className={control} value={job.status} onChange={e => setJob({ ...job, status: e.target.value as CareerJob['status'] })}><option value="draft">Draft — hidden</option><option value="published">Published — accepting applications</option><option value="closed">Closed — hidden, applications retained</option></select></label></div><p className="mb-5 text-xs text-white/60">The initial copy is a proposal. Review the location, engagement, compensation and schedule before sharing the offer. All fields below are editable.</p><div className="grid gap-4 md:grid-cols-2">{Object.entries(labels).map(([key, label]) => {
      const multiline = ['compensation', 'summary', 'responsibilities', 'requirements', 'conditions', 'process'].includes(key);
      return <label key={key} className={`text-xs text-white/70 ${multiline ? 'md:col-span-2' : ''}`}>{label}{multiline ? <textarea className={control} rows={key === 'summary' || key === 'compensation' ? 3 : 5} required minLength={key === 'summary' ? 20 : 10} maxLength={limits[key]} value={String(job[key as keyof CareerJob] || '')} onChange={e => setJob({ ...job, [key]: e.target.value })} /> : <input className={control} required minLength={key === 'slug' || key === 'title' ? 3 : 2} maxLength={limits[key]} pattern={key === 'slug' ? '[a-z0-9]+(-[a-z0-9]+)*' : undefined} value={String(job[key as keyof CareerJob] || '')} onChange={e => setJob({ ...job, [key]: e.target.value })} />}</label>;
    })}</div><CareerQuestionsEditor value={job.questions} onChange={questions => setJob({ ...job, questions })} /><div className="mt-5 flex gap-3"><button type="submit" className="admin-btn bg-[#9130ff]/20 text-[#9130ff]/90"><Save size={14} />{saving ? 'Saving…' : 'Save offer'}</button><button type="button" className="admin-btn bg-white/5" onClick={() => setJob(null)}>Close editor</button></div></fieldset></form>}
    {emailInfo && <section className="rounded-xl border border-white/10 bg-[#221d21] p-5"><h3 className="font-bold">Recruitment email notifications</h3><p className="mt-2 text-sm">HR inbox: <strong>{emailInfo.recipient}</strong></p><p className={`mt-2 text-sm ${emailInfo.configured ? 'text-[#00f5be]/90' : 'text-[#ffd700]/90'}`}>{emailInfo.configured ? 'Email provider configured. Delivery to the receiving mailbox still needs to be verified.' : 'Email sending is not configured. Set RESEND_API_KEY and a verified EMAIL_FROM on the backend. Applications remain saved and emails stay queued.'}</p><p className="mt-2 text-xs text-white/50">The latest 100 notifications are shown, with unsent messages first. “Provider accepted” does not confirm inbox delivery. Pending messages are processed every minute; failed sends retry up to five times. Messages older than the safe retry window require a provider log check.</p><div className="mt-5 space-y-2">{emailInfo.emails.length === 0 ? <p className="text-sm text-white/60">No recruitment emails yet.</p> : emailInfo.emails.map(email => <div key={email.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 p-3 text-xs"><div><p className="font-semibold">{email.fullName} · {email.kind === 'hr' ? 'HR notification' : 'Applicant receipt'}</p><p className="mt-1 text-white/60">{email.state === 'sent' ? 'Provider accepted' : email.state.replaceAll('_', ' ')} · {email.attempts} attempt(s)</p>{email.error && <p className="mt-1 text-[#ffd700]/90">{email.error}</p>}{email.providerId && <p className="mt-1 break-all text-white/40">Provider ID: {email.providerId}</p>}</div>{email.state === 'failed' && <button disabled={!!retrying} className="admin-btn bg-white/10" onClick={() => void retry(email.id)}>{retrying === email.id ? 'Retrying…' : 'Retry email'}</button>}</div>)}</div></section>}
  </div>;
}

export function ResumeDownload({ submissionId }: { submissionId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const download = async () => {
    setBusy(true); setError('');
    try {
      const file = await careersApi.resume(submissionId);
      const bytes = Uint8Array.from(atob(file.base64), char => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const link = document.createElement('a'); link.href = url; link.download = file.filename; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to download the CV.'); }
    finally { setBusy(false); }
  };
  return <div className="my-4"><button disabled={busy} onClick={() => void download()} className="admin-btn bg-[#9130ff]/20 text-[#9130ff]/90"><Download size={14} />{busy ? 'Downloading…' : 'Download candidate CV (PDF)'}</button>{error && <p role="alert" className="mt-2 text-sm text-[#ff4c56]/90">{error}</p>}</div>;
}
