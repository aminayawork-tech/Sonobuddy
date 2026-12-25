'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import DayBars from '@/components/admin/DayBars';
import { FULL_PRICE, salePriceOn } from '@/lib/sale';
import { net, STORE_CUT } from '@/lib/storeCut';
import MonthlyRevenueChart, { type MonthPoint } from '@/components/admin/MonthlyRevenueChart';
import TopCountries, { mergeCountries, type CountryRow } from '@/components/admin/TopCountries';


/**
 * SonoBuddy Reference across iPhone, Android and the website at once — the
 * same "All" overview Registry Prep and SonoBuddy AI open with. Each surface's
 * own page has the full detail.
 */

interface Pair { name: string; count: number }
interface MonthTotals { month: string; label: string; views: number; taps: number; sessions: number }
interface SurfaceInsights {
  surface: string;
  dayCount: number;
  totals: { views: number; taps: number; sessions: number };
  topPages: Pair[];
  named: Pair[];
  months: MonthTotals[];
  purchasesByDay?: { day: string; full: number; sale: number }[];
  sessionsByDay?: { day: string; sessions: number; views: number }[];
  countries?: CountryRow[];
}

const SURFACES = [
  { id: 'ios', label: 'iPhone', bar: 'bg-sky-500' },
  { id: 'android', label: 'Android', bar: 'bg-emerald-500' },
  { id: 'web', label: 'Website', bar: 'bg-violet-500' },
] as const;

const get = (ins: SurfaceInsights | undefined, n: string) => ins?.named.find((x) => x.name === n)?.count ?? 0;
const money = (n: number) => `$${n.toFixed(2)}`;

function revenueOf(ins: SurfaceInsights) {
  const full = get(ins, 'paywall:completed:purchase');
  const sale = (ins.purchasesByDay ?? []).reduce((s, d) => s + d.sale * salePriceOn(d.day), 0);
  return { purchases: full + get(ins, 'paywall:completed:purchaseDiscount'), revenue: full * FULL_PRICE + sale };
}

