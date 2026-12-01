import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';

export default function PasswordChangeConfirmPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Confirming your password update...');

  useEffect(() => {
    const confirmPasswordUpdate = async () => {
      try {
        const hashQuery = window.location.hash.includes('?')
          ? window.location.hash.split('?')[1]
          : '';
        const params = new URLSearchParams(hashQuery || window.location.search);
        const token = params.get('token');

        if (!token) {
          setStatus('error');
          setMessage('Password confirmation token is missing.');
          return;
        }

        const result = await api.confirmPasswordChange(token);
        setStatus('success');
        setMessage(result?.message || 'Your password has been updated. You can now sign in with your new password.');
      } catch (error) {
        setStatus('error');
        setMessage(error instanceof Error ? error.message : 'Password confirmation failed.');
      }
    };

    confirmPasswordUpdate();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[var(--bg-primary)] text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#221d21] p-6 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/5">
          {status === 'loading' && <Loader2 className="animate-spin text-[var(--accent-primary)]" size={28} />}
          {status === 'success' && <CheckCircle className="text-[#00f5be]" size={28} />}
          {status === 'error' && <AlertTriangle className="text-[#ff4c56]" size={28} />}
        </div>

        <h1 className="text-xl font-bold mb-2">
          {status === 'loading' && 'Confirming Password'}
          {status === 'success' && 'Password Updated'}
          {status === 'error' && 'Confirmation Failed'}
        </h1>

        <p className="text-sm text-[var(--text-secondary)] mb-5">
          {message}
        </p>

        <button
          onClick={() => navigate('/login')}
          className="w-full rounded-xl bg-[var(--accent-primary)] py-3 text-sm font-bold text-black hover:opacity-90"
        >
          Go to Login
        </button>
      </div>
    </div>
  );
}
