import { accountLocalStorage } from '@/services/account-context';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, Camera, CheckCircle, ChevronLeft, Clock, FileText, MapPin, User as UserIcon, X } from 'lucide-react';
import { api } from '@/lib/api';
import { compressImageToDataUrl, IMAGE_UPLOAD_MAX_BYTES } from '@/services/file-upload.service';
import { persistKycCache } from '@/services/kyc-cache.service';
import { CameraSource, captureImageDataUrl, isNativeCameraAvailable } from '@/services/native-camera.service';
import { normalizeKycRequest } from '@/features/admin/services/admin-local-state';
import { useApp } from '@/hooks/useApp';
import { useSafeBack } from '@/hooks/useSafeBack';
import { tpl, useTranslation } from '@/hooks/useTranslation';
import { getCountryOptions } from '@/data/countries';

/**
 * Uploads a document to the private storage endpoint. Falls back to the
 * original data URL when the upload endpoint is unavailable, so the
 * submission still reaches the backend.
 */
async function uploadDocument(dataUrl: string, kind: string): Promise<string> {
  if (!dataUrl) return '';
  try {
    const uploaded = await api.uploadKycDocument(dataUrl, kind);
    return uploaded?.url || dataUrl;
  } catch {
    return dataUrl;
  }
}

export function KYCPage() {  const { user, updateUser } = useApp();
  const { t, lang } = useTranslation();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');
  const [step, setStep] = useState(1);
  const [personal, setPersonal] = useState({ firstName: '', lastName: '', dob: '', pob: '', nationality: '', gender: '' });
  const [address, setAddress] = useState({ country: '', city: '', street: '', postalCode: '' });
  const [docType, setDocType] = useState<'passport' | 'drivers_license' | 'id_card' | ''>('');
  const [uploads, setUploads] = useState({ doc1: '', doc2: '', selfie: '' });
  const [ageError, setAgeError] = useState('');
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycError, setKycError] = useState('');

  useEffect(() => {
    api.getKycStatus()
      .then((status) => {
        if (!status) return;
        const normalized = normalizeKycRequest(status);
        updateUser({
          kycStatus: normalized.status === 'revoked' ? 'not_submitted' : normalized.status,
          kycVerified: normalized.status === 'approved',
        });
      })
      .catch(() => {});
  }, [updateUser]);

  const calculateAge = (dob: string) => {
    if (!dob) return 0;
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  const handleFile = async (key: 'doc1' | 'doc2' | 'selfie', file: File | null) => {
    if (!file) return;
    if (file.size > IMAGE_UPLOAD_MAX_BYTES) {
      setKycError(t('kycErrImageTooLarge'));
      return;
    }
    try {
      const b64 = await compressImageToDataUrl(file, key === 'selfie' ? 900 : 1200, 0.7);
      setUploads(p => ({ ...p, [key]: b64 }));
      setKycError('');
    } catch (err) {
      setKycError(err instanceof Error ? err.message : t('kycErrProcessImage'));
    }
  };

  const handleNativeCapture = async (key: 'doc1' | 'doc2' | 'selfie', source: CameraSource) => {
    try {
      const b64 = await captureImageDataUrl({
        source,
        quality: 72,
        width: key === 'selfie' ? 900 : 1400,
        height: key === 'selfie' ? 900 : 1400,
      });
      if (!b64) return;
      setUploads(p => ({ ...p, [key]: b64 }));
      setKycError('');
    } catch (err) {
      setKycError(err instanceof Error ? err.message : t('kycErrOpenCamera'));
    }
  };

  const canNext = () => {
    if (step === 1) {
      const age = calculateAge(personal.dob);
      return personal.firstName && personal.lastName && personal.dob && personal.nationality && age >= 16;
    }
    if (step === 2) return address.country && address.city && address.street;
    if (step === 3) return docType !== '';
    if (step === 4) return uploads.doc1 && uploads.doc2 && uploads.selfie;
    return true;
  };

  const handleSubmit = async () => {
    if (kycSubmitting) return;
    setKycSubmitting(true);
    setKycError('');
    const legalName = `${personal.firstName} ${personal.lastName}`.trim();
    const submission = {
      id: 'kyc-' + Date.now(),
      userId: user?.id || 'current-user',
      userName: user?.username || user?.name || 'Current User',
      email: user?.email || 'user@example.com',
      submittedAt: new Date().toISOString().split('T')[0],
      status: 'pending',
      personal,
      address,
      docType,
      uploads,
    };
    try {
      // Documents are uploaded individually so they never travel inside the
      // JSON payload; the base64 data URL stays as a fallback.
      const [frontUrl, backUrl, selfieUrl] = await Promise.all([
        uploadDocument(uploads.doc1, 'doc1'),
        uploadDocument(uploads.doc2, 'doc2'),
        uploadDocument(uploads.selfie, 'selfie'),
      ]);
      const remoteSubmission = await api.submitKyc({
        legalName,
        personal,
        address,
        docType,
        frontUrl,
        backUrl,
        selfieUrl,
      });
      Object.assign(submission, normalizeKycRequest(remoteSubmission));
    } catch (err) {
      setKycError(err instanceof Error ? tpl(t('kycErrBackendUnavailable'), { message: err.message }) : t('kycErrBackendUnavailableGeneric'));
    }

    try {
      const existing = JSON.parse(accountLocalStorage.getItem('mf_kyc_submissions') || '[]');
      const arr = Array.isArray(existing) ? existing : [];
      const filtered = arr.filter((s: any) => s.email !== submission.email);
      filtered.push(submission);
      // Documents stay on the backend; the offline cache keeps metadata only.
      persistKycCache(filtered);
    } catch (e) { console.error(e); }

    try {
      const profile = JSON.parse(accountLocalStorage.getItem('mf_user_profile') || '{}');
      profile.kycStatus = 'pending';
      profile.kycVerified = false;
      profile.legalName = legalName;
      profile.country = address.country;
      accountLocalStorage.setItem('mf_user_profile', JSON.stringify(profile));
      updateUser({ kycStatus: 'pending', kycVerified: false, legalName });
    } catch (e) { console.error(e); }
    finally { setKycSubmitting(false); }
  };

  // ─── PENDING / APPROVED STATES ───
  if (user?.kycStatus === 'pending') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-card p-8 text-center max-w-sm space-y-4">
          <div className="w-16 h-16 rounded-full bg-[var(--accent-primary)]/20 flex items-center justify-center mx-auto"><Clock size={32} className="text-[var(--accent-primary)]" /></div>
          <h2 className="text-xl font-bold">{t('kycDocsSubmitted')}</h2>
          <p className="text-sm text-[var(--text-secondary)]">{t('kycUnderReviewPrefix')} <strong className="text-[var(--accent-primary)]">{t('kycUnderReviewBold')}</strong>{t('kycUnderReviewSuffix')}</p>
          <div className="bg-white/[0.03] rounded-xl p-4 text-left space-y-2">
            <p className="text-xs text-[var(--text-muted)]">{tpl(t('kycSubmittedOn'), { date: new Date().toLocaleDateString() })}</p>
            <p className="text-xs text-[var(--text-muted)]">{t('kycStatusLabel')} <span className="text-[var(--accent-primary)] font-bold">{t('kycUnderReviewBadge')}</span></p>
          </div>
          <button onClick={safeBack} className="btn-primary w-full">{t('kycBack')}</button>
        </motion.div>
      </div>
    );
  }
  if (user?.kycStatus === 'approved') {
    const revokeKyc = () => {
      if (!confirm(t('kycRevokeConfirm'))) return;
      try {
        const profile = JSON.parse(accountLocalStorage.getItem('mf_user_profile') || '{}');
        profile.kycStatus = 'not_submitted';
        profile.kycVerified = false;
        accountLocalStorage.setItem('mf_user_profile', JSON.stringify(profile));
        // Also remove user's submission from mf_kyc_submissions
        const subs = JSON.parse(accountLocalStorage.getItem('mf_kyc_submissions') || '[]');
        const updated = subs.filter((s: any) => s.email !== user?.email);
        persistKycCache(updated);
        updateUser({ kycStatus: 'not_submitted', kycVerified: false });
      } catch (e) { console.error(e); }
    };
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-card p-8 text-center max-w-sm space-y-4">
          <div className="w-16 h-16 rounded-full bg-[#00f5be]/20 flex items-center justify-center mx-auto"><CheckCircle size={32} className="text-[#00f5be]" /></div>
          <h2 className="text-xl font-bold">{t('kycVerifiedHeading')}</h2>
          <p className="text-sm text-[var(--text-secondary)]">{t('kycVerifiedDesc')}</p>
          <div className="space-y-2">
            <button onClick={safeBack} className="btn-primary w-full">{t('kycBack')}</button>
            <button onClick={revokeKyc} className="w-full py-3 rounded-xl text-sm font-medium bg-[#ff4c56]/10 text-[#ff4c56] hover:bg-[#ff4c56]/20 transition-colors border border-[#ff4c56]/20">
              <X size={14} className="inline mr-1" /> {t('kycRevokeBtn')}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ─── STEP INDICATOR ───
  const steps = [
    { num: 1, label: t('kycStepPersonal') },
    { num: 2, label: t('kycStepAddress') },
    { num: 3, label: t('kycStepDocument') },
    { num: 4, label: t('kycStepUpload') },
  ];
  const countryOptions = getCountryOptions(lang);

  return (
    <div className="min-h-screen px-4 py-6 max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5"><ChevronLeft size={20} className="text-[var(--text-secondary)]" /></button>
        <h1 className="text-xl font-bold">{t('kycVerification')}</h1>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        {steps.map((s, i) => (
          <div key={s.num} className="flex items-center flex-1">
            <div className="flex flex-col items-center">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step >= s.num ? 'bg-[var(--accent-primary)] text-black' : 'bg-white/10 text-[var(--text-muted)]'}`}>
                {step > s.num ? <CheckCircle size={18} /> : s.num}
              </div>
              <span className={`text-[10px] mt-1.5 font-medium ${step >= s.num ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}>{s.label}</span>
            </div>
            {i < steps.length - 1 && <div className={`flex-1 h-0.5 mx-2 rounded ${step > s.num ? 'bg-[var(--accent-primary)]' : 'bg-white/10'}`} />}
          </div>
        ))}
      </div>

      {/* ─── STEP 1: PERSONAL INFO ─── */}
      {step === 1 && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <h3 className="font-bold text-sm flex items-center gap-2"><UserIcon size={16} className="text-[var(--accent-primary)]" /> {t('kycPersonalInfo')}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycFirstName')}</label><input value={personal.firstName} onChange={e => setPersonal({ ...personal, firstName: e.target.value })} placeholder={t('kycFirstNamePlaceholder')} className="w-full text-sm" /></div>
              <div><label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycLastName')}</label><input value={personal.lastName} onChange={e => setPersonal({ ...personal, lastName: e.target.value })} placeholder={t('kycLastNamePlaceholder')} className="w-full text-sm" /></div>
            </div>
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycDob')}</label>
              <input
                type="date"
                value={personal.dob}
                onChange={e => {
                  const newDob = e.target.value;
                  setPersonal({ ...personal, dob: newDob });
                  const age = calculateAge(newDob);
                  setAgeError(age > 0 && age < 16 ? t('kycAgeNote') : '');
                }}
                className={`w-full text-sm ${ageError ? 'border-[#ff4c56]' : ''}`}
              />
              {ageError && <p className="text-xs text-[#ff4c56] mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {ageError}</p>}
            </div>
            <div><label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycPob')}</label><input value={personal.pob} onChange={e => setPersonal({ ...personal, pob: e.target.value })} placeholder={t('kycPobPlaceholder')} className="w-full text-sm" /></div>
            <div><label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycNationality')}</label>
              <select value={personal.nationality} onChange={e => setPersonal({ ...personal, nationality: e.target.value })} className="w-full text-sm bg-[var(--bg-input)]">
                <option value="">{t('kycSelectNationality')}</option>
                <option>Afghan</option><option>Albanian</option><option>Algerian</option><option>American</option><option>Andorran</option><option>Angolan</option><option>Antiguan</option><option>Argentine</option><option>Armenian</option><option>Australian</option>
                <option>Austrian</option><option>Azerbaijani</option><option>Bahamian</option><option>Bahraini</option><option>Bangladeshi</option><option>Barbadian</option><option>Belarusian</option><option>Belgian</option><option>Belizean</option><option>Beninese</option>
                <option>Bhutanese</option><option>Bolivian</option><option>Bosnian</option><option>Botswanan</option><option>Brazilian</option><option>British</option><option>Bruneian</option><option>Bulgarian</option><option>Burkinabe</option><option>Burmese</option>
                <option>Burundian</option><option>Cambodian</option><option>Cameroonian</option><option>Canadian</option><option>Cape Verdean</option><option>Central African</option><option>Chadian</option><option>Chilean</option><option>Chinese</option><option>Colombian</option>
                <option>Comoran</option><option>Congolese</option><option>Costa Rican</option><option>Croatian</option><option>Cuban</option><option>Cypriot</option><option>Czech</option><option>Danish</option><option>Djiboutian</option><option>Dominican</option>
                <option>Dutch</option><option>East Timorese</option><option>Ecuadorean</option><option>Egyptian</option><option>Emirati</option><option>Equatorial Guinean</option><option>Eritrean</option><option>Estonian</option><option>Ethiopian</option><option>Fijian</option>
                <option>Filipino</option><option>Finnish</option><option>French</option><option>Gabonese</option><option>Gambian</option><option>Georgian</option><option>German</option><option>Ghanaian</option><option>Greek</option><option>Grenadian</option>
                <option>Guatemalan</option><option>Guinean</option><option>Guyanese</option><option>Haitian</option><option>Honduran</option><option>Hungarian</option><option>Icelander</option><option>Indian</option><option>Indonesian</option><option>Iranian</option>
                <option>Iraqi</option><option>Irish</option><option>Israeli</option><option>Italian</option><option>Ivorian</option><option>Jamaican</option><option>Japanese</option><option>Jordanian</option><option>Kazakh</option><option>Kenyan</option>
                <option>Kiribati</option><option>Korean</option><option>Kosovar</option><option>Kuwaiti</option><option>Kyrgyz</option><option>Laotian</option><option>Latvian</option><option>Lebanese</option><option>Liberian</option><option>Libyan</option>
                <option>Liechtenstein</option><option>Lithuanian</option><option>Luxembourg</option><option>Macedonian</option><option>Malagasy</option><option>Malawian</option><option>Malaysian</option><option>Maldivian</option><option>Malian</option><option>Maltese</option>
                <option>Marshallese</option><option>Mauritanian</option><option>Mauritian</option><option>Mexican</option><option>Micronesian</option><option>Moldovan</option><option>Monacan</option><option>Mongolian</option><option>Montenegrin</option><option>Moroccan</option>
                <option>Mozambican</option><option>Namibian</option><option>Nauruan</option><option>Nepalese</option><option>New Zealander</option><option>Nicaraguan</option><option>Nigerian</option><option>Nigerien</option><option>North Korean</option><option>Norwegian</option>
                <option>Omani</option><option>Pakistani</option><option>Palauan</option><option>Palestinian</option><option>Panamanian</option><option>Papua New Guinean</option><option>Paraguayan</option><option>Peruvian</option><option>Polish</option><option>Portuguese</option>
                <option>Qatari</option><option>Romanian</option><option>Russian</option><option>Rwandan</option><option>Saint Lucian</option><option>Salvadoran</option><option>Samoan</option><option>San Marinese</option><option>Saudi</option><option>Senegalese</option>
                <option>Serbian</option><option>Seychellois</option><option>Sierra Leonean</option><option>Singaporean</option><option>Slovak</option><option>Slovenian</option><option>Solomon Islander</option><option>Somali</option><option>South African</option><option>South Sudanese</option>
                <option>Spanish</option><option>Sri Lankan</option><option>Sudanese</option><option>Surinamese</option><option>Swazi</option><option>Swedish</option><option>Swiss</option><option>Syrian</option><option>Taiwanese</option><option>Tajik</option>
                <option>Tanzanian</option><option>Thai</option><option>Togolese</option><option>Tongan</option><option>Trinidadian</option><option>Tunisian</option><option>Turkish</option><option>Turkmen</option><option>Tuvaluan</option><option>Ugandan</option>
                <option>Ukrainian</option><option>Uruguayan</option><option>Uzbek</option><option>Vatican</option><option>Venezuelan</option><option>Vietnamese</option><option>Yemeni</option><option>Zambian</option><option>Zimbabwean</option>
              </select>
            </div>
            <div><label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycGender')}</label>
              <select value={personal.gender} onChange={e => setPersonal({ ...personal, gender: e.target.value })} className="w-full text-sm bg-[var(--bg-input)]">
                <option value="">{t('kycSelectGeneric')}</option><option value="Male">{t('kycMale')}</option><option value="Female">{t('kycFemale')}</option><option value="Other">{t('kycOther')}</option>
              </select>
            </div>
          </div>
        </motion.div>
      )}

      {/* ─── STEP 2: ADDRESS ─── */}
      {step === 2 && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <h3 className="font-bold text-sm flex items-center gap-2"><MapPin size={16} className="text-[var(--accent-primary)]" /> {t('kycResidentialAddress')}</h3>
            <div><label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycCountryOfResidence')}</label>
              <select value={address.country} onChange={e => setAddress({ ...address, country: e.target.value })} className="w-full text-sm bg-[var(--bg-input)]">
                <option value="">{t('kycSelectCountry')}</option>
                {countryOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycCity')}</label><input value={address.city} onChange={e => setAddress({ ...address, city: e.target.value })} placeholder={t('kycCityPlaceholder')} className="w-full text-sm" /></div>
              <div><label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycPostalCode')}</label><input value={address.postalCode} onChange={e => setAddress({ ...address, postalCode: e.target.value })} placeholder={t('kycPostalPlaceholder')} className="w-full text-sm" /></div>
            </div>
            <div><label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('kycStreetAddress')}</label><input value={address.street} onChange={e => setAddress({ ...address, street: e.target.value })} placeholder={t('kycStreetPlaceholder')} className="w-full text-sm" /></div>
          </div>
        </motion.div>
      )}

      {/* ─── STEP 3: DOCUMENT TYPE ─── */}
      {step === 3 && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
          <div className="glass-card p-5">
            <h3 className="font-bold text-sm flex items-center gap-2 mb-4"><FileText size={16} className="text-[var(--accent-primary)]" /> {t('kycSelectDocType')}</h3>
            <div className="space-y-3">
              {[
                { type: 'passport' as const, label: t('kycPassport'), desc: t('kycPassportDesc'), icon: '🛂' },
                { type: 'drivers_license' as const, label: t('kycDriversLicense'), desc: t('kycDriversLicenseDesc'), icon: '🚗' },
                { type: 'id_card' as const, label: t('kycIdCard'), desc: t('kycIdCardDesc'), icon: '🪪' },
              ].map(opt => (
                <button key={opt.type} onClick={() => setDocType(opt.type)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${docType === opt.type ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10' : 'border-white/[0.06] hover:border-white/20'}`}>
                  <span className="text-3xl">{opt.icon}</span>
                  <div><p className="font-medium text-sm">{opt.label}</p><p className="text-xs text-[var(--text-muted)]">{opt.desc}</p></div>
                  {docType === opt.type && <CheckCircle size={20} className="text-[var(--accent-primary)] ml-auto" />}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* ─── STEP 4: UPLOAD ─── */}
      {step === 4 && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
          <div className="glass-card p-4">
            <h3 className="font-bold text-sm flex items-center gap-2 mb-1"><Camera size={16} className="text-[var(--accent-primary)]" /> {t('kycUploadDocuments')}</h3>
            <p className="text-xs text-[var(--text-secondary)] mb-4">{t('kycSelected')} <strong className="text-white">{docType === 'passport' ? t('kycPassport') : docType === 'drivers_license' ? t('kycDriversLicense') : t('kycIdCard')}</strong></p>

            <div className="mb-4">
              <label className="text-xs text-[var(--text-secondary)] mb-2 block">{docType === 'passport' ? t('kycPassportCoverPage') : docType === 'drivers_license' ? t('kycLicenseFront') : t('kycIdFront')}</label>
              {uploads.doc1 ? (
                <div className="relative"><img src={uploads.doc1} alt="doc1" className="w-full h-40 object-contain rounded-xl bg-black/30" /><button onClick={() => setUploads(p => ({ ...p, doc1: '' }))} className="absolute top-2 right-2 p-1 bg-[#ff4c56]/80 rounded-full text-white"><X size={14} /></button></div>
              ) : (
                <div className="border-2 border-dashed border-[var(--border-color)] rounded-xl p-6 text-center hover:border-[var(--accent-primary)]/50 transition-colors relative">
                  {!isNativeCameraAvailable() && <input type="file" accept="image/*" onChange={e => handleFile('doc1', e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />}
                  <Camera size={24} className="text-[var(--text-muted)] mx-auto mb-2" />
                  <p className="text-xs text-[var(--text-secondary)]">{isNativeCameraAvailable() ? t('kycCaptureOrSelect') : t('kycClickToUpload')}</p>
                  {isNativeCameraAvailable() && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => handleNativeCapture('doc1', CameraSource.Camera)} className="btn-primary py-2 text-xs">{t('kycCamera')}</button>
                      <button type="button" onClick={() => handleNativeCapture('doc1', CameraSource.Photos)} className="btn-secondary py-2 text-xs">{t('kycGallery')}</button>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="mb-4">
              <label className="text-xs text-[var(--text-secondary)] mb-2 block">{docType === 'passport' ? t('kycPassportDataPage') : docType === 'drivers_license' ? t('kycLicenseBack') : t('kycIdBack')}</label>
              {uploads.doc2 ? (
                <div className="relative"><img src={uploads.doc2} alt="doc2" className="w-full h-40 object-contain rounded-xl bg-black/30" /><button onClick={() => setUploads(p => ({ ...p, doc2: '' }))} className="absolute top-2 right-2 p-1 bg-[#ff4c56]/80 rounded-full text-white"><X size={14} /></button></div>
              ) : (
                <div className="border-2 border-dashed border-[var(--border-color)] rounded-xl p-6 text-center hover:border-[var(--accent-primary)]/50 transition-colors relative">
                  {!isNativeCameraAvailable() && <input type="file" accept="image/*" onChange={e => handleFile('doc2', e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />}
                  <Camera size={24} className="text-[var(--text-muted)] mx-auto mb-2" />
                  <p className="text-xs text-[var(--text-secondary)]">{isNativeCameraAvailable() ? t('kycCaptureOrSelect') : t('kycClickToUpload')}</p>
                  {isNativeCameraAvailable() && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => handleNativeCapture('doc2', CameraSource.Camera)} className="btn-primary py-2 text-xs">{t('kycCamera')}</button>
                      <button type="button" onClick={() => handleNativeCapture('doc2', CameraSource.Photos)} className="btn-secondary py-2 text-xs">{t('kycGallery')}</button>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-2 block">{t('kycSelfieLabel')}</label>
              {uploads.selfie ? (
                <div className="relative"><img src={uploads.selfie} alt="selfie" className="w-full h-40 object-contain rounded-xl bg-black/30" /><button onClick={() => setUploads(p => ({ ...p, selfie: '' }))} className="absolute top-2 right-2 p-1 bg-[#ff4c56]/80 rounded-full text-white"><X size={14} /></button></div>
              ) : (
                <div className="border-2 border-dashed border-[var(--border-color)] rounded-xl p-6 text-center hover:border-[var(--accent-primary)]/50 transition-colors relative">
                  {!isNativeCameraAvailable() && <input type="file" accept="image/*" onChange={e => handleFile('selfie', e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />}
                  <Camera size={24} className="text-[var(--text-muted)] mx-auto mb-2" />
                  <p className="text-xs text-[var(--text-secondary)]">{t('kycHoldDocument')}</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1">{t('kycBothVisible')}</p>
                  {isNativeCameraAvailable() && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => handleNativeCapture('selfie', CameraSource.Camera)} className="btn-primary py-2 text-xs">{t('kycCamera')}</button>
                      <button type="button" onClick={() => handleNativeCapture('selfie', CameraSource.Photos)} className="btn-secondary py-2 text-xs">{t('kycGallery')}</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* ─── STEP 5: REVIEW ─── */}
      {step === 5 && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <h3 className="font-bold text-sm flex items-center gap-2"><CheckCircle size={16} className="text-[var(--accent-primary)]" /> {t('kycReviewInfo')}</h3>
            <div className="bg-white/[0.03] rounded-xl p-4 space-y-2 text-sm">
              <p className="text-xs font-bold text-[var(--accent-primary)] uppercase tracking-wider">{t('kycPersonalSectionLabel')}</p>
              <div className="grid grid-cols-2 gap-2 text-xs"><span className="text-[var(--text-muted)]">{t('kycNameLabel')}</span><span>{personal.firstName} {personal.lastName}</span></div>
              <div className="grid grid-cols-2 gap-2 text-xs"><span className="text-[var(--text-muted)]">{t('kycDobLabel')}</span><span>{personal.dob}</span></div>
              <div className="grid grid-cols-2 gap-2 text-xs"><span className="text-[var(--text-muted)]">{t('kycNationalityLabel')}</span><span>{personal.nationality}</span></div>
              <div className="grid grid-cols-2 gap-2 text-xs"><span className="text-[var(--text-muted)]">{t('kycGenderLabel')}</span><span>{personal.gender || t('teamNA')}</span></div>
            </div>
            <div className="bg-white/[0.03] rounded-xl p-4 space-y-2 text-sm">
              <p className="text-xs font-bold text-[var(--accent-primary)] uppercase tracking-wider">{t('kycAddressSectionLabel')}</p>
              <div className="grid grid-cols-2 gap-2 text-xs"><span className="text-[var(--text-muted)]">{t('kycCountryLabel')}</span><span>{address.country}</span></div>
              <div className="grid grid-cols-2 gap-2 text-xs"><span className="text-[var(--text-muted)]">{t('kycCityLabel')}</span><span>{address.city}</span></div>
              <div className="grid grid-cols-2 gap-2 text-xs"><span className="text-[var(--text-muted)]">{t('kycStreetLabel')}</span><span>{address.street}</span></div>
              <div className="grid grid-cols-2 gap-2 text-xs"><span className="text-[var(--text-muted)]">{t('kycPostalLabel')}</span><span>{address.postalCode || t('teamNA')}</span></div>
            </div>
            <div className="bg-white/[0.03] rounded-xl p-4 space-y-2 text-sm">
              <p className="text-xs font-bold text-[var(--accent-primary)] uppercase tracking-wider">{t('kycDocumentSectionLabel')}</p>
              <div className="grid grid-cols-2 gap-2 text-xs"><span className="text-[var(--text-muted)]">{t('kycTypeLabel')}</span><span className="capitalize">{docType === 'id_card' ? t('kycIdCard') : docType === 'drivers_license' ? t('kycDriversLicense') : t('kycPassport')}</span></div>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {uploads.doc1 && <img src={uploads.doc1} alt="" className="h-16 object-cover rounded" />}
                {uploads.doc2 && <img src={uploads.doc2} alt="" className="h-16 object-cover rounded" />}
                {uploads.selfie && <img src={uploads.selfie} alt="" className="h-16 object-cover rounded" />}
              </div>
            </div>
            {kycError && <p className="text-xs text-[#ffd700] bg-[#ffd700]/10 border border-[#ffd700]/20 rounded-xl p-3">{kycError}</p>}
            <button onClick={handleSubmit} disabled={kycSubmitting} className="btn-primary w-full py-4 disabled:opacity-60">{kycSubmitting ? t('kycSubmitting') : t('kycSubmitForReview')}</button>
          </div>
        </motion.div>
      )}

      {/* ─── NAV BUTTONS ─── */}
      {step < 5 && (
        <div className="flex gap-3 mt-6">
          {step > 1 && <button onClick={() => setStep(s => s - 1)} className="flex-1 py-3 rounded-xl bg-white/5 text-white font-medium hover:bg-white/10 transition-colors">{t('kycBack')}</button>}
          <button onClick={() => setStep(s => s + 1)} disabled={!canNext()} className={`flex-1 py-3 rounded-xl font-medium transition-colors ${canNext() ? 'bg-[var(--accent-primary)] text-black hover:bg-[var(--accent-primary)]/90' : 'bg-white/10 text-[var(--text-muted)] cursor-not-allowed'}`}>{step === 4 ? t('kycReviewBtn') : t('kycNext')}</button>
        </div>
      )}

      <div className="h-8" />
    </div>
  );
}
