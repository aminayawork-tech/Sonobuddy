import clsx from 'clsx';
import { type NormalRange } from '@/data/measurements';

type Props = {
  ranges: NormalRange[];
};

const RANGE_COLORS = [
  'bg-green-50 border-green-200 text-green-700',
  'bg-amber-50 border-amber-200 text-amber-700',
  'bg-red-50 border-red-200 text-red-700',
  'bg-blue-50 border-blue-200 text-blue-700',
];
// Solid band colors for the spectrum strip, same order as RANGE_COLORS.
const BAND_COLORS = ['bg-green-400', 'bg-amber-400', 'bg-red-400', 'bg-blue-400'];

function rangeText(range: NormalRange): string {
  if (range.min !== undefined && range.max !== undefined) return `${range.min}–${range.max} ${range.unit}`;
  if (range.min !== undefined) return `≥ ${range.min} ${range.unit}`;
  if (range.max !== undefined) return `≤ ${range.max} ${range.unit}`;
  return range.unit;
}

/**
 * Normal → abnormal ranges. A color spectrum strip sweeps in left to right
 * (green → amber → red), then the range rows rise in after it, so the order
 * of severity reads at a glance. Animations are CSS only and switch off with
 * the system's Reduce Motion setting (see globals.css).
 */
export default function RangeBar({ ranges }: Props) {
  const n = ranges.length;
  return (
    <div className="space-y-2">
      {n > 1 && (
        <div className="flex gap-1 h-1.5 mb-3" aria-hidden>
          {ranges.map((_, i) => (
            <div key={i} className="flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className={clsx('rb-band h-full w-full rounded-full', BAND_COLORS[i] ?? BAND_COLORS[0])}
                style={{ animationDelay: `${i * 110}ms` }}
              />
            </div>
          ))}
        </div>
      )}
      {ranges.map((range, i) => (
        <div
          key={i}
          className={clsx('rb-row rounded-lg border px-3 py-2', RANGE_COLORS[i] ?? RANGE_COLORS[0])}
          style={{ animationDelay: `${120 + i * 90}ms` }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold">{range.label}</span>
            <span className="text-xs font-mono opacity-80">{rangeText(range)}</span>
          </div>
          {range.notes && (
            <p className="text-[11px] opacity-70 mt-0.5">{range.notes}</p>
          )}
        </div>
      ))}
    </div>
  );
}
