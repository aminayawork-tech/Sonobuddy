'use client';

/**
 * Where users are, for country pricing: unique sessions, paywall views and
 * purchases per country. Only the country is recorded (from Vercel's edge),
 * never an IP or city.
 */

export interface CountryRow { country: string; sessions: number; paywall: number; purchases: number }

const names = typeof Intl !== 'undefined' && 'DisplayNames' in Intl
  ? new Intl.DisplayNames(['en'], { type: 'region' })
  : null;
export const nameOf = (cc: string) => { try { return names?.of(cc) ?? cc; } catch { return cc; } };
const flagOf = (cc: string) => String.fromCodePoint(...cc.split('').map((c) => 0x1f1a5 + c.charCodeAt(0)));

/** Adds up several platforms' rows by country. */
export function mergeCountries(lists: (CountryRow[] | undefined)[]): CountryRow[] {
  const m = new Map<string, CountryRow>();
  for (const l of lists) for (const r of l ?? []) {
    const t = m.get(r.country) ?? { country: r.country, sessions: 0, paywall: 0, purchases: 0 };
    t.sessions += r.sessions; t.paywall += r.paywall; t.purchases += r.purchases;
    m.set(r.country, t);
  }
  return Array.from(m.values()).sort((a, b) => b.sessions - a.sessions || b.paywall - a.paywall);
}

export default function TopCountries({ rows, limit = 15 }: { rows: CountryRow[]; limit?: number }) {
  if (rows.length === 0) {
    return <p className="text-sm text-slate-500">Counting starts with today&apos;s visits. Check back in a few days.</p>;
  }
  const total = rows.reduce((a, r) => a + r.sessions, 0);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-slate-400 text-left">
            <th className="font-semibold pb-2">Country</th>
            <th className="font-semibold pb-2 text-right">Sessions</th>
            <th className="font-semibold pb-2 text-right">Saw paywall</th>
            <th className="font-semibold pb-2 text-right">Bought</th>
            <th className="font-semibold pb-2 text-right">Buy rate</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.slice(0, limit).map((r) => (
            <tr key={r.country} className="border-t border-slate-100">
              <td className="py-1.5 pr-3 text-slate-700 whitespace-nowrap">
                <span className="mr-1.5" aria-hidden>{flagOf(r.country)}</span>{nameOf(r.country)}
              </td>
              <td className="py-1.5 text-right font-semibold text-slate-900">
                {r.sessions.toLocaleString()}
                <span className="text-slate-400 font-normal text-[11px] ml-1">{total ? Math.round((r.sessions / total) * 100) : 0}%</span>
              </td>
              <td className="py-1.5 text-right text-slate-700">{r.paywall.toLocaleString()}</td>
              <td className="py-1.5 text-right text-slate-700">{r.purchases.toLocaleString()}</td>
              <td className="py-1.5 text-right text-slate-700">{r.paywall ? `${Math.round((r.purchases / r.paywall) * 1000) / 10}%` : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[11px] text-slate-400 mt-2">Counted since Dec 25, 2026. Sessions are summed daily uniques. A country with many paywall views and few purchases is a candidate for a lower price.</p>
    </div>
  );
}
