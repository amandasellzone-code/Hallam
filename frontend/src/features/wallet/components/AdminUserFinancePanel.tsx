import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import {
  DollarSign, TrendingUp, Send, Bell, CheckCircle, AlertTriangle,
  Plus, Minus, Gift, Zap, Users, RefreshCw,
  Gauge, Lock,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// AdminUserFinancePanel — Adjust balance, profit, or grant bonus to a user
// ─────────────────────────────────────────────────────────────────────────────
interface AdminUserFinancePanelProps {
  user: any;
  onUpdated: (data: Partial<any>) => void;
}

export function AdminUserFinancePanel({ user, onUpdated }: AdminUserFinancePanelProps) {
  const [mode, setMode] = useState<'balance' | 'profit' | 'bonus' | 'set_balance' | 'frozen_balance'>('balance');
  const [operation, setOperation] = useState<'add' | 'subtract'>('add');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [dailyScore, setDailyScore] = useState<any | null>(null);
  const [dailyScoreValue, setDailyScoreValue] = useState('');
  const [dailyScoreNote, setDailyScoreNote] = useState('');
  const [dailyScoreSaving, setDailyScoreSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.getUserDailyScoreAdmin(user.id)
      .then((score) => {
        if (cancelled) return;
        setDailyScore(score);
        setDailyScoreValue(String(Number(score?.score) || 0));
      })
      .catch(() => {
        if (!cancelled) setDailyScore(null);
      });
    return () => { cancelled = true; };
  }, [user.id]);

  const handleApply = async () => {
    const value = parseFloat(amount);
    if (
      isNaN(value) ||
      (mode !== 'set_balance' && value < 0) ||
      (mode !== 'frozen_balance' && mode !== 'set_balance' && value <= 0)
    ) {
      setError(
        mode === 'set_balance'
          ? 'Please enter a valid balance. Negative values are allowed.'
          : mode === 'frozen_balance'
            ? 'Please enter a valid amount. Use 0 to clear frozen balance.'
            : 'Please enter a valid amount greater than 0.'
      );
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    const delta = operation === 'subtract' ? -value : value;
    try {
      let updated: any;
      if (mode === 'balance') {
        updated = await api.adjustBalance(user.id, delta, note.trim() || undefined);
        setSuccess(delta >= 0 ? `Deposit credited for $${value.toLocaleString()}.` : `Balance decreased by $${value.toLocaleString()}.`);
      } else if (mode === 'profit') {
        updated = await api.adjustProfit(user.id, delta, note.trim() || undefined);
        setSuccess(`Profit ${delta >= 0 ? 'increased' : 'decreased'} by $${value.toLocaleString()}.`);
      } else if (mode === 'bonus') {
        updated = await api.grantBonus(user.id, value, note.trim() || undefined);
        setSuccess(`Bonus of $${value.toLocaleString()} granted. Balance + Profit credited.`);
      } else if (mode === 'set_balance') {
        updated = await api.setBalance(user.id, value, note.trim() || undefined);
        setSuccess(`Balance set to $${value.toLocaleString()}.`);
      } else if (mode === 'frozen_balance') {
        updated = await api.setFrozenBalance(user.id, value, note.trim() || undefined);
        setSuccess(value > 0 ? `Frozen balance set to $${value.toLocaleString()}.` : 'Frozen balance cleared.');
      }
      if (updated) onUpdated(updated);
      setAmount('');
      setNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Changes could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const modeConfig = {
    balance:     { label: '💰 Balance',     color: 'text-[var(--accent-primary)]',  bg: 'bg-[var(--accent-primary)]/10'  },
    profit:      { label: '📈 Profit',      color: 'text-[#00f5be]',           bg: 'bg-[#00f5be]/10'           },
    bonus:       { label: '🎁 Bonus',       color: 'text-[#9130ff]',            bg: 'bg-[#9130ff]/10'            },
    set_balance: { label: '🎯 Set Balance', color: 'text-[#0066ff]',              bg: 'bg-[#0066ff]/10'              },
    frozen_balance: { label: 'Freeze', color: 'text-[#06daf6]', bg: 'bg-[#06daf6]/10' },
  } as const;

  const handleDailyScoreSave = async () => {
    const value = Number(dailyScoreValue);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      setError('Daily score must be between 0 and 100.');
      return;
    }
    setDailyScoreSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await api.setUserDailyScoreAdmin(user.id, value, dailyScoreNote.trim() || undefined);
      setDailyScore(updated);
      setDailyScoreValue(String(Number(updated?.score) || value));
      setDailyScoreNote('');
      setSuccess(`Daily score set to ${Number(updated?.score ?? value).toFixed(0)}%.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Daily score update failed.');
    } finally {
      setDailyScoreSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Current values */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-[#221d21] rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <DollarSign size={12} className="text-[var(--accent-primary)]" />
            <p className="text-[10px] text-[var(--text-muted)]">Balance</p>
          </div>
          <p className="text-sm font-bold text-[var(--accent-primary)]">
            ${(Number(user.balance) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-[#221d21] rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <TrendingUp size={12} className="text-[#00f5be]" />
            <p className="text-[10px] text-[var(--text-muted)]">Total Profit</p>
          </div>
          <p className="text-sm font-bold text-[#00f5be]">
            ${(Number(user.totalProfit) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-[#221d21] rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Lock size={12} className="text-[#06daf6]" />
            <p className="text-[10px] text-[var(--text-muted)]">Frozen</p>
          </div>
          <p className="text-sm font-bold text-[#06daf6]">
            ${(Number(user.frozenBalance) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--accent-primary)]/15 bg-[var(--accent-primary)]/5 p-3">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-primary)]/10">
              <Gauge size={16} className="text-[var(--accent-primary)]" />
            </div>
            <div>
              <p className="text-xs font-bold">Daily Score</p>
              <p className="text-[10px] text-[var(--text-muted)]">
                {dailyScore ? `${dailyScore.completedSequences || 0}/3 sequences today` : 'Backend score control'}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-black/25 px-2.5 py-1 text-xs font-black text-[var(--accent-primary)]">
            {Number(dailyScore?.score || dailyScoreValue || 0).toFixed(0)}%
          </span>
        </div>
        <div className="mb-3 h-2 overflow-hidden rounded-full bg-black/30">
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,#c9a227,#00f5be)]"
            style={{ width: `${Math.min(100, Math.max(0, Number(dailyScore?.score || dailyScoreValue || 0)))}%` }}
          />
        </div>
        <div className="grid grid-cols-[0.65fr_1fr] gap-2">
          <div>
            <label className="mb-1 block text-[10px] text-[var(--text-muted)]">Score %</label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={dailyScoreValue}
              onChange={e => setDailyScoreValue(e.target.value)}
              className="w-full rounded-lg border border-white/[0.06] bg-[#221d21] px-3 py-2 text-xs outline-none focus:border-[var(--accent-primary)]/40"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] text-[var(--text-muted)]">Admin note</label>
            <input
              type="text"
              value={dailyScoreNote}
              onChange={e => setDailyScoreNote(e.target.value)}
              placeholder="Optional reason"
              className="w-full rounded-lg border border-white/[0.06] bg-[#221d21] px-3 py-2 text-xs outline-none focus:border-[var(--accent-primary)]/40"
            />
          </div>
        </div>
        <button
          onClick={handleDailyScoreSave}
          disabled={dailyScoreSaving || dailyScoreValue === ''}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          {dailyScoreSaving ? <><RefreshCw size={13} className="animate-spin" /> Saving...</> : 'Save Daily Score'}
        </button>
      </div>

      {/* Mode selector */}
      <div className="grid grid-cols-2 gap-1 bg-white/[0.03] rounded-xl p-1 sm:grid-cols-5">
        {(Object.keys(modeConfig) as Array<keyof typeof modeConfig>).map(m => (
          <button key={m} onClick={() => { setMode(m); setError(''); setSuccess(''); }}
            className={`py-2 rounded-lg text-[10px] font-medium transition-all text-center ${
              mode === m ? 'bg-[var(--accent-primary)] text-black' : 'text-[var(--text-muted)] hover:text-white'
            }`}>
            {modeConfig[m].label}
          </button>
        ))}
      </div>

      {/* Add / Subtract (not for bonus or set_balance) */}
      {(mode === 'balance' || mode === 'profit') && (
        <div className="flex gap-2">
          <button onClick={() => setOperation('add')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${
              operation === 'add'
                ? 'border-[#00f5be] bg-[#00f5be]/15 text-[#00f5be]'
                : 'border-white/[0.06] text-[var(--text-muted)] hover:border-[#00f5be]/30'
            }`}>
            <Plus size={14} /> Add
          </button>
          <button onClick={() => setOperation('subtract')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${
              operation === 'subtract'
                ? 'border-[#ff4c56] bg-[#ff4c56]/15 text-[#ff4c56]'
                : 'border-white/[0.06] text-[var(--text-muted)] hover:border-[#ff4c56]/30'
            }`}>
            <Minus size={14} /> Subtract
          </button>
        </div>
      )}

      {/* Amount */}
      <div>
        <label className="text-[10px] text-[var(--text-muted)] mb-1 block">
          Amount (USD) *
          {mode === 'set_balance' && <span className="ml-1 text-[#0066ff]">— will replace current balance</span>}
          {mode === 'bonus' && <span className="ml-1 text-[#9130ff]">— credited to both balance & profit</span>}
        </label>
        <input type="number" value={amount} onChange={e => { setAmount(e.target.value); setError(''); }}
          placeholder={mode === 'set_balance' ? '-0.00' : '0.00'}
          min={mode === 'set_balance' ? undefined : '0'}
          step="0.01"
          className="w-full bg-[#221d21] border border-white/[0.06] rounded-xl px-3 py-2.5 text-sm focus:border-[var(--accent-primary)]/40 outline-none" />
      </div>

      {/* Note */}
      <div>
        <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Internal note (optional — not sent to user)</label>
        <input type="text" value={note} onChange={e => setNote(e.target.value)}
          placeholder="Reason for this adjustment…"
          className="w-full bg-[#221d21] border border-white/[0.06] rounded-xl px-3 py-2 text-xs focus:border-[var(--accent-primary)]/40 outline-none" />
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[#ff4c56]/10 border border-[#ff4c56]/20 text-[#ff4c56] text-xs">
          <AlertTriangle size={14} /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[#00f5be]/10 border border-[#00f5be]/20 text-[#00f5be] text-xs">
          <CheckCircle size={14} /> {success}
        </div>
      )}

      <button onClick={handleApply} disabled={saving || !amount}
        className={`w-full py-3 rounded-xl text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
          mode === 'bonus' ? 'bg-[#9130ff] hover:bg-[#9130ff]/70 text-white'
          : mode === 'set_balance' ? 'bg-[#0066ff] hover:bg-[#0066ff]/70 text-white'
          : mode === 'frozen_balance' ? 'bg-[#06daf6] hover:bg-[#06daf6]/70 text-white'
          : operation === 'add' ? 'bg-[#00f5be] hover:bg-[#00f5be]/70 text-white'
          : 'bg-[#ff4c56] hover:bg-[#ff4c56]/70 text-white'
        }`}>
        {saving ? <><RefreshCw size={14} className="animate-spin" /> Applying…</> : (
          mode === 'bonus' ? <><Gift size={14} /> Grant ${ amount || '0' } Bonus</>
          : mode === 'set_balance' ? <><Zap size={14} /> Set Balance to ${amount || '0'}</>
          : mode === 'frozen_balance' ? <><Lock size={14} /> Set Frozen to ${amount || '0'}</>
          : <><>{operation === 'add' ? <Plus size={14} /> : <Minus size={14} />}</> {operation === 'add' ? 'Add' : 'Subtract'} ${amount || '0'} {mode === 'balance' ? 'Balance' : 'Profit'}</>
        )}
      </button>

      <p className="text-[10px] text-[var(--text-muted)] text-center">
        Changes are saved to the backend and reflected after account refresh.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AdminBroadcastPanel — Send a notification directly to a specific user
// Fully autonomous — no balance change required
// Route: POST /admin/users/:id/notify  →  api.notifyUser()
// ─────────────────────────────────────────────────────────────────────────────
interface AdminBroadcastPanelProps {
  user: any;
}

export function AdminBroadcastPanel({ user }: AdminBroadcastPanelProps) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'info' | 'success' | 'warning' | 'error'>('info');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const quickMessages = [
    {
      label: '👋 Welcome',
      title: 'Welcome to Hallam Station!',
      message: `Hi ${user.username || 'there'}, your account is now active. Open My Data Tasks and complete your product data task sequence when ready.`,
      type: 'success' as const,
    },
    {
      label: '✅ KYC Approved',
      title: 'KYC Verification Approved',
      message: 'Your identity has been successfully verified. You can now request withdrawals.',
      type: 'success' as const,
    },
    {
      label: '❌ KYC Rejected',
      title: 'KYC Verification Rejected',
      message: 'Your KYC documents could not be verified. Please re-submit clear, valid documents.',
      type: 'warning' as const,
    },
    {
      label: '💰 Deposit Approved',
      title: 'Deposit Approved',
      message: 'Your deposit has been approved and credited to your account balance.',
      type: 'success' as const,
    },
    {
      label: '💸 Withdrawal Sent',
      title: 'Withdrawal Processed',
      message: 'Your withdrawal request has been processed. Funds are on their way.',
      type: 'success' as const,
    },
    {
      label: '🚫 Withdrawal Rejected',
      title: 'Withdrawal Rejected',
      message: 'Your withdrawal request has been rejected. Please contact support for details.',
      type: 'warning' as const,
    },
    {
      label: '🎁 Bonus Granted',
      title: 'Bonus Credited!',
      message: 'A bonus has been credited to your account. Check your balance.',
      type: 'success' as const,
    },
    {
      label: '⚠️ Action Required',
      title: 'Action Required',
      message: 'Please complete your KYC verification to unlock all features of the platform.',
      type: 'warning' as const,
    },
    {
      label: '🔒 Account Notice',
      title: 'Account Notice',
      message: 'Your account requires attention. Please contact our support team.',
      type: 'error' as const,
    },
  ];

  const typeConfig = {
    info:    { bg: 'bg-[#0066ff]/20 text-[#0066ff] border-[#0066ff]/40',    dot: 'bg-[#0066ff]/70'    },
    success: { bg: 'bg-[#00f5be]/20 text-[#00f5be] border-[#00f5be]/40', dot: 'bg-[#00f5be]/70'   },
    warning: { bg: 'bg-[#ffd700]/20 text-[#ffd700] border-[#ffd700]/40', dot: 'bg-[#ffd700]/70' },
    error:   { bg: 'bg-[#ff4c56]/20 text-[#ff4c56] border-[#ff4c56]/40',       dot: 'bg-[#ff4c56]/70'     },
  } as const;

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      setError('Title and message are required.');
      return;
    }
    setSending(true);
    setError('');
    setSent(false);
    try {
      // ✅ Correct route: POST /admin/users/:id/notify
      await api.notifyUser(user.id, title.trim(), message.trim(), type);
      setSent(true);
      setTitle('');
      setMessage('');
      setTimeout(() => setSent(false), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your message could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const applyQuick = (q: typeof quickMessages[0]) => {
    setTitle(q.title);
    setMessage(q.message);
    setType(q.type);
    setError('');
    setSent(false);
  };

  return (
    <div className="space-y-4">
      {/* Recipient */}
      <div className="bg-[#221d21] rounded-xl p-3 flex items-center gap-3 border border-white/[0.06]">
        {user.avatar ? (
          <img src={user.avatar} alt={user.username} className="w-10 h-10 rounded-full object-cover border border-white/10 flex-shrink-0" />
        ) : (
          <div className="w-10 h-10 rounded-full bg-[var(--accent-primary)]/15 flex items-center justify-center text-[var(--accent-primary)] font-bold flex-shrink-0">
            {String(user.username || user.email || 'U').charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold truncate">{user.username || user.name}</p>
          <p className="text-[10px] text-[var(--text-muted)] truncate">{user.email}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Bell size={13} className="text-[var(--accent-primary)]" />
          <span className="text-[10px] text-[var(--accent-primary)] font-medium">Direct notify</span>
        </div>
      </div>

      {/* Quick messages */}
      <div>
        <p className="text-[10px] text-[var(--text-muted)] mb-2">Quick templates</p>
        <div className="flex flex-wrap gap-1.5">
          {quickMessages.map((q, i) => (
            <button key={i} onClick={() => applyQuick(q)}
              className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-[var(--accent-primary)]/10 hover:text-[var(--accent-primary)] text-[10px] text-[var(--text-secondary)] transition-colors border border-white/[0.06] hover:border-[var(--accent-primary)]/30">
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* Type selector */}
      <div>
        <p className="text-[10px] text-[var(--text-muted)] mb-1.5">Notification type</p>
        <div className="flex gap-1">
          {(Object.keys(typeConfig) as Array<keyof typeof typeConfig>).map(t => (
            <button key={t} onClick={() => setType(t)}
              className={`flex-1 py-2 rounded-lg text-[10px] font-semibold capitalize transition-all border ${
                type === t ? typeConfig[t].bg : 'bg-white/[0.03] text-[var(--text-muted)] border-transparent hover:border-white/10'
              }`}>
              <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${type === t ? typeConfig[t].dot : 'bg-white/20'}`} />
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Title */}
      <div>
        <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Title *</label>
        <input type="text" value={title} onChange={e => { setTitle(e.target.value); setError(''); }}
          placeholder="e.g. Deposit Approved"
          className="w-full bg-[#221d21] border border-white/[0.06] rounded-xl px-3 py-2.5 text-xs focus:border-[var(--accent-primary)]/40 outline-none transition-colors" />
      </div>

      {/* Message */}
      <div>
        <label className="text-[10px] text-[var(--text-muted)] mb-1 block">Message *</label>
        <textarea value={message} onChange={e => { setMessage(e.target.value); setError(''); }}
          placeholder="Write the notification message here…" rows={3}
          className="w-full bg-[#221d21] border border-white/[0.06] rounded-xl px-3 py-2.5 text-xs resize-none focus:border-[var(--accent-primary)]/40 outline-none transition-colors" />
        <p className="text-[10px] text-[var(--text-muted)] mt-1">{message.length} characters</p>
      </div>

      {/* Preview */}
      {title.trim() && message.trim() && (
        <div className={`rounded-xl p-3 border ${typeConfig[type].bg}`}>
          <p className="text-[10px] font-bold mb-1 uppercase tracking-wider opacity-70">Preview</p>
          <p className="text-xs font-semibold">{title}</p>
          <p className="text-[10px] mt-0.5 opacity-80">{message}</p>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[#ff4c56]/10 border border-[#ff4c56]/20 text-[#ff4c56] text-xs">
          <AlertTriangle size={14} /> {error}
        </div>
      )}
      {sent && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[#00f5be]/10 border border-[#00f5be]/20 text-[#00f5be] text-xs">
          <CheckCircle size={14} /> Notification sent — will appear in user's bell within 30 seconds.
        </div>
      )}

      <button onClick={handleSend} disabled={sending || !title.trim() || !message.trim()}
        className="w-full py-3 rounded-xl bg-[var(--accent-primary)] text-black text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
        {sending ? <><RefreshCw size={14} className="animate-spin" /> Sending…</> : <><Send size={14} /> Send Notification</>}
      </button>

      <p className="text-[10px] text-[var(--text-muted)] text-center">
        Delivered via <span className="text-white/60">POST /admin/users/{'{id}'}/notify</span>. User receives it via SSE or polling.
      </p>
    </div>
  );
}
