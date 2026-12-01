import { accountLocalStorage } from '@/services/account-context';
import { PaymentMethodIcon } from './PaymentMethodIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Building2, Landmark, ShieldCheck } from 'lucide-react';
import { BANKS, CRYPTO_COINS, MOBILE_OPERATORS, getBanksForCountry, getMobileOperatorsForCountry, validateCryptoAddress } from '@/data/store';
import { useApp } from '@/hooks/useApp';
import { api } from '@/lib/api';
import { useTranslation, tpl } from '@/hooks/useTranslation';

function getPaymentTypeLabel(type: string, t: (key: string) => string) {
  return type === 'crypto' ? t('pmTypeCrypto') : type === 'mobile' ? t('pmTypeMobile') : type === 'bank' ? t('pmTypeBank') : type;
}

export function PaymentMethodEditForm({ method, onSave, onCancel, onDelete }: { method: any; onSave: (m: any) => void; onCancel: () => void; onDelete: (id: string) => void }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({ ...method });

  return (
    <div className="glass-card p-4 border border-[var(--accent-primary)]/30">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-[var(--accent-primary)]">{tpl(t('pmEditPrefix'), { type: getPaymentTypeLabel(method.type, t) })}</span>
        <button onClick={onCancel} className="text-[10px] text-[var(--text-muted)] hover:text-white">{t('walletClose')}</button>
      </div>
      <div className="space-y-2 mb-3">
        <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmLabel')}</label><input type="text" value={form.label || ''} onChange={e => setForm({ ...form, label: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
        {method.type === 'crypto' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmCoin')}</label><select value={form.coin || ''} onChange={e => setForm({ ...form, coin: e.target.value, network: '' })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs"><option value="">{t('pmSelect')}</option>{CRYPTO_COINS.map(c => <option key={c.symbol} value={c.symbol}>{c.symbol}</option>)}</select></div>
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmNetwork')}</label><select value={form.network || ''} onChange={e => setForm({ ...form, network: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" disabled={!form.coin}><option value="">{t('pmSelect')}</option>{form.coin && CRYPTO_COINS.find(c => c.symbol === form.coin)?.networks.map((n: any) => (
          <option key={n.id} value={n.name}>{n.name}</option>
        ))}</select></div>
            </div>
            <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmWalletAddress')}</label><input type="text" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
          </>
        )}
        {method.type === 'mobile' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmOperator')}</label><input type="text" value={form.operator || ''} onChange={e => setForm({ ...form, operator: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmPhoneNumber')}</label><input type="text" value={form.phoneNumber || ''} onChange={e => setForm({ ...form, phoneNumber: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmAccountName')}</label><input type="text" value={form.accountName || ''} onChange={e => setForm({ ...form, accountName: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmCountry')}</label><input type="text" value={form.country || ''} onChange={e => setForm({ ...form, country: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            </div>
          </>
        )}
        {method.type === 'bank' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmBankName')}</label><input type="text" value={form.bank || ''} onChange={e => setForm({ ...form, bank: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmAccountNumber')}</label><input type="text" value={form.accountNumber || ''} onChange={e => setForm({ ...form, accountNumber: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmIbanSwift')}</label><input type="text" value={form.iban || ''} onChange={e => setForm({ ...form, iban: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
              <div><label className="text-[10px] text-[var(--text-muted)]">{t('pmAccountName')}</label><input type="text" value={form.accountName || ''} onChange={e => setForm({ ...form, accountName: e.target.value })} className="w-full bg-[#221d21] border border-white/[0.06] rounded-lg px-3 py-2 text-xs" /></div>
            </div>
          </>
        )}
      </div>
      <div className="flex gap-2">
        <button onClick={() => onSave(form)} className="flex-1 py-2 rounded-xl bg-[var(--accent-primary)] text-black text-xs font-bold hover:opacity-90">{t('pmSaveChanges')}</button>
        <button onClick={onCancel} className="px-4 py-2 rounded-xl bg-white/5 text-xs font-medium hover:bg-white/10">{t('pmCancel')}</button>
        <button onClick={() => { if (confirm(t('pmDeleteConfirm'))) onDelete(method.id); }} className="px-4 py-2 rounded-xl bg-[#ff4c56]/10 text-[#ff4c56] text-xs hover:bg-[#ff4c56]/20">{t('pmDelete')}</button>
      </div>
    </div>
  );
}

