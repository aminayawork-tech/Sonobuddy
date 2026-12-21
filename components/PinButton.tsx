'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import clsx from 'clsx';
import { Star } from 'lucide-react';
import { getQuick, itemFor, togglePin, type ItemType } from '@/lib/workspace';
import { recordEvent } from '@/lib/tap-tracking';

const noop = () => () => {};

/** Star that pins an item to Quick Access on the home screen (or unpins it). */
export default function PinButton({ type, id, className, label }: { type: ItemType; id: string; className?: string; /** Show as a labelled pill. */ label?: boolean }) {
  const item = itemFor(type, id);
  const [, force] = useState(0);
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const pinned = mounted && !!item && (getQuick() ?? []).some((i) => i.id === item.id);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 2200); return () => clearTimeout(t); }, [msg]);
  if (!item) return null;

  function onClick(e: React.MouseEvent) {
    e.stopPropagation();
    const r = togglePin(item!, []);
    recordEvent(`pin:${r}:${type}`);
    setMsg(r === 'pinned' ? 'Pinned to Quick Access' : r === 'unpinned' ? 'Removed from Quick Access' : 'Quick Access is full (8). Remove one on the home screen.');
    force((n) => n + 1);
  }

  return (
    <span className={clsx('relative inline-flex', className)}>
      {label ? (
        <button type="button" onClick={onClick} aria-pressed={pinned}
          className={clsx('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold active:scale-95 transition-transform',
            pinned ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-slate-200 bg-white text-slate-600')}>
          <Star size={14} className={pinned ? 'text-amber-500 fill-amber-400' : 'text-slate-400'} strokeWidth={2} />
          {pinned ? 'Pinned to Quick Access' : 'Pin to Quick Access'}
        </button>
      ) : (
        <button type="button" onClick={onClick} aria-pressed={pinned} aria-label={pinned ? 'Remove from Quick Access' : 'Pin to Quick Access'}
          className="w-9 h-9 rounded-full flex items-center justify-center active:scale-90 transition-transform hover:bg-slate-100">
          <Star size={19} className={pinned ? 'text-amber-500 fill-amber-400' : 'text-slate-400'} strokeWidth={2} />
        </button>
      )}
      {msg && (
        <span role="status" className={clsx('absolute top-full z-30', label ? 'left-0' : 'right-0')}><span className="block mt-1 z-30 whitespace-nowrap rounded-full bg-slate-900 text-white text-[12px] font-semibold px-3 py-1.5 shadow-lg">
          {msg}
        </span></span>
      )}
    </span>
  );
}
