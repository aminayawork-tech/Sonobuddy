'use client';

/**
 * Email (owner-only, same sign-in as the analytics dashboard): write an email
 * to SonoBuddy Registry Prep users, preview it, send yourself a test, then
 * send it to an audience. Sent from hello@sonobuddy.com through Resend.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Check, Copy, Loader2, Mail, Send, Users } from 'lucide-react';
import { BRAND, renderEmail } from '@/lib/email/template';

const TOKEN_KEY = 'sb_analytics_token';
const DRAFT_KEY = 'sb_email_draft';
const TEST_KEY = 'sb_email_test_to';

interface Campaign {
  id: string; subject: string; audience: string; sentAt: string; recipients: number; failed: number; skippedUnsubscribed: number;
  delivered: number; opened: number; clicked: number; bounced: number; complained: number;
}
interface Status {
  missing: string[]; needsFunction: boolean; sql?: string; audienceError: string | null;
  total: number | null; registries: { id: string; count: number }[]; campaigns: Campaign[]; webhook: boolean;
}
interface Audience { plan: 'all' | 'free' | 'pro'; registry: string; signedUpWithin: number; inactiveFor: number }

const STARTER = {
  subject: 'Your free Quick 10 is waiting, {{name}}',
  body: `Hi {{name}},

A few minutes a day is all it takes. Your free **Quick 10** is ready: ten registry-style questions with explanations, about five minutes.

[[Start today's Quick 10](https://www.sonobuddy.com/prep/open/?to=quick10)]

Good luck with your studying,
The SonoBuddy team`,
};

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : '–');
const when = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function EmailPage() {
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<Audience>({ plan: 'all', registry: 'all', signedUpWithin: 0, inactiveFor: 0 });
  const [reach, setReach] = useState<{ count: number; unsubscribed: number; description: string } | null>(null);
  const [counting, setCounting] = useState(false);
  const [testTo, setTestTo] = useState('');
  const [busy, setBusy] = useState<'test' | 'send' | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    setToken(read(TOKEN_KEY) || '');
    setTestTo(read(TEST_KEY) || '');
    try {
      const d = JSON.parse(read(DRAFT_KEY) || 'null');
      setSubject(d?.subject ?? STARTER.subject);
      setBody(d?.body ?? STARTER.body);
    } catch { setSubject(STARTER.subject); setBody(STARTER.body); }
  }, []);
  useEffect(() => { if (subject || body) write(DRAFT_KEY, JSON.stringify({ subject, body })); }, [subject, body]);

  const api = useCallback(async (init?: RequestInit) => {
    const res = await fetch('/api/email/', { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, referrerPolicy: 'no-referrer' });
    const b = await res.json().catch(() => ({}));
    return { res, b };
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const { res, b } = await api();
      if (res.status === 401) { setToken(''); return; }
      if (!res.ok) { setLoadError(b.error || `Request failed (${res.status})`); return; }
      setStatus(b); setLoadError(null);
    } catch { setLoadError('Couldn’t load the email settings.'); }
  }, [api, token]);
  useEffect(() => { load(); }, [load]);

  const ready = !!status && !status.needsFunction && status.total !== null && !status.audienceError;

  // Live audience size, a moment after the filters stop changing.
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (!ready) return;
    clearTimeout(timer.current);
    setCounting(true);
    timer.current = setTimeout(async () => {
      const { res, b } = await api({ method: 'POST', body: JSON.stringify({ action: 'count', audience }) });
      setCounting(false);
      if (res.ok) setReach(b);
    }, 350);
    return () => clearTimeout(timer.current);
  }, [audience, ready, api]);

  const preview = useMemo(
    () => renderEmail({ subject, body, name: 'Alex', unsubscribeUrl: '#', address: 'Your mailing address' }),
    [subject, body]
  );

  const sendTest = async () => {
    setBusy('test'); setNote(null); write(TEST_KEY, testTo.trim());
    const { res, b } = await api({ method: 'POST', body: JSON.stringify({ action: 'test', draft: { subject, body }, to: testTo }) });
    setBusy(null);
    setNote(res.ok ? { ok: true, text: `Test sent to ${testTo.trim()}. It can take a minute to arrive; check spam the first time.` } : { ok: false, text: b.error || 'The test didn’t send.' });
  };

  const send = async () => {
    if (!reach) return;
    setBusy('send'); setNote(null);
    const { res, b } = await api({ method: 'POST', body: JSON.stringify({ action: 'send', draft: { subject, body }, audience, expect: reach.count }) });
    setBusy(null); setConfirming(false);
    if (res.ok) {
      setNote({ ok: true, text: `Sent to ${b.sent.toLocaleString()} people${b.failed ? `. ${b.failed} didn’t go out: ${b.error ?? 'Resend refused them'}` : ''}.` });
      load();
    } else {
      setNote({ ok: false, text: b.error || 'The email didn’t send.' });
      if (b.count != null && reach) setReach({ ...reach, count: b.count });
    }
  };

  const canSend = ready && !!reach?.count && !!subject.trim() && !!body.trim() && !status?.missing.includes('EMAIL_POSTAL_ADDRESS') && !status?.missing.includes('RESEND_API_KEY');

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-slate-800">
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-5 h-16 flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 mr-auto min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" className="w-8 h-8 rounded-[10px] shrink-0" />
            <p className="text-[17px] font-black tracking-tight whitespace-nowrap">
              <span className="text-slate-900">Sono</span><span className="text-sky-500">Buddy</span>
              <span className="text-slate-400 font-semibold"> Email</span>
            </p>
          </div>
          <a href="/admin/heatmap/" className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Apps</a>
          <a href="/admin/planner/" className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Planner</a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-5 py-6 sm:py-8 space-y-5">
        <div>
          <h1 className="text-[22px] font-black text-slate-900">Email Registry Prep users</h1>
          <p className="text-[13px] text-slate-500">From {BRAND.from.replace(/</g, '‹').replace(/>/g, '›')}. Replies go to your hello@ inbox.</p>
        </div>

        {token === '' && <Card><p className="text-[14px] text-slate-700">Sign in on the <a href="/admin/heatmap/" className="text-sky-600 font-semibold">analytics dashboard</a> first, then come back.</p></Card>}
        {token && !status && !loadError && <Card><p className="flex items-center gap-2 text-[14px] text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Loading…</p></Card>}
        {loadError && <Card><p className="text-[14px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{loadError}</p></Card>}
        {status && <Setup s={status} />}

        {status && (
          <div className="grid lg:grid-cols-2 gap-5 items-start">
            <Card className="space-y-4">
              <Field label="Subject">
                <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[15px] focus:outline-none focus:ring-2 focus:ring-emerald-400" />
              </Field>
              <Field label="Message">
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[14px] leading-relaxed font-mono focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                <p className="text-[12px] text-slate-500 mt-1.5 leading-relaxed">
                  Blank line = new paragraph · <code>**bold**</code> · <code>[link text](https://…)</code> · a line with only <code>[[Button text](https://…)]</code> becomes a button · <code>{'{{name}}'}</code> = first name (“there” if unknown).
                </p>
              </Field>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" />Who gets it</p>
                <div className="flex flex-wrap gap-2">
                  {(['all', 'free', 'pro'] as const).map((p) => (
                    <button key={p} onClick={() => setAudience({ ...audience, plan: p })}
                      className={clsx('rounded-full px-3 py-1.5 text-[13px] font-semibold border', audience.plan === p ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50')}>
                      {p === 'all' ? 'Everyone' : p === 'free' ? 'Free' : 'Pro'}
                    </button>
                  ))}
                </div>
                <div className="grid sm:grid-cols-3 gap-2">
                  <Select label="Registry" value={audience.registry} onChange={(v) => setAudience({ ...audience, registry: v })}
                    options={[['all', 'Any registry'], ...(status.registries.map((r) => [r.id, `${r.id.toUpperCase()} (${r.count})`] as [string, string]))]} />
                  <Select label="Signed up" value={String(audience.signedUpWithin)} onChange={(v) => setAudience({ ...audience, signedUpWithin: Number(v) })}
                    options={[['0', 'Any time'], ['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']]} />
                  <Select label="Last active" value={String(audience.inactiveFor)} onChange={(v) => setAudience({ ...audience, inactiveFor: Number(v) })}
                    options={[['0', 'Any time'], ['3', '3+ days ago'], ['7', '7+ days ago'], ['14', '14+ days ago'], ['30', '30+ days ago']]} />
                </div>
                <p className="text-[14px] text-slate-700 min-h-[22px]">
                  {!ready ? <span className="text-slate-400">Finish setup to see your audience.</span>
                    : counting || !reach ? <span className="text-slate-400">Counting…</span>
                    : <><b className="text-slate-900 tabular-nums">{reach.count.toLocaleString()}</b> {reach.count === 1 ? 'person' : 'people'}{reach.unsubscribed ? <span className="text-slate-500"> ({reach.unsubscribed} unsubscribed, skipped)</span> : null}</>}
                </p>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input value={testTo} onChange={(e) => setTestTo(e.target.value)} type="email" placeholder="Send a test to…" aria-label="Test email address"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                  <button onClick={sendTest} disabled={busy !== null || !testTo.trim() || status.missing.includes('RESEND_API_KEY')}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
                    {busy === 'test' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}Send test
                  </button>
                </div>
                <button onClick={() => setConfirming(true)} disabled={!canSend || busy !== null}
                  className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-bold text-white disabled:opacity-40" style={{ background: BRAND.green }}>
                  <Send className="w-4 h-4" />{reach?.count ? `Send to ${reach.count.toLocaleString()} ${reach.count === 1 ? 'person' : 'people'}…` : 'Send…'}
                </button>
                {note && <p role="status" className={clsx('text-[13px] rounded-xl px-3 py-2', note.ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200')}>{note.text}</p>}
              </div>
            </Card>

            <Card className="p-0 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Preview</p>
                <p className="text-[14px] font-semibold text-slate-900 truncate">{preview.subject || 'No subject yet'}</p>
              </div>
              <iframe title="Email preview" srcDoc={preview.html} sandbox="" className="w-full h-[620px] bg-[#F3F5F8]" />
            </Card>
          </div>
        )}

        {status && <History campaigns={status.campaigns} webhook={status.webhook} />}
      </main>

      {confirming && reach && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-end sm:items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-xl">
            <p id="confirm-title" className="text-[17px] font-black text-slate-900">Send to {reach.count.toLocaleString()} {reach.count === 1 ? 'person' : 'people'}?</p>
            <dl className="text-[14px] space-y-1.5">
              <div><dt className="inline text-slate-500">Subject: </dt><dd className="inline font-semibold text-slate-900">{subject}</dd></div>
              <div><dt className="inline text-slate-500">Audience: </dt><dd className="inline text-slate-900">{reach.description}</dd></div>
            </dl>
            <p className="text-[13px] text-slate-500">This can’t be undone. Each person gets their own copy, with their own unsubscribe link.</p>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setConfirming(false)} disabled={busy === 'send'} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button onClick={send} disabled={busy === 'send'} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[14px] font-bold text-white" style={{ background: BRAND.green }}>
                {busy === 'send' ? <><Loader2 className="w-4 h-4 animate-spin" />Sending…</> : 'Send now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={clsx('bg-white rounded-2xl border border-slate-200 p-5', className)}>{children}</section>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">{label}</span>{children}</label>;
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="block">
      <span className="block text-[12px] text-slate-500 mb-1">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[13px] font-semibold text-slate-800">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

const LABELS: Record<string, string> = {
  RESEND_API_KEY: 'your Resend key (the one the feedback form uses)',
  EMAIL_POSTAL_ADDRESS: 'your business mailing address, shown in every email footer (required by law)',
};

function Setup({ s }: { s: Status }) {
  const [copied, setCopied] = useState(false);
  const steps: React.ReactNode[] = [];
  if (s.missing.length) {
    steps.push(
      <div key="env">
        <p className="font-semibold text-slate-900">Add in Vercel → Settings → Environment Variables (type Secret), then redeploy:</p>
        <ul className="list-disc pl-5 mt-1 space-y-0.5">{s.missing.map((m) => <li key={m}><code className="font-semibold">{m}</code>{LABELS[m] ? `: ${LABELS[m]}` : ''}</li>)}</ul>
      </div>
    );
  }
  if (s.needsFunction && s.sql) {
    steps.push(
      <div key="sql">
        <p className="font-semibold text-slate-900">Run this once in SonoBuddy Registry Prep’s Supabase → SQL Editor:</p>
        <p className="text-slate-500 text-[13px]">It lets admin accounts (including the analytics reader) list who can be emailed. Read-only; test and admin accounts are left out.</p>
        <div className="relative mt-2">
          <pre className="bg-slate-900 text-slate-100 text-[12px] leading-relaxed rounded-xl p-4 max-h-56 overflow-auto">{s.sql}</pre>
          <button onClick={() => { navigator.clipboard?.writeText(s.sql!); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
            className="absolute top-2 right-2 flex items-center gap-1 rounded-lg bg-white/90 px-2 py-1 text-[12px] font-semibold text-slate-800">
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}{copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    );
  }
  if (s.audienceError) steps.push(<p key="err" className="text-red-700">Couldn’t read the audience: {s.audienceError}</p>);
  if (!steps.length) return null;
  return <Card className="space-y-4 text-[14px] text-slate-700"><p className="text-[15px] font-black text-slate-900">Finish setup</p>{steps}</Card>;
}

function History({ campaigns, webhook }: { campaigns: Campaign[]; webhook: boolean }) {
  return (
    <Card>
      <p className="text-[15px] font-black text-slate-900 mb-1">Sent emails</p>
      {!webhook && <p className="text-[12px] text-slate-500 mb-3">Delivered, opened and clicked counts appear once the Resend webhook is connected (RESEND_WEBHOOK_SECRET).</p>}
      {campaigns.length === 0 ? <p className="text-[13px] text-slate-500">Nothing sent yet.</p> : (
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-[13px] tabular-nums">
            <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-3 font-semibold">Email</th><th className="py-2 px-3 font-semibold">Sent</th><th className="py-2 px-3 font-semibold text-right">To</th>
              <th className="py-2 px-3 font-semibold text-right">Delivered</th><th className="py-2 px-3 font-semibold text-right">Opened</th><th className="py-2 px-3 font-semibold text-right">Clicked</th><th className="py-2 pl-3 font-semibold text-right">Bounced</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 pr-3 min-w-[220px]"><p className="font-semibold text-slate-900">{c.subject}</p><p className="text-[12px] text-slate-500">{c.audience}{c.failed ? ` · ${c.failed} failed` : ''}</p></td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">{when(c.sentAt)}</td>
                  <td className="py-2.5 px-3 text-right">{c.recipients.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-right">{pct(c.delivered, c.recipients)}</td>
                  <td className="py-2.5 px-3 text-right">{pct(c.opened, c.delivered || c.recipients)}</td>
                  <td className="py-2.5 px-3 text-right">{pct(c.clicked, c.delivered || c.recipients)}</td>
                  <td className="py-2.5 pl-3 text-right">{c.bounced + c.complained || '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
