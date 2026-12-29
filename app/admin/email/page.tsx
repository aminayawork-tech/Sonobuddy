'use client';

/**
 * Email (owner-only, same sign-in as the analytics dashboard), for SonoBuddy
 * Registry Prep or SonoBuddy AI users (switch at the top). Three tabs:
 *  - Emails: a library of emails you write, test, schedule and send
 *  - Automatic: emails that send themselves when something happens
 *  - Sent: everything that went out, with delivery and open counts
 * Sent from hello@sonobuddy.com through Resend.
 */

import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { CalendarClock, Check, Copy, Loader2, Mail, Plus, Send, Trash2, Users, Zap } from 'lucide-react';
import { renderEmail } from '@/lib/email/template';
import { AUTOMATIONS_FOR, TEMPLATES_FOR, type AutomationId, type AutomationMeta, type Template } from '@/lib/email/templates';
import { BRANDS, EMAIL_APPS, type Brand, type EmailApp } from '@/lib/email/apps';

const TOKEN_KEY = 'sb_analytics_token';
const TEST_KEY = 'sb_email_test_to';
const TAB_KEY = 'sb_email_tab';
const APP_KEY = 'sb_email_app';

/** The app being emailed, with its look, templates and automatic emails. */
interface AppInfo { app: EmailApp; brand: Brand; templates: Template[]; automations: AutomationMeta[] }
const infoFor = (app: EmailApp): AppInfo => ({ app, brand: BRANDS[app], templates: TEMPLATES_FOR[app], automations: AUTOMATIONS_FOR[app] });
const AppCtx = createContext<AppInfo>(infoFor('prep'));
const useApp = () => useContext(AppCtx);

interface Audience { plan: 'all' | 'free' | 'pro'; registry: string; signedUpWithin: number; inactiveFor: number }
interface SavedEmail {
  id: string; name: string; subject: string; body: string; audience: Audience;
  status: 'draft' | 'scheduled' | 'sent'; sendOn?: string; sentAt?: string; sentCount?: number; createdAt: string; updatedAt: string;
}
interface Campaign {
  id: string; subject: string; audience: string; sentAt: string; recipients: number; failed: number; skippedUnsubscribed: number;
  delivered: number; opened: number; clicked: number; bounced: number; complained: number;
}
interface AutoConfig { enabled: boolean; subject: string; body: string; enabledAt?: string }
interface Status {
  app?: EmailApp; from?: string;
  missing: string[]; needsFunction: boolean; sql?: string; audienceError: string | null;
  total: number | null; registries: { id: string; count: number }[]; campaigns: Campaign[]; webhook: boolean;
  emails: SavedEmail[]; today: string;
  automations: { configs: Record<AutomationId, AutoConfig>; totals: Record<string, number>; due: Record<string, number> };
}
type Tab = 'emails' | 'auto' | 'sent';

const ALL: Audience = { plan: 'all', registry: 'all', signedUpWithin: 0, inactiveFor: 0 };
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : '–');
const when = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const dateLabel = (ymd: string) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });

