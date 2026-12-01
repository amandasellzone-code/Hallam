import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Car, CheckCircle, ClipboardList, Copy, CreditCard, Globe, Send, Shield, Star, UserCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { useTranslation, type Lang } from '@/hooks/useTranslation';
import { getCountryOptions } from '@/data/countries';

type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

const inputClass = 'w-full rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-white outline-none transition focus:border-[#0066ff] focus:bg-white/[0.09]';
const labelClass = 'mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#0066ff]';

const STATUS_LABEL_KEYS: Record<string, string> = {
  new: 'csStatusNew',
  reviewed: 'csStatusReviewed',
  rejected: 'csStatusRejected',
  pending_payment: 'csStatusPendingPayment',
  paid: 'csStatusPaid',
};

function getStatusLabel(status: string, t: (key: string) => string) {
  const key = STATUS_LABEL_KEYS[status];
  return key ? t(key) : status;
}

const LANGUAGE_OPTIONS: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
];

function LanguageSwitcher({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] p-1">
      <Globe size={14} className="ml-1.5 mr-0.5 text-white/50" />
      {LANGUAGE_OPTIONS.map((option) => (
        <button
          key={option.code}
          type="button"
          onClick={() => setLang(option.code)}
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
            lang === option.code
              ? 'bg-gradient-to-r from-[#0066ff] to-[#0066ff] text-white shadow-[0_6px_18px_rgba(0, 102, 255, 0.35)]'
              : 'text-white/60 hover:text-white'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function FormsShell({
  title,
  subtitle,
  children,
  compact = false,
  languageSwitcher,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  compact?: boolean;
  languageSwitcher?: { lang: Lang; setLang: (lang: Lang) => void };
}) {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-[#141114] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(0, 102, 255, 0.22),transparent_36%),radial-gradient(circle_at_bottom_right,rgba(255, 215, 0, 0.12),transparent_32%)]" />
      <main className={`relative mx-auto flex min-h-screen w-full flex-col px-4 py-4 md:px-8 md:py-6 ${compact ? 'max-w-3xl justify-center' : 'max-w-6xl'}`}>
        <header className={`mb-4 flex items-center gap-3 md:mb-6 ${languageSwitcher ? 'justify-between' : 'justify-center'}`}>
          <a href="#/" className="flex items-center gap-3">
            <img src="/images/hallam-logo.svg" alt="Hallam" className="h-7 w-auto" />
            <span className="text-lg font-black tracking-tight">Hallam</span>
          </a>
          {languageSwitcher && <LanguageSwitcher lang={languageSwitcher.lang} setLang={languageSwitcher.setLang} />}
        </header>

        <section className={compact ? 'grid gap-5' : 'grid flex-1 items-center gap-5 lg:grid-cols-[0.82fr_1.18fr] lg:gap-8'}>
          <div className={compact ? 'text-center' : ''}>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#0066ff]/25 bg-[#0066ff]/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#06daf6] md:mb-4 md:px-4 md:py-2 md:text-xs">
              <Shield size={14} /> {t('crBadge')}
            </p>
            <h1 className={`${compact ? 'mx-auto max-w-2xl text-3xl md:text-4xl' : 'max-w-xl text-3xl md:text-5xl xl:text-6xl'} font-black leading-tight tracking-tight`}>{title}</h1>
            <p className={`${compact ? 'mx-auto mt-3 max-w-xl text-sm' : 'mt-3 max-w-xl text-sm md:mt-5 md:text-base lg:text-lg'} leading-6 text-white/64 md:leading-7`}>{subtitle}</p>
            {!compact && <div className="mt-4 hidden gap-3 sm:grid sm:grid-cols-3 lg:mt-8">
              {[
                [t('crFeature1'), UserCheck],
                [t('crFeature2'), ClipboardList],
                [t('crFeature3'), CheckCircle],
              ].map(([label, Icon]) => (
                <div key={String(label)} className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
                  <Icon className="mb-3 text-[#0066ff]" size={20} />
                  <p className="text-sm font-bold">{label as string}</p>
                </div>
              ))}
            </div>}
          </div>
          {children}
        </section>
      </main>
    </div>
  );
}

function SubmitButton({ status, label, submittingLabel = 'Submitting...' }: { status: FormStatus; label: string; submittingLabel?: string }) {
  return (
    <button
      disabled={status === 'submitting'}
      className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0066ff] to-[#0066ff] px-5 py-4 text-sm font-black text-white shadow-[0_20px_55px_rgba(0, 102, 255, 0.28)] transition hover:translate-y-[-1px] disabled:opacity-60"
    >
      <Send size={16} />
      {status === 'submitting' ? submittingLabel : label}
    </button>
  );
}

export function CandidateRaterFormPage() {
  const { t, lang, setLang } = useTranslation();
  const [status, setStatus] = useState<FormStatus>('idle');
  const [message, setMessage] = useState('');
  const [applicationCode, setApplicationCode] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    telegram: '',
    country: '',
    age: '',
    sex: '',
    currentOccupation: '',
    experience: '',
    canWorkDaily: '',
    hasCar: '',
    whatsapp: '',
  });

  const sexOptions = [
    { value: 'Female', label: t('crSexFemale') },
    { value: 'Male', label: t('crSexMale') },
    { value: 'Prefer not to say', label: t('crSexPreferNot') },
  ];
  const experienceOptions = [
    { value: 'No experience yet', label: t('crExperienceNone') },
    { value: 'Basic experience', label: t('crExperienceBasic') },
    { value: 'Experienced', label: t('crExperienceExperienced') },
  ];
  const yesNoOptions = [
    { value: 'Yes', label: t('crYes') },
    { value: 'No', label: t('crNo') },
  ];
  const countryOptions = useMemo(() => getCountryOptions(lang), [lang]);

  const update = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');
    try {
      const result = await api.submitForm('candidate-rater', form);
      const code = result?.payload?.applicationCode || '';
      setApplicationCode(code);
      setStatus('success');
      setMessage(t('crSuccessMessage'));
      setForm({ fullName: '', email: '', telegram: '', country: '', age: '', sex: '', currentOccupation: '', experience: '', canWorkDaily: '', hasCar: '', whatsapp: '' });
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : t('crSubmitError'));
    }
  };

  return (
    <FormsShell
      title={t('crTitle')}
      subtitle={t('crSubtitle')}
      compact={!!applicationCode}
      languageSwitcher={{ lang, setLang }}
    >
      {applicationCode ? (
        <ResultCard
          title={t('crResultTitle')}
          message={t('crResultMessage')}
          code={applicationCode}
          actionLabel={t('crCheckStatusAction')}
          actionHref="#/forms/candidate-rater/status"
        />
      ) : (
      <form onSubmit={submit} className="rounded-[1.5rem] border border-white/10 bg-[#1c181b]/90 p-4 shadow-2xl backdrop-blur md:rounded-[2rem] md:p-6">
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-[#0066ff]/20 bg-[#0066ff]/10 p-3 md:mb-5 md:p-4">
          <Star className="mt-0.5 text-[#ffd700]" size={20} />
          <div>
            <h2 className="font-black">{t('crProfileHeading')}</h2>
            <p className="mt-1 text-sm leading-6 text-white/60">{t('crProfileDesc')}</p>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          <Field label={t('crFullName')} value={form.fullName} onChange={(v) => update('fullName', v)} required />
          <Field label={t('crEmail')} type="email" value={form.email} onChange={(v) => update('email', v)} required />
          <Field label={t('crTelegramOptional')} value={form.telegram} onChange={(v) => update('telegram', v)} />
          <Field label={t('crWhatsapp')} value={form.whatsapp} onChange={(v) => update('whatsapp', v)} required />
          <Field label={t('crAge')} type="number" value={form.age} onChange={(v) => update('age', v)} required />
          <Select label={t('crSex')} value={form.sex} onChange={(v) => update('sex', v)} options={sexOptions} placeholder={t('crSelectPlaceholder')} required />
          <Select label={t('crCountry')} value={form.country} onChange={(v) => update('country', v)} options={countryOptions} placeholder={t('crSelectPlaceholder')} required />
          <Field label={t('crOccupation')} value={form.currentOccupation} onChange={(v) => update('currentOccupation', v)} required />
          <Select label={t('crExperience')} value={form.experience} onChange={(v) => update('experience', v)} options={experienceOptions} placeholder={t('crSelectPlaceholder')} required />
          <Select label={t('crCanWorkDaily')} value={form.canWorkDaily} onChange={(v) => update('canWorkDaily', v)} options={yesNoOptions} placeholder={t('crSelectPlaceholder')} required />
          <Select label={t('crHasCar')} value={form.hasCar} onChange={(v) => update('hasCar', v)} options={yesNoOptions} placeholder={t('crSelectPlaceholder')} required />
        </div>
        <SubmitButton status={status} label={t('crSubmitApplication')} submittingLabel={t('crSubmitting')} />
        {message && <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${status === 'success' ? 'bg-[#00f5be]/10 text-[#00f5be]/90' : 'bg-[#ff4c56]/10 text-[#ff4c56]/90'}`}>{message}</p>}
      </form>
      )}
    </FormsShell>
  );
}

export function CandidateStatusPage() {
  const { t, lang, setLang } = useTranslation();
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<FormStatus>('idle');
  const [result, setResult] = useState<any | null>(null);
  const [message, setMessage] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('submitting');
    setResult(null);
    setMessage('');
    try {
      const next = await api.checkCandidateApplicationStatus(code);
      setResult(next);
      setStatus('success');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : t('csNotFound'));
    }
  };

  return (
    <FormsShell
      title={t('csTitle')}
      subtitle={t('csSubtitle')}
      compact
      languageSwitcher={{ lang, setLang }}
    >
      <form onSubmit={submit} className="rounded-[2rem] border border-white/10 bg-[#1c181b]/90 p-5 shadow-2xl backdrop-blur md:p-6">
        <div className="mb-4 rounded-2xl border border-[#0066ff]/20 bg-[#0066ff]/10 p-4">
          <h2 className="font-black">{t('csLookupHeading')}</h2>
          <p className="mt-1 text-sm leading-6 text-white/60">{t('csLookupDesc')}</p>
        </div>
        <Field label={t('csCodeLabel')} value={code} onChange={setCode} required />
        <SubmitButton status={status} label={t('csCheckStatus')} submittingLabel={t('crSubmitting')} />
        {message && <p className="mt-4 rounded-xl bg-[#ff4c56]/10 px-4 py-3 text-sm text-[#ff4c56]/90">{message}</p>}
        {result && (
          <div className={`mt-4 rounded-2xl border p-4 ${result.approved ? 'border-[#00f5be]/25 bg-[#00f5be]/10' : 'border-[#ffd700]/25 bg-[#ffd700]/10'}`}>
            {result.approved ? (
              <>
                <div className="flex items-start gap-3">
                  <CheckCircle className="mt-1 flex-shrink-0 text-[#00f5be]" size={28} />
                  <div>
                    <h3 className="text-2xl font-black">{t('csCongrats')}</h3>
                    <p className="mt-1 text-sm leading-6 text-white/72">{t('csApprovedMessage')}</p>
                  </div>
                </div>
                {result.trainingGroup ? (
                  <div className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#00f5be]/90">{t('csTrainingGroup')}</p>
                    <p className="mt-1 text-lg font-black">{result.trainingGroup.name}</p>
                    {result.trainingGroup.metadata?.description && <p className="mt-1 text-sm text-white/60">{result.trainingGroup.metadata.description}</p>}
                    {result.trainingGroup.metadata?.telegramUrl && (
                      <a href={result.trainingGroup.metadata.telegramUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex w-full justify-center rounded-xl bg-[#06daf6] px-4 py-3 text-sm font-black text-white">
                        {t('csJoinGroup')}
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl bg-white/10 px-4 py-3 text-sm text-white/70">{t('csApprovalConfirmedFallback')}</p>
                )}
              </>
            ) : (
              <>
                <ClipboardList className="mb-3 text-[#ffd700]" size={28} />
                <h3 className="text-xl font-black">{t('csStatusPrefix')} {getStatusLabel(result.status, t)}</h3>
                <p className="mt-2 text-sm leading-6 text-white/72">{t('csInReview')}</p>
              </>
            )}
          </div>
        )}
      </form>
    </FormsShell>
  );
}

export function PayslipCarsFormPage() {
  const [status, setStatus] = useState<FormStatus>('idle');
  const [message, setMessage] = useState('');
  const [config, setConfig] = useState<any>({
    settings: {
      ratePerReview: 10,
      defaultReviewCount: 2,
      reviewLinks: [],
      paymentMethods: ['Crypto', 'CashApp', 'Newton', 'Others'],
    },
    guideAgents: [],
  });
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    whatsapp: '',
    telegram: '',
    age: '',
    nationality: '',
    occupation: '',
    ownCar: '',
    reviewCount: '2',
    guideAgent: '',
    paymentMethod: '',
  });

  const update = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const reviewCount = Math.max(1, Math.floor(Number(form.reviewCount) || Number(config.settings?.defaultReviewCount) || 2));
  const ratePerReview = Number(config.settings?.ratePerReview) || 10;
  const amount = useMemo(() => reviewCount * ratePerReview, [reviewCount, ratePerReview]);

  useEffect(() => {
    api.getFormConfig('payslip-cars')
      .then((next) => {
        if (next?.settings || next?.guideAgents) {
          setConfig(next);
          setForm((prev) => ({
            ...prev,
            reviewCount: String(next.settings?.defaultReviewCount || prev.reviewCount || 2),
          }));
        }
      })
      .catch(() => {});
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');
    try {
      await api.submitForm('payslip-cars', {
        ...form,
        fullName: `${form.firstName} ${form.lastName}`.trim(),
        reviewsCompleted: reviewCount,
        ratePerReview,
        amount,
      });
      setStatus('success');
      setMessage('Payslip request received. HR can now review it in Hallam Station Forms.');
      setForm({ firstName: '', lastName: '', email: '', whatsapp: '', telegram: '', age: '', nationality: '', occupation: '', ownCar: '', reviewCount: String(config.settings?.defaultReviewCount || 2), guideAgent: '', paymentMethod: '' });
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Submission failed. Please try again.');
    }
  };

  return (
    <FormsShell
      title="Hallam Station Data Partner Participation"
      subtitle="Register your review participation, select your guide agent, and receive a Hallam Station payment code for HR review."
      compact={status === 'success'}
    >
      {status === 'success' ? (
        <ResultCard
          title="Participation submitted"
          message="Your submission has been received. HR will review the details and payment status."
          code="Submitted"
        />
      ) : (
      <form onSubmit={submit} className="rounded-[2rem] border border-white/10 bg-[#1c181b]/90 p-5 shadow-2xl backdrop-blur md:p-7">
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#ffd700]/20 bg-[#ffd700]/10 p-4">
          <Car className="mt-0.5 text-[#ffd700]" size={20} />
          <div>
            <h2 className="font-black">Review participation details</h2>
            <p className="mt-1 text-sm leading-6 text-white/60">Fill out this form to register your review participation and receive your payment code.</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="First name" value={form.firstName} onChange={(v) => update('firstName', v)} required />
          <Field label="Last name" value={form.lastName} onChange={(v) => update('lastName', v)} required />
          <Field label="Email address" type="email" value={form.email} onChange={(v) => update('email', v)} />
          <Field label="WhatsApp" value={form.whatsapp} onChange={(v) => update('whatsapp', v)} required />
          <Field label="Telegram (optional)" value={form.telegram} onChange={(v) => update('telegram', v)} />
          <Field label="Age" type="number" value={form.age} onChange={(v) => update('age', v)} required />
          <Field label="Nationality" value={form.nationality} onChange={(v) => update('nationality', v)} required />
          <Field label="Occupation" value={form.occupation} onChange={(v) => update('occupation', v)} required />
          <Select label="Working as a merchant partner?" value={form.ownCar} onChange={(v) => update('ownCar', v)} options={['Yes', 'No']} required />
          <Field label="Number of reviews" type="number" value={form.reviewCount} onChange={(v) => update('reviewCount', v)} required />
          <Select label="Guide agent" value={form.guideAgent} onChange={(v) => update('guideAgent', v)} options={(config.guideAgents || []).map((agent: any) => agent.name)} required />
          <Select label="Payment method" value={form.paymentMethod} onChange={(v) => update('paymentMethod', v)} options={config.settings?.paymentMethods || ['Crypto', 'CashApp', 'Newton', 'Others']} required />
          <div className="rounded-2xl border border-[#00f5be]/20 bg-[#00f5be]/10 p-4 md:col-span-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#00f5be]/90">Amount to receive</p>
            <p className="mt-1 text-3xl font-black text-white">${amount.toFixed(2)}</p>
            <p className="mt-1 text-xs text-white/60">{reviewCount} reviews x ${ratePerReview.toFixed(2)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 md:col-span-2">
            <div className="mb-2 flex items-center gap-2 text-sm font-black"><CreditCard size={16} className="text-[#ffd700]" /> Review links</div>
            <div className="space-y-1 text-xs text-white/64">
              {(config.settings?.reviewLinks || []).length === 0
                ? <p>No review links configured yet.</p>
                : config.settings.reviewLinks.map((link: string) => <p key={link} className="break-all">{link}</p>)}
            </div>
          </div>
        </div>
        <SubmitButton status={status} label="Submit my participation" />
        {message && <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${status === 'success' ? 'bg-[#00f5be]/10 text-[#00f5be]/90' : 'bg-[#ff4c56]/10 text-[#ff4c56]/90'}`}>{message}</p>}
      </form>
      )}
    </FormsShell>
  );
}

