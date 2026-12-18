'use client';

/**
 * Website traffic from Google Analytics (owner-only, same token as the
 * analytics dashboard). Covers sonobuddy.com in browsers; the apps report
 * through the dashboard's own analytics.
 */

import { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { Loader2, RefreshCw } from 'lucide-react';
import type { GaRow, GaSummary, GaTotals } from '@/lib/googleAnalytics';
import GoogleConnect from '@/components/admin/GoogleConnect';

const TOKEN_KEY = 'sb_analytics_token';
const num = (n: number) => Math.round(n).toLocaleString('en-US');
const fmtDate = (ymd: string) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });
const dur = (s: number) => `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s`;

type State =
  | { status: 'loading' }
  | { status: 'signin' }
  | { status: 'setup'; missing: string[] }
  | { status: 'error'; message: string }
  | { status: 'ok'; data: GaSummary };

export default function WebsitePage() {
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<State>({ status: 'loading' });
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => { try { setToken(localStorage.getItem(TOKEN_KEY) || ''); } catch { setToken(''); } }, []);

  const load = useCallback(async (refresh = false) => {
    if (!token) { if (token === '') setState({ status: 'signin' }); return; }
    if (refresh) setRefreshing(true);
    try {
      const res = await fetch(`/api/social/google-analytics/${refresh ? '?refresh=1' : ''}`, { headers: { Authorization: `Bearer ${token}` }, referrerPolicy: 'no-referrer' });
      const b = await res.json().catch(() => ({}));
      if (res.status === 401) setState({ status: 'signin' });
      else if (!res.ok) setState({ status: 'error', message: b.error || `Request failed (${res.status})` });
      else if (!b.configured) setState({ status: 'setup', missing: b.missing ?? [] });
      else if (b.error) setState({ status: 'error', message: b.error });
      else setState({ status: 'ok', data: b });
    } catch { setState({ status: 'error', message: 'Couldn’t load Google Analytics.' }); }
    finally { setRefreshing(false); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-slate-800">
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-5 h-16 flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 mr-auto min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" className="w-8 h-8 rounded-[10px] shrink-0" />
            <p className="text-[17px] font-black tracking-tight whitespace-nowrap">
              <span className="text-slate-900">Sono</span><span className="text-sky-500">Buddy</span>
              <span className="text-slate-400 font-semibold"> Website</span>
            </p>
          </div>
          <a href="/admin/heatmap/" className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Apps</a>
          <a href="/admin/planner/" className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Planner</a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-5 py-6 sm:py-8 space-y-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-black text-slate-900">Website traffic</h1>
            <p className="text-[13px] text-slate-500">
              sonobuddy.com in browsers, from Google Analytics
              {state.status === 'ok' && ` · ${fmtDate(state.data.range.start)} – ${fmtDate(state.data.range.end)}, vs the 28 days before`}
            </p>
          </div>
          {state.status === 'ok' && (
            <button onClick={() => load(true)} disabled={refreshing} className="shrink-0 flex items-center gap-1.5 text-[13px] font-semibold text-slate-600 border border-slate-200 bg-white rounded-full px-3 py-1.5 hover:bg-slate-50 disabled:opacity-50">
              <RefreshCw className={clsx('w-3.5 h-3.5', refreshing && 'animate-spin')} />Refresh
            </button>
          )}
        </div>

        {token && <GoogleConnect token={token} compact />}
        {state.status === 'loading' && <Card><p className="flex items-center gap-2 text-[14px] text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Loading Google Analytics…</p></Card>}
        {state.status === 'signin' && <Card><p className="text-[14px] text-slate-700">Sign in on the <a href="/admin/heatmap/" className="text-sky-600 font-semibold">analytics dashboard</a> first, then come back.</p></Card>}
        {state.status === 'error' && <Card><p className="text-[14px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{state.message}</p></Card>}
        {state.status === 'setup' && <Card><Setup missing={state.missing} /></Card>}
        {state.status === 'ok' && <Report d={state.data} />}
      </main>
    </div>
  );
}

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={clsx('bg-white rounded-2xl border border-slate-200 p-5', className)}>{children}</section>;
}

function delta(cur: number, prev: number, lowerIsBetter = false) {
  if (!prev) return null;
  const d = (cur - prev) / prev;
  return { text: `${d >= 0 ? '+' : ''}${Math.round(d * 100)}%`, good: lowerIsBetter ? d <= 0 : d >= 0 };
}

function Report({ d }: { d: GaSummary }) {
  const t: GaTotals = d.totals, p: GaTotals = d.previous;
  const stats = [
    ['Users', num(t.users), delta(t.users, p.users)],
    ['New users', num(t.newUsers), delta(t.newUsers, p.newUsers)],
    ['Sessions', num(t.sessions), delta(t.sessions, p.sessions)],
    ['Page views', num(t.views), delta(t.views, p.views)],
    ['Engagement rate', `${(t.engagementRate * 100).toFixed(1)}%`, delta(t.engagementRate, p.engagementRate)],
    ['Avg. session', dur(t.avgSession), delta(t.avgSession, p.avgSession)],
  ] as const;
  const max = Math.max(1, ...d.daily.map((x) => x.users));
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map(([label, value, dl]) => (
          <div key={label} className="bg-white rounded-2xl border border-slate-200 px-4 py-3">
            <p className="text-[12px] text-slate-500">{label}</p>
            <p className="text-[22px] font-bold text-slate-900 tabular-nums leading-tight">{value}</p>
            {dl && <p className={clsx('text-[12px] font-semibold', dl.good ? 'text-emerald-600' : 'text-red-600')}>{dl.text} vs previous</p>}
          </div>
        ))}
      </div>

      <Card>
        <p className="text-[13px] font-semibold text-slate-900 mb-2">Users per day</p>
        {d.daily.length === 0 ? <p className="text-[13px] text-slate-500">No visits recorded yet. Data starts once the Google tag is live on the site.</p> : (
          <>
            <div className="flex items-end gap-[3px] h-28" role="img" aria-label="Users per day">
              {d.daily.map((x) => <div key={x.date} className="flex-1 bg-sky-500/80 rounded-t-[3px] min-h-[2px]" style={{ height: `${(x.users / max) * 100}%` }} title={`${fmtDate(x.date)}: ${x.users} users, ${x.views} views`} />)}
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 mt-1"><span>{fmtDate(d.daily[0].date)}</span><span>{fmtDate(d.daily[d.daily.length - 1].date)}</span></div>
          </>
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card><Table title="Top pages" rows={d.pages} first="Views" pick={(r) => r.views} label={(r) => <a href={r.key} target="_blank" rel="noreferrer" className="hover:underline">{r.key}</a>} /></Card>
        <Card><Table title="How people arrive" rows={d.channels} first="Users" pick={(r) => r.users} label={(r) => r.key} /></Card>
        <Card><Table title="Top sources" rows={d.sources} first="Users" pick={(r) => r.users} label={(r) => r.key} /></Card>
        <Card>
          <div className="grid sm:grid-cols-2 gap-5">
            <Table title="Countries" rows={d.countries} first="Users" pick={(r) => r.users} label={(r) => r.key} />
            <Table title="Devices" rows={d.devices} first="Users" pick={(r) => r.users} label={(r) => r.key.charAt(0).toUpperCase() + r.key.slice(1)} />
          </div>
        </Card>
      </div>
    </>
  );
}

function Table({ title, rows, first, pick, label }: { title: string; rows: GaRow[]; first: string; pick: (r: GaRow) => number; label: (r: GaRow) => React.ReactNode }) {
  return (
    <div>
      <h2 className="text-[13px] font-semibold text-slate-900 mb-2">{title}</h2>
      {rows.length === 0 ? <p className="text-[13px] text-slate-500">No data yet.</p> : (
        <table className="w-full text-[13px]">
          <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-400"><th className="font-semibold pb-1.5">&nbsp;</th><th className="font-semibold pb-1.5 text-right w-16">{first}</th><th className="font-semibold pb-1.5 text-right w-20">Sessions</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-slate-100">
                <td className="py-1.5 pr-2 text-slate-700 max-w-0 truncate">{label(r)}</td>
                <td className="py-1.5 text-right tabular-nums font-semibold text-slate-900">{num(pick(r))}</td>
                <td className="py-1.5 text-right tabular-nums text-slate-600">{num(r.sessions)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Setup({ missing }: { missing: string[] }) {
  return (
    <div className="text-[14px] text-slate-700 space-y-3">
      <p>Connect Google Analytics to see website visitors here. It uses the same Google service account as Search Console:</p>
      <ol className="list-decimal pl-5 space-y-1.5">
        <li>In Google Cloud (project Sonobuddy), enable the <b>Google Analytics Data API</b>.</li>
        <li>In Google Analytics, open <b>Admin → Property access management → + → Add users</b>, add the service account’s email as <b>Viewer</b>.</li>
        <li>In Vercel → Settings → Environment Variables, add the variables below, then redeploy.</li>
      </ol>
      <ul className="pl-5 space-y-1 font-mono text-[12px]">
        {['GSC_SERVICE_ACCOUNT_EMAIL', 'GSC_PRIVATE_KEY', 'GA_PROPERTY_ID'].map((k) => (
          <li key={k} className={missing.includes(k) ? 'text-amber-700' : 'text-emerald-700'}>{missing.includes(k) ? '○' : '✓'} {k}</li>
        ))}
      </ul>
      <p className="text-[12px] text-slate-500">GA_PROPERTY_ID is the number under Admin → Property details (not the G- or GTM- ID).</p>
    </div>
  );
}
