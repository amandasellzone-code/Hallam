import { useState } from 'react';
import { DEFAULT_CAREER_QUESTIONS, type CareerQuestion } from './career-questions';

const control = 'mt-1 w-full rounded-lg border border-white/15 bg-[#1c181b] px-3 py-2 text-sm text-white';

export function CareerQuestionsEditor({ value, onChange }: { value?: CareerQuestion[]; onChange: (value: CareerQuestion[]) => void }) {
  const questions = value ?? DEFAULT_CAREER_QUESTIONS;
  const [preview, setPreview] = useState(false);
  const update = (index: number, patch: Partial<CareerQuestion>) => onChange(questions.map((q, i) => i === index ? { ...q, ...patch } : q));
  const move = (index: number, delta: number) => {
    const next = [...questions];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    onChange(next);
  };
  return <section className="mt-6 border-t border-white/10 pt-5" aria-label="Application questions">
    <h3 className="font-bold">Application questions</h3>
    <p className="mt-2 text-sm text-white/60">Configure this offer’s application form. Name, email, optional PDF CV and privacy consent are retained. Save the offer to publish your changes. Previous applications keep their original questions and answers.</p>
    <div className="mt-4 space-y-4">{questions.map((q, index) => <fieldset key={q.id} className="rounded-lg border border-white/10 p-4">
      <legend className="px-2 text-sm">Question {index + 1}</legend>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-xs">Question label<input className={control} required maxLength={200} value={q.label} onChange={e => update(index, { label: e.target.value })} /></label>
        <label className="text-xs">French label (optional)<input className={control} maxLength={300} value={q.labelFr || ''} onChange={e => update(index, { labelFr: e.target.value })} /></label>
        <label className="text-xs">Answer type<select className={control} value={q.type} onChange={e => update(index, { type: e.target.value as CareerQuestion['type'], options: e.target.value === 'select' ? q.options || [''] : undefined })}><option value="text">Short text</option><option value="textarea">Long text</option><option value="select">Dropdown</option></select></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={q.required} onChange={e => update(index, { required: e.target.checked })} />Required answer</label>
        <label className="text-xs">Help text (optional)<input className={control} maxLength={300} value={q.placeholder || ''} onChange={e => update(index, { placeholder: e.target.value })} /></label>
        <label className="text-xs">French help text (optional)<input className={control} maxLength={300} value={q.placeholderFr || ''} onChange={e => update(index, { placeholderFr: e.target.value })} /></label>
        {q.type === 'select' && <label className="text-xs md:col-span-2">Choices (one per line)<textarea className={control} required rows={4} value={(q.options || []).join('\n')} onChange={e => update(index, { options: e.target.value.split('\n') })} /></label>}
      </div>
      <div className="mt-3 flex gap-2"><button type="button" className="admin-btn bg-white/5" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move question ${index + 1} up`}>Move up</button><button type="button" className="admin-btn bg-white/5" disabled={index === questions.length - 1} onClick={() => move(index, 1)} aria-label={`Move question ${index + 1} down`}>Move down</button><button type="button" className="admin-btn bg-[#ff4c56]/10 text-[#ff4c56]/90" onClick={() => onChange(questions.filter((_, i) => i !== index))} aria-label={`Remove question ${index + 1}`}>Remove</button></div>
    </fieldset>)}</div>
    <div className="mt-4 flex gap-3"><button type="button" disabled={questions.length >= 30} className="admin-btn bg-[#9130ff]/20 text-[#9130ff]/90" onClick={() => onChange([...questions, { id: `q_${crypto.randomUUID()}`, label: '', type: 'text', required: false }])}>Add question</button><button type="button" className="admin-btn bg-white/5" onClick={() => setPreview(!preview)}>{preview ? 'Hide preview' : 'Preview questions'}</button></div>
    {preview && <div className="mt-4 space-y-3 rounded-lg bg-white/5 p-4" aria-label="Questions preview"><p className="text-sm text-white/60">Preview — unsaved changes</p>{questions.length === 0 && <p>No additional questions.</p>}{questions.map(q => <label key={q.id} className="block text-sm">{q.label || 'Untitled question'}{q.required ? ' *' : ''}{q.type === 'select' ? <select disabled className={control}><option>Select an answer</option>{q.options?.map((o, i) => <option key={i}>{o}</option>)}</select> : q.type === 'textarea' ? <textarea disabled className={control} placeholder={q.placeholder} /> : <input disabled className={control} placeholder={q.placeholder} />}</label>)}</div>}
  </section>;
}
