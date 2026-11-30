import { accountSessionStorage } from '@/services/account-context';
import { useCallback, useEffect, useState } from 'react';
import type { User } from '@/types';
import type { MFTransaction } from '@/data/store';
import { getUserTransactions } from '@/data/store';
import { api } from '@/lib/api';
import { mapBackendTransaction, mergeTransactionLists } from '@/features/wallet/services/transaction.service';

interface UseWalletTransactionsResult {
  transactions: MFTransaction[];
  pendingTransactions: MFTransaction[];
  setRemoteTransactions: React.Dispatch<React.SetStateAction<MFTransaction[]>>;
  loadWalletTransactions: () => Promise<void>;
}

export function useWalletTransactions(user: User | null): UseWalletTransactionsResult {
  const [remoteTransactions, setRemoteTransactions] = useState<MFTransaction[]>([]);
  const isCaptureUser = String(user?.id || '').startsWith('capture-');

  const getCaptureWalletTransactions = useCallback(() => {
    if (!user || !isCaptureUser) return [];
    const memberId = String(user.id).replace(/^capture-/, '');
    try {
      const stored = accountSessionStorage.getItem(`mf_capture_wallet_${memberId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      // Capture wallet history is intentionally isolated from real wallet data.
    }
    return Array.isArray(user.captureWalletTransactions) ? user.captureWalletTransactions : [];
  }, [isCaptureUser, user]);

  const loadWalletTransactions = useCallback(async () => {
    if (!user) return;
    if (isCaptureUser) {
      setRemoteTransactions(getCaptureWalletTransactions());
      return;
    }
    try {
      const data = await api.getTransactions();
      const mapped: MFTransaction[] = Array.isArray(data)
        ? data.map((tx: any) => mapBackendTransaction(tx, user))
        : [];
      setRemoteTransactions(mapped);
    } catch {
      // Deposits and withdrawals are server-authoritative and must never be
      // presented as submitted when the API is unavailable.
      setRemoteTransactions([]);
    }
  }, [user?.id, isCaptureUser, getCaptureWalletTransactions]);

  useEffect(() => {
    loadWalletTransactions();
  }, [loadWalletTransactions]);

  // Merge remote + local transactions, deduplicated
  const localTransactions = user && !isCaptureUser
    ? getUserTransactions(user.id).filter(tx => tx.type !== 'deposit' && tx.type !== 'withdrawal')
    : [];
  const transactions = mergeTransactionLists(remoteTransactions, localTransactions);

  const pendingTransactions = transactions.filter(
    (tx: MFTransaction) => tx.status === 'pending'
  );

  return {
    transactions,
    pendingTransactions,
    setRemoteTransactions,
    loadWalletTransactions,
  };
}
