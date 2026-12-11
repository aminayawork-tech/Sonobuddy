'use client';

import { Check, Copy, Gift, Sparkles } from 'lucide-react';

/**
 * "Pro perk" sheet: 1 month of SonoBuddy AI Pro free for SonoBuddy Pro
 * members. Shown after the purchase celebration ('welcome'), once to
 * existing Pro members ('gift'), and from the menu any time until redeemed.
 * Presentational only: the caller supplies the code and the handlers.
 */
export type GiftVariant = 'welcome' | 'gift';
export type GiftState = 'offer' | 'loading' | 'code' | 'offline';

interface Props {
  variant: GiftVariant;
  state: GiftState;
  code?: string;
  store: 'ios' | 'android';
  copied?: boolean;
  onRedeem: () => void;
  onLater: () => void;
  onCopy: () => void;
  onRetry?: () => void;
}

export default function ProGiftSheet({ variant, state, code, store, copied, onRedeem, onLater, onCopy, onRetry }: Props) {
  const storeName = store === 'ios' ? 'App Store' : 'Google Play';
  return (
    <div role="dialog" aria-label="Your Pro gift" className="unlock-backdrop fixed inset-0 z-[85] flex flex-col justify-end bg-slate-900/55 backdrop-blur-sm">
      <div className="flex-1" onClick={onLater} />
      <div className="unlock-rise bg-white rounded-t-[28px] px-6 pt-3 shadow-2xl" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}>
        <div className="flex justify-center mb-5"><div className="w-10 h-1 rounded-full bg-slate-200" /></div>

        {/* Two icons: SonoBuddy gives SonoBuddy AI */}
        <div className="flex items-center justify-center gap-3 mb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" className="w-14 h-14 rounded-[16px] shadow-md" />
          <span className="w-8 h-8 rounded-full bg-violet-50 text-violet-600 flex items-center justify-center"><Gift size={16} strokeWidth={2.25} /></span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/sonobuddy-ai-icon.png" alt="" className="w-14 h-14 rounded-[16px] shadow-md" />
        </div>

        <p className="text-center text-[11px] font-bold uppercase tracking-[0.16em] text-violet-600 mb-1.5">
          Pro perk · $9.99 value
        </p>
        <h2 className="text-center text-[24px] font-black tracking-tight text-slate-900 leading-tight mb-2 text-balance">
          {variant === 'welcome' ? 'Welcome to Pro! Here’s a gift' : 'A gift for Pro members'}
        </h2>
        <p className="text-center text-[15px] text-slate-600 leading-relaxed mb-5 max-w-sm mx-auto">
          {variant === 'welcome' ? 'Thanks for going Pro. Enjoy ' : 'Thanks for being Pro. Enjoy '}
          <span className="font-semibold text-slate-900">1 month of SonoBuddy AI Pro, free</span>: learn to read ultrasound images with your own AI study buddy.
        </p>

        {state === 'code' && code ? (
          <>
            <div className="rounded-2xl border border-violet-100 bg-violet-50/70 px-4 py-3 mb-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-500">Your code</p>
                {/* Google Play codes run 23 characters, so long codes get smaller type and may wrap */}
                <p className={`font-mono font-bold text-slate-900 break-all ${code.length > 18 ? 'text-[15px] tracking-[0.02em]' : 'text-[20px] tracking-[0.08em]'}`}>{code}</p>
              </div>
              <button type="button" onClick={onCopy} className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white border border-violet-200 px-3 py-1.5 text-[13px] font-semibold text-violet-700 active:bg-violet-100">
                {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
              </button>
            </div>
            <button type="button" onClick={onRedeem} className="w-full bg-violet-600 active:bg-violet-700 text-white font-bold text-[16px] py-4 rounded-2xl shadow-[0_12px_26px_-10px_rgba(124,58,237,0.7)]">
              {store === 'ios' ? `Redeem in ${storeName}` : 'Open SonoBuddy AI'}
            </button>
            {store === 'ios' ? (
              <ol className="text-[12px] text-slate-500 leading-relaxed mt-3 mb-1 space-y-0.5 list-decimal list-inside">
                <li>Tap Redeem. Your code is filled in.</li>
                <li>Confirm in the App Store, and install SonoBuddy AI if asked.</li>
                <li>Open SonoBuddy AI. Pro is on for a month.</li>
              </ol>
            ) : (
              <ol className="text-[12px] text-slate-500 leading-relaxed mt-3 mb-1 space-y-0.5 list-decimal list-inside">
                <li>Copy your code, then open or install SonoBuddy AI.</li>
                <li>Tap Go Pro and choose Pro Monthly.</li>
                <li>On Google Play&apos;s payment sheet, tap the payment method, then Redeem code, and paste it.</li>
                <li>Confirm the free month. Pro is on.</li>
              </ol>
            )}
            <button type="button" onClick={onLater} className="w-full text-slate-400 text-[14px] font-medium py-3">Done</button>
          </>
        ) : state === 'offline' ? (
          <>
            <p className="text-center text-[14px] text-slate-500 mb-4">Connect to the internet to get your code.</p>
            <button type="button" onClick={onRetry} className="w-full bg-violet-600 text-white font-bold text-[16px] py-4 rounded-2xl">Try again</button>
            <button type="button" onClick={onLater} className="w-full text-slate-400 text-[14px] font-medium py-3">Maybe later</button>
          </>
        ) : (
          <>
            <ul className="space-y-2 mb-5 max-w-sm mx-auto">
              {['Unlimited AI study sessions', 'Structures labeled on your own images', 'Ask follow-up questions in plain language'].map((t) => (
                <li key={t} className="flex items-center gap-2.5 text-[14px] text-slate-700">
                  <span className="w-5 h-5 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center shrink-0"><Sparkles size={11} strokeWidth={2.5} /></span>
                  {t}
                </li>
              ))}
            </ul>
            <button type="button" onClick={onRedeem} disabled={state === 'loading'} className="w-full bg-violet-600 active:bg-violet-700 disabled:opacity-60 text-white font-bold text-[16px] py-4 rounded-2xl shadow-[0_12px_26px_-10px_rgba(124,58,237,0.7)]">
              {state === 'loading' ? 'Getting your code…' : 'Redeem my free month'}
            </button>
            <button type="button" onClick={onLater} className="w-full text-slate-400 text-[14px] font-medium py-3">Maybe later</button>
          </>
        )}

        <p className="text-center text-[10.5px] text-slate-400 leading-snug pb-1">
          One code per device. For new SonoBuddy AI Pro subscribers. After the free month it renews at $9.99/month unless you cancel in your {store === 'ios' ? 'Apple ID' : 'Google Play'} settings.
        </p>
      </div>
    </div>
  );
}
