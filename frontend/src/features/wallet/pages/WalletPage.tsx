import { accountLocalStorage, accountSessionStorage } from '@/services/account-context';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import QRCode from 'qrcode';
import { AlertTriangle, CheckCircle, Copy, DollarSign, Download, Receipt, Upload, X } from 'lucide-react';
import { z } from 'zod';
import type { MFTransaction } from '@/data/store';
import { isKYCVerified } from '@/data/store';
import { api } from '@/lib/api';
import { useApp } from '@/hooks/useApp';
import { useWalletTransactions } from '@/features/wallet/hooks/useWalletTransactions';
import { getStoredPaymentMethods, isBackendTransactionId, mapBackendTransaction, mergeTransactionLists } from '@/features/wallet/services/transaction.service';
import { BankConfigForm, CryptoConfigForm, MobileConfigForm } from '@/features/wallet/components/PaymentMethodForms';
import { tpl, useTranslation } from '@/hooks/useTranslation';

const USER_PAYOUT_METHOD_TYPES = [
  { id: 'crypto', name: 'Cryptocurrency', type: 'crypto', active: true },
  { id: 'mobile', name: 'Mobile Transfer', type: 'mobile', active: true },
  { id: 'bank', name: 'Bank Transfer', type: 'bank', active: true },
];

const WITHDRAWAL_CURRENCIES = [
  { code: 'USD', label: 'US Dollar', symbol: '$', rate: 1 },
  { code: 'EUR', label: 'Euro', symbol: '€', rate: 0.92 },
  { code: 'GBP', label: 'British Pound', symbol: '£', rate: 0.79 },
  { code: 'CAD', label: 'Canadian Dollar', symbol: 'C$', rate: 1.37 },
  { code: 'AUD', label: 'Australian Dollar', symbol: 'A$', rate: 1.52 },
  { code: 'CHF', label: 'Swiss Franc', symbol: 'CHF', rate: 0.9 },
  { code: 'NGN', label: 'Nigerian Naira', symbol: '₦', rate: 1500 },
  { code: 'AED', label: 'UAE Dirham', symbol: 'AED', rate: 3.67 },
];

const getWithdrawalCurrency = (code: string) => WITHDRAWAL_CURRENCIES.find(currency => currency.code === code) || WITHDRAWAL_CURRENCIES[0];

