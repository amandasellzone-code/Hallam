import { useEffect, useState } from 'react';
import { Copy } from 'lucide-react';
import { api } from '@/lib/api';

const normalizePaymentType = (value: string) => value === 'mobile_money' ? 'mobile' : value;
const DEFAULT_ERC20_ADDRESS = '0x38c6685e1f3a4a33f365ec082af8534e6f3a2371';

const DEFAULT_CRYPTO_WALLETS = [
  {
    id: 'default-usdc-erc20',
    type: 'crypto',
    label: 'USDC ERC20',
    coin: 'USDC',
    network: 'ERC20 (Ethereum)',
    address: DEFAULT_ERC20_ADDRESS,
    contractAddress: '****6eb48',
    minimumDeposit: '0.009994 USDC',
    depositConfirmations: '12 confirmations',
    withdrawalUnlock: '96 confirmations',
    isActive: true,
  },
  {
    id: 'default-usdt-erc20',
    type: 'crypto',
    label: 'USDT ERC20',
    coin: 'USDT',
    network: 'ERC20 (Ethereum)',
    address: DEFAULT_ERC20_ADDRESS,
    contractAddress: '****dac17',
    minimumDeposit: '0.009994 USDT',
    depositConfirmations: '12 confirmations',
    withdrawalUnlock: '96 confirmations',
    isActive: true,
  },
  {
    id: 'default-eth-erc20',
    type: 'crypto',
    label: 'ETH ERC20',
    coin: 'ETH',
    network: 'ERC20 (Ethereum)',
    address: DEFAULT_ERC20_ADDRESS,
    contractAddress: 'Native ETH',
    minimumDeposit: '0.00001 ETH',
    depositConfirmations: '12 confirmations',
    withdrawalUnlock: '96 confirmations',
    isActive: true,
  },
];

export function AdminWalletsDisplay({ type, onSelect }: { type: string; onSelect?: (wallet: any) => void }) {
  const [wallets, setWallets] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // ✅ Lecture depuis l'API — plus de localStorage('mf_admin_wallets')
    api.getPublicPaymentMethods()
      .then((all: any[]) => {
        const activeWallets = Array.isArray(all) ? all.filter((w: any) => w.isActive !== false && normalizePaymentType(String(w.type || '')) === type) : [];
        setWallets(activeWallets.length > 0 ? activeWallets : (type === 'crypto' ? DEFAULT_CRYPTO_WALLETS : []));
      })
      .catch(() => setWallets(type === 'crypto' ? DEFAULT_CRYPTO_WALLETS : []))
      .finally(() => setLoading(false));
  }, [type]);

  const copyToClipboard = async (text: string) => {
    const cleanText = String(text || '').replace(/\s+/g, '').trim();
    if (!cleanText) return;
    try {
      await navigator.clipboard.writeText(cleanText);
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
    alert(`Copied: ${cleanText.slice(0, 8)}...${cleanText.slice(-6)}`);
  };

  if (loading) return (
    <div className="p-3 rounded-lg bg-white/[0.03] text-center">
      <p className="text-xs text-[var(--text-muted)]">Loading...</p>
    </div>
  );

  if (wallets.length === 0) return (
    <div className="p-3 rounded-lg bg-orange-500/5 border border-orange-500/10 text-center">
      <p className="text-xs text-orange-400">No {type} accounts configured yet.</p>
      <p className="text-[10px] text-[var(--text-muted)]">Contact support for deposit details.</p>
    </div>
  );

  return (
    <div className="space-y-2">
      <label className="text-xs text-[var(--text-secondary)] mb-1 block">
        Select {type === 'crypto' ? 'Asset / Network' : type === 'bank' ? 'Bank Account' : 'Mobile Account'} *
      </label>
      {wallets.map(w => (
        <div key={w.id} className={`p-3 rounded-xl border transition-all ${selectedId === w.id ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/5' : 'border-white/[0.03] bg-white/[0.02]'}`}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold">{w.label || 'Unnamed'}</span>
            <button
              onClick={() => { setSelectedId(w.id); onSelect?.(w); }}
              className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${selectedId === w.id ? 'bg-[var(--accent-primary)] text-black' : 'bg-white/5 text-[var(--text-muted)] hover:text-white'}`}
            >
              {selectedId === w.id ? 'Selected' : 'Select'}
            </button>
          </div>
          {type === 'crypto' && (
            <>
              <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)] mb-1">
                <span>{w.coin}</span><span>|</span><span>{w.network}</span>
              </div>
              <div className="flex items-center gap-2 bg-[#221d21] rounded-lg p-1.5">
                <code className="flex-1 text-[10px] font-mono text-[var(--text-muted)] truncate">{w.address}</code>
                <button onClick={() => copyToClipboard(w.address)} className="p-1 rounded bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 transition-colors" title="Copy">
                  <Copy size={12} />
                </button>
              </div>
            </>
          )}
          {type === 'mobile' && (
            <div className="text-[10px] text-[var(--text-muted)] space-y-0.5">
              <div>Operator: <span className="text-white">{w.operator || w.bankName || '-'}</span></div>
              <div className="flex items-center gap-2">
                Number: <span className="text-white">{w.phoneNumber || w.accountNumber || '-'}</span>
                <button onClick={() => copyToClipboard(w.phoneNumber || w.accountNumber || '')} className="p-0.5 rounded bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"><Copy size={10} /></button>
              </div>
              <div>Name: <span className="text-white">{w.accountName || '-'}</span></div>
              <div>Country: <span className="text-white">{w.country || '-'}</span></div>
            </div>
          )}
          {type === 'bank' && (
            <div className="text-[10px] text-[var(--text-muted)] space-y-0.5">
              <div>Bank: <span className="text-white">{w.bank || w.bankName || '-'}</span></div>
              <div className="flex items-center gap-2">
                Account: <span className="text-white">{w.accountNumber || '-'}</span>
                <button onClick={() => copyToClipboard(w.accountNumber || '')} className="p-0.5 rounded bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"><Copy size={10} /></button>
              </div>
              {(w.iban || w.swiftCode) && (
                <div className="flex items-center gap-2">
                  {w.iban ? 'IBAN' : 'SWIFT'}: <span className="text-white">{w.iban || w.swiftCode}</span>
                  <button onClick={() => copyToClipboard(w.iban || w.swiftCode || '')} className="p-0.5 rounded bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"><Copy size={10} /></button>
                </div>
              )}
              <div>Holder: <span className="text-white">{w.accountName || '-'}</span></div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
