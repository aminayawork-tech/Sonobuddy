'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { openSonoPass } from '@/lib/sonopass';
import { recordEvent } from '@/lib/tap-tracking';

/**
 * SonoPass cross-promo card. 'home' can be dismissed (hidden for 60 days);
 * 'article' is a compact version shown at the end of registry/student
 * articles. Styled with SonoPass's own green so it reads as a sister app,
 * not an ad.
 */
const DISMISS_KEY = 'sb_sonopass_hidden_until';
const HIDE_DAYS = 60;

export default function SonoPassCard({ placement }: { placement: 'home' | 'article' }) {
  const [visible, setVisible] = useState(placement === 'article');

  useEffect(() => {
    if (placement !== 'home') return;
    try {
      const until = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
      setVisible(Date.now() > until);
    } catch {
      setVisible(true);
    }
  }, [placement]);

  useEffect(() => {
    if (visible) recordEvent(`sonopass:shown:${placement}`);
  }, [visible, placement]);

  if (!visible) return null;

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now() + HIDE_DAYS * 86_400_000)); } catch { /* storage blocked */ }
    recordEvent('sonopass:dismiss:home');
    setVisible(false);
  };

  return (
    <div className="relative card p-4 flex items-center gap-3.5 border border-emerald-100 bg-gradient-to-br from-white to-emerald-50/60">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/sonopass-icon.png" alt="" className="w-12 h-12 rounded-2xl ring-1 ring-slate-900/[0.06] bg-white shrink-0" />
      <div className="flex-1 min-w-0 pr-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-600 mb-0.5">
          {placement === 'home' ? 'From the makers of SonoBuddy' : 'Studying for your registry?'}
        </p>
        <p className="text-[15px] font-black tracking-tight leading-snug">
          <span className="text-slate-900">Sono</span><span className="text-emerald-600">Pass</span>
          <span className="text-slate-900 font-bold"> · Registry exam prep</span>
        </p>
        <p className="text-[12px] text-slate-500 leading-snug mt-0.5">
          Practice questions, timed mock exams &amp; flashcards for SPI, AB, OB/GYN, vascular and more.
        </p>
        <button
          type="button"
          onClick={() => openSonoPass(placement)}
          className="mt-2.5 inline-flex items-center gap-1 bg-emerald-600 active:bg-emerald-700 text-white text-[13px] font-bold px-3.5 py-1.5 rounded-full transition-colors"
        >
          Try SonoPass →
        </button>
      </div>
      {placement === 'home' && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Hide SonoPass"
          className="absolute top-2.5 right-2.5 p-1 text-slate-300 hover:text-slate-500"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