const formatConvertedWithdrawal = (usdAmount: number, currencyCode: string) => {
  const currency = getWithdrawalCurrency(currencyCode);
  const converted = Math.max(0, usdAmount * currency.rate);
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.code,
      minimumFractionDigits: ['NGN'].includes(currency.code) ? 0 : 2,
      maximumFractionDigits: ['NGN'].includes(currency.code) ? 0 : 2,
    }).format(converted);
  } catch {
    return `${currency.symbol} ${converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
};

const normalizePaymentType = (type: string) => type === 'mobile_money' ? 'mobile' : type;


const COIN_CATALOG = [
  { coin: 'USDT', name: 'Tether', badge: '₮', color: 'bg-[#00f5be]' },
  { coin: 'USDC', name: 'USD Coin', badge: '$', color: 'bg-[#0066ff]' },
  { coin: 'ETH', name: 'Ethereum', badge: '◇', color: 'bg-[#0047b3]/70' },
  { coin: 'BNB', name: 'BNB', badge: '◆', color: 'bg-[#ffd700]' },
  { coin: 'SOL', name: 'Solana', badge: 'S', color: 'bg-[#9130ff]' },
  { coin: 'BTC', name: 'Bitcoin', badge: '₿', color: 'bg-[#ffd700]' },
  { coin: 'TRX', name: 'TRON', badge: 'T', color: 'bg-[#ff4c56]' },
  { coin: 'XRP', name: 'XRP', badge: 'X', color: 'bg-[#878385]' },
  { coin: 'DOGE', name: 'Dogecoin', badge: 'Ð', color: 'bg-[#ffd700]' },
  { coin: 'LTC', name: 'Litecoin', badge: 'Ł', color: 'bg-[#878385]' },
  { coin: 'BCH', name: 'Bitcoin Cash', badge: 'B', color: 'bg-[#00f5be]' },
  { coin: 'ADA', name: 'Cardano', badge: 'A', color: 'bg-[#0047b3]' },
  { coin: 'AVAX', name: 'Avalanche', badge: 'A', color: 'bg-[#ff4c56]' },
  { coin: 'POL', name: 'Polygon', badge: 'P', color: 'bg-[#9130ff]' },
  { coin: 'DOT', name: 'Polkadot', badge: 'D', color: 'bg-[#ff4ba3]' },
  { coin: 'TON', name: 'Toncoin', badge: 'T', color: 'bg-[#06daf6]' },
  { coin: 'LINK', name: 'Chainlink', badge: 'L', color: 'bg-[#0058db]' },
  { coin: 'SHIB', name: 'Shiba Inu', badge: 'S', color: 'bg-[#ffd700]' },
  { coin: 'XLM', name: 'Stellar', badge: 'X', color: 'bg-[#4a4247]' },
  { coin: 'DAI', name: 'Dai', badge: 'D', color: 'bg-[#ffd700]' },
];

const normalizeCoin = (coin: unknown) => String(coin || '').trim().toUpperCase();

const emptyDepositForm = {
  amount: '',
  method: 'crypto',
  coin: '',
  network: '',
  destinationId: '',
  destinationLabel: '',
  destinationAddress: '',
  contractAddress: '',
  minimumDeposit: '',
  depositConfirmations: '',
  withdrawalUnlock: '',
};

const getAvailablePayoutTypes = (methods: any[]) => {
  const activeTypes = new Set(
    methods
      .filter((method: any) => method?.isActive !== false && method?.active !== false)
      .map((method: any) => normalizePaymentType(String(method?.type || '')))
  );
  return USER_PAYOUT_METHOD_TYPES.filter(method => activeTypes.has(method.type));
};

const getActivePaymentTypeSet = (methods: any[]) => new Set(
  methods.map((method: any) => normalizePaymentType(String(method?.type || '')))
);

const getUserScopedPaymentMethods = (methods: any[], user: any) => methods.filter((method: any) => (
  !user || method.userId === user.id || method.email === user.email || (!method.userId && !method.email)
));

const moneyString = (label: string, min: number) => z.string()
  .trim()
  .refine((value) => value.length > 0, `${label} is required`)
  .refine((value) => Number.isFinite(Number(value)), `Please enter a valid ${label.toLowerCase()}`)
  .refine((value) => Number(value) >= min, min === 10 ? 'Minimum deposit is $10' : `${label} must be at least $${min}`);

const depositSchema = z.object({
  amount: moneyString('Amount', 10),
  method: z.enum(['crypto', 'mobile', 'bank'], { message: 'Please select a payment method' }),
  destinationId: z.string().trim().min(1, 'Please select a deposit destination'),
  coin: z.string().trim().optional(),
  network: z.string().trim().optional(),
}).superRefine((data, ctx) => {
  if (data.method === 'crypto') {
    if (!data.coin) ctx.addIssue({ code: 'custom', path: ['coin'], message: 'Please select coin' });
    if (!data.network) ctx.addIssue({ code: 'custom', path: ['network'], message: 'Please select network' });
  }
});

const withdrawSchema = z.object({
  amount: moneyString('Withdrawal amount', 1),
  methodId: z.string().trim().min(1, 'Please select a withdrawal method'),
  payoutCurrency: z.string().trim().min(1, 'Please select payout currency'),
  twoFactorCode: z.string().trim().optional(),
});

const ZOD_MESSAGE_KEYS: Record<string, string> = {
  'Amount is required': 'walletMsgAmountRequired',
  'Please enter a valid amount': 'walletMsgInvalidAmount',
  'Minimum deposit is $10': 'walletMinDeposit10',
  'Withdrawal amount is required': 'walletMsgWithdrawalAmountRequired',
  'Please enter a valid withdrawal amount': 'walletMsgInvalidWithdrawalAmount',
  'Withdrawal amount must be at least $1': 'walletMsgWithdrawalAmountMin1',
  'Please select a payment method': 'walletZodSelectPaymentMethod',
  'Please select a deposit destination': 'walletZodSelectDestination',
  'Please select coin': 'walletZodSelectCoin',
  'Please select network': 'walletZodSelectNetwork',
  'Please select a withdrawal method': 'walletErrSelectWithdrawalMethod',
  'Please select payout currency': 'walletZodSelectPayoutCurrency',
};

const getZodError = (error: unknown, t: (key: string) => string) => {
  const message = error instanceof z.ZodError ? error.issues[0]?.message : undefined;
  if (!message) return t('walletZodInvalidFormData');
  const key = ZOD_MESSAGE_KEYS[message];
  return key ? t(key) : message;
};

export function WalletPage() {
  const { user, balance, addNotification, updateBalance } = useApp();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isCaptureUser = String(user?.id || '').startsWith('capture-');
  const [tab, setTab] = useState<'deposit' | 'withdraw' | 'history'>('deposit');
  const [depositForm, setDepositForm] = useState(emptyDepositForm);
  const [depositStep, setDepositStep] = useState<'method' | 'coin' | 'network' | 'address'>('method');
  const [selectedDepositCoin, setSelectedDepositCoin] = useState('');
  const [coinSearch, setCoinSearch] = useState('');
  const [cryptoWallets, setCryptoWallets] = useState<any[]>([]);
  const [cryptoWalletsLoading, setCryptoWalletsLoading] = useState(true);
  const [depositQr, setDepositQr] = useState('');
  const [withdrawForm, setWithdrawForm] = useState({ amount: '', methodId: '', payoutCurrency: 'USD', twoFactorCode: '' });
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<{ id: string; type: string; name: string } | null>(null);

  // ✅ User's own saved withdrawal destinations (local, per user)
  const [allPaymentMethods, setAllPaymentMethods] = useState<any[]>([]);

  const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false);
  const [paymentAddType, setPaymentAddType] = useState<'crypto' | 'mobile' | 'bank' | ''>('');
  const [availablePayoutTypes, setAvailablePayoutTypes] = useState<any[]>([]);
  const [platformTwoFactorRequired, setWithdrawalTwoFactorRequired] = useState(true);
  const withdrawalTwoFactorRequired = !user?.isMentorAccount && platformTwoFactorRequired;
  const [depositProof, setDepositProof] = useState<File | null>(null);
  const [loadingPayoutTypes, setLoadingPayoutTypes] = useState(true);
  const [depositSubmitting, setDepositSubmitting] = useState(false);
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false);
  const [dailyScoreLoading, setDailyScoreLoading] = useState(false);
  const [dailyScoreValue, setDailyScoreValue] = useState(0);
  const {
    setRemoteTransactions,
    loadWalletTransactions,
    transactions,
    pendingTransactions,
  } = useWalletTransactions(user);

  // User's saved withdrawal methods, filtered to this account
  const savedMethods = getUserScopedPaymentMethods(allPaymentMethods, user);
  const activePaymentTypes = useMemo(() => getActivePaymentTypeSet(availablePayoutTypes), [availablePayoutTypes]);
  const visibleSavedMethods = savedMethods.filter((m: any) => activePaymentTypes.has(normalizePaymentType(String(m.type || ''))));
  const frozenBalance = Math.max(0, Number(user?.frozenBalance) || 0);
  const withdrawableBalance = Math.max(0, (Number(balance) || 0) - frozenBalance);
  const dailyScoreComplete = dailyScoreValue >= 100;
  const withdrawalLockedByScore = !dailyScoreComplete;
  const withdrawalUsdAmount = Number(withdrawForm.amount) || 0;
  const selectedWithdrawalCurrency = getWithdrawalCurrency(withdrawForm.payoutCurrency);
  const estimatedPayout = formatConvertedWithdrawal(withdrawalUsdAmount, withdrawForm.payoutCurrency);

  const loadBackendUserMethods = useCallback(async () => {
    if (!user) {
      setAllPaymentMethods([]);
      return;
    }
    if (isCaptureUser) {
      setAllPaymentMethods([
        {
          id: 'capture-crypto-usdc',
          userId: user.id,
          type: 'crypto',
          coin: 'USDC',
          network: 'ERC20',
          address: '0xCaptureWallet000000000000000000000000000001',
          label: 'Capture USDC ERC20',
        },
        {
          id: 'capture-bank',
          userId: user.id,
          type: 'bank',
          bank: 'Capture Bank',
          accountNumber: '**** 2048',
          label: 'Capture bank payout',
        },
      ]);
      return;
    }
    try {
      const methods = await api.getPaymentMethods();
      const list = Array.isArray(methods) ? methods : [];
      setAllPaymentMethods(list);
      accountLocalStorage.setItem('mf_user_payment_methods', JSON.stringify(list));
    } catch (error) {
      const cached = getUserScopedPaymentMethods(getStoredPaymentMethods(), user);
      if (cached.length > 0) {
        setAllPaymentMethods(cached);
        return;
      }
      throw error;
    }
  }, [user, isCaptureUser]);

  const refreshDailyScore = useCallback(async () => {
    if (!user) {
      setDailyScoreValue(0);
      return;
    }
    if (isCaptureUser) {
      setDailyScoreValue(Math.max(0, Math.min(100, Number((user as any).dailyScore) || 0)));
      return;
    }
    setDailyScoreLoading(true);
    try {
      const performance = await api.getMyPerformance();
      setDailyScoreValue(Math.max(0, Math.min(100, Number(performance?.dailyScore?.score) || 0)));
    } catch {
      setDailyScoreValue(0);
    } finally {
      setDailyScoreLoading(false);
    }
  }, [user, isCaptureUser]);

  useEffect(() => {
    refreshDailyScore();
    window.addEventListener('focus', refreshDailyScore);
    window.addEventListener('marketflow:account-refresh', refreshDailyScore);
    return () => {
      window.removeEventListener('focus', refreshDailyScore);
      window.removeEventListener('marketflow:account-refresh', refreshDailyScore);
    };
  }, [refreshDailyScore]);

  // ✅ Single async refresh for user-owned withdrawal destinations only.
  // Admin-created payment methods are platform deposit destinations and stay in the Deposit tab.
  const refreshPaymentMethods = useCallback(async () => {
    try {
      await loadBackendUserMethods();
      setError('');
    } catch {
      setError(t('walletErrLoadMethods'));
    }

    try {
      if (isCaptureUser) {
        setAvailablePayoutTypes(USER_PAYOUT_METHOD_TYPES);
        setWithdrawalTwoFactorRequired(false);
        return;
      }
      const methods = await api.getPublicPayoutMethodTypes();
      setAvailablePayoutTypes(getAvailablePayoutTypes(Array.isArray(methods) ? methods : []));
    } catch {
      const cachedTypes = getUserScopedPaymentMethods(getStoredPaymentMethods(), user).map((method: any) => normalizePaymentType(String(method.type || '')));
      setAvailablePayoutTypes(USER_PAYOUT_METHOD_TYPES.filter(method => cachedTypes.includes(method.type)));
    } finally {
      setLoadingPayoutTypes(false);
    }

    try {
      const settings = await api.getPublicPlatformSettings();
      setWithdrawalTwoFactorRequired(settings?.withdrawalTwoFactorRequired !== false);
    } catch {
      setWithdrawalTwoFactorRequired(true);
    }
  }, [loadBackendUserMethods, isCaptureUser, user]);

  const saveCaptureWalletTransactions = (updater: (items: MFTransaction[]) => MFTransaction[]) => {
    if (!user || !isCaptureUser) return [] as MFTransaction[];
    const memberId = String(user.id).replace(/^capture-/, '');
    let current: MFTransaction[] = [];
    try {
      const stored = accountSessionStorage.getItem(`mf_capture_wallet_${memberId}`);
      current = stored ? JSON.parse(stored) : (Array.isArray((user as any).captureWalletTransactions) ? (user as any).captureWalletTransactions : []);
    } catch {
      current = Array.isArray((user as any).captureWalletTransactions) ? (user as any).captureWalletTransactions : [];
    }
    const next = updater(Array.isArray(current) ? current : []);
    try {
      accountSessionStorage.setItem(`mf_capture_wallet_${memberId}`, JSON.stringify(next));
    } catch {
      // Capture storage is optional.
    }
    setRemoteTransactions(next);
    return next;
  };

  // Load on mount + react to localStorage changes in real time
  useEffect(() => {
    refreshPaymentMethods();
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void refreshPaymentMethods();
    };
    const refreshSavedMethods = (event: StorageEvent | Event) => {
      if (!(event instanceof StorageEvent) || event.key === 'mf_user_payment_methods') {
        void refreshPaymentMethods();
      }
    };
    const interval = window.setInterval(refreshIfVisible, 30000);
    window.addEventListener('focus', refreshIfVisible);
    window.addEventListener('marketflow:account-refresh', refreshIfVisible);
    window.addEventListener('storage', refreshSavedMethods);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshIfVisible);
      window.removeEventListener('marketflow:account-refresh', refreshIfVisible);
      window.removeEventListener('storage', refreshSavedMethods);
    };
  }, [refreshPaymentMethods]);

  useEffect(() => {
    const selectedStillVisible = selectedMethod && visibleSavedMethods.some((method: any) => method.id === selectedMethod.id);
    if (selectedMethod && (!selectedStillVisible || !activePaymentTypes.has(normalizePaymentType(selectedMethod.type)))) {
      setSelectedMethod(null);
      setWithdrawForm(prev => ({ ...prev, methodId: '' }));
      return;
    }
    if (!selectedMethod && visibleSavedMethods.length > 0) {
      const firstMethod = visibleSavedMethods[0];
      setSelectedMethod(firstMethod);
      setWithdrawForm(prev => ({ ...prev, methodId: firstMethod.id }));
    }
  }, [activePaymentTypes, selectedMethod, visibleSavedMethods]);

  const openPaymentMethodModal = () => {
    setError('');
    setPaymentAddType('');
    setShowPaymentMethodModal(true);
  };

  const closePaymentMethodModal = () => {
    setPaymentAddType('');
    setShowPaymentMethodModal(false);
  };

  const handlePaymentMethodSaved = () => {
    refreshPaymentMethods();
    setPaymentAddType('');
    setShowPaymentMethodModal(false);
    setTab('withdraw');
    setSuccessMsg(t('walletSuccessMethodAdded'));
    setShowSuccess(true);
    addNotification({
      type: 'success',
      title: t('walletNotifMethodAddedTitle'),
      message: t('walletNotifMethodAddedMsg'),
    });
    setTimeout(() => setShowSuccess(false), 5000);
  };

  const pendingTx = pendingTransactions;

  useEffect(() => {
    let cancelled = false;
    setCryptoWalletsLoading(true);
    api.getPublicPaymentMethods()
      .then((all: any[]) => {
        if (cancelled) return;
        const activeCryptoWallets = Array.isArray(all)
          ? all.filter((wallet: any) => (
              wallet?.isActive !== false
              && normalizePaymentType(String(wallet?.type || '')) === 'crypto'
              && String(wallet?.address || '').trim()
            ))
          : [];
        setCryptoWallets(activeCryptoWallets);
      })
      .catch(() => {
        if (!cancelled) setCryptoWallets([]);
      })
      .finally(() => {
        if (!cancelled) setCryptoWalletsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const cryptoWalletsByCoin = useMemo(() => {
    const grouped = new Map<string, any[]>();
    cryptoWallets.forEach((wallet: any) => {
      const coin = normalizeCoin(wallet?.coin);
      if (!coin) return;
      grouped.set(coin, [...(grouped.get(coin) || []), wallet]);
    });
    return grouped;
  }, [cryptoWallets]);

  const filteredCoinCatalog = useMemo(() => {
    const search = coinSearch.trim().toLowerCase();
    if (!search) return COIN_CATALOG;
    return COIN_CATALOG.filter(coin => (
      coin.coin.toLowerCase().includes(search)
      || coin.name.toLowerCase().includes(search)
    ));
  }, [coinSearch]);

  const selectedCoinWallets = useMemo(() => (
    cryptoWalletsByCoin.get(selectedDepositCoin) || []
  ), [cryptoWalletsByCoin, selectedDepositCoin]);

  const resetDepositSelection = useCallback((amount = depositForm.amount) => {
    setDepositForm({ ...emptyDepositForm, amount });
    setSelectedDepositCoin('');
    setCoinSearch('');
    setDepositStep('method');
  }, [depositForm.amount]);

  const selectDepositWallet = useCallback((wallet: any) => {
    const coin = normalizeCoin(wallet?.coin);
    setDepositForm(prev => ({
      ...prev,
      method: 'crypto',
      coin,
      network: wallet?.network || '',
      destinationId: wallet?.id || `${coin}-${wallet?.network || 'network'}`,
      destinationLabel: wallet?.label || `${coin || 'Crypto'} ${wallet?.network || ''}`.trim(),
      destinationAddress: wallet?.address || '',
      contractAddress: wallet?.contractAddress || '',
      minimumDeposit: wallet?.minimumDeposit || '',
      depositConfirmations: wallet?.depositConfirmations || '',
      withdrawalUnlock: wallet?.withdrawalUnlock || '',
    }));
    setDepositStep('address');
  }, []);

  const getCleanDepositAddress = useCallback(() => (
    String(depositForm.destinationAddress || '').replace(/\s+/g, '').trim()
  ), [depositForm.destinationAddress]);

  useEffect(() => {
    let cancelled = false;
    const address = getCleanDepositAddress();
    if (!address) {
      setDepositQr('');
      return;
    }
    QRCode.toDataURL(address, {
      width: 220,
      margin: 1,
      color: {
        dark: '#231e22',
        light: '#ffffff',
      },
    }).then((url) => {
      if (!cancelled) setDepositQr(url);
    }).catch(() => {
      if (!cancelled) setDepositQr('');
    });
    return () => {
      cancelled = true;
    };
  }, [getCleanDepositAddress]);

  const copyToClipboard = async (text: string) => {
    const cleanText = String(text || '').replace(/\s+/g, '').trim();
    if (!cleanText) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(cleanText);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = cleanText;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setSuccessMsg(tpl(t('walletAddressCopied'), { value: `${cleanText.slice(0, 8)}...${cleanText.slice(-6)}` }));
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
  };

  const shareDepositAddress = async () => {
    const address = getCleanDepositAddress();
    if (!address) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: `Deposit ${depositForm.coin || 'Crypto'}`, text: address });
        return;
      } catch {
        // Fall back to copy below.
      }
    }
    await copyToClipboard(address);
  };

  const handleDeposit = async () => {
    if (depositSubmitting) return;
    setError('');
    const captureDepositForm = isCaptureUser && depositForm.method
      ? {
          ...depositForm,
          destinationId: depositForm.destinationId || `capture-${depositForm.method}`,
          destinationLabel: depositForm.destinationLabel || 'Capture destination',
          coin: depositForm.method === 'crypto' ? (depositForm.coin || 'USDC') : depositForm.coin,
          network: depositForm.method === 'crypto' ? (depositForm.network || 'ERC20') : depositForm.network,
        }
      : depositForm;
    const parsed = depositSchema.safeParse(captureDepositForm);
    if (!parsed.success) {
      setError(getZodError(parsed.error, t));
      return;
    }
    const amount = Number(captureDepositForm.amount);
    const methodLabel = captureDepositForm.method === 'crypto'
      ? `${captureDepositForm.coin} (${captureDepositForm.network})`
      : captureDepositForm.method === 'bank' ? 'Bank Transfer' : 'Mobile Transfer';
    const methodDetails = {
      type: captureDepositForm.method,
      coin: captureDepositForm.coin,
      network: captureDepositForm.network,
      destinationId: captureDepositForm.destinationId,
      destinationLabel: captureDepositForm.destinationLabel,
      destinationAddress: captureDepositForm.destinationAddress,
      contractAddress: captureDepositForm.contractAddress,
      minimumDeposit: captureDepositForm.minimumDeposit,
      depositConfirmations: captureDepositForm.depositConfirmations,
      withdrawalUnlock: captureDepositForm.withdrawalUnlock,
    };
    setDepositSubmitting(true);
    try {
      if (isCaptureUser && user) {
        const tx: MFTransaction = {
          id: `capture-deposit-${Date.now()}`,
          userId: user.id,
          userName: user.username || user.name || 'Capture User',
          email: user.email,
          type: 'deposit',
          status: 'approved',
          amount,
          method: methodLabel,
          methodDetails,
          description: 'Approved capture deposit',
          createdAt: new Date().toISOString(),
        };
        saveCaptureWalletTransactions(prev => mergeTransactionLists([tx], prev));
        updateBalance(amount);
        setSuccessMsg(t('walletSuccessCaptureDeposit'));
        resetDepositSelection('');
        setShowSuccess(true);
        setTab('history');
        setTimeout(() => setShowSuccess(false), 5000);
        return;
      }
      let proofUrl: string | undefined;
      if (depositProof) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(depositProof.type) || depositProof.size > 2 * 1024 * 1024) throw new Error(t('walletErrImageType'));
        const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error(t('walletErrReadScreenshot'))); reader.readAsDataURL(depositProof); });
        const uploaded = await api.uploadDepositProof(dataUrl);
        proofUrl = uploaded.proofUrl;
      }
      const saved = await api.deposit({
        proofUrl,
        amount,
        method: methodLabel,
        details: JSON.stringify(methodDetails),
      });
      if (
        !saved
        || !isBackendTransactionId(String(saved.id || ''))
        || saved.type !== 'deposit'
        || saved.status !== 'pending'
      ) {
        throw new Error(t('walletErrDepositUnconfirmed'));
      }
      const mapped = mapBackendTransaction(saved, user);
      setRemoteTransactions(prev => mergeTransactionLists([mapped], prev));
      await loadWalletTransactions();
      setDepositProof(null);
      setSuccessMsg(t('walletSuccessDepositSubmitted'));
      addNotification({
        type: 'success',
        title: t('walletNotifDepositTitle'),
        message: tpl(t('walletNotifDepositMsg'), { amount: `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` }),
      });
      resetDepositSelection('');
      setShowSuccess(true);
      setTab('history');
      setTimeout(() => setShowSuccess(false), 5000);
    } catch (err) {
      setError(err instanceof Error
        ? tpl(t('walletErrDepositFailedWithReason'), { reason: err.message })
        : t('walletErrDepositFailedGeneric'));
    } finally {
      setDepositSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (withdrawSubmitting) return;
    setError('');
    if (!user) { setError(t('walletErrLoginAgain')); return; }
    if (!isKYCVerified(user)) { setError(t('walletErrKycRequired')); return; }
    if (!dailyScoreComplete) { setError(tpl(t('walletErrDailyScoreRequired'), { value: dailyScoreValue })); return; }
    if (withdrawalTwoFactorRequired && !isCaptureUser && !user.twoFactorEnabled) { setError(t('walletErrEnable2fa')); return; }
    if (withdrawalTwoFactorRequired && !isCaptureUser && !withdrawForm.twoFactorCode.trim()) { setError(t('walletErrEnter2faCode')); return; }
    const parsed = withdrawSchema.safeParse(withdrawForm);
    if (!parsed.success) {
      setError(getZodError(parsed.error, t));
      return;
    }
    const amount = Number(parsed.data.amount);
    if (amount > withdrawableBalance) { setError(tpl(t('walletErrInsufficientBalance'), { value: `$${withdrawableBalance.toLocaleString()}` })); return; }
    if (!selectedMethod) { setError(t('walletErrSelectWithdrawalMethod')); return; }
    const methodLabel = selectedMethod.type === 'crypto'
      ? `${(selectedMethod as any).coin || 'Crypto'} (${(selectedMethod as any).network || 'Network'})`
      : selectedMethod.type === 'mobile'
        ? `${(selectedMethod as any).operator || 'Mobile Transfer'}`
        : `${(selectedMethod as any).bank || 'Bank Transfer'}`;
    const methodDetails = {
      ...selectedMethod,
      balanceReserved: true,
      payoutCurrency: withdrawForm.payoutCurrency,
      exchangeRate: selectedWithdrawalCurrency.rate,
      estimatedReceiveAmount: Number((amount * selectedWithdrawalCurrency.rate).toFixed(2)),
      estimatedReceiveLabel: estimatedPayout,
    };
    setWithdrawSubmitting(true);
    try {
      if (isCaptureUser) {
        const tx: MFTransaction = {
          id: `capture-withdrawal-${Date.now()}`,
          userId: user.id,
          userName: user.username || user.name || 'Capture User',
          email: user.email,
          type: 'withdrawal',
          status: 'approved',
          amount,
          method: methodLabel,
          methodDetails,
          description: 'Approved capture withdrawal',
          createdAt: new Date().toISOString(),
        };
        saveCaptureWalletTransactions(prev => mergeTransactionLists([tx], prev));
        updateBalance(-amount);
        setWithdrawForm({ amount: '', methodId: '', payoutCurrency: 'USD', twoFactorCode: '' });
        setSelectedMethod(null);
        setSuccessMsg(tpl(t('walletSuccessCaptureWithdrawal'), { amount: `$${amount.toLocaleString()}` }));
        setShowSuccess(true);
        setTab('history');
        setTimeout(() => setShowSuccess(false), 5000);
        return;
      }
      const saved = await api.withdraw({
        amount,
        method: methodLabel,
        details: JSON.stringify(methodDetails),
        twoFactorCode: withdrawalTwoFactorRequired ? withdrawForm.twoFactorCode.trim() : undefined,
      });
      if (
        !saved
        || !isBackendTransactionId(String(saved.id || ''))
        || saved.type !== 'withdrawal'
        || saved.status !== 'pending'
      ) {
        throw new Error(t('walletErrWithdrawalUnconfirmed'));
      }
      const mapped = mapBackendTransaction(saved, user);
      setRemoteTransactions(prev => mergeTransactionLists([mapped], prev));
      updateBalance(-amount);
      setWithdrawForm({ amount: '', methodId: '', payoutCurrency: 'USD', twoFactorCode: '' });
      setSelectedMethod(null);
      setSuccessMsg(tpl(t('walletSuccessWithdrawalSubmitted'), { amount: `$${amount.toLocaleString()}` }));
      addNotification({
        type: 'warning',
        title: t('walletNotifWithdrawalTitle'),
        message: tpl(t('walletNotifWithdrawalMsg'), { amount: `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` }),
      });
      setShowSuccess(true);
      setTab('history');
      setTimeout(() => setShowSuccess(false), 5000);
      loadWalletTransactions();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('walletErrWithdrawalFailed'));
      return;
    } finally {
      setWithdrawSubmitting(false);
    }
  };

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Balance */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="glass-card p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary)]/20 flex items-center justify-center">
              <DollarSign size={20} className="text-[var(--accent-primary)]" />
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)]">{t('dashAvailableBalance')}</p>
              <p className={`text-2xl font-bold ${balance < 0 ? 'text-[#ff4c56]' : ''}`}>${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
              {balance < 0 && <p className="mt-1 text-[10px] font-semibold text-[#ff4c56]">{t('walletBalanceLockedNote')}</p>}
            </div>
          </div>
          {pendingTx.length > 0 && (
            <p className="text-[10px] text-[#ffd700] mt-2">{tpl(t('walletPendingTxCount'), { n: pendingTx.length })}</p>
          )}
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-2">
        <button onClick={() => { setTab('deposit'); setError(''); }} className={`py-3 rounded-xl text-sm font-medium transition-all ${tab === 'deposit' ? 'bg-[var(--accent-primary)] text-black' : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'}`}><Download size={16} className="inline mr-1" />{t('walletTabDeposit')}</button>
        <button onClick={() => { setTab('withdraw'); setError(''); }} className={`py-3 rounded-xl text-sm font-medium transition-all ${tab === 'withdraw' ? 'bg-[var(--accent-primary)] text-black' : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'}`}><Upload size={16} className="inline mr-1" />{t('walletTabWithdraw')}</button>
        <button onClick={() => { setTab('history'); setError(''); }} className={`py-3 rounded-xl text-sm font-medium transition-all ${tab === 'history' ? 'bg-[var(--accent-primary)] text-black' : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'}`}><Receipt size={16} className="inline mr-1" />{t('walletTabHistory')}</button>
      </div>

      {/* Success */}
      {showSuccess && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-3 rounded-xl bg-[#00f5be]/10 border border-[#00f5be]/20 text-[#00f5be] text-sm flex items-center gap-2">
          <CheckCircle size={16} /> {successMsg}
        </motion.div>
      )}

      {/* Error */}
      {error && (
        <div className="p-3 rounded-xl bg-[#ff4c56]/10 border border-[#ff4c56]/20 text-[#ff4c56] text-sm flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* ─── DEPOSIT TAB ─── */}
      {tab === 'deposit' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <h3 className="font-bold text-sm flex items-center gap-2"><Download size={16} className="text-[var(--accent-primary)]" /> {t('walletDepositFunds')}</h3>

            <div className="rounded-2xl border border-[#0066ff]/20 bg-[#0066ff]/10 p-4">
              <p className="text-xs font-bold text-[#0066ff]/90">{t('walletAssetDeposit')}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {t('walletAssetDepositDesc')}
              </p>
            </div>

            {depositStep === 'method' && (
              <button
                type="button"
                onClick={() => setDepositStep('coin')}
                className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white p-5 text-left text-black shadow-sm transition hover:border-black/20"
              >
                <span>
                  <span className="block text-2xl font-black">{t('walletDepositCrypto')}</span>
                  <span className="mt-1 block text-base font-semibold text-[#878385]">{t('walletDepositCryptoDesc')}</span>
                </span>
                <span className="text-3xl text-[#c9c6c8]">›</span>
              </button>
            )}

            {depositStep === 'coin' && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[28px] border border-white/[0.12] bg-white text-black shadow-2xl">
                <div className="flex items-center justify-between px-5 py-4">
                  <button type="button" onClick={() => setDepositStep('method')} className="text-2xl leading-none text-black" aria-label={t('walletBackToDepositTypeAria')}>‹</button>
                  <h4 className="text-lg font-black">{t('walletSelectCoin')}</h4>
                  <div className="flex items-center gap-3 text-black">
                    <span className="text-lg font-black">?</span>
                    <Receipt size={18} />
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <input
                    value={coinSearch}
                    onChange={event => setCoinSearch(event.target.value)}
                    placeholder={t('walletSearchPlaceholder')}
                    className="w-full rounded-xl border-0 bg-[#f1f1f1] px-4 py-3 text-base font-semibold text-black placeholder:text-[#a7a5a7]"
                  />
                  <p className="mt-6 text-lg font-black">{t('walletPopularCoins')}</p>
                  <div className="mt-4 space-y-2">
                    {filteredCoinCatalog.map(coin => {
                      const configuredWallets = cryptoWalletsByCoin.get(coin.coin) || [];
                      const disabled = cryptoWalletsLoading || configuredWallets.length === 0;
                      return (
                        <button
                          key={coin.coin}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setSelectedDepositCoin(coin.coin);
                            setDepositForm(prev => ({ ...prev, coin: coin.coin, network: '', destinationId: '', destinationLabel: '', destinationAddress: '', contractAddress: '', minimumDeposit: '', depositConfirmations: '', withdrawalUnlock: '' }));
                            setDepositStep('network');
                          }}
                          className={`flex w-full items-center justify-between rounded-2xl px-1 py-3 text-left transition ${disabled ? 'opacity-45' : 'hover:bg-[#f7f7f7]'}`}
                        >
                          <span className="flex items-center gap-4">
                            <span className={`flex h-10 w-10 items-center justify-center rounded-full text-base font-black text-white ${coin.color}`}>{coin.badge}</span>
                            <span>
                              <span className="block text-xl font-black text-black">{coin.coin}</span>
                              <span className="block text-sm font-medium text-[#a7a5a7]">{coin.name}</span>
                            </span>
                          </span>
                          <span className="text-sm font-semibold text-[#a7a5a7]">
                            {cryptoWalletsLoading ? t('walletLoading') : configuredWallets.length > 0 ? tpl(t('walletNetworksCount'), { n: configuredWallets.length }) : t('walletNotConfigured')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {depositStep === 'network' && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[28px] border border-white/[0.12] bg-white text-black shadow-2xl">
                <div className="flex items-center justify-between px-5 py-4">
                  <button type="button" onClick={() => setDepositStep('coin')} className="text-2xl leading-none text-black" aria-label={t('walletBackToCoinSelectionAria')}>‹</button>
                  <h4 className="text-lg font-black">{tpl(t('walletDepositCoinTitle'), { coin: selectedDepositCoin || depositForm.coin || 'Crypto' })}</h4>
                  <div className="flex items-center gap-3 text-black">
                    <span className="text-lg font-black">?</span>
                    <Receipt size={18} />
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <div className="rounded-2xl bg-[#f1f1f1] p-4 text-sm font-semibold leading-snug text-[#4a4247]">
                    {t('walletNetworkMatchWarning')}
                  </div>
                  <div className="mt-5 space-y-4">
                    {selectedCoinWallets.map((wallet: any) => (
                      <button
                        key={wallet.id || `${wallet.coin}-${wallet.network}`}
                        type="button"
                        onClick={() => selectDepositWallet(wallet)}
                        className="w-full rounded-2xl border border-[#e6e6e6] bg-white p-5 text-left shadow-sm transition hover:border-black/20"
                      >
                        <span className="block text-xl font-black text-black">{wallet.network || t('walletSelectedNetworkFallback')}</span>
                        <span className="mt-2 block text-sm font-semibold text-[#878385]">{wallet.depositConfirmations || t('walletBlockConfirmationsFallback')}</span>
                        <span className="block text-sm font-semibold text-[#878385]">{tpl(t('walletMinDepositPrefix'), { value: wallet.minimumDeposit || `10 ${selectedDepositCoin || wallet.coin || 'USD'}` })}</span>
                        <span className="block text-sm font-semibold text-[#878385]">{tpl(t('walletCreditingTimePrefix'), { value: wallet.creditingTime || t('walletCreditingTimeFallback') })}</span>
                      </button>
                    ))}
                    {selectedCoinWallets.length === 0 && (
                      <div className="rounded-2xl border border-[#ffd700]/40 bg-[#ffd700]/15 p-4 text-sm font-semibold text-[#ffd700]">
                        {t('walletNoNetworkConfigured')}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {depositForm.destinationAddress && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="overflow-hidden rounded-[28px] border border-white/[0.12] bg-white text-[#231e22] shadow-2xl">
                <div className="flex items-center justify-between px-5 py-4">
                  <button
                    type="button"
                    onClick={() => {
                      setDepositForm({ ...emptyDepositForm, amount: depositForm.amount, coin: selectedDepositCoin });
                      setDepositStep('network');
                    }}
                    className="text-2xl leading-none text-black"
                    aria-label={t('walletBackToNetworkSelectionAria')}
                  >
                    ‹
                  </button>
                  <h4 className="text-lg font-black">{tpl(t('walletDepositCoinTitle'), { coin: depositForm.coin || 'Crypto' })}</h4>
                  <div className="flex items-center gap-3 text-black">
                    <span className="text-lg font-black">?</span>
                    <Receipt size={18} />
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <div className="mx-auto mt-4 flex max-w-[250px] justify-center rounded-3xl bg-white p-2">
                    {depositQr ? <img src={depositQr} alt={`${depositForm.coin} ${depositForm.network} QR code`} className="h-auto w-full" /> : <div className="aspect-square w-full rounded-xl bg-black/10" />}
                  </div>
                  <button type="button" onClick={shareDepositAddress} className="mx-auto mt-2 block border-b border-dashed border-[#a7a5a7] text-sm font-semibold text-[#878385]">
                    {t('walletSaveOrShareAddress')}
                  </button>

                  <div className="mt-8 rounded-2xl border border-[#e6e6e6] bg-white shadow-sm">
                    <div className="flex items-center justify-between gap-3 border-b border-[#f1f1f1] p-4">
                      <div>
                        <p className="text-sm text-[#878385]">{t('walletNetworkLabel')}</p>
                        <p className="text-xl font-black text-black">{depositForm.network || t('walletSelectedNetworkFallback')}</p>
                        <p className="mt-1 text-sm text-[#a7a5a7]">{tpl(t('walletContractAddressPrefix'), { value: depositForm.contractAddress || t('walletVerifiedNetworkFallback') })}</p>
                      </div>
                      <span className="text-2xl text-[#878385]">↔</span>
                    </div>
                    <div className="p-4">
                      <p className="text-sm text-[#878385]">{t('walletDepositAddressLabel')}</p>
                      <div className="mt-2 flex items-center gap-3">
                        <code className="min-w-0 flex-1 break-all text-lg font-black leading-snug text-black">
                          {getCleanDepositAddress()}
                        </code>
                        <button type="button" onClick={() => copyToClipboard(getCleanDepositAddress())} className="shrink-0 rounded-xl bg-black px-5 py-3 text-sm font-black text-white">
                          {t('walletCopy')}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#878385]">{t('walletAutoTransferLabel')}</span>
                      <span className="font-black text-black">{t('walletSpotLabel')}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#878385]">{t('walletMinDepositAmountLabel')}</span>
                      <span className="font-black text-black">{depositForm.minimumDeposit || `10 ${depositForm.coin || 'USD'}`}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#878385]">{t('walletDepositConfirmationLabel')}</span>
                      <span className="font-black text-black">{depositForm.depositConfirmations || t('walletConfirmationsFallback')}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#878385]">{t('walletWithdrawalUnlockLabel')}</span>
                      <span className="font-black text-black">{depositForm.withdrawalUnlock || t('walletWithdrawalUnlockFallback')}</span>
                    </div>
                  </div>

                  <div className="mt-5 rounded-2xl bg-[#ffd700]/15 p-3 text-[11px] font-semibold leading-relaxed text-[#ffd700]">
                    {tpl(t('walletSendWarning'), { coin: depositForm.coin || t('walletThisAssetFallback'), network: depositForm.network || t('walletTheSelectedNetworkFallback') })}
                  </div>
                </div>
              </motion.div>
            )}

            {depositForm.destinationId && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('walletAmountSentLabel')}</label>
                <input type="number" value={depositForm.amount} onChange={e => setDepositForm({ ...depositForm, amount: e.target.value })} placeholder={t('walletEnterUsdAmount')} className="w-full text-sm" min="10" step="0.01" />
                <p className="text-[10px] text-[#ff4c56] mt-1.5 flex items-center gap-1"><AlertTriangle size={10} /> {t('walletMinDeposit10')}</p>
              </motion.div>
            )}

            {depositForm.destinationId && <label className="block text-sm space-y-2">{t('walletScreenshotLabel')}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={depositSubmitting} onChange={e => setDepositProof(e.target.files?.[0] || null)} /><span className="block text-xs">{depositProof?.name}</span></label>}
            {depositForm.destinationId && (
              <button onClick={handleDeposit} disabled={depositSubmitting} className="btn-primary w-full py-4 disabled:opacity-50 disabled:cursor-not-allowed">
                {depositSubmitting ? t('walletSubmitting') : t('walletSubmitDepositRequest')}
              </button>
            )}
          </div>
        </motion.div>
      )}

      {/* ─── WITHDRAW TAB ─── */}
      {tab === 'withdraw' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <h3 className="font-bold text-sm flex items-center gap-2"><Upload size={16} className="text-[var(--accent-primary)]" /> {t('walletWithdrawFunds')}</h3>
            {!user || !isKYCVerified(user) ? (
              <div className="rounded-xl border border-[#ff4c56]/25 bg-[#ff4c56]/10 p-3">
                <p className="text-xs font-bold text-[#ff4c56]">{t('walletKycRequiredTitle')}</p>
                <p className="mt-1 text-[10px] text-[var(--text-secondary)]">{t('walletKycRequiredDesc')}</p>
                <button onClick={() => navigate('/kyc')} className="mt-3 btn-primary w-full text-xs">{t('walletCompleteKyc')}</button>
              </div>
            ) : withdrawalTwoFactorRequired && !isCaptureUser && !user.twoFactorEnabled ? (
              <div className="rounded-xl border border-[#ffd700]/25 bg-[#ffd700]/10 p-3">
                <p className="text-xs font-bold text-[#ffd700]">{t('wallet2faRequiredTitle')}</p>
                <p className="mt-1 text-[10px] text-[var(--text-secondary)]">{t('wallet2faRequiredDesc')}</p>
                <button onClick={() => navigate('/settings')} className="mt-3 btn-primary w-full text-xs">{t('walletEnable2fa')}</button>
              </div>
            ) : withdrawalLockedByScore ? (
              <div className="rounded-xl border border-[#ffd700]/25 bg-[#ffd700]/10 p-3">
                <p className="text-xs font-bold text-[#ffd700]">{t('walletDailyScoreRequiredTitle')}</p>
                <p className="mt-1 text-[10px] text-[var(--text-secondary)]">
                  {tpl(t('walletDailyScoreRequiredDesc'), { value: dailyScoreLoading ? t('walletLoadingEllipsis') : `${dailyScoreValue}%` })}
                </p>
                <button onClick={() => navigate('/trades')} className="mt-3 btn-primary w-full text-xs">{t('walletGoToPromoterReviews')}</button>
              </div>
            ) : (
              <div className="rounded-xl border border-[#00f5be]/20 bg-[#00f5be]/10 p-3">
                <p className="text-xs font-bold text-[#00f5be]">{t('walletSecurityReadyTitle')}</p>
                <p className="mt-1 text-[10px] text-[var(--text-secondary)]">
                  {t('walletSecurityReadyDesc')}
                  {!withdrawalTwoFactorRequired && ` ${t('wallet2faDisabledNote')}`}
                </p>
              </div>
            )}
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('walletAmountUsdLabel')}</label>
              <input type="number" value={withdrawForm.amount} onChange={e => setWithdrawForm({ ...withdrawForm, amount: e.target.value })} placeholder="0.00" className="w-full text-sm disabled:opacity-60" min="1" max={withdrawableBalance} step="0.01" disabled={withdrawalLockedByScore} />
              <p className="text-[10px] text-[var(--text-muted)] mt-1">{tpl(t('walletWithdrawableLabel'), { value: `$${withdrawableBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}` })}</p>
              {frozenBalance > 0 && <p className="text-[10px] text-[#06daf6] mt-1">{tpl(t('walletFrozenUnavailable'), { value: `$${frozenBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}` })}</p>}
            </div>
            <div className="rounded-2xl border border-[#9130ff]/20 bg-[#9130ff]/10 p-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_1.25fr]">
                <div>
                  <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('walletPayoutCurrencyLabel')}</label>
                  <select
                    value={withdrawForm.payoutCurrency}
                    onChange={e => setWithdrawForm({ ...withdrawForm, payoutCurrency: e.target.value })}
                    className="w-full text-sm bg-[var(--bg-input)]"
                    disabled={withdrawalLockedByScore}
                  >
                    {WITHDRAWAL_CURRENCIES.map(currency => (
                      <option key={currency.code} value={currency.code}>{currency.code} - {currency.label}</option>
                    ))}
                  </select>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-black/20 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9130ff]/90">{t('walletEstimatedBankPayout')}</p>
                  <p className="mt-1 text-lg font-black text-white">{withdrawalUsdAmount > 0 ? estimatedPayout : `${selectedWithdrawalCurrency.symbol} 0.00`}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-[var(--text-muted)]">
                    {tpl(t('walletReceiveApproxNote'), { code: selectedWithdrawalCurrency.code })}
                  </p>
                </div>
              </div>
            </div>
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('walletWithdrawalMethodLabel')}</label>
              {visibleSavedMethods.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-sm text-[var(--text-muted)] mb-2">{t('walletNoPaymentMethods')}</p>
                  <button onClick={openPaymentMethodModal} className="btn-primary text-xs">{t('walletConfigurePaymentMethods')}</button>
                </div>
              ) : (
                <div className="space-y-2">
                  {visibleSavedMethods.map((m: any) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSelectedMethod(m);
                        setWithdrawForm(prev => ({ ...prev, methodId: m.id }));
                        setError('');
                      }}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${selectedMethod?.id === m.id ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10' : 'border-white/[0.06] hover:border-white/20'}`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-white/[0.05] flex items-center justify-center text-lg">{m.type === 'crypto' ? '💎' : m.type === 'mobile' ? '📱' : '🏦'}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{m.type === 'crypto' ? `${m.coin} (${m.network})` : m.type === 'mobile' ? m.operator : m.bank}</p>
                        <p className="text-[10px] text-[var(--text-muted)] font-mono truncate">{m.type === 'crypto' ? `${m.address?.slice(0, 20)}...` : m.type === 'mobile' ? m.phoneNumber : m.accountNumber}</p>
                      </div>
                      {selectedMethod?.id === m.id && <CheckCircle size={16} className="text-[var(--accent-primary)]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {withdrawalTwoFactorRequired && !isCaptureUser && user?.twoFactorEnabled && (
              <div>
                <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('wallet2faCodeLabel')}</label>
                <input
                  inputMode="numeric"
                  value={withdrawForm.twoFactorCode}
                  onChange={e => setWithdrawForm({ ...withdrawForm, twoFactorCode: e.target.value })}
                  placeholder="123456"
                  className="w-full text-sm"
                />
              </div>
            )}
            <button onClick={handleWithdraw} disabled={withdrawSubmitting || withdrawalLockedByScore} className="btn-primary w-full py-4 disabled:opacity-50 disabled:cursor-not-allowed">
              {withdrawSubmitting ? t('walletSubmitting') : t('walletSubmitWithdrawalRequest')}
            </button>
          </div>
        </motion.div>
      )}

      {/* ─── HISTORY TAB ─── */}
      <AnimatePresence>
        {showPaymentMethodModal && !paymentAddType && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={closePaymentMethodModal}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="glass-card p-5 w-full max-w-sm" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold">{t('walletConfigurePaymentMethodTitle')}</h3>
                <button onClick={closePaymentMethodModal} className="p-1 rounded-lg hover:bg-white/5"><X size={16} /></button>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mb-4">{t('walletConfigurePaymentMethodDesc')}</p>
              <div className="space-y-2 mb-4">
                {availablePayoutTypes.length === 0 && (
                  <div className="p-4 rounded-xl bg-[#ffd700]/10 border border-[#ffd700]/20 text-[#ffd700] text-xs">
                    {loadingPayoutTypes ? t('walletLoadingPaymentMethods') : t('walletNoPaymentMethodsAvailable')}
                  </div>
                )}
                {availablePayoutTypes.map((m: any) => (
                  <button key={m.id} onClick={() => setPaymentAddType(m.type as 'crypto' | 'mobile' | 'bank')}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border-2 border-white/[0.06] hover:border-[var(--accent-primary)]/40 transition-all text-left">
                    <span className="text-2xl">{m.type === 'crypto' ? '💎' : m.type === 'mobile' ? '📱' : '🏦'}</span>
                    <div>
                      <p className="text-sm font-medium">{m.name}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">{tpl(t('walletAddTypeDetails'), { type: m.type })}</p>
                    </div>
                  </button>
                ))}
              </div>
              <button onClick={closePaymentMethodModal} className="btn-outline w-full text-xs">{t('walletClose')}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {showPaymentMethodModal && paymentAddType === 'crypto' && (
        <CryptoConfigForm onSave={handlePaymentMethodSaved} onCancel={closePaymentMethodModal} savedMethods={allPaymentMethods} setSavedMethods={setAllPaymentMethods} />
      )}
      {showPaymentMethodModal && paymentAddType === 'mobile' && (
        <MobileConfigForm onSave={handlePaymentMethodSaved} onCancel={closePaymentMethodModal} savedMethods={allPaymentMethods} setSavedMethods={setAllPaymentMethods} />
      )}
      {showPaymentMethodModal && paymentAddType === 'bank' && (
        <BankConfigForm onSave={handlePaymentMethodSaved} onCancel={closePaymentMethodModal} savedMethods={allPaymentMethods} setSavedMethods={setAllPaymentMethods} />
      )}

      {tab === 'history' && (() => {
        const walletTxs = transactions
          .filter((tx: MFTransaction) => tx.type === 'deposit' || tx.type === 'withdrawal')
          .slice()
          .sort((a: any, b: any) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());
        return (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
          {walletTxs.length === 0 && (
            <div className="glass-card p-8 text-center">
              <Receipt size={40} className="mx-auto mb-3 text-[var(--text-muted)]" />
              <p className="text-sm text-[var(--text-secondary)]">{t('walletNoDepositWithdrawHistory')}</p>
            </div>
          )}
          {walletTxs.map((tx: MFTransaction) => (
            <div key={tx.id} className="glass-card p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{tx.type === 'deposit' ? '💰' : tx.type === 'withdrawal' ? '💸' : '📋'}</span>
                  <div>
                    <p className="text-sm font-medium capitalize">{tx.type === 'demand_payment' ? t('walletOrderPayment') : tx.type}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">{new Date(tx.createdAt).toLocaleString()}</p>
                  </div>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${tx.status === 'pending' ? 'bg-[#ffd700]/15 text-[#ffd700]' : tx.status === 'approved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : 'bg-[#ff4c56]/15 text-[#ff4c56]'}`}>{t(tx.status)}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{tx.description}</p>
              <p className="text-sm font-bold mt-1">${(tx.amount ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
              {(tx.type === 'deposit' || tx.type === 'withdrawal') && (
                <div className="mt-3 rounded-2xl border border-white/[0.06] bg-black/20 p-3 text-[10px]">
                  <div className="mb-2 flex items-center justify-between border-b border-white/[0.06] pb-2">
                    <span className="font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">{t('walletReceiptLabel')}</span>
                    <span className={`rounded-full px-2 py-0.5 font-bold ${tx.status === 'approved' ? 'bg-[#00f5be]/15 text-[#00f5be]' : tx.status === 'pending' ? 'bg-[#ffd700]/15 text-[#ffd700]' : 'bg-[#ff4c56]/15 text-[#ff4c56]'}`}>{t(tx.status)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[var(--text-muted)]">{t('walletMethodLabel')}</p>
                      <p className="font-semibold text-white">{tx.method || '-'}</p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)]">{t('walletAmountLabel')}</p>
                      <p className="font-semibold text-white">${(tx.amount ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                    </div>
                    {tx.methodDetails?.destinationAddress && (
                      <div className="col-span-2">
                        <p className="text-[var(--text-muted)]">{t('walletDepositAddressLabel')}</p>
                        <p className="truncate font-mono text-[var(--text-secondary)]">{tx.methodDetails.destinationAddress}</p>
                      </div>
                    )}
                    {tx.txHash && (
                      <div className="col-span-2">
                        <p className="text-[var(--text-muted)]">{t('walletTxHashLabel')}</p>
                        <p className="break-all font-mono text-[#00f5be]">{tx.txHash}</p>
                      </div>
                    )}
                    {!tx.txHash && tx.status === 'pending' && (
                      <div className="col-span-2 rounded-xl bg-[#ffd700]/10 p-2 text-[#ffd700]/90">
                        {t('walletTxHashPendingNote')}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {tx.offerTitle && <p className="text-[10px] text-[var(--accent-primary)] mt-1">{tpl(t('walletOrderPrefix'), { title: tx.offerTitle })}</p>}
              {tx.netProfit !== undefined && (
                <div className="mt-2 pt-2 border-t border-white/5 text-[10px] space-y-1">
                  {tx.grossProfit !== undefined && <p className="text-[var(--text-secondary)]">{t('walletGrossProfitLabel')} <span className="text-[var(--accent-primary)]">${tx.grossProfit}</span></p>}
                  {tx.platformFee !== undefined && <p className="text-[var(--text-secondary)]">{t('walletPlatformFeeLabel')} <span className="text-[#ffd700]">${tx.platformFee}</span></p>}
                  {tx.managementFee !== undefined && <p className="text-[var(--text-secondary)]">{t('walletMgmtFeeLabel')} <span className="text-[#ffd700]">${tx.managementFee}</span></p>}
                  <p className="text-[var(--text-secondary)] font-bold">{t('walletNetProfitLabel')} <span className="text-[var(--success-green)]">${tx.netProfit}</span></p>
                </div>
              )}
            </div>
          ))}
        </motion.div>
        );
      })()}
    </div>
  );
}
