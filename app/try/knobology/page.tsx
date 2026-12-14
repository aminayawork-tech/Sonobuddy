'use client';

import { useEffect, useState, type ComponentType } from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronLeft, ChevronRight, Lock, Ruler, ScanLine, SlidersHorizontal, Waves, type LucideIcon } from 'lucide-react';
import PaywallModal from '@/components/PaywallModal';
import { usePremium } from '@/hooks/usePremium';
import OptimizeLesson from '@/components/knobology/OptimizeLesson';
import MeasureLesson from '@/components/knobology/MeasureLesson';
import DopplerLesson from '@/components/knobology/DopplerLesson';
import PresetsLesson from '@/components/knobology/PresetsLesson';
import { getDone } from '@/components/knobology/LessonShell';

/**
 * Knobology Trainer: hands-on lessons on a simulated ultrasound machine.
 * The image is generated live on a canvas; controls are generic, with no
 * manufacturer layout or branding. Lessons are addressed by URL hash
 * (#optimize, #measure, …) so the back button returns to the list.
 * The first lesson is free; the rest need Pro.
 */

const FREE_LESSONS = new Set(['presets']);

const LESSONS: { id: string; title: string; blurb: string; mins: string; icon: LucideIcon; Comp: ComponentType<{ onBack: () => void }> }[] = [
  { id: 'presets', title: 'Pick the probe and preset', blurb: 'Six exams: choose the right transducer and preset for each.', mins: '2 min', icon: ScanLine, Comp: PresetsLesson },
  { id: 'optimize', title: 'Optimize a gallbladder image', blurb: 'Depth, gain, TGC, focus and freeze on a live image.', mins: '2 min', icon: SlidersHorizontal, Comp: OptimizeLesson },
  { id: 'measure', title: 'Measure the bile duct', blurb: 'Find the CBD, zoom, freeze and place calipers correctly.', mins: '3 min', icon: Ruler, Comp: MeasureLesson },
  { id: 'doppler', title: 'Color Doppler: portal vein', blurb: 'Color box, scale, aliasing, color gain and flow direction.', mins: '3 min', icon: Waves, Comp: DopplerLesson },
];

export default function KnobologyTrainer() {
  const [lesson, setLesson] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const {
    isPremium, paywallOpen, openPaywall, closePaywall, requestPurchase, requestRestore,
    shareUnlocked, requestShare, requestDiscountPurchase, purchaseError, clearPurchaseError,
  } = usePremium();
  const locked = (id: string) => !isPremium && !FREE_LESSONS.has(id);

  useEffect(() => {
    const sync = () => {
      const id = window.location.hash.slice(1);
      setLesson(LESSONS.some((l) => l.id === id) ? id : null);
      setDone(getDone());
      window.scrollTo(0, 0);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const open = (id: string) => {
    if (locked(id)) { openPaywall('knobology'); return; }
    window.location.hash = id;
  };
  const back = () => {
    if (window.history.length > 1 && lesson) window.history.back();
    else { window.location.hash = ''; }
  };

  // A locked lesson opened by link (#optimize…) shows the list instead.
  const active = LESSONS.find((l) => l.id === lesson && !locked(l.id));

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {paywallOpen && <PaywallModal
        onClose={closePaywall}
        onPurchase={requestPurchase}
        onRestore={requestRestore}
        shareUnlocked={shareUnlocked}
        onShare={requestShare}
        onDiscountPurchase={requestDiscountPurchase}
        purchaseError={purchaseError}
        onClearError={clearPurchaseError}
      />}
      {/* Solid strip behind the iPhone status bar so pinned content never scrolls under it */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-20 h-[env(safe-area-inset-top)] bg-slate-950" />
      {active ? (
        <active.Comp key={active.id} onBack={back} />
      ) : (
        <div className="max-w-md mx-auto px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-12">
          <Link href="/home" className="inline-flex items-center gap-1 text-[14px] text-sky-400 font-semibold mb-4"><ChevronLeft size={18} />Home</Link>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">Hands-on practice</p>
          <h1 className="text-[28px] font-black tracking-tight mt-1">Knobology Trainer</h1>
          <p className="text-white/60 text-[15px] mt-2 leading-relaxed">
            Practice the controls on a simulated machine. Each lesson takes a few minutes and works the same way on any brand.
          </p>
          <p className="text-[12px] text-white/40 mt-3 tabular-nums">{done.length} of {LESSONS.length} complete</p>

          <ul className="mt-4 space-y-3">
            {LESSONS.map((l) => {
              const isDone = done.includes(l.id);
              const isLocked = locked(l.id);
              const Icon = l.icon;
              return (
                <li key={l.id}>
                  <button onClick={() => open(l.id)} className="w-full text-left rounded-2xl bg-white/[0.06] border border-white/10 active:bg-white/10 p-4 flex items-center gap-3.5">
                    <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${isDone ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/15 text-sky-300'}`}>
                      {isDone ? <CheckCircle2 size={22} /> : <Icon size={22} />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-bold leading-tight">{l.title}</span>
                      <span className="block text-[13px] text-white/55 mt-0.5 leading-snug">{l.blurb}</span>
                      <span className="block text-[11px] text-white/35 mt-1">{l.mins}{isDone ? ' · Done' : ''}{!isLocked && !isPremium ? ' · Free' : ''}</span>
                    </span>
                    {isLocked ? (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-amber-400/15 text-amber-300 text-[11px] font-bold px-2 py-1"><Lock size={12} />PRO</span>
                    ) : (
                      <ChevronRight size={18} className="text-white/30 shrink-0" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="text-[11px] text-white/35 text-center mt-8 leading-relaxed">
            Simulated images for practice. Controls are generic; real machines label and place them differently.
          </p>
        </div>
      )}
    </div>
  );
}
