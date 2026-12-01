'use client';

import { useEffect, useState } from 'react';

/**
 * Celebration shown right after a successful Pro purchase (or a lighter
 * version after a restore). Triggered by the 'sb:unlocked' event that
 * usePremium dispatches when native confirms the purchase. Tap anywhere or
 * wait a few seconds to close. Motion switches off with Reduce Motion.
 */
const SPARKS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  const dist = 110 + (i % 3) * 26;
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist),
    color: ['#0EA5E9', '#38BDF8', '#F59E0B', '#10B981'][i % 4],
    delay: 120 + (i % 4) * 60,
    size: 6 + (i % 3) * 2,
  };
});

export default function UnlockCelebration() {
  const [mode, setMode] = useState<'purchase' | 'restore' | null>(null);

  useEffect(() => {
    const onUnlock = (e: Event) => {
      const action = (e as CustomEvent<{ action?: string }>).detail?.action;
      setMode(action === 'restore' ? 'restore' : 'purchase');
    };
    window.addEventListener('sb:unlocked', onUnlock);
    return () => window.removeEventListener('sb:unlocked', onUnlock);
  }, []);

  useEffect(() => {
    if (!mode) return;
    const t = setTimeout(() => setMode(null), mode === 'restore' ? 2600 : 4200);
    return () => clearTimeout(t);
  }, [mode]);

  if (!mode) return null;
  const purchase = mode === 'purchase';

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={purchase ? 'Welcome to SonoBuddy Pro' : 'Purchase restored'}
      onClick={() => setMode(null)}
      className="unlock-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/55 backdrop-blur-sm px-8"
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative w-28 h-28 mb-7">
          {[0, 1, 2].map((r) => (
            <span
              key={r}
              aria-hidden
              className="unlock-ripple absolute inset-0 rounded-[30%] border-2 border-sky-300"
              style={{ animationDelay: `${r * 450}ms` }}
            />
          ))}
          {purchase && SPARKS.map((s, i) => (
            <span
              key={i}
              aria-hidden
              className="unlock-spark absolute left-1/2 top-1/2 rounded-full"
              style={{
                width: s.size, height: s.size, marginLeft: -s.size / 2, marginTop: -s.size / 2,
                background: s.color, animationDelay: `${s.delay}ms`,
                ['--dx' as string]: `${s.dx}px`, ['--dy' as string]: `${s.dy}px`,
              }}
            />
          ))}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png"
            alt=""
            className="unlock-pop relative w-28 h-28 rounded-[28%] shadow-[0_20px_40px_-12px_rgba(14,165,233,0.7)]"
          />
        </div>

        <p className="unlock-rise text-[11px] font-bold uppercase tracking-[0.2em] text-sky-300 mb-2" style={{ animationDelay: '220ms' }}>
          {purchase ? 'Unlocked' : 'Restored'}
        </p>
        <h2 className="unlock-rise text-[30px] font-black tracking-tight text-white leading-tight mb-2" style={{ animationDelay: '300ms' }}>
          {purchase ? 'Welcome to Pro 🎉' : 'Pro is back'}
        </h2>
        <p className="unlock-rise text-[15px] text-slate-200 leading-relaxed max-w-xs mb-7" style={{ animationDelay: '380ms' }}>
          {purchase
            ? 'Every measurement, protocol, calculator and pathology is yours. Forever.'
            : 'Everything is unlocked again on this device.'}
        </p>
        <button
          type="button"
          className="unlock-rise bg-white text-slate-900 font-bold text-[15px] px-7 py-3.5 rounded-2xl shadow-lg active:scale-[0.97] transition-transform"
          style={{ animationDelay: '460ms' }}
        >
          Start exploring
        </button>
      </div>
    </div>
  );
}