function ResultCard({
  title,
  message,
  code,
  actionLabel,
  actionHref,
}: {
  title: string;
  message: string;
  code: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto w-full max-w-xl rounded-[2rem] border border-[#00f5be]/20 bg-[#1c181b]/95 p-6 text-center shadow-2xl backdrop-blur">
      <CheckCircle className="mx-auto mb-4 text-[#00f5be]" size={44} />
      <h2 className="text-2xl font-black">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/64">{message}</p>
      <div className="mt-5 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/30 p-2">
        <code className="flex-1 px-3 py-2 text-left text-lg font-black tracking-wider text-white">{code}</code>
        {code !== 'Submitted' && (
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(code)}
            className="rounded-xl bg-white/10 p-3 text-white hover:bg-white/15"
            title={t('crCopyCode')}
          >
            <Copy size={18} />
          </button>
        )}
      </div>
      {actionHref && actionLabel && (
        <a href={actionHref} className="mt-5 inline-flex w-full justify-center rounded-2xl bg-gradient-to-r from-[#0066ff] to-[#0066ff] px-5 py-4 text-sm font-black text-white">
          {actionLabel}
        </a>
      )}
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <label>
      <span className={labelClass}>{label}</span>
      <input required={required} type={type} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </label>
  );
}

type SelectOption = string | { value: string; label: string };

function Select({ label, value, onChange, options, required = false, placeholder = 'Select' }: { label: string; value: string; onChange: (value: string) => void; options: SelectOption[]; required?: boolean; placeholder?: string }) {
  return (
    <label>
      <span className={labelClass}>{label}</span>
      <select required={required} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="" className="bg-[#1c181b]">{placeholder}</option>
        {options.map((option) => {
          const opt = typeof option === 'string' ? { value: option, label: option } : option;
          return <option key={opt.value} value={opt.value} className="bg-[#1c181b]">{opt.label}</option>;
        })}
      </select>
    </label>
  );
}
