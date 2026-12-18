'use client';

/**
 * "Connect Google": lets the planner read Search Console and Analytics with
 * your own Google account (which already owns the properties), instead of a
 * service account that Search Console may refuse to add.
 */

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface Status { oauthConfigured: boolean; identity: { kind: 'oauth' | 'service'; email: string } | null; callback: string }

export default function GoogleConnect({ token, compact = false }: { token: string; compact?: boolean }) {
  const [s, setS] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);
  const auth = { Authorization: `Bearer ${token}` };
  useEffect(() => {
    fetch('/api/social/google/connect/', { headers: auth }).then((r) => r.json()).then(setS).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  if (!s) return null;

  const connect = async () => {
    if (!s.oauthConfigured) { setHelp(true); return; }
    setBusy(true);
    const r = await fetch('/api/social/google/connect/', { method: 'POST', headers: auth });
    const b = await r.json().catch(() => ({}));
    if (b.url) window.location.href = b.url; else { setBusy(false); alert(b.error || 'Couldn’t start Google sign-in'); }
  };
  const disconnect = async () => {
    if (!confirm('Disconnect your Google account from the planner?')) return;
    await fetch('/api/social/google/connect/', { method: 'DELETE', headers: auth });
    window.location.reload();
  };

  const oauth = s.identity?.kind === 'oauth';
  return (
    <div className={compact ? 'text-[12px] text-slate-500' : 'text-[13px] text-slate-600'}>
      {oauth ? (
        <span>Reading as <b className="text-slate-800">{s.identity!.email}</b> · <button onClick={disconnect} className="font-semibold text-slate-500 hover:text-slate-800">Disconnect</button></span>
      ) : (
        <span className="inline-flex flex-wrap items-center gap-2">
          {s.identity?.kind === 'service' && <span>Using the service account.</span>}
          <button onClick={connect} disabled={busy} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-white text-[13px] font-semibold px-3.5 py-1.5 disabled:opacity-50">
            {busy && <Loader2 size={13} className="animate-spin" />} Connect Google
          </button>
          <span>Uses your own Google account, which already owns Search Console and Analytics.</span>
        </span>
      )}
      {help && !s.oauthConfigured && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-[13px] text-slate-700 space-y-2">
          <p className="font-semibold">One-time setup in Google Cloud (project Sonobuddy):</p>
          <ol className="list-decimal pl-5 space-y-1">
            <li>APIs &amp; Services → <b>OAuth consent screen</b>: User type <b>External</b>, app name “SonoBuddy Planner”, your email. Add yourself as a test user, then <b>Publish app</b> (so the sign-in doesn’t expire after 7 days).</li>
            <li>APIs &amp; Services → <b>Credentials → Create credentials → OAuth client ID</b> → Web application.</li>
            <li>Authorized redirect URI: <code className="font-mono bg-white px-1 rounded">{s.callback}</code></li>
            <li>In Vercel, add <code className="font-mono">GOOGLE_OAUTH_CLIENT_ID</code> and <code className="font-mono">GOOGLE_OAUTH_CLIENT_SECRET</code> (type Secret), then redeploy and click Connect Google.</li>
          </ol>
        </div>
      )}
    </div>
  );
}
