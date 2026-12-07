'use client';

import { useState } from 'react';

export interface TrafficRow {
  source: string; medium: string; campaign: string;
  visits: number; ios: number; android: number;
}
export interface TrafficWindow { rows: TrafficRow[]; landing: { source: string; page: string; count: number }[] }
export interface Traffic { last7: TrafficWindow; last30: TrafficWindow; all: TrafficWindow }

const WINDOWS = [
  { id: 'last7', label: '7 days' },
  { id: 'last30', label: '30 days' },
  { id: 'all', label: 'All time' },
] as const;

const MEDIUM_STYLE: Record<string, string> = {
  search: 'bg-sky-50 text-sky-700',
  social: 'bg-pink-50 text-pink-700',
  'social-app': 'bg-pink-50 text-pink-700',
  referral: 'bg-amber-50 text-amber-700',
};

function mediumLabel(m: string) {
  if (m === 'social-app') return 'social · in-app';
  return m || 'none';
}

/**
 * Where website visitors come from: utm-tagged links first, then referring
 * sites, then the in-app browser (TikTok/Instagram hide the referrer), then
 * direct. "Store taps" are App Store / Google Play button taps on the site
 * during those visits, so each channel's downloads intent is visible.
 */
export default function TrafficSources({ traffic }: { traffic: Traffic | null | undefined }) {
  const [win, setWin] = useState<(typeof WINDOWS)[number]['id']>('last30');
  if (!traffic) {
    return (
      <p className="text-slate-500 text-sm">Traffic sources are tracked for the website. Switch the surface to <b>Website</b> to see them.</p>
    );
  }
  const data = traffic[win];
  const totalVisits = data.rows.reduce((s, r) => s + r.visits, 0);
  const totalStore = data.rows.reduce((s, r) => s + r.ios + r.android, 0);

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
        <p className="text-slate-500 text-xs">
          <span className="text-slate-900 font-semibold tabular-nums">{totalVisits}</span> visits ·{' '}
          <span className="text-slate-900 font-semibold tabular-nums">{totalStore}</span> store taps
        </p>
        <div className="inline-flex rounded-full bg-slate-100 p-1">
          {WINDOWS.map((w) => (
            <button
              key={w.id}
              onClick={() => setWin(w.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold ${win === w.id ? 'bg-slate-900 text-white' : 'text-slate-500'}`}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {data.rows.length === 0 ? (
        <p className="text-slate-500 text-sm">No visits recorded in this period yet. Tracking started with this update.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-slate-500">
                <th className="text-left font-semibold pb-2">Source</th>
                <th className="text-left font-semibold pb-2">Type</th>
                <th className="text-left font-semibold pb-2">Campaign</th>
                <th className="text-right font-semibold pb-2">Visits</th>
                <th className="text-right font-semibold pb-2">Share</th>
                <th className="text-right font-semibold pb-2" title="App Store taps">iOS</th>
                <th className="text-right font-semibold pb-2" title="Google Play taps">Android</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => {
                const share = totalVisits ? Math.round((r.visits / totalVisits) * 100) : 0;
                return (
                  <tr key={`${r.source}|${r.medium}|${r.campaign}`} className="border-t border-slate-100">
                    <td className="py-2 pr-3 font-semibold text-slate-900">{r.source}</td>
                    <td className="py-2 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${MEDIUM_STYLE[r.medium] ?? 'bg-slate-100 text-slate-600'}`}>
                        {mediumLabel(r.medium)}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-slate-500 font-mono text-xs">{r.campaign || '—'}</td>
                    <td className="py-2 text-right tabular-nums text-slate-900 font-semibold">{r.visits}</td>
                    <td className="py-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-sky-500" style={{ width: `${share}%` }} />
                        </div>
                        <span className="tabular-nums text-slate-500 text-xs w-8 text-right">{share}%</span>
                      </div>
                    </td>
                    <td className="py-2 text-right tabular-nums text-slate-700">{r.ios || '—'}</td>
                    <td className="py-2 text-right tabular-nums text-slate-700">{r.android || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data.landing.length > 0 && (
        <details className="mt-4">
          <summary className="text-xs font-semibold text-slate-500 cursor-pointer">Landing pages by source</summary>
          <ul className="space-y-1 mt-2">
            {data.landing.map((l) => (
              <li key={`${l.source}>${l.page}`} className="flex items-center justify-between gap-3 bg-white border border-slate-200/80 px-3 py-2 rounded-xl text-sm">
                <span className="truncate"><span className="font-semibold text-slate-900">{l.source}</span> <span className="text-slate-400">→</span> <span className="font-mono text-xs">{l.page}</span></span>
                <span className="tabular-nums text-slate-900 font-semibold shrink-0">{l.count}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="text-slate-500 text-xs mt-3 leading-relaxed">
        Tag your links to see exact channels: <span className="font-mono text-slate-600">sonobuddy.com/?utm_source=tiktok&amp;utm_medium=bio</span>.
        Untagged visits fall back to the referring site or the app they were opened in.
      </p>
    </div>
  );
}
