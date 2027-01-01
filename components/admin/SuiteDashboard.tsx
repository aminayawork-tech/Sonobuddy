'use client';

/**
 * Analytics for the other SonoBuddy apps (Registry Prep, SonoBuddy AI),
 * shown inside the SonoBuddy dashboard. Data comes from /api/suite, which
 * reads each app's own analytics with a read-only reader account.
 */

import DayBars from '@/components/admin/DayBars';
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Lightbulb, Loader2 } from 'lucide-react';
import { net, STORE_CUT } from '@/lib/storeCut';
import MonthlyRevenueChart from '@/components/admin/MonthlyRevenueChart';
import TopCountries, { nameOf, type CountryRow } from '@/components/admin/TopCountries';
import { PROBLEM_SCREENS, screenName, sourceName, triggerName } from '@/lib/suite/names';
import type { Recent } from '@/lib/suite/recent';
import { suggestionsFor, type Suggestion } from '@/lib/suite/suggestions';

export type SuiteAppId = 'prep' | 'ai';

const APP: Record<SuiteAppId, { name: string; accent: string; bar: string; heatmap: string; color: string }> = {
  prep: { name: 'SonoBuddy Registry Prep', accent: 'text-emerald-600', bar: 'bg-emerald-500', color: '#059669', heatmap: 'https://sonopass.com/admin/heatmap' },
  ai: { name: 'SonoBuddy AI', accent: 'text-violet-600', bar: 'bg-violet-500', color: '#7C3AED', heatmap: 'https://www.sonobuddyai.com/admin/heatmap' },
};
const PLATFORMS = [['all', 'All'], ['web', 'Website'], ['ios', 'iPhone'], ['android', 'Android']] as const;

interface Overview {
  first_day: string | null; sessions_month: number; sessions_prev: number; views_month: number; taps_month: number;
  views_by_month: { month: string; views: number }[];
  sessions_by_day: { day: string; sessions: number }[];
  top_pages: { screen: string; views: number }[];
  paywall: Record<string, number>;
  paywall_triggers: { trigger: string; views: number }[];
  sources: { source: string; sessions: number }[];
}
interface Revenue {
  currency: string; total: number; count: number; thisMonth: number; lastMonth: number; otherCurrency: number; noPrice: number; estimated?: number;
  plans: { product: string; count: number; amount: number }[];
  months: { month: string; count: number; amount: number }[];
}
interface Day {
  sessions: number; views: number; taps: number; paywall: Record<string, number>;
  activity: { what: string; count: number }[]; journeys: string[][];
}

function SuiteCountries({ rows }: { rows: CountryRow[] | null | undefined }) {
  if (rows === undefined) return <p className="text-sm text-slate-500">Loading…</p>;
  if (rows === null) {
    return <p className="text-sm text-slate-500">Turns on once the country SQL has been run in this app&apos;s Supabase (SQL Editor).</p>;
  }
  return <TopCountries rows={rows} />;
}