export function CryptoConfigForm({ onSave, onCancel, savedMethods, setSavedMethods }: any) {
  const { t } = useTranslation();
  const { user } = useApp();
  const [coin, setCoin] = useState('');
  const [network, setNetwork] = useState('');
  const [address, setAddress] = useState('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');

  const selectedCoin = CRYPTO_COINS.find(c => c.symbol === coin);
  const networks = selectedCoin?.networks || [];

  const validateAndSave = async () => {
    setError('');
    if (!coin) { setError(t('pmErrSelectCrypto')); return; }
    if (!network) { setError(t('pmErrSelectNetwork')); return; }
    if (!address.trim()) { setError(t('pmErrEnterWalletAddress')); return; }
    const result = validateCryptoAddress(address, coin, network);
    if (!result.valid) { setError(result.error); return; }
    const newMethod = { id: `pm-crypto-${Date.now()}`, type: 'crypto', coin, network, address: address.trim(), label: label || `${coin} ${network}`, savedAt: new Date().toISOString(), userId: user?.id || '', email: user?.email || '' };
    let savedMethod = newMethod;
    try {
      savedMethod = await api.createPaymentMethod(newMethod);
    } catch (error) {
      setError(error instanceof Error ? error.message : t('pmErrSaveGeneric'));
      return;
    }
    const updated = [...savedMethods, savedMethod];
    setSavedMethods(updated);
    accountLocalStorage.setItem('mf_user_payment_methods', JSON.stringify(updated));
    window.dispatchEvent(new StorageEvent('storage', { key: 'mf_user_payment_methods' }));
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 className="font-bold mb-1 flex items-center gap-2"><PaymentMethodIcon type="crypto" /> {t('pmAddCrypto')}</h3>
        <p className="text-xs text-[var(--text-muted)] mb-4">{t('pmSelectCoinNetworkDesc')}</p>

        {error && <div className="p-3 rounded-lg bg-[#ff4c56]/10 border border-[#ff4c56]/20 text-[#ff4c56] text-xs mb-4 flex items-center gap-2"><AlertTriangle size={14} /> {error}</div>}

        <div className="space-y-4">
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('pmCryptocurrencyRequired')}</label>
            <select value={coin} onChange={e => { setCoin(e.target.value); setNetwork(''); setError(''); }} className="w-full text-sm bg-[var(--bg-input)]">
              <option value="">{t('walletSelectCoin')}</option>
              {CRYPTO_COINS.map(c => <option key={c.symbol} value={c.symbol}>{c.symbol} - {c.name}</option>)}
            </select>
          </div>

          {coin && (
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('pmNetworkRequired')}</label>
              <select value={network} onChange={e => { setNetwork(e.target.value); setError(''); }} className="w-full text-sm bg-[var(--bg-input)]">
                <option value="">{t('pmSelectNetwork')}</option>
                {networks.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
              </select>
              {network && <p className="text-[10px] text-[var(--text-muted)] mt-1">{tpl(t('pmExpectedFormat'), { value: networks.find(n => n.id === network)?.example || '' })}</p>}
            </div>
          )}

          {network && (
            <div>
              <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('pmWalletAddressRequired')}</label>
              <input value={address} onChange={e => { setAddress(e.target.value); setError(''); }} placeholder={networks.find(n => n.id === network)?.example} className={`w-full text-sm ${error && !error.includes('select') ? 'border-[#ff4c56]' : ''}`} />
            </div>
          )}

          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('pmLabelOptional')}</label>
            <input value={label} onChange={e => setLabel(e.target.value)} placeholder={t('pmLabelPlaceholder')} className="w-full text-sm" />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl bg-white/5 text-white font-medium hover:bg-white/10 transition-colors text-sm">{t('pmCancel')}</button>
          <button onClick={validateAndSave} className="flex-1 py-3 rounded-xl bg-[var(--accent-primary)] text-black font-medium hover:bg-[var(--accent-primary)]/90 transition-colors text-sm">{t('pmSave')}</button>
        </div>
      </motion.div>
    </div>
  );
}

