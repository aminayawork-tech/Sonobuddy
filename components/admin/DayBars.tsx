'use client';

import { useState } from 'react';

export interface DayBar {
  /** ISO day, e.g. 2026-12-20. */
  day: string;
  /** The value the bar's height shows. */
  value: number;
  /** Extra lines in the tooltip, e.g. "412 page views". */
  extra?: string[];
}

const fmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/** Adds the days with nothing recorded as zeros, so quiet days show as gaps. */
function everyDay(data: DayBar[]): DayBar[] {
  if (data.length < 2) return data;
  const byDay = new Map(data.map((d) => [d.day, d]));
  const out: DayBar[] = [];
  const end = Date.parse(`${data[data.length - 1].day}T12:00:00Z`);
  for (let t = Date.parse(`${data[0].day}T12:00:00Z`); t <= end && out.length < 400; t += 864e5) {
    const day = new Date(t).toISOString().slice(0, 10);
    out.push(byDay.get(day) ?? { day, value: 0 });
  }
  return out.length ? out : data;
}

/**
 * Bar chart by day. Hover (or tap, on a phone) a day to see its total; the
 * header shows the total for the whole range when nothing is selected.
 */
export default function DayBars({ data: given, unit, barClass = 'bg-sky-500/80', height = 'h-28' }: {
  data: DayBar[];
  /** Plural label for the value, e.g. "sessions". */
  unit: string;
  barClass?: string;
  height?: string;
}) {
  const [i, setI] = useState<number | null>(null);
  const data = everyDay(given);
  if (!data.length) return null;
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  const sel = i === null ? null : data[i];
  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const k = Math.floor(((e.clientX - r.left) / r.width) * data.length);
    setI(Math.max(0, Math.min(data.length - 1, k)));
  };
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 mb-1.5 min-h-[34px]">
        {sel ? (
          <div>
            <p className="text-[18px] font-bold text-slate-900 tabular-nums leading-tight">{sel.value.toLocaleString()} <span className="text-[12px] font-semibold text-slate-500">{unit}</span></p>
            <p className="text-[12px] text-slate-500">{fmt(sel.day)}{sel.extra?.length ? ` · ${sel.extra.join(' · ')}` : ''}</p>
          </div>
        ) : (
          <div>
            <p className="text-[18px] font-bold text-slate-900 tabular-nums leading-tight">{total.toLocaleString()} <span className="text-[12px] font-semibold text-slate-500">{unit} total</span></p>
            <p className="text-[12px] text-slate-400">Hover or tap a day for its total</p>
          </div>
        )}
      </div>
      <div
        className={`relative flex items-end gap-[3px] ${height} cursor-crosshair touch-pan-y select-none`}
        role="img"
        aria-label={`${unit} per day, ${total} total`}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') setI(null); }}
      >
        {data.map((d, k) => (
          <div key={d.day} className="flex-1 flex flex-col justify-end h-full">
            <div className={`${d.value ? barClass : 'bg-slate-200'} rounded-t-[3px] min-h-[2px] transition-opacity ${i !== null && i !== k ? 'opacity-40' : ''}`} style={{ height: `${(d.value / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-slate-400 mt-1 tabular-nums"><span>{fmt(data[0].day)}</span><span>{fmt(data[data.length - 1].day)}</span></div>
    </div>
  );
}
