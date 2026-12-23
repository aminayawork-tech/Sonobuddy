'use client';

/**
 * Revenue month over month: one bar per month (what you keep after the
 * store's fee), with the change from the previous month. Hover or focus a
 * bar for its numbers; "Table" shows the same figures as rows.
 */

import { useMemo, useState } from 'react';
import { net, STORE_CUT } from '@/lib/storeCut';

export interface MonthPoint { month: string; gross: number; count: number }

const label = (m: string, opts: Intl.DateTimeFormatOptions) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });
const nextMonth = (m: string) => { const [y, mo] = m.split('-').map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`; };

/** Fill in empty months between the first sale and this month, so gaps show as zero instead of disappearing. */
function fill(points: MonthPoint[]): MonthPoint[] {
  if (!points.length) return [];
  const by = new Map(points.map((p) => [p.month, p]));
  const now = new Date().toISOString().slice(0, 7);
  const start = points.map((p) => p.month).sort()[0];
  const out: MonthPoint[] = [];
  for (let m = start; m <= now && out.length < 36; m = nextMonth(m)) out.push(by.get(m) ?? { month: m, gross: 0, count: 0 });
  return out.slice(-12);
}

export default function MonthlyRevenueChart({ points, color, currency = 'USD' }: { points: MonthPoint[]; color: string; currency?: string }) {
  const months = useMemo(() => fill(points), [points]);
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency, maximumFractionDigits: n >= 1000 ? 0 : 2 });
  const change = (i: number) => {
    if (i < 1) return null;
    const prev = net(months[i - 1].gross), cur = net(months[i].gross);
    return prev ? Math.round(((cur - prev) / prev) * 100) : null;
  };

  if (!months.length) return <p className="text-sm text-slate-500">No sales yet.</p>;

  const last = months.length - 1;
  const max = Math.max(...months.map((m) => net(m.gross)), 1);
  // Four recessive gridlines at round values (1, 2, 2.5 or 5 times a power of ten).
  const LINES = 4;
  const step = (() => {
    const raw = max / LINES; const p = 10 ** Math.floor(Math.log10(raw));
    return ([1, 2, 2.5, 5, 10].find((k) => k * p >= raw) ?? 10) * p;
  })();
  const top = step * LINES;
  const H = 180;
  const active = hover ?? last;
  const c = change(active);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <p className="text-[12px] text-slate-500">{label(months[active].month, { month: 'long', year: 'numeric' })}{active === last && hover === null ? ' (so far)' : ''}</p>
          <p className="text-[26px] font-black tracking-tight tabular-nums text-slate-900 leading-tight">{money(net(months[active].gross))}
            {c !== null && <span className={`ml-2 text-[13px] font-semibold ${c >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{c >= 0 ? '▲' : '▼'} {Math.abs(c)}% vs {label(months[active - 1].month, { month: 'short' })}</span>}
          </p>
          <p className="text-[12px] text-slate-500 tabular-nums">kept after the store’s {STORE_CUT * 100}% · {money(months[active].gross)} in sales · {months[active].count} purchase{months[active].count === 1 ? '' : 's'}</p>
        </div>
        <button onClick={() => setTable((t) => !t)} className="text-[12px] font-semibold text-slate-500 hover:text-slate-800 underline underline-offset-2">{table ? 'Chart' : 'Table'}</button>
      </div>

      {table ? (
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] tabular-nums">
            <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500">
              <th className="py-1.5 pr-3 font-semibold">Month</th><th className="py-1.5 px-3 font-semibold text-right">You keep</th><th className="py-1.5 px-3 font-semibold text-right">Sales</th><th className="py-1.5 px-3 font-semibold text-right">Purchases</th><th className="py-1.5 pl-3 font-semibold text-right">vs prev.</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {[...months].reverse().map((m) => { const i = months.indexOf(m); const ch = change(i); return (
                <tr key={m.month}>
                  <td className="py-1.5 pr-3 text-slate-700">{label(m.month, { month: 'short', year: 'numeric' })}</td>
                  <td className="py-1.5 px-3 text-right font-semibold text-slate-900">{money(net(m.gross))}</td>
                  <td className="py-1.5 px-3 text-right text-slate-600">{money(m.gross)}</td>
                  <td className="py-1.5 px-3 text-right text-slate-600">{m.count}</td>
                  <td className={`py-1.5 pl-3 text-right font-semibold ${ch === null ? 'text-slate-400' : ch >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{ch === null ? '–' : `${ch >= 0 ? '+' : ''}${ch}%`}</td>
                </tr>); })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative" onMouseLeave={() => setHover(null)}>
          {/* Gridlines with value labels */}
          <div className="absolute inset-x-0 top-0" style={{ height: H }} aria-hidden>
            {Array.from({ length: LINES + 1 }, (_, g) => (
              // Centered on its value: the row's middle (the line) sits exactly at that height.
              <div key={g} className="absolute inset-x-0 flex items-center gap-2 translate-y-1/2" style={{ bottom: (g / LINES) * H }}>
                <span className="w-12 shrink-0 text-right text-[11px] text-slate-400 tabular-nums">{money(step * g).replace(/\.00$/, '')}</span>
                <span className={`flex-1 h-px ${g === 0 ? 'bg-slate-300' : 'bg-slate-100'}`} />
              </div>
            ))}
          </div>
          <div className="relative ml-14 flex items-end gap-[2px]" style={{ height: H }}>
            {months.map((m, i) => {
              const v = net(m.gross);
              const h = v > 0 ? Math.max(4, (v / top) * H) : 0;
              const ch = change(i);
              return (
                <button
                  key={m.month}
                  type="button"
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  aria-label={`${label(m.month, { month: 'long', year: 'numeric' })}: ${money(v)} kept, ${money(m.gross)} in sales, ${m.count} purchases${ch === null ? '' : `, ${ch >= 0 ? 'up' : 'down'} ${Math.abs(ch)}% from the previous month`}`}
                  className="group relative flex-1 h-full flex items-end justify-center focus:outline-none"
                >
                  {/* Hit target is the whole column; the bar is the visible mark. */}
                  <span
                    className="block w-full max-w-[44px] rounded-t-[4px] transition-opacity group-focus-visible:ring-2 group-focus-visible:ring-slate-900 group-focus-visible:ring-offset-2"
                    style={{ height: h, background: color, opacity: hover === null || hover === i ? 1 : 0.45 }}
                  />
                  {i === last && v > 0 && hover === null && (
                    <span className="absolute text-[11px] font-semibold text-slate-700 tabular-nums whitespace-nowrap" style={{ bottom: h + 4 }}>{money(v)}</span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="ml-14 mt-1.5 flex gap-[2px]">
            {months.map((m, i) => (
              <span key={m.month} className={`flex-1 text-center text-[11px] tabular-nums ${i === active ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                {label(m.month, { month: 'short' })}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