export function MobileConfigForm({ onSave, onCancel, savedMethods, setSavedMethods }: any) {
  const { t } = useTranslation();
  const { user } = useApp();
  const [operator, setOperator] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [error, setError] = useState('');

  const country = (() => {
    try {
      const kyc = JSON.parse(accountLocalStorage.getItem('mf_kyc_submissions') || '[]');
      const profile = JSON.parse(accountLocalStorage.getItem('mf_user_profile') || '{}');
      const lastKyc = kyc[kyc.length - 1];
      return lastKyc?.address?.country || profile?.country || '';
    } catch { return ''; }
  })();

  const operators = country ? getMobileOperatorsForCountry(country) : MOBILE_OPERATORS;

  const validateAndSave = async () => {
    setError('');
    if (!operator) { setError(t('pmErrSelectOperator')); return; }
    if (!phoneNumber.trim()) { setError(t('pmErrEnterPhone')); return; }
    if (!accountName.trim()) { setError(t('pmErrEnterAccountName')); return; }
    const newMethod = { id: `pm-mobile-${Date.now()}`, type: 'mobile', operator, phoneNumber: phoneNumber.trim(), accountName: accountName.trim(), country, savedAt: new Date().toISOString(), userId: user?.id || '', email: user?.email || '' };
    let savedMethod = newMethod;
    try {
      savedMethod = await api.createPaymentMethod(newMethod);
    } catch (error) {
      setError(error instanceof Error ? error.message : t('pmErrSaveGeneric'));
      return;
    }
    const updated = [...savedMethods, savedMethod];
    setSavedMethods(updated);
    accountLocalStorage.setItem('mf_user_payment_methods', JSON.stringify(updated));
    window.dispatchEvent(new StorageEvent('storage', { key: 'mf_user_payment_methods' }));
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 className="font-bold mb-1 flex items-center gap-2"><PaymentMethodIcon type="mobile" /> {t('pmAddMobileTransfer')}</h3>
        <p className="text-xs text-[var(--text-muted)] mb-4">{country ? tpl(t('pmAvailableOperatorsFor'), { country }) : t('pmSelectYourOperator')}</p>

        {error && <div className="p-3 rounded-lg bg-[#ff4c56]/10 border border-[#ff4c56]/20 text-[#ff4c56] text-xs mb-4 flex items-center gap-2"><AlertTriangle size={14} /> {error}</div>}

        <div className="space-y-4">
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('pmMobileOperatorRequired')}</label>
            <select value={operator} onChange={e => { setOperator(e.target.value); setError(''); }} className="w-full text-sm bg-[var(--bg-input)]">
              <option value="">{t('pmSelectOperator')}</option>
              {operators.length === 0 && <option value="" disabled>{t('pmNoOperatorsForCountry')}</option>}
              {operators.map(op => <option key={op.id} value={op.name}>{op.name}</option>)}
            </select>
            {operators.length === 0 && country && <p className="text-[10px] text-[#ff4c56] mt-1">{tpl(t('pmNoOperatorsAvailable'), { country })}</p>}
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('pmPhoneNumberRequired')}</label>
            <input value={phoneNumber} onChange={e => { setPhoneNumber(e.target.value); setError(''); }} placeholder={t('pmPhonePlaceholder')} className="w-full text-sm" />
          </div>
          <div>
            <label className="text-xs text-[var(--text-secondary)] mb-1 block">{t('pmAccountHolderNameRequired')}</label>
            <input value={accountName} onChange={e => { setAccountName(e.target.value); setError(''); }} placeholder={t('pmFullNameAsRegistered')} className="w-full text-sm" />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl bg-white/5 text-white font-medium hover:bg-white/10 transition-colors text-sm">{t('pmCancel')}</button>
          <button onClick={validateAndSave} className="flex-1 py-3 rounded-xl bg-[var(--accent-primary)] text-black font-medium hover:bg-[var(--accent-primary)]/90 transition-colors text-sm">{t('pmSave')}</button>
        </div>
      </motion.div>
    </div>
  );
}

