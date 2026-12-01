import { Coins, Landmark, Smartphone } from 'lucide-react';

export function PaymentMethodIcon({ type, size = 22 }: { type: string; size?: number }) {
  const Icon = type === 'crypto' ? Coins : type === 'mobile' ? Smartphone : Landmark;
  return <Icon size={size} aria-hidden="true" className="shrink-0 text-[var(--accent-primary)]" />;
}
