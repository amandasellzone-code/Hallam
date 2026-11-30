import { accountLocalStorage } from '@/services/account-context';
import type { MFTransaction } from '@/data/store';
import type { User } from '@/types';

export function getStoredPaymentMethods(): any[] {
  try {
    const saved = accountLocalStorage.getItem('mf_user_payment_methods');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function parseTransactionDetails(details: unknown): any {
  if (!details) return {};
  if (typeof details !== 'string') return details;
  try {
    return JSON.parse(details);
  } catch {
    return { raw: details };
  }
}

export function mapBackendTransaction(tx: any, fallbackUser?: User | null): MFTransaction {
  const details = parseTransactionDetails(tx.details || tx.methodDetails);
  const txUser = tx.user || {};
  const type = tx.type === 'withdrawal' ? 'withdrawal' : tx.type === 'demand_payment' ? 'demand_payment' : 'deposit';
  const amount = Number(tx.amount) || 0;
  const method = tx.method || details.method || details.type || '';
  const userName = txUser.username || txUser.name || tx.userName || fallbackUser?.username || fallbackUser?.name || '';
  const email = txUser.email || tx.email || fallbackUser?.email || '';

  return {
    id: tx.id || `tx-${type}-${Date.now()}`,
    userId: tx.userId || txUser.id || fallbackUser?.id || '',
    userName,
    email,
    type,
    status: tx.status || 'pending',
    amount,
    description: tx.description || `${type === 'deposit' ? 'Deposit' : type === 'withdrawal' ? 'Withdrawal' : 'Order payment'}${method ? ` via ${method}` : ''}`,
    proofImage: tx.proofUrl || tx.proofImage || '',
    txHash: tx.txHash || details.txHash || '',
    method,
    methodDetails: details,
    createdAt: tx.createdAt || new Date().toISOString(),
    updatedAt: tx.updatedAt,
    offerId: details.tradeId || details.offerId || details.opportunityId,
    offerTitle: details.title || details.offerTitle,
    grossProfit: Number(details.grossProfit) || undefined,
    platformFee: Number(details.platformFee) || undefined,
    netProfit: Number(details.netProfit) || undefined,
  };
}

export function mergeTransactionLists(...lists: MFTransaction[][]): MFTransaction[] {
  const merged = new Map<string, MFTransaction>();
  lists.flat().forEach((tx) => {
    if (!tx?.id) return;
    merged.set(tx.id, { ...(merged.get(tx.id) || {} as MFTransaction), ...tx });
  });
  return Array.from(merged.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function isBackendTransactionId(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
