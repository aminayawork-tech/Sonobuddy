'use client';

import { Gift } from 'lucide-react';
import { FULL_PRICE, REGULAR_SALE_PRICE } from '@/lib/sale';
import { usePurchasing } from '@/hooks/usePremium';

/**
 * Shown when someone leaves a pricing screen without buying: full access for
 * $6.99 instead of $9.99. It buys the discounted store product
 * (app.sonobuddy.unlock.share), which must be priced at $6.99 in App Store
 * Connect and Play Console.
 */
export default function ExitOffer({ onBuy, onDecline, purchaseError }: {
  onBuy: () => void;
  onDecline: () => void;
  purchaseError?: string | null;
}) {
  const purchasing = usePurchasing();
  const storeName = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent) ? 'Google Play' : 'App Store';
  const off = Math.round((1 - REGULAR_SALE_PRICE / FULL_PRICE) * 100);
  return (
    <div className="relative flex-1 flex flex-col px-6 pt-20 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 flex items-center justify-center mb-5">
          <Gift className="w-8 h-8 text-amber-600" />
        </div>
        <span className="inline-flex items-center gap-1.5 bg-slate-950 text-white ring-1 ring-amber-300/40 text-[11px] font-bold uppercase tracking-wide px-3 py-1.5 rounded-full mb-4">
          Before you go <span className="text-amber-300">· {off}% off</span>
        </span>
        <h2 className="text-[28px] font-black tracking-tight leading-tight text-slate-900 mb-2">
          Get everything for ${REGULAR_SALE_PRICE.toFixed(2)}
        </h2>
        <p className="text-slate-500 text-sm leading-relaxed max-w-xs">
          Every measurement, protocol, calculator and pathology, plus the Knobology Trainer, for{' '}
          <span className="line-through">${FULL_PRICE.toFixed(2)}</span>{' '}
          <span className="font-semibold text-slate-700">${REGULAR_SALE_PRICE.toFixed(2)}</span>. Pay once, keep it forever.
        </p>
      </div>
      <div>
        {purchaseError && <p className="text-center text-red-500 text-xs mb-3">{purchaseError}</p>}
        <button
          onClick={onBuy}
          disabled={!!purchasing}
          className="w-full bg-gradient-to-b from-sky-400 to-sono-blue shadow-[0_12px_26px_-10px_rgba(14,165,233,0.75),inset_0_1px_0_rgba(255,255,255,0.3)] active:scale-[0.98] disabled:opacity-80 text-white font-bold py-4 rounded-2xl text-base transition-transform inline-flex items-center justify-center gap-2"
        >
          {purchasing ? <><span aria-hidden className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> Opening {storeName}…</> : <>Unlock for ${REGULAR_SALE_PRICE.toFixed(2)}</>}
        </button>
        <p className="text-center text-slate-400 text-[11px] mt-2 mb-1">One-time purchase · No subscription</p>
        <button onClick={onDecline} className="w-full text-slate-400 text-xs py-3 hover:text-slate-700 transition-colors">
          No thanks
        </button>
      </div>
    </div>
  );
}
