'use client';

/**
 * Blog tab: Google Search Console numbers for the site, and a read-only
 * calendar of articles (published, and future-dated ones that publish
 * themselves on their day). Articles are written in the codebase, not here.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import type { BlogApp, PublishedPost } from '@/lib/social/blog';
import type { GscRow, GscSummary, GscTotals } from '@/lib/searchConsole';
import ArticleEditor from './ArticleEditor';
import GoogleConnect from '@/components/admin/GoogleConnect';

const TZ = 'America/New_York';
const APP: Record<BlogApp, { name: string; dot: string }> = {
  reference: { name: 'SonoBuddy', dot: 'bg-sky-500' },
  prep: { name: 'Registry Prep', dot: 'bg-emerald-500' },
  ai: { name: 'SonoBuddy AI', dot: 'bg-violet-500' },
};
const todayET = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
const num = (n: number) => Math.round(n).toLocaleString('en-US');
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const fmtDate = (ymd: string) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });

type GscState =
  | { status: 'loading' }
  | { status: 'setup'; missing: string[]; site: string }
  | { status: 'error'; message: string; site: string }
  | { status: 'ok'; data: GscSummary & { fetchedAt?: string } };

export default function BlogView({ token, published }: { token: string; published: PublishedPost[] }) {
  const [editing, setEditing] = useState<PublishedPost | null>(null);
  const [gsc, setGsc] = useState<GscState>({ status: 'loading' });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    try {
      const res = await fetch(`/api/social/search-console/${refresh ? '?refresh=1' : ''}`, { headers: { Authorization: `Bearer ${token}` }, referrerPolicy: 'no-referrer' });
      const b = await res.json().catch(() => ({}));
      if (!res.ok) setGsc({ status: 'error', message: b.error || `Request failed (${res.status})`, site: '' });
      else if (!b.configured) setGsc({ status: 'setup', missing: b.missing ?? [], site: b.site });
      else if (b.error) setGsc({ status: 'error', message: b.error, site: b.site });
      else setGsc({ status: 'ok', data: b });
    } catch {
      setGsc({ status: 'error', message: 'Couldn’t load Search Console data.', site: '' });
    } finally { setRefreshing(false); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  // Clicks per article over the last 28 days, keyed by slug.
  const clicksBySlug = useMemo(() => {
    const m = new Map<string, number>();
    if (gsc.status !== 'ok') return m;
    for (const p of gsc.data.pages) {
      const slug = slugOf(p.key);
      if (slug) m.set(slug, (m.get(slug) ?? 0) + p.clicks);
    }
    return m;
  }, [gsc]);

  return (
    <div className="space-y-5">
      <SearchPanel token={token} gsc={gsc} published={published} refreshing={refreshing} onRefresh={() => load(true)} />
      <Calendar published={published} clicks={clicksBySlug} onOpen={setEditing} />
      {editing && <ArticleEditor token={token} post={editing} published={published} onClose={() => setEditing(null)} />}
    </div>
  );
}

const slugOf = (url: string) => { const m = url.match(/\/blog\/([^/?#]+)/); return m ? decodeURIComponent(m[1]) : null; };

// ── Search Console ───────────────────────────────────────────────────────
function SearchPanel({ token, gsc, published, refreshing, onRefresh }: { token: string; gsc: GscState; published: PublishedPost[]; refreshing: boolean; onRefresh: () => void }) {
  const titles = useMemo(() => new Map(published.map((p) => [p.slug, p.title])), [published]);
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-[17px] font-bold text-slate-900">Google Search</h2>
          <p className="text-[13px] text-slate-500">
            {gsc.status === 'ok' ? `${fmtDate(gsc.data.range.start)} – ${fmtDate(gsc.data.range.end)} · last 28 days of data, vs the 28 before · ${gsc.data.site}` : 'From Google Search Console'}
          </p>
        </div>
        {gsc.status === 'ok' && (
          <button onClick={onRefresh} disabled={refreshing} className="shrink-0 flex items-center gap-1.5 text-[13px] font-semibold text-slate-600 border border-slate-200 rounded-full px-3 py-1.5 hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw className={clsx('w-3.5 h-3.5', refreshing && 'animate-spin')} />Refresh
          </button>
        )}
      </div>

      <div className="mb-4"><GoogleConnect token={token} compact /></div>
      {gsc.status === 'loading' && <p className="flex items-center gap-2 text-[14px] text-slate-500"><Loader2 className="w-4 h-4 animate-spin" />Loading Search Console…</p>}
      {gsc.status === 'setup' && <Setup missing={gsc.missing} site={gsc.site} />}
      {gsc.status === 'error' && <p className="text-[14px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{gsc.message}</p>}
      {gsc.status === 'ok' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat label="Clicks" value={num(gsc.data.totals.clicks)} delta={change(gsc.data.totals, gsc.data.previous, 'clicks')} />
            <Stat label="Impressions" value={num(gsc.data.totals.impressions)} delta={change(gsc.data.totals, gsc.data.previous, 'impressions')} />
            <Stat label="Click-through rate" value={pct(gsc.data.totals.ctr)} delta={change(gsc.data.totals, gsc.data.previous, 'ctr')} />
            <Stat label="Average position" value={gsc.data.totals.position ? gsc.data.totals.position.toFixed(1) : '–'} delta={positionChange(gsc.data.totals, gsc.data.previous)} />
          </div>
          <Bars daily={gsc.data.daily} />
          <div className="grid md:grid-cols-2 gap-5 mt-5">
            <Table title="Top articles" rows={gsc.data.pages.filter((p) => slugOf(p.key)).slice(0, 12)}
              label={(r) => <a href={r.key} target="_blank" rel="noreferrer" className="hover:underline">{titles.get(slugOf(r.key)!) ?? slugOf(r.key)}</a>}
              empty="No article clicks or impressions yet in this period." />
            <Table title="Top searches" rows={gsc.data.queries.slice(0, 12)} label={(r) => r.key} empty="No search queries yet in this period." />
          </div>
        </>
      )}
    </section>
  );
}

function change(cur: GscTotals, prev: GscTotals, k: 'clicks' | 'impressions' | 'ctr'): { text: string; good: boolean } | null {
  if (!prev[k]) return null;
  const d = (cur[k] - prev[k]) / prev[k];
  return { text: `${d >= 0 ? '+' : ''}${Math.round(d * 100)}%`, good: d >= 0 };
}
function positionChange(cur: GscTotals, prev: GscTotals): { text: string; good: boolean } | null {
  if (!prev.position || !cur.position) return null;
  const d = cur.position - prev.position; // lower is better
  return { text: `${d <= 0 ? '↑' : '↓'} ${Math.abs(d).toFixed(1)}`, good: d <= 0 };
}

function Stat({ label, value, delta }: { label: string; value: string; delta: { text: string; good: boolean } | null }) {
  return (
    <div className="bg-slate-50 rounded-xl px-4 py-3">
      <p className="text-[12px] text-slate-500">{label}</p>
      <p className="text-[22px] font-bold text-slate-900 tabular-nums leading-tight">{value}</p>
      {delta && <p className={clsx('text-[12px] font-semibold', delta.good ? 'text-emerald-600' : 'text-red-600')}>{delta.text} vs previous</p>}
    </div>
  );
}

function Bars({ daily }: { daily: { date: string; clicks: number }[] }) {
  if (!daily.length) return null;
  const max = Math.max(1, ...daily.map((d) => d.clicks));
  return (
    <div className="mt-4">
      <p className="text-[12px] text-slate-500 mb-1.5">Clicks per day</p>
      <div className="flex items-end gap-[3px] h-24" role="img" aria-label="Clicks per day">
        {daily.map((d) => (
          <div key={d.date} className="flex-1 bg-sky-500/80 rounded-t-[3px] min-h-[2px]" style={{ height: `${(d.clicks / max) * 100}%` }} title={`${fmtDate(d.date)}: ${d.clicks} clicks`} />
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-slate-400 mt-1"><span>{fmtDate(daily[0].date)}</span><span>{fmtDate(daily[daily.length - 1].date)}</span></div>
    </div>
  );
}

function Table({ title, rows, label, empty }: { title: string; rows: GscRow[]; label: (r: GscRow) => React.ReactNode; empty: string }) {
  return (
    <div>
      <h3 className="text-[13px] font-semibold text-slate-900 mb-2">{title}</h3>
      {rows.length === 0 ? <p className="text-[13px] text-slate-500">{empty}</p> : (
        <table className="w-full text-[13px]">
          <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-400"><th className="font-semibold pb-1.5">&nbsp;</th><th className="font-semibold pb-1.5 text-right w-14">Clicks</th><th className="font-semibold pb-1.5 text-right w-16">Views</th><th className="font-semibold pb-1.5 text-right w-12">Pos.</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-slate-100">
                <td className="py-1.5 pr-2 text-slate-700 max-w-0 truncate">{label(r)}</td>
                <td className="py-1.5 text-right tabular-nums font-semibold text-slate-900">{num(r.clicks)}</td>
                <td className="py-1.5 text-right tabular-nums text-slate-600">{num(r.impressions)}</td>
                <td className="py-1.5 text-right tabular-nums text-slate-600">{r.position.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Setup({ missing, site }: { missing: string[]; site: string }) {
  return (
    <div className="text-[14px] text-slate-700 space-y-3">
      <p>Connect Search Console to see clicks, searches and your top articles here. It takes about 10 minutes, once:</p>
      <ol className="list-decimal pl-5 space-y-1.5">
        <li>In Google Cloud Console, create a project, then enable the <b>Google Search Console API</b>.</li>
        <li>Under IAM &amp; Admin → Service Accounts, create a service account. Open it → Keys → Add key → JSON. A file downloads.</li>
        <li>In Search Console ({site}), go to Settings → Users and permissions → Add user. Paste the service account’s email and choose <b>Restricted</b>.</li>
        <li>In Vercel → Settings → Environment Variables, add these as type <b>Secret</b>, then redeploy:</li>
      </ol>
      <ul className="pl-5 space-y-1 font-mono text-[12px]">
        {['GSC_SERVICE_ACCOUNT_EMAIL', 'GSC_PRIVATE_KEY'].map((k) => (
          <li key={k} className={clsx(missing.includes(k) ? 'text-amber-700' : 'text-emerald-700')}>{missing.includes(k) ? '○' : '✓'} {k}</li>
        ))}
      </ul>
      <p className="text-[12px] text-slate-500">GSC_SERVICE_ACCOUNT_EMAIL is the “client_email” from the JSON file; GSC_PRIVATE_KEY is its “private_key”. Optional: GSC_SITE_URL if your property isn’t {site}.</p>
    </div>
  );
}

// ── Calendar ─────────────────────────────────────────────────────────────
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Calendar({ published, clicks, onOpen }: { published: PublishedPost[]; clicks: Map<string, number>; onOpen: (p: PublishedPost) => void }) {
  const today = todayET();
  const [month, setMonth] = useState(today.slice(0, 7));
  const byDay = useMemo(() => {
    const m = new Map<string, PublishedPost[]>();
    for (const p of published) m.set(p.date, [...(m.get(p.date) ?? []), p]);
    return m;
  }, [published]);
  const [y, mo] = month.split('-').map(Number);
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const daysIn = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + daysIn) / 7) * 7 }, (_, i) => {
    const d = i - lead + 1;
    return d >= 1 && d <= daysIn ? `${month}-${String(d).padStart(2, '0')}` : null;
  });
  const shift = (n: number) => { const d = new Date(Date.UTC(y, mo - 1 + n, 1)); setMonth(d.toISOString().slice(0, 7)); };
  const inMonth = published.filter((p) => p.date.startsWith(month));
  const live = inMonth.filter((p) => p.date <= today).length;
  const scheduled = published.filter((p) => p.date > today).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 className="text-[17px] font-bold text-slate-900">{first.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' })}</h2>
        <div className="flex items-center gap-1">
          <button onClick={() => setMonth(today.slice(0, 7))} className="text-[13px] font-semibold text-slate-600 px-3 py-1.5 rounded-full hover:bg-slate-100">Today</button>
          <button onClick={() => shift(-1)} aria-label="Previous month" className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600"><ChevronLeft className="w-5 h-5" /></button>
          <button onClick={() => shift(1)} aria-label="Next month" className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600"><ChevronRight className="w-5 h-5" /></button>
        </div>
      </div>
      <p className="text-[13px] text-slate-500 mb-4">
        {inMonth.length} article{inMonth.length === 1 ? '' : 's'} this month · {live} live · {inMonth.length - live} scheduled · {published.length} on the site in total.
        {' '}Future-dated articles publish themselves on their day. Click any article to read or edit it.
      </p>
      <div className="grid grid-cols-7 gap-px bg-slate-200 rounded-xl overflow-hidden border border-slate-200">
        {DOW.map((d) => <div key={d} className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 px-2 py-1.5">{d}</div>)}
        {cells.map((day, i) => (
          <div key={i} className={clsx('bg-white min-h-[96px] p-1.5', !day && 'bg-slate-50/60')}>
            {day && (
              <>
                <p className={clsx('text-[12px] font-semibold mb-1 w-6 h-6 rounded-full flex items-center justify-center', day === today ? 'bg-sky-500 text-white' : 'text-slate-500')}>{Number(day.slice(8))}</p>
                <div className="space-y-1">
                  {(byDay.get(day) ?? []).map((p) => {
                    const future = p.date > today;
                    const c = clicks.get(p.slug);
                    // Click any article (live or scheduled) to open it; editing needs the Edit button.
                    return (
                      <button type="button" key={p.slug} onClick={() => onOpen(p)} title={`Open: ${p.title}${future ? ' (scheduled)' : ''}`}
                        className={clsx('block w-full text-left rounded-md px-1.5 py-1 text-[11px] leading-tight hover:ring-1 hover:ring-sky-300', future ? 'border border-dashed border-slate-300 text-slate-500' : 'bg-slate-100 text-slate-800')}>
                        <span className="flex items-start gap-1">
                          <i className={clsx('mt-[3px] w-1.5 h-1.5 rounded-full shrink-0', APP[p.app].dot)} />
                          <span className="line-clamp-2 flex-1">{p.title}</span>
                        </span>
                        {(future || c) && <span className="block mt-0.5 text-[10px] font-semibold text-slate-500">{future ? 'Scheduled' : `${num(c!)} clicks`}</span>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 mt-3 text-[12px] text-slate-500">
        {(Object.keys(APP) as BlogApp[]).map((a) => <span key={a} className="flex items-center gap-1.5"><i className={clsx('w-2 h-2 rounded-full', APP[a].dot)} />{APP[a].name}</span>)}
        <span className="flex items-center gap-1.5"><i className="w-3 h-2.5 rounded-sm border border-dashed border-slate-400" />Scheduled</span>
        <span>Clicks: last 28 days, from Search Console</span>
      </div>
      {scheduled.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[13px] font-semibold text-slate-900 mb-2">Coming up</h3>
          <ul className="space-y-1.5">
            {scheduled.slice(0, 10).map((p) => (
              <li key={p.slug} className="flex items-center gap-3 text-[13px]">
                <span className="w-14 shrink-0 text-slate-500 tabular-nums">{fmtDate(p.date)}</span>
                <i className={clsx('w-2 h-2 rounded-full shrink-0', APP[p.app].dot)} />
                <span className="text-slate-800 truncate">{p.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