export default function EmailPage() {
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('emails');
  const [testTo, setTestTo] = useState('');
  const [app, setApp] = useState<EmailApp>('prep');
  const info = useMemo(() => infoFor(app), [app]);
  const BRAND = info.brand;

  useEffect(() => {
    setToken(read(TOKEN_KEY) || '');
    setTestTo(read(TEST_KEY) || '');
    const t = read(TAB_KEY);
    if (t === 'emails' || t === 'auto' || t === 'sent') setTab(t);
    if (read(APP_KEY) === 'ai') setApp('ai');
  }, []);
  const pickTab = (t: Tab) => { setTab(t); write(TAB_KEY, t); };
  const pickApp = (a: EmailApp) => { if (a === app) return; setStatus(null); setLoadError(null); setApp(a); write(APP_KEY, a); };

  const api = useCallback(async (body?: Record<string, unknown>) => {
    const res = await fetch(`/api/email/?app=${app}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify({ ...body, app }) : undefined,
      referrerPolicy: 'no-referrer',
    });
    const b = await res.json().catch(() => ({}));
    return { res, b };
  }, [token, app]);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const { res, b } = await api();
      if (res.status === 401) { setToken(''); return; }
      if (!res.ok) { setLoadError(b.error || `Request failed (${res.status})`); return; }
      if (b.app && b.app !== app) return; // an answer for the app we just switched away from
      setStatus(b); setLoadError(null);
    } catch { setLoadError('Couldn’t load the email settings.'); }
  }, [api, token, app]);
  useEffect(() => { load(); }, [load]);

  const ready = !!status && !status.needsFunction && status.total !== null && !status.audienceError;
  const canSend = ready && !status!.missing.includes('EMAIL_POSTAL_ADDRESS') && !status!.missing.includes('RESEND_API_KEY');
  const rememberTest = (v: string) => { setTestTo(v); write(TEST_KEY, v.trim()); };

  const sendTest = async (subject: string, body: string) => {
    const { res, b } = await api({ action: 'test', draft: { subject, body }, to: testTo });
    return res.ok ? { ok: true, text: `Test sent to ${testTo.trim()}. It can take a minute; check spam the first time.` } : { ok: false, text: b.error || 'The test didn’t send.' };
  };

  const counts = status ? {
    emails: status.emails.filter((e) => e.status !== 'sent').length,
    auto: info.automations.filter((a) => status.automations.configs[a.id]?.enabled).length,
    sent: status.campaigns.length,
  } : null;

  return (
    <AppCtx.Provider value={info}>
    <div className="min-h-screen bg-[#F3F5F8] text-slate-800">
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-5 h-16 flex items-center gap-2 sm:gap-4">
          <a href="/admin/heatmap/" aria-label="SonoBuddy analytics home" className="flex items-center gap-2.5 mr-auto min-w-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" className="w-8 h-8 rounded-[10px] shrink-0" />
            <p className="text-[17px] font-black tracking-tight whitespace-nowrap">
              <span className="text-slate-900">Sono</span><span className="text-sky-500">Buddy</span>
              <span className="text-slate-400 font-semibold"> Email</span>
            </p>
          </a>
          <a href="/admin/heatmap/" className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Apps</a>
          <a href="/admin/planner/" className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Planner</a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-5 py-6 sm:py-8 space-y-5">
        <div className="inline-flex rounded-full bg-white border border-slate-200 p-1" role="tablist" aria-label="App">
          {EMAIL_APPS.map((a) => (
            <button key={a} role="tab" aria-selected={app === a} onClick={() => pickApp(a)}
              className={clsx('inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[13px] font-semibold', app === a ? 'text-white' : 'text-slate-500 hover:text-slate-800')}
              style={app === a ? { background: BRANDS[a].color } : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={BRANDS[a].logo} alt="" className="w-5 h-5 rounded-md bg-white" />
              {BRANDS[a].short}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-black text-slate-900">Email {BRAND.short} users</h1>
            <p className="text-[13px] text-slate-500">From {BRAND.from.replace(/</g, '‹').replace(/>/g, '›')}. Replies go to your hello@ inbox.{status?.total != null && ` ${status.total.toLocaleString()} people can be emailed.`}</p>
          </div>
          {counts && (
            <div className="inline-flex rounded-full bg-white border border-slate-200 p-1" role="tablist">
              {([['emails', 'Emails', counts.emails], ['auto', 'Automatic', counts.auto], ['sent', 'Sent', counts.sent]] as const).map(([id, label, n]) => (
                <button key={id} role="tab" aria-selected={tab === id} onClick={() => pickTab(id)}
                  className={clsx('px-3.5 py-1.5 rounded-full text-[13px] font-semibold', tab === id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800')}>
                  {label}{n ? <span className={clsx('ml-1.5 tabular-nums', tab === id ? 'text-slate-300' : 'text-slate-400')}>{n}</span> : null}
                </button>
              ))}
            </div>
          )}
        </div>

        {token === '' && <Card><p className="text-[14px] text-slate-700">Sign in on the <a href="/admin/heatmap/" className="text-sky-600 font-semibold">analytics dashboard</a> first, then come back.</p></Card>}
        {token && !status && !loadError && <Card><p className="flex items-center gap-2 text-[14px] text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Loading…</p></Card>}
        {loadError && <Card><p className="text-[14px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{loadError}</p></Card>}
        {status && <Setup s={status} />}

        {status && tab === 'emails' && <Library key={app} s={status} api={api} reload={load} ready={ready} canSend={canSend} testTo={testTo} setTestTo={rememberTest} sendTest={sendTest} />}
        {status && tab === 'auto' && <Automatic key={app} s={status} api={api} reload={load} canSend={canSend} testTo={testTo} setTestTo={rememberTest} sendTest={sendTest} />}
        {status && tab === 'sent' && <History key={app} campaigns={status.campaigns} webhook={status.webhook} api={api} />}
      </main>
    </div>
    </AppCtx.Provider>
  );
}


type Api = (body?: Record<string, unknown>) => Promise<{ res: Response; b: any }>;
type Note = { ok: boolean; text: string } | null;
type SendTest = (subject: string, body: string) => Promise<{ ok: boolean; text: string }>;

// ── Emails tab ───────────────────────────────────────────────────────────────

function Library({ s, api, reload, ready, canSend, testTo, setTestTo, sendTest }: {
  s: Status; api: Api; reload: () => Promise<void>; ready: boolean; canSend: boolean; testTo: string; setTestTo: (v: string) => void; sendTest: SendTest;
}) {
  const { brand: BRAND } = useApp();
  const [emails, setEmails] = useState<SavedEmail[]>(s.emails);
  const [selected, setSelected] = useState<string | null>(s.emails.find((e) => e.status !== 'sent')?.id ?? s.emails[0]?.id ?? null);
  const [picking, setPicking] = useState(s.emails.length === 0);
  useEffect(() => { setEmails(s.emails); }, [s.emails]);
  const current = emails.find((e) => e.id === selected) ?? null;

  const create = async (t: Template) => {
    const { res, b } = await api({ action: 'saveEmail', email: { name: t.id === 'blank' ? 'Untitled email' : t.name, subject: t.subject, body: t.body, audience: ALL } });
    if (res.ok && b.email) { setEmails((l) => [b.email, ...l]); setSelected(b.email.id); setPicking(false); }
  };
  const duplicate = async (e: SavedEmail) => {
    const { res, b } = await api({ action: 'saveEmail', email: { name: `${e.name} (copy)`, subject: e.subject, body: e.body, audience: e.audience } });
    if (res.ok && b.email) { setEmails((l) => [b.email, ...l]); setSelected(b.email.id); }
  };
  const remove = async (e: SavedEmail) => {
    if (!confirm(`Delete “${e.name}”? This can’t be undone.`)) return;
    await api({ action: 'deleteEmail', id: e.id });
    setEmails((l) => l.filter((x) => x.id !== e.id));
    setSelected((cur) => (cur === e.id ? null : cur));
  };
  const update = (e: SavedEmail) => setEmails((l) => l.map((x) => (x.id === e.id ? e : x)));

  const groups: [string, SavedEmail[]][] = [
    ['Scheduled', emails.filter((e) => e.status === 'scheduled').sort((a, b) => (a.sendOn ?? '').localeCompare(b.sendOn ?? ''))],
    ['Drafts', emails.filter((e) => e.status === 'draft')],
    ['Sent', emails.filter((e) => e.status === 'sent').sort((a, b) => (b.sentAt ?? '').localeCompare(a.sentAt ?? ''))],
  ];

  return (
    <div className="grid lg:grid-cols-[280px_1fr] gap-5 items-start">
      <Card className="p-3 space-y-3">
        <button onClick={() => setPicking(true)} className="w-full flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[14px] font-bold text-white" style={{ background: BRAND.color }}>
          <Plus className="w-4 h-4" />New email
        </button>
        {emails.length === 0 && <p className="text-[13px] text-slate-500 px-1">No emails yet. Start one from a template.</p>}
        {groups.map(([label, list]) => list.length > 0 && (
          <div key={label}>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 px-1 mb-1">{label}</p>
            <ul className="space-y-1">
              {list.map((e) => (
                <li key={e.id}>
                  <button onClick={() => { setSelected(e.id); setPicking(false); }}
                    className={clsx('w-full text-left rounded-xl px-3 py-2 border', e.id === selected && !picking ? 'border-emerald-300 bg-emerald-50/60' : 'border-transparent hover:bg-slate-50')}>
                    <p className="text-[14px] font-semibold text-slate-900 truncate">{e.name}</p>
                    <p className="text-[12px] text-slate-500 truncate">
                      {e.status === 'scheduled' && e.sendOn ? `Sends ${dateLabel(e.sendOn)}` : e.status === 'sent' ? `Sent to ${e.sentCount ?? 0} · ${e.sentAt ? when(e.sentAt) : ''}` : e.subject || 'No subject yet'}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Card>

      {picking ? <TemplatePicker onPick={create} onCancel={emails.length ? () => setPicking(false) : undefined} />
        : current ? <Editor key={current.id} email={current} s={s} api={api} reload={reload} ready={ready} canSend={canSend} testTo={testTo} setTestTo={setTestTo} sendTest={sendTest} onChange={update} onDuplicate={duplicate} onDelete={remove} />
        : <Card><p className="text-[14px] text-slate-500">Pick an email on the left, or start a new one.</p></Card>}
    </div>
  );
}

function TemplatePicker({ onPick, onCancel }: { onPick: (t: Template) => void; onCancel?: () => void }) {
  const { templates: TEMPLATES } = useApp();
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[17px] font-black text-slate-900">Start a new email</p>
        {onCancel && <button onClick={onCancel} className="text-[13px] font-semibold text-slate-500 hover:text-slate-800">Cancel</button>}
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {TEMPLATES.map((t) => (
          <button key={t.id} disabled={!!busy} onClick={async () => { setBusy(t.id); await onPick(t); setBusy(null); }}
            className="text-left rounded-2xl border border-slate-200 p-4 hover:border-emerald-300 hover:bg-emerald-50/40 disabled:opacity-60">
            <p className="text-[15px] font-bold text-slate-900 flex items-center gap-1.5">{busy === t.id && <Loader2 className="w-4 h-4 animate-spin" />}{t.name}</p>
            <p className="text-[13px] text-slate-500 mt-0.5">{t.blurb}</p>
            {t.subject && <p className="text-[12px] text-slate-400 mt-2 truncate">“{t.subject.replace('{{name}}', 'Alex')}”</p>}
          </button>
        ))}
      </div>
    </Card>
  );
}

function Editor({ email, s, api, reload, ready, canSend, testTo, setTestTo, sendTest, onChange, onDuplicate, onDelete }: {
  email: SavedEmail; s: Status; api: Api; reload: () => Promise<void>; ready: boolean; canSend: boolean; testTo: string; setTestTo: (v: string) => void;
  sendTest: SendTest; onChange: (e: SavedEmail) => void; onDuplicate: (e: SavedEmail) => void; onDelete: (e: SavedEmail) => void;
}) {
  const { brand: BRAND } = useApp();
  const locked = email.status === 'sent';
  const [name, setName] = useState(email.name);
  const [subject, setSubject] = useState(email.subject);
  const [body, setBody] = useState(email.body);
  const [audience, setAudience] = useState<Audience>(email.audience ?? ALL);
  const [saved, setSaved] = useState<'saved' | 'saving' | 'error'>('saved');
  const [reach, setReach] = useState<{ count: number; unsubscribed: number; description: string } | null>(null);
  const [counting, setCounting] = useState(false);
  const [busy, setBusy] = useState<'test' | 'send' | 'schedule' | null>(null);
  const [note, setNote] = useState<Note>(null);
  const [confirming, setConfirming] = useState(false);
  const [sendOn, setSendOn] = useState(email.sendOn ?? '');
  const [wantCopy, setWantCopy] = useState(true);
  const myEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testTo.trim()) ? testTo.trim() : '';
  const copyTo = wantCopy && myEmail ? myEmail : undefined;

  // Save a moment after typing stops (only when something actually changed).
  const lastSaved = useRef(JSON.stringify({ name: email.name, subject: email.subject, body: email.body, audience: email.audience ?? ALL }));
  useEffect(() => {
    if (locked) return;
    const snapshot = JSON.stringify({ name, subject, body, audience });
    if (snapshot === lastSaved.current) return;
    setSaved('saving');
    const t = setTimeout(async () => {
      const { res, b } = await api({ action: 'saveEmail', email: { id: email.id, name, subject, body, audience } });
      if (res.ok && b.email) { lastSaved.current = snapshot; setSaved('saved'); onChange(b.email); }
      else { setSaved('error'); setNote({ ok: false, text: b.error || 'Couldn’t save.' }); }
    }, 700);
    return () => clearTimeout(t);
  }, [name, subject, body, audience]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready || locked) return;
    setCounting(true);
    const t = setTimeout(async () => {
      const { res, b } = await api({ action: 'count', audience });
      setCounting(false);
      if (res.ok) setReach(b);
    }, 350);
    return () => clearTimeout(t);
  }, [audience, ready, locked, api]);

  const preview = useMemo(() => renderEmail({ subject, body, name: 'Alex', unsubscribeUrl: '#', address: 'Your mailing address', brand: BRAND }), [subject, body, BRAND]);
  const hasContent = !!subject.trim() && !!body.trim();

  const doTest = async () => { setBusy('test'); setNote(null); setNote(await sendTest(subject, body)); setBusy(null); };
  const doSchedule = async (date: string | null) => {
    setBusy('schedule'); setNote(null);
    const { res, b } = await api({ action: 'schedule', id: email.id, sendOn: date, copyTo });
    setBusy(null);
    if (res.ok && b.email) { onChange(b.email); setNote({ ok: true, text: date ? `Scheduled. It goes out the morning of ${dateLabel(date)}, around 9 AM Eastern.` : 'Unscheduled. It’s a draft again.' }); }
    else setNote({ ok: false, text: b.error || 'Couldn’t schedule it.' });
  };
  const doSend = async () => {
    if (!reach) return;
    setBusy('send'); setNote(null);
    const { res, b } = await api({ action: 'sendEmail', id: email.id, expect: reach.count, copyTo });
    setBusy(null); setConfirming(false);
    if (res.ok) { setNote({ ok: true, text: `Sent to ${b.sent.toLocaleString()} people${b.failed ? `. ${b.failed} didn’t go out: ${b.error ?? 'Resend refused them'}` : ''}.${b.copied ? ` Your copy went to ${copyTo}.` : b.copied === false ? ' Your own copy didn’t go out.' : ''}` }); await reload(); }
    else { setNote({ ok: false, text: b.error || 'The email didn’t send.' }); if (b.count != null) setReach({ ...reach, count: b.count }); }
  };

  return (
    <Card className="p-0 overflow-hidden">
      <div className="grid xl:grid-cols-2">
        <div className="p-5 space-y-4 xl:border-r border-slate-100">
          <div className="flex items-center gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} disabled={locked} aria-label="Email name (only you see this)" maxLength={80}
              className="flex-1 min-w-0 text-[18px] font-black text-slate-900 bg-transparent rounded-lg px-1 -mx-1 py-0.5 focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:text-slate-700" />
            <StatusChip e={email} />
          </div>
          <p className="text-[12px] text-slate-400 -mt-3">
            {locked ? 'Sent emails are kept as a record. Duplicate it to send again.' : saved === 'saving' ? 'Saving…' : saved === 'error' ? 'Not saved' : 'Saved'} · Only you see the name
          </p>

          <Field label="Subject">
            <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} disabled={locked}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[15px] focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:bg-slate-50" />
          </Field>
          <Field label="Message">
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} disabled={locked}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[14px] leading-relaxed font-mono focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:bg-slate-50" />
            {!locked && <FormatHelp />}
          </Field>

          {!locked && (
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <AudiencePicker audience={audience} setAudience={setAudience} registries={s.registries} />
              <p className="text-[14px] text-slate-700 min-h-[22px]">
                {!ready ? <span className="text-slate-400">Finish setup to see your audience.</span>
                  : counting || !reach ? <span className="text-slate-400">Counting…</span>
                  : <><b className="text-slate-900 tabular-nums">{reach.count.toLocaleString()}</b> {reach.count === 1 ? 'person' : 'people'}{reach.unsubscribed ? <span className="text-slate-500"> ({reach.unsubscribed} unsubscribed, skipped)</span> : null}</>}
              </p>
            </div>
          )}

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <TestRow testTo={testTo} setTestTo={setTestTo} busy={busy === 'test'} disabled={busy !== null || !hasContent || s.missing.includes('RESEND_API_KEY')} onTest={doTest} />
            {!locked && email.status !== 'scheduled' && (
              <label className="flex items-start gap-2 text-[13px] text-slate-600">
                <input type="checkbox" checked={wantCopy && !!myEmail} disabled={!myEmail} onChange={(e) => setWantCopy(e.target.checked)} className="mt-0.5 w-4 h-4 accent-emerald-600" />
                <span>{myEmail ? <>Send me a copy too, at <b className="text-slate-800 break-all">{myEmail}</b></> : 'Type your email above to get a copy too'}. Your own account is never on the list.</span>
              </label>
            )}
            {!locked && (
              email.status === 'scheduled' && email.sendOn ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
                  <p className="text-[14px] text-amber-900 flex items-center gap-1.5"><CalendarClock className="w-4 h-4" />Sends {dateLabel(email.sendOn)}, around 9 AM Eastern</p>
                  <button onClick={() => doSchedule(null)} disabled={busy !== null} className="text-[13px] font-semibold text-amber-900 underline">Unschedule</button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input type="date" value={sendOn} min={s.today} onChange={(e) => setSendOn(e.target.value)} aria-label="Send on date"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                  <button onClick={() => doSchedule(sendOn)} disabled={!sendOn || !canSend || !hasContent || busy !== null}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
                    {busy === 'schedule' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />}Schedule
                  </button>
                </div>
              )
            )}
            {!locked && (
              <button onClick={() => setConfirming(true)} disabled={!canSend || !reach?.count || !hasContent || busy !== null}
                className="w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-bold text-white disabled:opacity-40" style={{ background: BRAND.color }}>
                <Send className="w-4 h-4" />{reach?.count ? `Send now to ${reach.count.toLocaleString()} ${reach.count === 1 ? 'person' : 'people'}…` : 'Send now…'}
              </button>
            )}
            {note && <p role="status" className={clsx('text-[13px] rounded-xl px-3 py-2', note.ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200')}>{note.text}</p>}
            <div className="flex gap-4 pt-1">
              <button onClick={() => onDuplicate(email)} className="flex items-center gap-1 text-[13px] font-semibold text-slate-600 hover:text-slate-900"><Copy className="w-3.5 h-3.5" />Duplicate</button>
              {!locked && <button onClick={() => onDelete(email)} className="flex items-center gap-1 text-[13px] font-semibold text-red-600 hover:text-red-700"><Trash2 className="w-3.5 h-3.5" />Delete</button>}
            </div>
          </div>
        </div>
        <Preview subject={preview.subject} html={preview.html} />
      </div>

      {confirming && reach && (
        <ConfirmSend count={reach.count} subject={subject} description={reach.description} busy={busy === 'send'} onCancel={() => setConfirming(false)} onSend={doSend} />
      )}
    </Card>
  );
}

function StatusChip({ e }: { e: SavedEmail }) {
  const [label, cls] = e.status === 'sent' ? ['Sent', 'bg-emerald-100 text-emerald-800'] : e.status === 'scheduled' ? ['Scheduled', 'bg-amber-100 text-amber-900'] : ['Draft', 'bg-slate-100 text-slate-600'];
  return <span className={clsx('shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold', cls)}>{label}</span>;
}

// ── Automatic tab ────────────────────────────────────────────────────────────

function Automatic({ s, api, reload, canSend, testTo, setTestTo, sendTest }: {
  s: Status; api: Api; reload: () => Promise<void>; canSend: boolean; testTo: string; setTestTo: (v: string) => void; sendTest: SendTest;
}) {
  const [running, setRunning] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const { automations: AUTOMATIONS } = useApp();
  const anyOn = AUTOMATIONS.some((a) => s.automations.configs[a.id]?.enabled);
  const runNow = async () => {
    setRunning(true); setNote(null);
    const { res, b } = await api({ action: 'runAutomations' });
    setRunning(false);
    if (!res.ok) { setNote({ ok: false, text: b.error || 'Couldn’t run them.' }); return; }
    const sent = Object.values((b.result?.sent ?? {}) as Record<string, number>).reduce((a, n) => a + n, 0);
    setNote({ ok: !b.result?.error, text: sent ? `Sent ${sent} automatic ${sent === 1 ? 'email' : 'emails'}.${b.result.skippedLimit ? ` ${b.result.skippedLimit} wait until tomorrow (daily limit).` : ''}` : b.result?.error ? `Didn’t send: ${b.result.error}` : 'Nobody is due for an automatic email right now.' });
    await reload();
  };
  return (
    <div className="space-y-4">
      <Card className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div>
          <p className="text-[15px] font-black text-slate-900 flex items-center gap-1.5"><Zap className="w-4 h-4 text-emerald-600" />Emails that send themselves</p>
          <p className="text-[13px] text-slate-500 mt-0.5">Checked every morning around 9 AM Eastern. Each person gets each email once, and at most one reminder every 3 days. Unsubscribed people are always skipped.</p>
        </div>
        <button onClick={runNow} disabled={!anyOn || !canSend || running}
          className="shrink-0 flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}Send today’s now
        </button>
      </Card>
      {note && <p role="status" className={clsx('text-[13px] rounded-xl px-3 py-2', note.ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200')}>{note.text}</p>}
      {AUTOMATIONS.map((a) => (
        <AutoCard key={a.id} id={a.id} s={s} api={api} canSend={canSend} testTo={testTo} setTestTo={setTestTo} sendTest={sendTest} />
      ))}
    </div>
  );
}

function AutoCard({ id, s, api, canSend, testTo, setTestTo, sendTest }: {
  id: AutomationId; s: Status; api: Api; canSend: boolean; testTo: string; setTestTo: (v: string) => void; sendTest: SendTest;
}) {
  const { brand: BRAND } = useApp();
  const { automations: AUTOMATIONS } = useApp();
  const meta = AUTOMATIONS.find((a) => a.id === id)!;
  const [cfg, setCfg] = useState<AutoConfig>(s.automations.configs[id]);
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState(cfg.subject);
  const [body, setBody] = useState(cfg.body);
  const [busy, setBusy] = useState<'toggle' | 'save' | 'test' | null>(null);
  const [note, setNote] = useState<Note>(null);
  const dirty = subject !== cfg.subject || body !== cfg.body;
  const due = s.automations.due[id] ?? 0;
  const total = s.automations.totals[id] ?? 0;
  const preview = useMemo(() => renderEmail({ subject, body, name: 'Alex', unsubscribeUrl: '#', address: 'Your mailing address', brand: BRAND }), [subject, body, BRAND]);

  const save = async (patch: Partial<AutoConfig>, kind: 'toggle' | 'save') => {
    setBusy(kind); setNote(null);
    const { res, b } = await api({ action: 'saveAutomation', id, ...patch });
    setBusy(null);
    if (res.ok && b.config) { setCfg(b.config); setSubject(b.config.subject); setBody(b.config.body); if (kind === 'save') setNote({ ok: true, text: 'Saved.' }); }
    else setNote({ ok: false, text: b.error || 'Couldn’t save.' });
  };

  return (
    <Card className="p-0 overflow-hidden">
      <div className="p-4 sm:p-5 flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-bold text-slate-900">{meta.name}</p>
          <p className="text-[13px] text-slate-500">{meta.when}</p>
          <p className="text-[12px] text-slate-500 mt-1.5 tabular-nums">
            {cfg.enabled ? `${due} due today` : `${due ? `${due} would be due today` : 'Off'}`} · {total.toLocaleString()} sent so far
          </p>
        </div>
        <button role="switch" aria-checked={cfg.enabled} aria-label={`${meta.name}: ${cfg.enabled ? 'on' : 'off'}`} disabled={busy !== null || (!cfg.enabled && !canSend)}
          onClick={() => save({ enabled: !cfg.enabled }, 'toggle')}
          className={clsx('relative shrink-0 w-12 h-7 rounded-full transition-colors disabled:opacity-50', cfg.enabled ? 'bg-emerald-500' : 'bg-slate-300')}>
          <span className={clsx('absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform', cfg.enabled && 'translate-x-5')} />
        </button>
      </div>
      <div className="px-4 sm:px-5 pb-4 -mt-1">
        <button onClick={() => setOpen((o) => !o)} className="text-[13px] font-semibold text-emerald-700 hover:underline">{open ? 'Hide email' : 'Edit email'}</button>
        {note && !open && <p className={clsx('text-[13px] mt-2', note.ok ? 'text-emerald-700' : 'text-red-700')}>{note.text}</p>}
      </div>
      {open && (
        <div className="grid xl:grid-cols-2 border-t border-slate-100">
          <div className="p-5 space-y-4 xl:border-r border-slate-100">
            <Field label="Subject">
              <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[15px] focus:outline-none focus:ring-2 focus:ring-emerald-400" />
            </Field>
            <Field label="Message">
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={11} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[14px] leading-relaxed font-mono focus:outline-none focus:ring-2 focus:ring-emerald-400" />
              <FormatHelp />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => save({ subject, body }, 'save')} disabled={!dirty || busy !== null}
                className="flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[14px] font-bold text-white disabled:opacity-40" style={{ background: BRAND.color }}>
                {busy === 'save' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}Save changes
              </button>
              <button onClick={() => { setSubject(meta.subject); setBody(meta.body); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] font-semibold text-slate-700 hover:bg-slate-50">Reset to default</button>
            </div>
            <TestRow testTo={testTo} setTestTo={setTestTo} busy={busy === 'test'} disabled={busy !== null || !subject.trim() || !body.trim()}
              onTest={async () => { setBusy('test'); setNote(null); setNote(await sendTest(subject, body)); setBusy(null); }} />
            {note && <p role="status" className={clsx('text-[13px] rounded-xl px-3 py-2', note.ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200')}>{note.text}</p>}
          </div>
          <Preview subject={preview.subject} html={preview.html} />
        </div>
      )}
    </Card>
  );
}

// ── Shared pieces ────────────────────────────────────────────────────────────

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={clsx('bg-white rounded-2xl border border-slate-200 p-5', className)}>{children}</section>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">{label}</span>{children}</label>;
}

function FormatHelp() {
  return (
    <p className="text-[12px] text-slate-500 mt-1.5 leading-relaxed">
      Blank line = new paragraph · <code>**bold**</code> · <code>[link text](https://…)</code> · a line with only <code>[[Button text](https://…)]</code> becomes a button · <code>{'{{name}}'}</code> = first name (“there” if unknown).
    </p>
  );
}

function Preview({ subject, html }: { subject: string; html: string }) {
  return (
    <div className="bg-[#F3F5F8] min-w-0">
      <div className="px-5 py-3 border-b border-slate-200 bg-white">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Preview</p>
        <p className="text-[14px] font-semibold text-slate-900 truncate">{subject || 'No subject yet'}</p>
      </div>
      <iframe title="Email preview" srcDoc={html} sandbox="" className="w-full h-[640px]" />
    </div>
  );
}

function TestRow({ testTo, setTestTo, busy, disabled, onTest }: { testTo: string; setTestTo: (v: string) => void; busy: boolean; disabled: boolean; onTest: () => void }) {
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <input value={testTo} onChange={(e) => setTestTo(e.target.value)} type="email" placeholder="Send a test to…" aria-label="Test email address"
        className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-emerald-400" />
      <button onClick={onTest} disabled={disabled || !testTo.trim()}
        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}Send test
      </button>
    </div>
  );
}

function AudiencePicker({ audience, setAudience, registries }: { audience: Audience; setAudience: (a: Audience) => void; registries: { id: string; count: number }[] }) {
  const { app } = useApp();
  return (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" />Who gets it</p>
      <div className="flex flex-wrap gap-2">
        {(['all', 'free', 'pro'] as const).map((p) => (
          <button key={p} onClick={() => setAudience({ ...audience, plan: p })}
            className={clsx('rounded-full px-3 py-1.5 text-[13px] font-semibold border', audience.plan === p ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50')}>
            {p === 'all' ? 'Everyone' : p === 'free' ? 'Free' : 'Pro'}
          </button>
        ))}
      </div>
      <div className={clsx('grid gap-2', app === 'prep' ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
        {app === 'prep' && (
          <Select label="Registry" value={audience.registry} onChange={(v) => setAudience({ ...audience, registry: v })}
            options={[['all', 'Any registry'], ...registries.map((r) => [r.id, `${r.id.toUpperCase()} (${r.count})`] as [string, string])]} />
        )}
        <Select label="Signed up" value={String(audience.signedUpWithin)} onChange={(v) => setAudience({ ...audience, signedUpWithin: Number(v) })}
          options={[['0', 'Any time'], ['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']]} />
        <Select label="Last active" value={String(audience.inactiveFor)} onChange={(v) => setAudience({ ...audience, inactiveFor: Number(v) })}
          options={[['0', 'Any time'], ['3', '3+ days ago'], ['7', '7+ days ago'], ['14', '14+ days ago'], ['30', '30+ days ago']]} />
      </div>
    </>
  );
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

function ConfirmSend({ count, subject, description, busy, onCancel, onSend }: { count: number; subject: string; description: string; busy: boolean; onCancel: () => void; onSend: () => void }) {
  const { brand: BRAND } = useApp();
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-end sm:items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-xl">
        <p id="confirm-title" className="text-[17px] font-black text-slate-900">Send to {count.toLocaleString()} {count === 1 ? 'person' : 'people'}?</p>
        <dl className="text-[14px] space-y-1.5">
          <div><dt className="inline text-slate-500">Subject: </dt><dd className="inline font-semibold text-slate-900">{subject}</dd></div>
          <div><dt className="inline text-slate-500">Audience: </dt><dd className="inline text-slate-900">{description}</dd></div>
        </dl>
        <p className="text-[13px] text-slate-500">This can’t be undone. Each person gets their own copy, with their own unsubscribe link.</p>
        <div className="flex gap-2 pt-1">
          <button onClick={onCancel} disabled={busy} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button onClick={onSend} disabled={busy} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[14px] font-bold text-white" style={{ background: BRAND.color }}>
            {busy ? <><Loader2 className="w-4 h-4 animate-spin" />Sending…</> : 'Send now'}
          </button>
        </div>
      </div>
    </div>
  );
}

const LABELS: Record<string, string> = {
  RESEND_API_KEY: 'your Resend key (the one the feedback form uses)',
  EMAIL_POSTAL_ADDRESS: 'your business mailing address, shown in every email footer (required by law)',
};

function Setup({ s }: { s: Status }) {
  const { brand: BRAND } = useApp();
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
        <p className="font-semibold text-slate-900">Run this once in {BRAND.name}’s Supabase → SQL Editor:</p>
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

function History({ campaigns, webhook, api }: { campaigns: Campaign[]; webhook: boolean; api: Api }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Card>
      <p className="text-[15px] font-black text-slate-900 mb-1">Sent emails</p>
      <p className="text-[12px] text-slate-500 mb-3">
        {webhook ? 'Click an email to see who it went to and who opened it.' : 'Delivered, opened and clicked counts appear once the Resend webhook is connected (RESEND_WEBHOOK_SECRET).'}
      </p>
      {campaigns.length === 0 ? <p className="text-[13px] text-slate-500">Nothing sent yet.</p> : (
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-[13px] tabular-nums">
            <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-3 font-semibold">Email</th><th className="py-2 px-3 font-semibold">Sent</th><th className="py-2 px-3 font-semibold text-right">To</th>
              <th className="py-2 px-3 font-semibold text-right">Delivered</th><th className="py-2 px-3 font-semibold text-right">Opened</th><th className="py-2 px-3 font-semibold text-right">Clicked</th><th className="py-2 pl-3 font-semibold text-right">Bounced</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.map((c) => (
                <Fragment key={c.id}>
                  <tr onClick={() => setOpen((o) => (o === c.id ? null : c.id))} className={clsx('cursor-pointer hover:bg-slate-50', open === c.id && 'bg-slate-50')}>
                    <td className="py-2.5 pr-3 min-w-[220px]">
                      <p className="font-semibold text-slate-900">{c.subject}</p>
                      <p className="text-[12px] text-slate-500">{c.audience}{c.failed ? ` · ${c.failed} failed` : ''} · <span className="text-emerald-700 font-semibold">{open === c.id ? 'Hide people' : 'See people'}</span></p>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">{when(c.sentAt)}</td>
                    <td className="py-2.5 px-3 text-right">{c.recipients.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right">{pct(c.delivered, c.recipients)}</td>
                    <td className="py-2.5 px-3 text-right">{pct(c.opened, c.delivered || c.recipients)}</td>
                    <td className="py-2.5 px-3 text-right">{pct(c.clicked, c.delivered || c.recipients)}</td>
                    <td className="py-2.5 pl-3 text-right">{c.bounced + c.complained || '–'}</td>
                  </tr>
                  {open === c.id && <tr><td colSpan={7} className="pb-4"><People campaign={c.id} api={api} /></td></tr>}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

interface Person { email: string; name: string | null; delivered: boolean; opened: boolean; clicked: boolean; bounced: boolean }

function People({ campaign, api }: { campaign: string; api: Api }) {
  const [people, setPeople] = useState<Person[] | null | undefined>(undefined);
  const [filter, setFilter] = useState<'all' | 'opened' | 'not'>('all');
  useEffect(() => {
    let live = true;
    api({ action: 'recipients', campaign }).then(({ res, b }) => live && setPeople(res.ok ? b.recipients : null));
    return () => { live = false; };
  }, [campaign, api]);
  if (people === undefined) return <p className="flex items-center gap-2 text-[13px] text-slate-500 px-1"><Loader2 className="w-4 h-4 animate-spin" />Loading people…</p>;
  if (people === null) return <p className="text-[13px] text-slate-500 px-1">Who it went to is recorded for emails sent from now on. This one was sent before that.</p>;
  const opened = people.filter((p) => p.opened).length;
  const shown = people.filter((p) => (filter === 'opened' ? p.opened : filter === 'not' ? !p.opened : true));
  const csv = () => {
    const rows = [['Name', 'Email', 'Status'], ...people.map((p) => [p.name ?? '', p.email, statusOf(p)])];
    const blob = new Blob([rows.map((r) => r.map((x) => `"${x.replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `email-${campaign}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {([['all', `Everyone · ${people.length}`], ['opened', `Opened · ${opened}`], ['not', `Didn’t open · ${people.length - opened}`]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setFilter(id)} className={clsx('rounded-full px-3 py-1 text-[12px] font-semibold border', filter === id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50')}>{label}</button>
        ))}
        <button onClick={csv} className="ml-auto text-[12px] font-semibold text-emerald-700 hover:underline">Download CSV</button>
      </div>
      <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
        {shown.map((p) => (
          <li key={p.email} className="flex items-center justify-between gap-3 py-2 px-1">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-slate-900 truncate">{p.name || p.email}</p>
              {p.name && <p className="text-[12px] text-slate-500 truncate">{p.email}</p>}
            </div>
            <StatusPill p={p} />
          </li>
        ))}
        {!shown.length && <li className="py-2 px-1 text-[13px] text-slate-500">Nobody here.</li>}
      </ul>
      <p className="text-[11px] text-slate-400 px-1">Opens are approximate: Apple Mail can count an email as opened before the person reads it, and some apps block the tracking image.</p>
    </div>
  );
}

const statusOf = (p: Person) => (p.bounced ? 'Bounced' : p.clicked ? 'Clicked' : p.opened ? 'Opened' : p.delivered ? 'Delivered' : 'Sent');

function StatusPill({ p }: { p: Person }) {
  const s = statusOf(p);
  const cls = s === 'Bounced' ? 'bg-red-100 text-red-700' : s === 'Clicked' ? 'bg-emerald-600 text-white' : s === 'Opened' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600';
  return <span className={clsx('shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold', cls)}>{s}</span>;
}
