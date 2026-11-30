import { useMemo, useState } from 'react';
import { ExternalLink, Receipt, RefreshCw } from 'lucide-react';

type ReceiptWorkspaceMode = 'platform' | 'receiptlab';

function buildPlatformCaptureUrl() {
  const params = new URLSearchParams(window.location.hash.includes('?') ? window.location.hash.slice(window.location.hash.indexOf('?') + 1) : '');
  params.set('platform', 'marketflow_platform');
  params.set('platformOnly', '1');
  if (!params.get('page')) params.set('page', 'dashboard');
  return `/receiptlab/?${params.toString()}`;
}

function buildReceiptLabUrl() {
  return '/receiptlab/?adminWorkspace=1';
}

export function ReceiptsPage() {
  const [frameKey, setFrameKey] = useState(0);
  const [mode, setMode] = useState<ReceiptWorkspaceMode>('platform');
  const activeUrl = useMemo(() => mode === 'platform' ? buildPlatformCaptureUrl() : buildReceiptLabUrl(), [frameKey, mode]);

  return (
    <div className="min-h-screen bg-[#08060d] text-white">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-4 md:px-6">
        <header className="mb-4 flex flex-col gap-3 rounded-3xl border border-white/10 bg-white/[0.04] p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-200">
              <Receipt size={22} />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-purple-300">Admin Capture Tool</p>
              <h1 className="mt-1 text-2xl font-black">ReceiptLab workspace</h1>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-white/60">
                Generate controlled Hallam Station platform captures and ReceiptLab receipt assets from the admin panel.
              </p>
            </div>
          </div>
          <div className="flex rounded-2xl border border-white/10 bg-black/20 p-1">
            <button
              onClick={() => setMode('platform')}
              className={`rounded-xl px-4 py-2 text-sm font-black transition-colors ${mode === 'platform' ? 'bg-purple-500 text-white' : 'text-white/60 hover:bg-white/10 hover:text-white'}`}
            >
              Platform captures
            </button>
            <button
              onClick={() => setMode('receiptlab')}
              className={`rounded-xl px-4 py-2 text-sm font-black transition-colors ${mode === 'receiptlab' ? 'bg-purple-500 text-white' : 'text-white/60 hover:bg-white/10 hover:text-white'}`}
            >
              ReceiptLab
            </button>
          </div>
        </header>

        <div className="mb-3 flex flex-wrap justify-end gap-2">
          <button
            onClick={() => setFrameKey((value) => value + 1)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-bold text-white hover:bg-white/10"
          >
            <RefreshCw size={15} /> Reload
          </button>
          <a
            href={activeUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-purple-500 px-4 py-2 text-sm font-black text-white hover:bg-purple-400"
          >
            <ExternalLink size={15} /> Open full screen
          </a>
        </div>

        <section className="relative flex-1 overflow-hidden rounded-3xl border border-white/10 bg-[#111018] shadow-2xl">
          <iframe
            key={`platform-${frameKey}`}
            src={activeUrl}
            title="Hallam Station platform captures"
            className="h-[calc(100vh-190px)] min-h-[520px] w-full border-0 bg-[#0B1120]"
            allow="clipboard-read; clipboard-write; fullscreen"
          />
        </section>
      </div>
    </div>
  );
}
