'use client';

import { Lightbulb } from 'lucide-react';
import type { DailyHook } from '@/lib/tips';

/**
 * Today's tip as a light card, shown under the jobs card for people who see
 * openings near them on Home (their dark card is taken by jobs). Same tip as
 * the daily notification; tapping opens its article.
 */
export default function DailyTipCard({ hook, onOpen }: { hook: DailyHook; onOpen: (slug: string) => void }) {
  return (
    <div className="card p-4 flex items-start gap-3.5 border border-sky-100 bg-gradient-to-br from-sky-50/70 to-white">
      <div className="w-12 h-12 rounded-2xl bg-white ring-1 ring-slate-900/[0.06] flex items-center justify-center shrink-0">
        <Lightbulb size={22} className="text-[#0EA5E9]" strokeWidth={2.2} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] mb-0.5 text-[#0EA5E9]">Today&apos;s tip</p>
        <p className="text-[15px] font-black tracking-tight leading-snug text-slate-900">{hook.title}</p>
        <p
          className="text-[12px] text-slate-500 leading-snug mt-0.5 [&_b]:text-slate-700 [&_strong]:text-slate-700"
          dangerouslySetInnerHTML={{ __html: hook.articleSlug ? hook.preview : hook.tip }}
        />
        {hook.articleSlug && (
          <button
            type="button"
            onClick={() => onOpen(hook.articleSlug!)}
            className="mt-2.5 inline-flex items-center gap-1 text-white text-[13px] font-bold px-3.5 py-1.5 rounded-full bg-[#0EA5E9] active:bg-sky-600 transition-colors"
          >
            Read the article →
          </button>
        )}
      </div>
    </div>
  );
}
