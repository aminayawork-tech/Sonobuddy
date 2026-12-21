'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Ruler, ClipboardList, Calculator, Microscope, Briefcase, Newspaper,
  ChevronRight, WifiOff, SlidersHorizontal, Crosshair, ScanSearch,
} from 'lucide-react';
import { GuideCanvas } from '@/components/imageGuide/ImageGuideSheet';
import type { ImageGuide } from '@/data/imageGuides';
import { recordEvent } from '@/lib/tap-tracking';
import { useSale } from '@/lib/sale';
import ProBadge from '@/components/ProBadge';
import { TILE, TILE_BASE } from '@/lib/tiles';
import localFont from 'next/font/local';
import { useGiftAvailable } from '@/lib/proGift';
import { FLASH_SALE_ACTIVE, getPurchasing, usePurchasing } from '@/hooks/usePremium';
import ExitOffer from '@/components/ExitOffer';
import { useWorksOffline } from '@/lib/offline';

// Bundled rather than loaded from Google Fonts so the founder note renders
// in handwriting offline and inside the iOS app's local web bundle.
const handwriting = localFont({
  src: '../app/fonts/kalam-latin-400.woff2',
  weight: '400',
  display: 'swap',
});


interface OnboardingProps {
  onComplete: () => void;
  isPremium: boolean;
  requestPurchase: () => void;
  requestDiscountPurchase: () => void;
  purchaseError: string | null;
  clearPurchaseError: () => void;
}

const TOTAL = 6;

export default function Onboarding({
  onComplete, isPremium, requestPurchase, requestDiscountPurchase,
  purchaseError, clearPurchaseError,
}: OnboardingProps) {
  const [screen, setScreen] = useState(0);
  const [exiting, setExiting] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  // The route never changes during onboarding — it's an overlay on /home —
  // so without this every screen and every skip/complete looked identical to
  // an ordinary /home tap. Named events give each step a distinct row.
  useEffect(() => { recordEvent(`onboarding:screen-${screen + 1}`); }, [screen]);

  // The offer screen's purchase buttons go through the same native bridge as
  // the main paywall — isPremium flips true asynchronously once native
  // confirms the purchase, so this is what actually advances onboarding
  // rather than any local click handler guessing at success.
  useEffect(() => {
    if (isPremium && screen === TOTAL - 1) finish('completed');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPremium]);

  function finish(reason: 'completed' | 'skipped') {
    recordEvent(`onboarding:${reason}`);
    setExiting(true);
    setTimeout(onComplete, 350);
  }

  function next() {
    if (screen < TOTAL - 1) setScreen(screen + 1);
    else finish('completed');
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }

  // Only a deliberate sideways swipe changes screens. Vertical swipes
  // (scrolling, or a thumb pulling down) used to drift 40px sideways and
  // skip a page, so require a longer swipe that is clearly more horizontal
  // than vertical.
  function handleTouchEnd(e: React.TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return;
    if (dx < 0 && screen < TOTAL - 1) setScreen(s => s + 1);
    if (dx > 0 && screen > 0) setScreen(s => s - 1);
  }

  return (
    <div
      className={`fixed inset-0 z-50 bg-sono-dark flex flex-col overflow-hidden transition-opacity duration-350 ${exiting ? 'opacity-0' : 'opacity-100'}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => { touchStart.current = null; }}
    >
      {/* Soft brand glow behind the content */}
      <div aria-hidden className="pointer-events-none absolute -top-48 left-1/2 -translate-x-1/2 w-[620px] h-[620px] rounded-full bg-sky-400/20 blur-3xl" />

      {/* Shared header */}
      <div className="relative shrink-0 px-6 pt-[calc(env(safe-area-inset-top)+18px)] pb-4">
        <div className="flex items-center gap-4">
          <p className="text-[20px] font-black tracking-tight shrink-0">
            <span className="text-slate-900">Sono</span><span className="text-sky-500">Buddy</span>
          </p>
          <div className="flex-1 flex gap-1" aria-hidden>
            {Array.from({ length: TOTAL }, (_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= screen ? 'bg-sono-blue' : 'bg-slate-900/[0.08]'}`}
              />
            ))}
          </div>
          <p className="text-[12px] font-semibold text-slate-400 tabular-nums shrink-0">
            {String(screen + 1).padStart(2, '0')} / {String(TOTAL).padStart(2, '0')}
          </p>
        </div>
      </div>

      {/* Screen content — keyed so each step eases in */}
      <div key={screen} className="onb-enter relative flex-1 flex flex-col overflow-hidden">
        {screen === 0 && <Screen1 onNext={next} onSkip={() => finish('skipped')} />}
        {screen === 1 && <Screen2 onNext={next} onSkip={() => finish('skipped')} />}
        {screen === 2 && <Screen3 onNext={next} />}
        {screen === 3 && <ScreenKnobology onNext={next} />}
        {screen === 4 && <Screen4 onNext={next} />}
        {screen === 5 && (
          <Screen5
            onPurchase={requestPurchase}
            onDiscountPurchase={requestDiscountPurchase}
            purchaseError={purchaseError}
            onClearError={clearPurchaseError}
            onSkip={() => finish('completed')}
          />
        )}
      </div>
    </div>
  );
}