export default function SuiteDashboard({ app, token }: { app: SuiteAppId; token: string }) {
  const meta = APP[app];
  const [platform, setPlatform] = useState<(typeof PLATFORMS)[number][0]>('all');
  const [ov, setOv] = useState<Overview | null>(null);
  // undefined = loading, null = this app doesn't record purchases
  const [rev, setRev] = useState<Revenue | null | undefined>(undefined);
  // undefined = loading, null = the app's country SQL hasn't been run yet
  const [countries, setCountries] = useState<CountryRow[] | null | undefined>(undefined);
  // undefined = loading, null = couldn't be read
  const [recent, setRecent] = useState<Recent | null | undefined>(undefined);
  const [days, setDays] = useState<string[]>([]);
  const [day, setDay] = useState<string>('');
  const [dd, setDd] = useState<Day | null>(null);
  const [connected, setConnected] = useState(true);
  const [missing, setMissing] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const get = useCallback(async (qs: string) => {
    const res = await fetch(`/api/suite/?app=${app}&platform=${platform}&${qs}`, { headers: { Authorization: `Bearer ${token}` }, referrerPolicy: 'no-referrer' });
    const body = await res.json().catch(() => ({}));
    if (body.connected === false) { setConnected(false); setMissing(body.missing ?? []); return null; }
    if (!res.ok || body.error) throw new Error(body.error || `Request failed (${res.status})`);
    return body;
  }, [app, platform, token]);

  useEffect(() => {
    let live = true;
    setLoading(true); setError(null); setConnected(true); setOv(null); setDd(null); setRev(undefined);
    get('kind=revenue').then((r) => live && r && setRev(r.revenue)).catch(() => live && setRev(null));
    setRecent(undefined);
    get('kind=recent').then((r) => live && r && setRecent(r.recent ?? null)).catch(() => live && setRecent(null));
    setCountries(undefined);
    get('kind=countries').then((r) => live && r && setCountries(r.countries)).catch(() => live && setCountries(null));
    Promise.all([get('kind=overview'), get('kind=days')])
      .then(([o, d]) => {
        if (!live) return;
        if (o) setOv(o.overview);
        if (d) { setDays(d.days); setDay((cur) => (d.days.includes(cur) ? cur : d.days[0] ?? '')); }
      })
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [get]);

  useEffect(() => {
    if (!day) { setDd(null); return; }
    let live = true;
    get(`kind=day&day=${day}`).then((b) => live && b && setDd(b.day)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [day, get]);

  if (!connected) {
    return (
      <section className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 mt-6">
        <h2 className="text-xl font-black text-slate-900">Connect {meta.name}</h2>
        <p className="text-sm text-slate-600 mt-2">
          These variables need to be set on the SonoBuddy project in Vercel (Settings → Environment Variables, <b>Production</b>), followed by a redeploy (Deployments → ⋯ → Redeploy):
        </p>
        <ul className="mt-3 text-[13px] font-mono space-y-1">
          {['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'ANALYTICS_EMAIL', 'ANALYTICS_PASSWORD'].map((k) => {
            const name = `${app === 'prep' ? 'PREP' : 'AI'}_${k}`;
            const miss = missing.includes(name);
            return <li key={k} className={miss ? 'text-red-600' : 'text-emerald-700'}>{miss ? '✗' : '✓'} {name}{miss ? ' (missing or empty)' : ''}</li>;
          })}
        </ul>
        {missing.length === 0 && <p className="text-[13px] text-slate-500 mt-3">All four are set, but the Supabase URL couldn’t be read. Use the Project URL, like https://abcd1234.supabase.co.</p>}
      </section>
    );
  }

  const change = ov && ov.sessions_prev ? Math.round(((ov.sessions_month - ov.sessions_prev) / ov.sessions_prev) * 100) : null;
  const pw = ov?.paywall ?? {};
  const conv = pw.views ? Math.round(((pw.purchased ?? 0) / pw.views) * 1000) / 10 : null;
  const maxMonth = Math.max(1, ...(ov?.views_by_month ?? []).map((d) => d.views));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[22px] font-black tracking-tight text-slate-900 mr-auto">{meta.name}</h1>
        <div className="inline-flex rounded-full bg-white border border-slate-200 p-1">
          {PLATFORMS.map(([id, label]) => (
            <button key={id} onClick={() => setPlatform(id)}
              className={`px-3 py-1.5 rounded-full text-[13px] font-semibold ${platform === id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}>{label}</button>
          ))}
        </div>
        <a href={meta.heatmap} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">
          Tap heatmap <ArrowUpRight size={14} />
        </a>
      </div>

      {error && <p className="rounded-xl bg-red-50 text-red-700 text-sm px-4 py-3">{error}</p>}
      {loading && !ov && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading {meta.name}…</p>}

      {ov && (
        <>
          <FixNext app={app} recent={recent} countries={countries} />

          <RevenueCard rev={rev} platform={platform} bar={meta.bar} color={meta.color} />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi label="Sessions this month" value={ov.sessions_month.toLocaleString()} sub={change === null ? 'No data for last month yet' : `${change >= 0 ? '+' : ''}${change}% vs same days last month`} good={change === null ? null : change >= 0} />
            <Kpi label="Screen views this month" value={ov.views_month.toLocaleString()} />
            <Kpi label="Taps this month" value={ov.taps_month.toLocaleString()} />
            <Kpi label="Paywall → purchase" value={conv === null ? '—' : `${conv}%`} sub={`${pw.purchased ?? 0} purchases from ${pw.views ?? 0} paywall views`} />
          </div>

          <div className="grid lg:grid-cols-3 gap-4">
            <Card title="Sessions per day" sub="Last 30 days" className="lg:col-span-2">
              <DayBars unit="sessions" height="h-36" barClass={meta.bar} data={ov.sessions_by_day.map((d) => ({ day: d.day, value: d.sessions }))} />
            </Card>
            <Card title="Screen views by month">
              <div className="space-y-1.5">
                {ov.views_by_month.map((m) => (
                  <div key={m.month} className="flex items-center gap-2 text-sm">
                    <span className="w-20 text-slate-500">{monthYear(m.month)}</span>
                    <span className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden"><span className={`block h-full ${meta.bar}`} style={{ width: `${(m.views / maxMonth) * 100}%` }} /></span>
                    <span className="w-14 text-right tabular-nums font-semibold text-slate-900">{m.views.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-4">
            <TopScreens allTime={ov.top_pages} recent={recent} />
            <Card title="Paywall">
              <Funnel steps={[['Paywall shown', pw.views ?? 0], ['Unlock tapped', pw.unlock ?? 0], ['Purchased', pw.purchased ?? 0]]} bar={meta.bar} />
              <p className="text-[12px] text-slate-500 mt-2">Dismissed: {pw.dismissed ?? 0}</p>
              {ov.paywall_triggers.length > 0 && (
                <>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mt-4 mb-1">What opened it</p>
                  <Rows rows={ov.paywall_triggers.map((r) => [triggerName(r.trigger), r.views])} />
                </>
              )}
            </Card>
            <Card title="Traffic sources" sub="Website, last 30 days">
              {ov.sources.length ? <Rows rows={ov.sources.map((r) => [sourceName(r.source), r.sessions])} /> : <p className="text-sm text-slate-500">No referrers recorded.</p>}
            </Card>
          </div>

          <Card title="Top countries" sub={platform === 'all' ? 'All platforms' : undefined}>
            <SuiteCountries rows={countries} />
          </Card>

          <Card title="Day" sub={ov.first_day ? `Data since ${ov.first_day}` : undefined}>
            {days.length === 0 ? <p className="text-sm text-slate-500">No days with data yet.</p> : (
              <>
                <select value={day} onChange={(e) => setDay(e.target.value)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm">
                  {days.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                {dd && (
                  <div className="mt-4 grid lg:grid-cols-3 gap-4">
                    <div className="grid grid-cols-3 lg:grid-cols-1 gap-2">
                      <Kpi label="Sessions" value={dd.sessions.toLocaleString()} />
                      <Kpi label="Screen views" value={dd.views.toLocaleString()} />
                      <Kpi label="Taps" value={dd.taps.toLocaleString()} />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Finished study sessions</p>
                      {dd.activity.length ? <Rows rows={dd.activity.map((r) => [r.what || '(other)', r.count])} /> : <p className="text-sm text-slate-500">None that day.</p>}
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Recent journeys</p>
                      <ol className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                        {dd.journeys.slice(0, 20).map((j, i) => (
                          <li key={i} className="text-[12px] text-slate-600 leading-snug">{j.map(screenName).join(' → ')}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

const TONE: Record<Suggestion['tone'], { icon: typeof Lightbulb; label: string; chip: string; iconClass: string }> = {
  problem: { icon: AlertTriangle, label: 'Fix', chip: 'bg-red-50 text-red-700', iconClass: 'text-red-600' },
  improve: { icon: Lightbulb, label: 'Improve', chip: 'bg-amber-50 text-amber-800', iconClass: 'text-amber-600' },
  good: { icon: CheckCircle2, label: 'Good news', chip: 'bg-emerald-50 text-emerald-700', iconClass: 'text-emerald-600' },
};

/** Suggestions worked out from the last seven days. */
function FixNext({ app, recent, countries }: { app: SuiteAppId; recent: Recent | null | undefined; countries: CountryRow[] | null | undefined }) {
  const [all, setAll] = useState(false);
  if (recent === null) return null;
  const list = recent ? suggestionsFor(app, recent, countries, nameOf) : [];
  const shown = all ? list : list.slice(0, 3);
  return (
    <Card title="What to fix next" sub="From the last 7 days">
      {recent === undefined ? <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Reading this week’s numbers…</p>
        : list.length === 0 ? <p className="text-sm text-slate-500">Nothing stands out this week. Suggestions show up once there are enough visits.</p> : (
          <>
            <ul className="divide-y divide-slate-100 -my-3">
              {shown.map((s) => {
                const t = TONE[s.tone];
                return (
                  <li key={s.id} className="flex gap-3 py-3">
                    <t.icon size={18} className={`shrink-0 mt-0.5 ${t.iconClass}`} aria-hidden />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-slate-900 leading-snug">{s.title} <span className={`ml-1 inline-block align-[1px] rounded-full px-2 py-0.5 text-[11px] font-semibold ${t.chip}`}>{t.label}</span></p>
                      <p className="text-[13px] text-slate-500 mt-0.5">{s.why}</p>
                      {s.todo && <p className="text-[13px] text-slate-700 mt-1"><span className="font-semibold">Try:</span> {s.todo}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
            {list.length > 3 && (
              <button onClick={() => setAll(!all)} className="mt-4 text-[13px] font-semibold text-slate-700 underline underline-offset-2">{all ? 'Show fewer' : `Show ${list.length - 3} more`}</button>
            )}
          </>
        )}
    </Card>
  );
}

/** Most-opened screens, this week or all time, with problem screens in red. */
function TopScreens({ allTime, recent }: { allTime: { screen: string; views: number }[]; recent: Recent | null | undefined }) {
  const [range, setRange] = useState<'week' | 'all'>('week');
  const view = recent === null ? 'all' : range;
  const rows = view === 'all' ? allTime.map((r): [string, number] => [r.screen, r.views])
    : Object.entries(recent?.week.screens ?? {}).sort((a, b) => b[1] - a[1]);
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="font-bold text-slate-900">Top screens</h2>
        {recent === null ? <span className="text-[12px] text-slate-400">All time</span> : (
          <div className="inline-flex rounded-full border border-slate-200 p-0.5" role="group" aria-label="Time range">
            {([['week', '7 days'], ['all', 'All time']] as const).map(([id, l]) => (
              <button key={id} aria-pressed={range === id} onClick={() => setRange(id)}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold ${range === id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}>{l}</button>
            ))}
          </div>
        )}
      </div>
      {view === 'week' && !recent ? <p className="text-sm text-slate-500">Loading…</p>
        : rows.length === 0 ? <p className="text-sm text-slate-500">No visits in the last 7 days.</p>
          : <Rows rows={topWithProblems(rows).map(([s, n]) => [screenName(s), n])} problems={PROBLEM_SCREENS.map(screenName)} />}
    </section>
  );
}

/** The top 12, always keeping a problem screen in view even when it ranks lower. */
function topWithProblems(rows: [string, number][]): [string, number][] {
  const bad = rows.slice(12).filter(([s]) => PROBLEM_SCREENS.includes(s));
  return [...rows.slice(0, 12 - bad.length), ...bad];
}

function Card({ title, sub, className = '', children }: { title: string; sub?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 ${className}`}>
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h2 className="font-bold text-slate-900">{title}</h2>
        {sub && <span className="text-[12px] text-slate-400">{sub}</span>}
      </div>
      {children}
    </section>
  );
}

function Kpi({ label, value, sub, good = null }: { label: string; value: string; sub?: string; good?: boolean | null }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3">
      <p className="text-[12px] text-slate-500">{label}</p>
      <p className="text-[26px] font-black tracking-tight tabular-nums text-slate-900 mt-0.5">{value}</p>
      {sub && <p className={`text-[12px] mt-0.5 ${good === null ? 'text-slate-400' : good ? 'text-emerald-600' : 'text-red-600'}`}>{sub}</p>}
    </div>
  );
}

function Rows({ rows, problems = [] }: { rows: [string, number][]; problems?: string[] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <ul className="space-y-1.5">
      {rows.slice(0, 12).map(([label, n]) => {
        const bad = problems.includes(label);
        return (
        <li key={label} className="relative flex items-center justify-between gap-2 text-sm px-2 py-1 rounded-lg overflow-hidden">
          <span className={`absolute inset-y-0 left-0 rounded-lg ${bad ? 'bg-red-100' : 'bg-slate-100'}`} style={{ width: `${(n / max) * 100}%` }} />
          <span className={`relative truncate ${bad ? 'font-semibold text-red-700' : 'text-slate-700'}`}>{bad && <AlertTriangle size={13} className="inline mr-1 -mt-0.5" aria-label="Problem" />}{label}</span>
          <span className={`relative tabular-nums font-semibold ${bad ? 'text-red-700' : 'text-slate-900'}`}>{n.toLocaleString()}</span>
        </li>
        );
      })}
    </ul>
  );
}

function Funnel({ steps, bar }: { steps: [string, number][]; bar: string }) {
  const top = Math.max(1, steps[0][1]);
  return (
    <div className="space-y-2">
      {steps.map(([label, n], i) => (
        <div key={label}>
          <div className="flex justify-between text-sm"><span className="text-slate-600">{label}</span>
            <span className="tabular-nums font-semibold text-slate-900">{n.toLocaleString()}{i > 0 && steps[0][1] ? <span className="text-slate-400 font-normal"> · {Math.round((n / top) * 100)}%</span> : null}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 mt-1 overflow-hidden"><div className={`h-full ${bar}`} style={{ width: `${(n / top) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

const money = (n: number, currency: string) => n.toLocaleString('en-US', { style: 'currency', currency, maximumFractionDigits: n >= 1000 ? 0 : 2 });
/** "app.sonopass.pro.lifetime" → "Lifetime" */
const planName = (id: string) => {
  const last = id.split(/[._-]/).filter(Boolean).pop() ?? id;
  return last.charAt(0).toUpperCase() + last.slice(1);
};
const monthYear = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const monthLabel = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });

function RevenueCard({ rev, platform, bar, color }: { rev: Revenue | null | undefined; platform: string; bar: string; color: string }) {
  const [view, setView] = useState<'overview' | 'monthly'>('overview');
  if (platform === 'web') {
    return <p className="text-[13px] text-slate-500">Revenue comes from in-app purchases on iPhone and Android. Pick All, iPhone or Android to see it.</p>;
  }
  if (rev === undefined) return <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading revenue…</p>;
  if (rev === null) return <p className="text-[13px] text-slate-500">This app doesn’t record purchases yet, so revenue can’t be shown here.</p>;
  const toggle = (
    <div className="inline-flex rounded-full bg-white border border-slate-200 p-1" role="tablist" aria-label="Revenue view">
      {([['overview', 'Overview'], ['monthly', 'By month']] as const).map(([id, l]) => (
        <button key={id} role="tab" aria-selected={view === id} onClick={() => setView(id)}
          className={`px-3 py-1 rounded-full text-[12px] font-semibold ${view === id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}>{l}</button>
      ))}
    </div>
  );
  if (view === 'monthly') {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2"><p className="text-[13px] font-semibold text-slate-700">Revenue month over month</p>{toggle}</div>
        <Card title="What you keep, by month" sub={`${rev.currency}, after the store’s cut`}>
          <MonthlyRevenueChart points={rev.months.map((m) => ({ month: m.month, gross: m.amount, count: m.count }))} color={color} currency={rev.currency} />
        </Card>
      </div>
    );
  }
  const maxM = Math.max(1, ...rev.months.map((m) => m.amount));
  const change = rev.lastMonth ? Math.round(((rev.thisMonth - rev.lastMonth) / rev.lastMonth) * 100) : null;
  return (
    <div className="space-y-2">
    <div className="flex items-center justify-between gap-2"><p className="text-[13px] font-semibold text-slate-700">Revenue</p>{toggle}</div>
    <div className="grid lg:grid-cols-3 gap-3">
      <div className="rounded-2xl bg-slate-900 text-white p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">You keep · all time</p>
        <p className="text-[34px] font-black tracking-tight tabular-nums mt-1 leading-tight">{money(net(rev.total), rev.currency)}</p>
        <p className="text-[13px] text-slate-400 mt-1">{money(rev.total, rev.currency)} in sales, minus the store’s {STORE_CUT * 100}% · {rev.count.toLocaleString()} purchase{rev.count === 1 ? '' : 's'}</p>
        <div className="mt-4 pt-3 border-t border-white/10 flex items-baseline justify-between gap-2">
          <span className="text-[13px] text-slate-400">This month</span>
          <span className="text-[17px] font-bold tabular-nums">{money(net(rev.thisMonth), rev.currency)}
            {change !== null && <span className={`ml-1.5 text-[12px] font-semibold ${change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{change >= 0 ? '+' : ''}{change}%</span>}
          </span>
        </div>
      </div>
      <Card title="By plan" sub="Sales, before the store’s cut">
        {rev.plans.length === 0 ? <p className="text-sm text-slate-500">No purchases yet.</p> : (
          <div className="space-y-2">
            {rev.plans.map((p) => (
              <div key={p.product} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-slate-700 truncate" title={p.product}>{planName(p.product)}</span>
                <span className="tabular-nums text-slate-900 font-semibold whitespace-nowrap">{money(p.amount, rev.currency)} <span className="text-slate-400 font-normal">· {p.count}</span></span>
              </div>
            ))}
          </div>
        )}
        <p className="text-[12px] text-slate-500 mt-3">Monthly renewals aren’t recorded, so monthly plans count once.</p>
        {!!rev.estimated && (
          <p className="text-[12px] text-slate-500 mt-1">{rev.estimated} {rev.estimated === 1 ? 'sale’s price was' : 'sales’ prices were'} filled in from the plan’s list price (the app couldn’t read it from the store at checkout).</p>
        )}
        {(rev.otherCurrency > 0 || rev.noPrice > 0) && (
          <p className="text-[12px] text-slate-500 mt-1">
            {rev.otherCurrency > 0 && `${rev.otherCurrency} in other currencies not added to the total. `}
            {rev.noPrice > 0 && `${rev.noPrice} without a recorded price.`}
          </p>
        )}
      </Card>
      <Card title="Sales by month" sub={`${rev.currency}, before the store’s cut`}>
        {rev.months.length === 0 ? <p className="text-sm text-slate-500">No purchases yet.</p> : (
          <div className="space-y-1.5">
            {rev.months.map((m) => (
              <div key={m.month} className="flex items-center gap-2 text-sm">
                <span className="w-10 text-slate-500">{monthLabel(m.month)}</span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full ${bar}`} style={{ width: `${(m.amount / maxM) * 100}%` }} /></div>
                <span className="w-20 text-right tabular-nums text-slate-900 font-semibold">{money(m.amount, rev.currency)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
    </div>
  );
}
