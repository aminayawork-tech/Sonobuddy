'use client';

import { useEffect, useState, type ComponentType } from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import PaywallModal from '@/components/PaywallModal';
import { usePremium } from '@/hooks/usePremium';
import { getDone } from '@/components/knobology/LessonShell';
import { noteMoment } from '@/lib/review';
import { recordEvent } from '@/lib/tap-tracking';
import { FREE_LESSONS, LESSONS as ALL_LESSONS, type LessonGroup } from '@/components/knobology/registry';

/**
 * Knobology Trainer: hands-on lessons on a simulated ultrasound machine.
 * The image is generated live on a canvas; controls are generic, with no
 * manufacturer layout or branding. Lessons are addressed by URL hash
 * (#optimize, #measure, …) so the back button returns to the list.
 * A few lessons are free (see FREE_LESSONS); the rest need Pro.
 */

const LESSONS = ALL_LESSONS.filter((l) => l.ready);
const GROUPS: LessonGroup[] = ['Machine controls', 'Measuring', 'Recognize it'];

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

  // Finishing lessons is a happy moment: every 3rd one may ask for a rating,
  // and finishing the whole course asks once (the stores decide whether the
  // sheet actually shows; lib/review.ts keeps it from nagging).
  useEffect(() => {
    const COURSE_KEY = 'knobology:course-done';
    const onDone = () => {
      const all = new Set(getDone());
      const complete = LESSONS.every((l) => all.has(l.id));
      let already = false;
      try { already = localStorage.getItem(COURSE_KEY) === '1'; } catch { /* storage blocked */ }
      if (complete && !already) {
        try { localStorage.setItem(COURSE_KEY, '1'); } catch { /* storage blocked */ }
        recordEvent('knob:course-complete');
        noteMoment('course');
      } else {
        noteMoment('lesson');
      }
    };
    window.addEventListener('sb:knob-lesson-done', onDone);
    return () => window.removeEventListener('sb:knob-lesson-done', onDone);
  }, []);

  // The trainer is dark, but the page behind it (iPhone app web view, Safari's
  // overscroll and toolbar area) is the app's light grey, which showed as a
  // pale band under the content. Match it while this screen is open.
  useEffect(() => {
    const DARK = '#020617';
    const html = document.documentElement, body = document.body;
    const prev = { html: html.style.backgroundColor, body: body.style.backgroundColor };
    html.style.backgroundColor = DARK; body.style.backgroundColor = DARK;
    const meta = document.querySelector('meta[name="theme-color"]');
    const prevTheme = meta?.getAttribute('content') ?? null;
    meta?.setAttribute('content', DARK);
    return () => {
      html.style.backgroundColor = prev.html; body.style.backgroundColor = prev.body;
      if (meta && prevTheme !== null) meta.setAttribute('content', prevTheme);
    };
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
    <div className="min-h-[100dvh] bg-slate-950 text-white">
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
        <div className="max-w-md mx-auto px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+3rem)]">
          <Link href="/home" className="inline-flex items-center gap-1 text-[14px] text-sky-400 font-semibold mb-4"><ChevronLeft size={18} />Home</Link>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">Hands-on practice</p>
          <h1 className="text-[28px] font-black tracking-tight mt-1">Knobology Trainer</h1>
          <p className="text-white/60 text-[15px] mt-2 leading-relaxed">
            Practice the controls on a simulated machine. Each lesson takes a few minutes and works the same way on any brand.
          </p>
          <p className="text-[12px] text-white/40 mt-3 tabular-nums">{done.length} of {LESSONS.length} complete</p>

          {GROUPS.map((group) => (
          <section key={group} className="mt-6">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/45 mb-2">{group}</h2>
          <ul className="space-y-3">
            {LESSONS.filter((l) => l.group === group).map((l) => {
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
          </section>
          ))}

          <p className="text-[11px] text-white/35 text-center mt-8 leading-relaxed">
            Simulated images for practice. Controls are generic; real machines label and place them differently.
          </p>
        </div>
      )}
    </div>
  );
}
