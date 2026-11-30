import { useEffect, useState } from 'react';
import { apiFetch } from '@/services/http';

// null means unavailable, never silently report zero when the API fails.
export function usePendingCount(kind: 'training' | 'forms') {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let disposed = false;
    let loading = false;
    const refresh = async () => {
      if (loading) return;
      loading = true;
      try {
        const result = await apiFetch<{ count: number }>(kind === 'training' ? '/admin/training/pending-count' : '/forms/admin/pending-count', { admin: true });
        if (!disposed) setCount(result.count);
      } catch { if (!disposed) setCount(null); }
      finally { loading = false; }
    };
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    window.addEventListener('marketflow:admin-transactions-refresh', refresh);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('marketflow:admin-transactions-refresh', refresh);
    };
  }, [kind]);
  return count;
}