export default function ReferenceAll({ token, api, onPick }: { token: string; api: string; onPick: (surface: string) => void }) {
  const [data, setData] = useState<Record<string, SurfaceInsights> | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Revenue toggle: the all-time cards, or revenue month over month as a chart.
  const [revView, setRevView] = useState<'overview' | 'monthly'>('overview');

  useEffect(() => {
    let live = true;
    setError(null);
    Promise.all(SURFACES.map(async (s) => {
      const res = await fetch(`${api}?surface=${s.id}`, { headers: { Authorization: `Bearer ${token}` }, referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      return [s.id, await res.json()] as const;
    }))
      .then((rows) => { if (live) setData(Object.fromEntries(rows)); })
      .catch((e) => { if (live) setError(e instanceof Error ? e.message : 'Failed to load'); });
    return () => { live = false; };
  }, [token, api]);

  if (error) return <p className="rounded-xl bg-red-50 text-red-700 text-sm px-4 py-3">{error}</p>;
  if (!data) return <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading all platforms…</p>;

  const list = SURFACES.map((s) => ({ ...s, ins: data[s.id] })).filter((s) => s.ins);
  const money_ = list.map((s) => ({ ...s, ...revenueOf(s.ins) }));
  const revenue = money_.reduce((a, s) => a + s.revenue, 0);
  // Every platform's sales, added up by month.
  const byMonth = new Map<string, MonthPoint>();
  for (const sf of list) for (const d of sf.ins.purchasesByDay ?? []) {
    const m = d.day.slice(0, 7);
    const p = byMonth.get(m) ?? { month: m, gross: 0, count: 0 };
    p.gross += d.full * FULL_PRICE + d.sale * salePriceOn(d.day);
    p.count += d.full + d.sale;
    byMonth.set(m, p);
  }
  const purchases = money_.reduce((a, s) => a + s.purchases, 0);
  const shown = list.reduce((a, s) => a + get(s.ins, 'paywall:shown'), 0);

  // This month vs last month, summed over platforms.
  const monthKey = (offset: number) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const monthSessions = (k: string) => list.reduce((a, s) => a + (s.ins.months.find((m) => m.month === k)?.sessions ?? 0), 0);
  const thisMonth = monthSessions(monthKey(0));
  const lastMonth = monthSessions(monthKey(1));

  // Sessions per day: every day any platform has, last 30.
  const days = new Map<string, Record<string, number>>();
  for (const s of list) for (const d of s.ins.sessionsByDay ?? []) {
    const row = days.get(d.day) ?? {};
    row[s.id] = d.sessions;
    days.set(d.day, row);
  }
  const daily = Array.from(days, ([day, row]) => ({ day, row })).sort((a, b) => a.day.localeCompare(b.day)).slice(-30);

  // Onboarding and paywall, all platforms together.
  const sum = (n: string) => list.reduce((a, s) => a + get(s.ins, n), 0);
  // New onboarding (specialty → workspace → demo → updates → offer) once it has data.
  const v2 = sum('onboarding2:view-specialty') > 0;
  const onb1 = v2 ? sum('onboarding2:view-specialty') : sum('onboarding:screen-1');
  const onboarding: [string, number][] = v2 ? [
    ['Started', onb1], ['Picked specialty', sum('onboarding2:view-workspace')], ['Saw the demo', sum('onboarding2:view-demo')],
    ['Knobology', sum('onboarding2:view-knobology')], ['Updates screen', sum('onboarding2:view-updates')], ['Saw the offer', sum('onboarding2:view-offer')],
    ['Turned on updates', sum('onboarding2:updates-on')], ['Finished', sum('onboarding2:completed')],
  ] : [
    ['Started', onb1], ['Screen 2', sum('onboarding:screen-2')], ['Screen 3', sum('onboarding:screen-3')],
    ['Saw the offer', sum('onboarding:screen-5') + sum('onboarding:screen-6')],
    ['Skipped intro', sum('onboarding:skipped')], ['Finished', sum('onboarding:completed')],
  ];

  // Top screens across platforms.
  const pages = new Map<string, number>();
  for (const s of list) for (const p of s.ins.topPages) pages.set(p.name, (pages.get(p.name) ?? 0) + p.count);
  const top = Array.from(pages).sort((a, b) => b[1] - a[1]).slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-slate-700">{revView === 'monthly' ? 'Revenue month over month · all platforms' : 'All platforms'}</p>
        <div className="inline-flex rounded-full bg-white border border-slate-200 p-1" role="tablist" aria-label="Revenue view">
          {([['overview', 'Overview'], ['monthly', 'Revenue by month']] as const).map(([id, l]) => (
            <button key={id} role="tab" aria-selected={revView === id} onClick={() => setRevView(id)}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold ${revView === id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}>{l}</button>
          ))}
        </div>
      </div>
      {revView === 'monthly' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <MonthlyRevenueChart points={Array.from(byMonth.values())} color="#0284C7" />
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label="You keep · all time" value={money(net(revenue))} sub={`${money(revenue)} in sales, minus the store's ${STORE_CUT * 100}%`} />
        <Kpi label="Purchases · all time" value={purchases.toLocaleString()} sub={shown ? `${Math.round((purchases / shown) * 1000) / 10}% of ${shown.toLocaleString()} paywall views` : undefined} />
        <Kpi label="Sessions this month" value={thisMonth.toLocaleString()}
          sub={lastMonth ? `${lastMonth.toLocaleString()} last month` : 'No data for last month'} />
        <Kpi label="Sessions · all time" value={list.reduce((a, s) => a + s.ins.totals.sessions, 0).toLocaleString()} sub="Sum of daily unique sessions" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Box title="Sessions per day" sub="All platforms, last 30 days" className="lg:col-span-2">
          {daily.length ? (
            <DayBars unit="sessions" height="h-36" barClass="bg-sky-500"
              data={daily.map(({ day, row }) => ({
                day,
                value: SURFACES.reduce((a, s) => a + (row[s.id] ?? 0), 0),
                extra: SURFACES.map((s) => `${s.label} ${row[s.id] ?? 0}`),
              }))} />
          ) : <p className="text-sm text-slate-500">No daily data yet.</p>}
        </Box>
        <Box title="By platform" sub="All time · tap one for its detail">
          <div className="space-y-2">
            {money_.map((s) => (
              <button key={s.id} onClick={() => onPick(s.id)} className="w-full text-left rounded-xl border border-slate-200 hover:bg-slate-50 px-3 py-2.5">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-900"><span className={`w-2.5 h-2.5 rounded-full ${s.bar}`} />{s.label}</p>
                <p className="text-[12px] text-slate-500 tabular-nums mt-0.5">
                  {s.ins.totals.sessions.toLocaleString()} sessions · {s.purchases} purchases · {money(s.revenue)}
                </p>
              </button>
            ))}
          </div>
        </Box>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Box title="Onboarding" sub="All platforms, all time">
          {onb1 ? (
            <div className="space-y-1.5">
              {onboarding.map(([label, n]) => (
                <div key={label} className="flex items-center gap-2 text-sm">
                  <span className="w-24 shrink-0 text-slate-600">{label}</span>
                  <span className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden"><span className="block h-full bg-sky-500" style={{ width: `${Math.min(100, (n / onb1) * 100)}%` }} /></span>
                  <span className="w-24 shrink-0 whitespace-nowrap text-right tabular-nums font-semibold text-slate-900">{n.toLocaleString()} <span className="text-slate-400 font-normal">{Math.round((n / onb1) * 100)}%</span></span>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">No onboarding data yet.</p>}
        </Box>
        <Box title="Home screen" sub="Taps, all platforms (counted since Dec 21)">
          <div className="space-y-1">
            {([
              ['My specialty items', sum('home:list-tap') + sum('home:specialty-tap')],
              ['Locked item → paywall', sum('paywall:trigger:my-list') + sum('paywall:trigger:quick-access')],
              ['“Show all”', sum('home:list-show-all')],
              ['Opened Edit', sum('home:list-edit')],
              ['Added an item', sum('home:list-add')],
              ['Recently viewed items', sum('home:recent-tap')],
              ['Pinned with the star', list.reduce((a, s) => a + s.ins.named.filter((n) => n.name.startsWith('pin:pinned')).reduce((x, n) => x + n.count, 0), 0)],
            ] as [string, number][]).map(([name, n]) => (
              <p key={name} className="flex justify-between text-sm"><span className="text-slate-700">{name}</span><span className="tabular-nums font-semibold text-slate-900">{n.toLocaleString()}</span></p>
            ))}
          </div>
        </Box>
        <Box title="Top screens" sub="Taps, all platforms">
          <div className="space-y-1">
            {top.map(([name, n]) => (
              <p key={name} className="flex justify-between text-sm"><span className="font-mono text-[12px] text-slate-700 truncate">{name}</span><span className="tabular-nums font-semibold text-slate-900">{n.toLocaleString()}</span></p>
            ))}
          </div>
        </Box>
      </div>
      <Box title="Top countries" sub="iPhone, Android and website together">
        <TopCountries rows={mergeCountries(list.map((s) => s.ins.countries))} />
      </Box>
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3.5">
      <p className="text-[12px] text-slate-500">{label}</p>
      <p className="text-[24px] font-black text-slate-900 tabular-nums leading-tight">{value}</p>
      {sub && <p className="text-[12px] text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

function Box({ title, sub, className = '', children }: { title: string; sub?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200 p-4 ${className}`}>
      <p className="text-[14px] font-bold text-slate-900">{title}</p>
      {sub && <p className="text-[12px] text-slate-500 mb-3">{sub}</p>}
      {children}
    </div>
  );
}