export function BankConfigForm({ onSave, onCancel, savedMethods, setSavedMethods }: any) {
  const { t } = useTranslation();
  const { user } = useApp();
  const [bank, setBank] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [iban, setIban] = useState('');
  const [accountName, setAccountName] = useState('');
  const [error, setError] = useState('');

  const country = (() => {
    try {
      const kyc = JSON.parse(accountLocalStorage.getItem('mf_kyc_submissions') || '[]');
      const profile = JSON.parse(accountLocalStorage.getItem('mf_user_profile') || '{}');
      const lastKyc = kyc[kyc.length - 1];
      return lastKyc?.address?.country || profile?.country || '';
    } catch { return ''; }
  })();

  const banks = country ? getBanksForCountry(country) : BANKS;

  const validateAndSave = async () => {
    setError('');
    if (!bank) { setError(t('pmErrSelectBank')); return; }
    if (!accountNumber.trim()) { setError(t('pmErrEnterAccountNumber')); return; }
    if (!accountName.trim()) { setError(t('pmErrEnterAccountHolderName')); return; }
    const newMethod = { id: `pm-bank-${Date.now()}`, type: 'bank', bank, accountNumber: accountNumber.trim(), iban: iban.trim(), accountName: accountName.trim(), country, savedAt: new Date().toISOString(), userId: user?.id || '', email: user?.email || '' };
    let savedMethod = newMethod;
    try {
      savedMethod = await api.createPaymentMethod(newMethod);
    } catch (error) {
      setError(error instanceof Error ? error.message : t('pmErrSaveGeneric'));
      return;
    }
    const updated = [...savedMethods, savedMethod];
    setSavedMethods(updated);
    accountLocalStorage.setItem('mf_user_payment_methods', JSON.stringify(updated));
    window.dispatchEvent(new StorageEvent('storage', { key: 'mf_user_payment_methods' }));
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="glass-card w-full max-w-2xl max-h-[92vh] overflow-y-auto border border-[#9130ff]/20">
        <div className="relative overflow-hidden rounded-t-2xl border-b border-white/[0.08] bg-gradient-to-br from-[#9130ff]/20 via-[#262124] to-[#06daf6]/10 p-5">
          <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#9130ff]/20 blur-3xl" />
          <div className="relative flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.08]">
              <Building2 size={24} className="text-[#9130ff]/90" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#9130ff]/90">{t('pmSecureBankPortalLabel')}</p>
              <h3 className="mt-1 text-xl font-black text-white">{t('pmAddBankTransfer')}</h3>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-[var(--text-secondary)]">
                {t('pmBankFormDesc')}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5">
          {error && <div className="p-3 rounded-xl bg-[#ff4c56]/10 border border-[#ff4c56]/20 text-[#ff4c56] text-xs mb-4 flex items-center gap-2"><AlertTriangle size={14} /> {error}</div>}

          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3">
              <Landmark size={16} className="mb-2 text-[#9130ff]/90" />
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">{t('pmBankNetworkLabel')}</p>
              <p className="mt-1 text-xs text-white">{country ? tpl(t('pmBankNetworkValueWithCountry'), { country }) : t('pmBankNetworkValueGlobal')}</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3">
              <ShieldCheck size={16} className="mb-2 text-[#00f5be]" />
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">{t('pmIdentityMatchLabel')}</p>
              <p className="mt-1 text-xs text-white">{t('pmIdentityMatchValue')}</p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3">
              <Building2 size={16} className="mb-2 text-[#06daf6]/90" />
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">{t('pmReviewLabel')}</p>
              <p className="mt-1 text-xs text-white">{t('pmReviewValue')}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)] mb-2 block">{t('pmBankRequired')}</label>
              <select value={bank} onChange={e => { setBank(e.target.value); setError(''); }} className="w-full rounded-2xl border border-white/[0.08] bg-[var(--bg-input)] px-4 py-4 text-sm">
                <option value="">{t('pmSelectYourBank')}</option>
                {banks.length === 0 && <option value="" disabled>{t('pmNoBanksForCountry')}</option>}
                {banks.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
              </select>
              {banks.length === 0 && country && <p className="text-[10px] text-[#ff4c56] mt-1">{tpl(t('pmNoBanksAvailableFor'), { country })}</p>}
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)] mb-2 block">{t('pmAccountHolderNameReq')}</label>
              <input value={accountName} onChange={e => { setAccountName(e.target.value); setError(''); }} placeholder={t('pmFullNameOnBankRecords')} className="w-full rounded-2xl px-4 py-4 text-sm" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)] mb-2 block">{t('pmAccountNumberReq')}</label>
              <input value={accountNumber} onChange={e => { setAccountNumber(e.target.value); setError(''); }} placeholder={t('pmLocalAccountNumber')} className="w-full rounded-2xl px-4 py-4 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)] mb-2 block">{t('pmIbanSwiftRoutingLabel')}</label>
              <input value={iban} onChange={e => setIban(e.target.value)} placeholder={t('pmIbanPlaceholder')} className="w-full rounded-2xl px-4 py-4 text-sm" />
              <p className="mt-2 text-[10px] leading-relaxed text-[var(--text-muted)]">
                {t('pmIbanHelp')}
              </p>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={onCancel} className="flex-1 py-3 rounded-xl bg-white/5 text-white font-medium hover:bg-white/10 transition-colors text-sm">{t('pmCancel')}</button>
            <button onClick={validateAndSave} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#9130ff] to-[#06daf6] text-white font-bold hover:opacity-90 transition-opacity text-sm">{t('pmSaveBankPayout')}</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