/* ── Shared dark pill CTA ──────────────────────────────────────────────────── */
export function CtaButton({
  label,
  stepLabel,
  onClick,
}: {
  label: string;
  stepLabel?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full bg-gradient-to-b from-slate-800 to-slate-950 ring-1 ring-white/5 shadow-[0_14px_30px_-12px_rgba(2,6,23,0.6),inset_0_1px_0_rgba(255,255,255,0.12)] rounded-full py-[15px] flex items-center justify-between px-6 transition-transform active:scale-[0.98]"
    >
      <span className="text-white font-bold text-[16px]">{label}</span>
      <div className="flex items-center gap-2">
        {stepLabel && (
          <span className="text-slate-500 text-[13px] font-medium">{stepLabel}</span>
        )}
        <ChevronRight size={16} className="text-white" strokeWidth={2.5} />
      </div>
    </button>
  );
}

/* ── Screen 1 — Why SonoBuddy ──────────────────────────────────────────────── */
function Screen1({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const stats = [
    { value: '800M+', label: 'ultrasound exams performed worldwide every year' },
    { value: '200+', label: 'measurement values a sonographer must recall from memory' },
    { value: '100+', label: 'real sonography images to recognize pathology at a glance' },
  ];

  return (
    <div className="flex-1 flex flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+28px)] overflow-auto">
      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.14em] mb-5">
        Why SonoBuddy
      </p>

      <h1 className="text-[40px] font-black leading-[1.02] tracking-tight text-slate-900 mb-8">
        The scan room<br /><span className="text-sky-500">doesn&apos;t wait.</span>
      </h1>

      <div className="card px-5 py-5 self-start w-full">
        {stats.map(({ value, label }, i) => (
          <div key={value}>
            {i > 0 && <div className="h-px bg-slate-100 my-5" />}
            <div>
              <p className="text-[52px] font-black leading-none text-slate-900 tracking-tight mb-1.5">
                {value.replace('+', '')}<span className="text-sky-500">+</span>
              </p>
              <p className="text-[14px] text-slate-500 leading-snug">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex-1" />

      <div className="mt-8 space-y-2">
        <CtaButton label="See how we help" stepLabel="01 →" onClick={onNext} />
        <button
          onClick={onSkip}
          className="w-full py-2.5 text-[13px] font-medium text-slate-400 text-center"
        >
          Skip intro
        </button>
      </div>
    </div>
  );
}

/* ── Screen 2 — Field-Ready / Offline ─────────────────────────────────────── */
function Screen2({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const checks = [
    'All measurements & normal value tables',
    'Full exam protocols with key images',
    'Calculators that need zero connectivity',
    'No login required, just open and go',
  ];

  return (
    <div className="flex-1 flex flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+28px)] overflow-auto">
      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.14em] mb-5">
        Field-ready
      </p>

      <h1 className="text-[40px] font-black leading-[1.02] tracking-tight text-slate-900 mb-6">
        Works <span className="text-sky-500">without</span><br />WiFi.
      </h1>

      {/* Signal widget card */}
      <div className="card p-4 mb-6 flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl ${TILE_BASE} ${TILE.measurements}`}>
          <WifiOff size={18} className="text-white" strokeWidth={2} />
        </div>
        <div className="flex-1">
          <p className="text-[13px] font-bold text-slate-800">No signal?</p>
          <p className="text-[12px] text-slate-400">SonoBuddy still works.</p>
        </div>
        <div className="flex items-end gap-[3px]">
          {[8, 12, 16, 20].map((h, i) => (
            <div
              key={i}
              style={{ height: h }}
              className={`w-[4px] rounded-sm ${i === 0 ? 'bg-slate-300' : 'bg-slate-200'}`}
            />
          ))}
        </div>
      </div>

      {/* Numbered checklist */}
      <div className="flex-1 space-y-4">
        {checks.map((text, i) => (
          <div key={text} className="flex items-start gap-3.5">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 shadow-[0_4px_10px_-3px_rgba(37,99,235,0.6)] flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-[11px] font-bold text-white">{i + 1}</span>
            </div>
            <span className="text-[15px] font-medium text-slate-700 leading-snug">{text}</span>
          </div>
        ))}
      </div>

      <div className="mt-8 space-y-2">
        <CtaButton label="Next" stepLabel="02 →" onClick={onNext} />
        <button
          onClick={onSkip}
          className="w-full py-2.5 text-[13px] font-medium text-slate-400 text-center"
        >
          Skip intro
        </button>
      </div>
    </div>
  );
}

/* ── Screen 3 — Everything in One Place ───────────────────────────────────── */
function Screen3({ onNext }: { onNext: () => void }) {
  const features = [
    { Icon: Ruler,         title: 'Measurements',  desc: '20+ normal value tables covering vascular, OB, thyroid, cardiac', tile: TILE.measurements },
    { Icon: ClipboardList, title: 'Protocols',     desc: 'Step-by-step exam guides with key images & checklists',          tile: TILE.protocols },
    { Icon: Calculator,    title: 'Calculators',   desc: 'ABI, RI, gestational age, EDD, thyroid volume & more',            tile: TILE.calculators },
    { Icon: Microscope,    title: 'Pathologies',   desc: '50+ conditions with red flags & reporting tips',                  tile: TILE.pathologies },
    { Icon: Newspaper,     title: 'Blog & Articles', desc: '170+ clinical guides and career articles',                      tile: TILE.articles },
    { Icon: Briefcase,     title: 'Jobs',          desc: 'Sonographer openings, updated regularly',                         tile: TILE.jobs },
  ];

  return (
    <div className="flex-1 flex flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+28px)] overflow-auto">
      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.14em] mb-5">
        Everything in one place
      </p>

      <h1 className="text-[40px] font-black leading-[1.02] tracking-tight text-slate-900 mb-7">
        Your pocket<br /><span className="text-sky-500">sonography</span><br />reference.
      </h1>

      {/* Feature rows */}
      <div className="flex-1 space-y-2.5">
        {features.map(({ Icon, title, desc, tile }) => (
          <div key={title} className="card flex items-center gap-4 px-4 py-3.5">
            <div className={`w-9 h-9 rounded-xl ${TILE_BASE} ${tile}`}>
              <Icon size={17} className="text-white" strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-bold text-slate-900">{title}</p>
              <p className="text-[11px] text-slate-400 leading-snug">{desc}</p>
            </div>
            <ChevronRight size={14} className="text-slate-300 shrink-0" />
          </div>
        ))}
      </div>

      <div className="mt-7">
        <CtaButton label="Next" stepLabel="03 →" onClick={onNext} />
      </div>
    </div>
  );
}

/* ── Screen 3b — Knobology Trainer ────────────────────────────────────────── */
// A live preview drawn by the same engine as the lessons: a carotid color
// Doppler image with its spectral trace, set up correctly.
const KNOB_PREVIEW: ImageGuide = {
  view: '', annotate: '', onScreen: [], settings: [], normal: [], mistakes: [],
  scene: {
    probe: 'linear', depth: 3, width: 4, annotation: 'RT CCA PROX',
    shapes: [
      { kind: 'layer', top: 0, bottom: 0.12, echo: 1.0 },
      { kind: 'layer', top: 0.12, bottom: 0.7, echo: 0.27, texture: 'coarse' },
      { kind: 'layer', top: 0.7, bottom: 1.05, echo: 0.34, texture: 'striated' },
      { kind: 'tube', pts: [[-2.9, 1.37], [2.9, 2.39]], radius: 0.33, echo: 0.02, wall: { echo: 1.0, width: 0.09 }, flow: { dir: 1 } },
    ],
    color: { box: [-1.1, 0.85, 1.0, 2.3], steer: 20 },
    gate: { at: [0, 1.88], vessel: 10, steer: 20, size: 0.15 },
    readouts: ['θ 60°', 'SV 1.5 mm', 'PSV 90', 'EDV 22'],
    spectral: { wave: 'cca', peak: 90, low: 22, scaleMax: 70, baseline: 0.2, beats: 3 },
  },
};

export function ScreenKnobology({ onNext, stepLabel = '04 →' }: { onNext: () => void; stepLabel?: string }) {
  const groups = [
    { Icon: SlidersHorizontal, title: 'Machine controls', desc: 'Depth, gain, TGC, focus, spectral & color Doppler', tile: TILE.protocols },
    { Icon: Crosshair,         title: 'Measuring',        desc: 'Calipers on the CBD, AAA, kidney, CRL & thyroid', tile: TILE.measurements },
    { Icon: ScanSearch,        title: 'Recognize it',     desc: 'Artifacts, waveforms, echo views & TI-RADS',      tile: TILE.pathologies },
  ];
  return (
    <div className="flex-1 flex flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+28px)] overflow-auto">
      <p className="text-[11px] font-bold text-sky-500 uppercase tracking-[0.14em] mb-5">
        New · Knobology Trainer
      </p>

      <h1 className="text-[36px] font-black leading-[1.02] tracking-tight text-slate-900 mb-5">
        Practice the knobs<br /><span className="text-sky-500">before</span> the patient.
      </h1>

      <div className="shrink-0 rounded-2xl overflow-hidden bg-black shadow-[0_14px_30px_-12px_rgba(2,6,23,0.45)] mb-4">
        <GuideCanvas guide={KNOB_PREVIEW} labels={false} className="w-full h-auto" />
      </div>

      <div className="space-y-2">
        {groups.map(({ Icon, title, desc, tile }) => (
          <div key={title} className="card flex items-center gap-3.5 px-4 py-3">
            <div className={`w-9 h-9 rounded-xl ${TILE_BASE} ${tile}`}>
              <Icon size={17} className="text-white" strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-bold text-slate-900">{title}</p>
              <p className="text-[11px] text-slate-400 leading-snug">{desc}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-slate-500 mt-3">14 hands-on lessons on a simulated machine. Two are free to try.</p>

      <div className="flex-1" />

      <div className="mt-6">
        <CtaButton label="One more thing" stepLabel={stepLabel} onClick={onNext} />
      </div>
    </div>
  );
}

/* ── Screen 4 — From the Founder ───────────────────────────────────────────── */
function Screen4({ onNext }: { onNext: () => void }) {
  return (
    <div className="flex-1 flex flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+28px)] overflow-auto">
      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.14em] mb-5">
        From the founder
      </p>

      <h1 className="text-[40px] font-black leading-[1.02] tracking-tight text-slate-900 mb-6">
        I wish I&apos;d had<br />this on <span className="text-sky-500">day one.</span>
      </h1>

      <div className={`card p-5 space-y-3 self-start ${handwriting.className}`}>
        <p className="text-[17px] leading-[1.6] text-slate-800">
          When I started scanning, nobody expected me to carry two hundred normal values and a dozen exam protocols in my head. I still needed them, though, usually mid-scan, with a patient on the table and no time to dig.
        </p>
        <p className="text-[17px] leading-[1.6] text-slate-800">
          The references that existed were scattered everywhere: a textbook here, a forum thread there, a PDF a classmate sent you two semesters ago. Each one was slightly different from the last, and none of it was built for the moment you actually needed it.
        </p>
        <p className="text-[17px] leading-[1.6] text-slate-800">
          So I built the tool I wished existed back then: the real numbers and the real steps, in your pocket, right when you need them.
        </p>
        <p className="text-[17px] leading-[1.6] text-slate-500 pt-1">
          — Sonographer &amp; founder of SonoBuddy
        </p>
      </div>

      <div className="flex-1 min-h-7" />

      <CtaButton label="One last thing" stepLabel="05 →" onClick={onNext} />
    </div>
  );
}

/* ── Screen 5 — The Offer ──────────────────────────────────────────────────── */
export function Screen5({
  onPurchase, onDiscountPurchase, purchaseError, onClearError, onSkip,
}: {
  onPurchase: () => void;
  onDiscountPurchase: () => void;
  purchaseError: string | null;
  onClearError: () => void;
  onSkip: () => void;
}) {
  const sale = useSale();
  const offline = useWorksOffline();
  const [exitOffer, setExitOffer] = useState(false);
  const stack = [
    { Icon: Ruler,         label: 'Full Measurement Library',      value: 49, tile: TILE.measurements },
    { Icon: ClipboardList, label: 'Every Exam Protocol',           value: 39, tile: TILE.protocols },
    { Icon: Calculator,    label: 'All Clinical Calculators',      value: 29, tile: TILE.calculators },
    { Icon: Microscope,    label: 'Complete Pathology Library',    value: 39, tile: TILE.pathologies },
    { Icon: Briefcase,     label: 'Full Sonography Job Board',     value: 19, tile: TILE.jobs },
    { Icon: SlidersHorizontal, label: 'Knobology Trainer: 14 lessons', value: 29, tile: TILE.protocols },
  ];
  // Pro perk: 1 month of SonoBuddy AI Pro, shown only in the apps while codes remain.
  const giftOffered = useGiftAvailable();
  const totalValue = stack.reduce((sum, item) => sum + item.value, 0) + (giftOffered ? 10 : 0);

  const purchasing = usePurchasing();
  const storeName = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent) ? 'Google Play' : 'App Store';
  function handlePurchase() {
    if (getPurchasing()) return; // already opening the store: ignore repeat taps
    onClearError();
    recordEvent('onboarding:offer-purchase');
    if (FLASH_SALE_ACTIVE) onDiscountPurchase(); else onPurchase();
  }

  if (exitOffer) {
    return (
      <ExitOffer
        purchaseError={purchaseError}
        onBuy={() => { if (getPurchasing()) return; onClearError(); recordEvent('onboarding:exit-offer-purchase'); onDiscountPurchase(); }}
        onDecline={() => { recordEvent('onboarding:exit-offer-declined'); onSkip(); }}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+28px)] overflow-auto">
      <div className="flex items-center gap-2.5 mb-5">
        <ProBadge />
        <p className="text-[11px] font-bold text-amber-600 uppercase tracking-[0.14em]">
          {FLASH_SALE_ACTIVE && sale.event
            ? `${sale.event.badge} · ${sale.event.percentOff}% off`
            : 'Before you go — launch pricing'}
        </p>
      </div>

      <h1 className="text-[34px] font-black leading-[1.05] tracking-tight text-slate-900 mb-2">
        Never blank<br />on a scan <span className="text-sky-500">again.</span>
      </h1>
      <p className="text-[14px] text-slate-500 leading-relaxed mb-6">
        Unlock everything right now — no subscription, no login{offline ? ', works offline' : ''}, forever.
      </p>

      <div className="flex-1">
        {/* Value stack */}
        <div className="card divide-y divide-slate-100">
          {stack.map(({ Icon, label, value, tile }) => (
            <div key={label} className="flex items-center gap-3 px-4 py-3">
              <div className={`w-8 h-8 rounded-lg ${TILE_BASE} ${tile}`}>
                <Icon size={15} className="text-white" strokeWidth={2} />
              </div>
              <span className="flex-1 text-[13px] font-semibold text-slate-800">{label}</span>
              <span className="text-[12px] text-slate-400 line-through">${value}</span>
            </div>
          ))}
          {giftOffered && (
            <div className="flex items-center gap-3 px-4 py-3 bg-violet-50/60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/sonobuddy-ai-icon.png" alt="" className="w-8 h-8 rounded-lg" />
              <span className="flex-1 text-[13px] font-semibold text-slate-800">
                <span className="text-violet-700">Bonus:</span> 1 month of SonoBuddy AI Pro
              </span>
              <span className="text-[12px] text-slate-400 line-through">$9.99</span>
            </div>
          )}
        </div>
      </div>

      {purchaseError && (
        <p className="text-center text-red-500 text-xs mt-4">{purchaseError}</p>
      )}

      {/* Same value-stack anchor + button pattern as the main paywall:
          total feature value crossed out justifies today's price, and the
          button doesn't repeat the price since it's already shown above.
          Both elements trigger the same purchase action. */}
      <div className="mt-6 space-y-2">
        {FLASH_SALE_ACTIVE && sale.event && (
          <p className="text-center text-[12px] font-semibold text-slate-500">{sale.event.endsLabel}</p>
        )}
        <button
          onClick={handlePurchase}
          className="w-full bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 ring-1 ring-amber-300/30 shadow-[0_18px_36px_-18px_rgba(245,158,11,0.5),inset_0_1px_0_rgba(255,255,255,0.1)] active:scale-[0.98] rounded-2xl px-5 py-4 transition-transform text-left"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[12px] text-slate-400 mb-0.5">
                Total value <span className="line-through">${totalValue}</span>
              </p>
              <p className="text-[22px] font-black text-white">
                {FLASH_SALE_ACTIVE ? (
                  sale.event ? (
                  <>Today: <span className="line-through text-slate-500 font-normal text-[16px]">$9.99</span> {sale.price}</>
                ) : (
                  <>Just {sale.price}</>
                )
                ) : (
                  'Today: $9.99'
                )}
              </p>
            </div>
            <span className="rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-500 text-amber-950 shadow-[0_2px_8px_-2px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.6)] text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 shrink-0">
              One-time
            </span>
          </div>
        </button>
        <button
          onClick={handlePurchase}
          disabled={!!purchasing}
          className="w-full bg-gradient-to-b from-sky-400 to-sono-blue shadow-[0_12px_26px_-10px_rgba(14,165,233,0.75),inset_0_1px_0_rgba(255,255,255,0.3)] active:scale-[0.98] disabled:opacity-80 text-white font-bold py-4 rounded-2xl text-base transition-transform inline-flex items-center justify-center gap-2"
        >
          {purchasing ? <><span aria-hidden className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> Opening {storeName}…</> : 'Unlock Full Access'}
        </button>
        <button
          onClick={() => {
            if (FLASH_SALE_ACTIVE) { onSkip(); return; }
            recordEvent('onboarding:exit-offer-shown');
            setExitOffer(true);
          }}
          className="w-full py-2.5 text-[13px] font-medium text-slate-400 text-center"
        >
          Try limited features today
        </button>
        <p className="text-center text-slate-300 text-[11px] pt-1">
          One-time purchase · No subscription{offline ? ' · Offline access' : ''}
        </p>
      </div>
    </div>
  );
}
