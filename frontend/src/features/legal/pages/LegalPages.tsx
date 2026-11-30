import { accountLocalStorage } from '@/services/account-context';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import { PROFESSIONAL_PRIVACY_DEFAULT, PROFESSIONAL_TERMS_DEFAULT, parseLegalSections } from '@/features/legal/services/legal-content';
import { useSafeBack } from '@/hooks/useSafeBack';

export function PrivacyPolicyPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');
  const [privacyText, setPrivacyText] = useState(PROFESSIONAL_PRIVACY_DEFAULT);

  useEffect(() => {
    try {
      const raw = accountLocalStorage.getItem('mf_platform_settings');
      if (raw) {
        const s = JSON.parse(raw);
        if (s.privacyText) setPrivacyText(s.privacyText);
      }
    } catch { /* ignore */ }
  }, []);

  const sections = parseLegalSections(privacyText);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5">
          <ChevronLeft size={20} className="text-[var(--text-secondary)]" />
        </button>
        <h1 className="text-xl font-bold">Privacy Policy</h1>
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-3xl space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
        {sections.map((section, i) => (
          <div key={i} className="glass-card p-4">
            <h3 className="text-sm font-bold text-white mb-2">{i + 1}. {section.title}</h3>
            <p className="whitespace-pre-line">{section.content}</p>
          </div>
        ))}
        <p className="text-center text-[var(--text-muted)] pt-2">© 2026 Hallam Station. All rights reserved.</p>
      </motion.div>
    </div>
  );
}



export function TermsOfServicePage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/dashboard');
  const [termsText, setTermsText] = useState(PROFESSIONAL_TERMS_DEFAULT);

  useEffect(() => {
    try {
      const raw = accountLocalStorage.getItem('mf_platform_settings');
      if (raw) {
        const s = JSON.parse(raw);
        if (s.termsText) setTermsText(s.termsText);
      }
    } catch { /* ignore */ }
  }, []);

  const sections = parseLegalSections(termsText);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-4 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={safeBack} className="p-2 -ml-2 rounded-lg hover:bg-white/5"><ChevronLeft size={20} className="text-[var(--text-secondary)]" /></button>
        <h1 className="text-xl font-bold">Terms of Service</h1>
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-3xl space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
        {sections.map((s, i) => (
          <div key={i} className="glass-card p-4">
            <h3 className="text-sm font-bold text-white mb-2">{i + 1}. {s.title}</h3>
            <p className="whitespace-pre-line">{s.content}</p>
          </div>
        ))}
        <p className="text-center text-[var(--text-muted)] pt-2">© 2026 Hallam Station. All rights reserved.</p>
      </motion.div>
    </div>
  );
}
