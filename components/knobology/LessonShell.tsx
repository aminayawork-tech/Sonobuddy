'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, Lightbulb, RotateCcw } from 'lucide-react';
import { recordEvent } from '@/lib/tap-tracking';
import {
  geometry, getMaps, renderImage, toPolar,
  type BMode, type Geometry, type Rgb, type View,
} from './sim';

// ── Lesson runner ───────────────────────────────────────────────────────────
export interface LessonStep<S> {
  id: string;
  title: string;
  task: string;
  hint: string;
  why: string;
  done: (s: S) => boolean;
}

/** manual: wait for the learner to tap Next after each step (quizzes), instead of auto-advancing. */
export function useLessonRunner<S>(lessonId: string, steps: LessonStep<S>[], state: S, opts: { manual?: boolean } = {}) {
  const manual = !!opts.manual;
  const [step, setStep] = useState(0);
  const [hint, setHint] = useState(false);
  const [hints, setHints] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [finishedAt, setFinishedAt] = useState<number | null>(null);

  const cur = steps[step] as LessonStep<S> | undefined;
  const stepDone = cur ? cur.done(state) : true;
  const finished = step >= steps.length;

  useEffect(() => { recordEvent(`knob:start:${lessonId}`); }, [lessonId]);

  const advance = useCallback(() => {
    setHint(false);
    if (step + 1 >= steps.length) {
      setFinishedAt(Date.now());
      recordEvent(`knob:done:${lessonId}`);
      markDone(lessonId);
    }
    setStep((s) => s + 1);
  }, [step, steps.length, lessonId]);

  // Advance a moment after the current step's goal is met (unless the learner moves on).
  useEffect(() => {
    if (manual || !cur || !stepDone) return;
    const t = setTimeout(advance, 1100);
    return () => clearTimeout(t);
  }, [manual, cur, stepDone, advance]);

  const reset = () => {
    setStep(0); setHint(false); setHints(0); setFinishedAt(null); setStartedAt(Date.now());
  };
  const showHint = () => { setHint(true); setHints((h) => h + 1); };
  const secs = finishedAt ? Math.round((finishedAt - startedAt) / 1000) : 0;
  const ring = (id: string) => (cur?.id === id ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-slate-900' : '');

  return { steps, step, cur, stepDone, finished, hint, hints, secs, reset, showHint, ring, manual, next: advance };
}

export type Runner<S> = ReturnType<typeof useLessonRunner<S>>;

// ── Completion (per device, convenience only) ──────────────────────────────
const DONE_KEY = 'knobology:done';
export function getDone(): string[] {
  try { return JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); } catch { return []; }
}
function markDone(id: string) {
  try {
    const d = new Set(getDone()); d.add(id);
    localStorage.setItem(DONE_KEY, JSON.stringify(Array.from(d)));
  } catch { /* storage unavailable: nothing to remember */ }
  // The Knobology page knows the full lesson list, so it decides whether the
  // course is now complete (and may ask for a rating).
  try { window.dispatchEvent(new CustomEvent('sb:knob-lesson-done', { detail: { id } })); } catch { /* no window */ }
}

// ── Shell ───────────────────────────────────────────────────────────────────
export function LessonShell<S>({
  title, runner, image, taskExtra, controls, onBack, onRestart, summary, pinned = true,
}: {
  title: string;
  runner: Runner<S>;
  image: ReactNode;
  taskExtra?: ReactNode;
  controls?: ReactNode;
  onBack: () => void;
  onRestart: () => void;
  summary: string;
  /** keep the image and task on screen while the controls below scroll (lessons with controls) */
  pinned?: boolean;
}) {
  const { steps, step, cur, stepDone, finished, hint, hints, secs, showHint } = runner;
  const restart = () => { runner.reset(); onRestart(); };

  return (
    <div className="max-w-md mx-auto px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+2.5rem)]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <button onClick={onBack} aria-label="All lessons" className="p-2 -ml-2 rounded-full active:bg-white/10"><ChevronLeft size={22} /></button>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">Knobology Trainer</p>
          <h1 className="text-[19px] font-black tracking-tight truncate">{title}</h1>
        </div>
        <button onClick={restart} aria-label="Restart lesson" className="p-2 rounded-full bg-white/10 active:bg-white/20"><RotateCcw size={18} /></button>
      </div>

      {/* Image and current task stay pinned while the controls scroll underneath */}
      <div className={pinned ? 'sticky top-[env(safe-area-inset-top)] z-10 -mx-4 px-4 pt-2 pb-3 bg-slate-950/95 backdrop-blur' : 'pt-2 pb-3'}>
        <div className="flex gap-1.5 mb-2">
          {steps.map((s, i) => (
            <div key={s.id} className="flex-1 min-w-0">
              <div className={`h-1.5 rounded-full ${i < step ? 'bg-emerald-400' : i === step ? 'bg-sky-400' : 'bg-white/15'}`} />
              <p className={`text-[10px] mt-1 text-center truncate ${i === step ? 'text-sky-300 font-semibold' : 'text-white/40'}`}>{s.title}</p>
            </div>
          ))}
        </div>

        {image}

        {!finished && cur ? (
          <div className={`mt-2 rounded-2xl px-3.5 py-3 border ${stepDone ? 'bg-emerald-500/15 border-emerald-400/40' : 'bg-white/[0.06] border-white/10'}`}>
            <p className="text-[11px] font-bold uppercase tracking-wide text-sky-300 mb-1">Step {step + 1} of {steps.length} · {cur.title}</p>
            {stepDone ? (
              <>
                <p className="text-[14px] font-semibold flex items-start gap-2 text-emerald-300"><Check size={18} className="shrink-0 mt-0.5" /><span>{runner.manual ? '' : 'Nice! '}{cur.why}</span></p>
                {runner.manual && (
                  <button onClick={runner.next} className="mt-3 w-full rounded-xl bg-emerald-500 text-slate-950 font-bold py-2.5 text-[14px] flex items-center justify-center gap-1">
                    {step + 1 >= steps.length ? 'Finish' : 'Next'} <ChevronRight size={17} />
                  </button>
                )}
              </>
            ) : (
              <>
                <p className="text-[14px] leading-snug">{cur.task}</p>
                {taskExtra}
                {hint ? (
                  <p className="text-[13px] text-amber-200 mt-2 flex gap-1.5"><Lightbulb size={15} className="shrink-0 mt-0.5" />{cur.hint}</p>
                ) : (
                  <button onClick={showHint} className="mt-2 text-[13px] text-white/60 underline underline-offset-2">Show a hint</button>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="mt-3 rounded-2xl p-5 bg-emerald-500/15 border border-emerald-400/40 text-center">
            <p className="text-[22px] font-black">Lesson complete 🎉</p>
            <p className="text-white/80 text-[14px] mt-1">Finished in {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')} with {hints} hint{hints === 1 ? '' : 's'}.</p>
            <p className="text-white/60 text-[13px] mt-3 leading-relaxed">{summary}</p>
            <div className="mt-4 flex justify-center gap-2">
              <button onClick={restart} className="rounded-full bg-white/10 font-bold px-5 py-2.5 text-[14px]">Try again</button>
              <button onClick={onBack} className="rounded-full bg-white text-slate-900 font-bold px-5 py-2.5 text-[14px]">More lessons</button>
            </div>
          </div>
        )}
      </div>

      {controls && (
        <div className="mt-2 rounded-3xl bg-gradient-to-b from-slate-800 to-slate-900 border border-white/10 p-4 space-y-4">
          {controls}
        </div>
      )}

      <p className="text-[11px] text-white/35 text-center mt-4 leading-relaxed">
        Simulated image for practice. Controls are generic; real machines label and place them differently.
      </p>
    </div>
  );
}

// ── Canvas ──────────────────────────────────────────────────────────────────
export interface TapPoint { x: number; y: number; r: number; a: number }

export function UsCanvas({
  b, label, view, color, overlay, onTap, ariaLabel, showFocus = true,
}: {
  b: BMode;
  label: string;
  view?: View | null;
  color?: ((r: number, a: number, tick: number) => Rgb | null) | null;
  overlay?: (ctx: CanvasRenderingContext2D, g: Geometry, W: number, H: number) => void;
  onTap?: (p: TapPoint) => void;
  ariaLabel: string;
  showFocus?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [tick, setTick] = useState(0);

  // "Live" imaging: speckle shimmers slightly until frozen.
  useEffect(() => {
    if (b.frozen) return;
    const t = setInterval(() => setTick((n) => n + 1), 140);
    return () => clearInterval(t);
  }, [b.frozen]);

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    // Backed at 2× for a sharp image; everything below is drawn in layout units.
    const W = c.width / 2, H = c.height / 2;
    const g = renderImage(ctx, W, H, getMaps(), b, { view, tick, color });

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let cm = 0; cm <= b.depth; cm++) {
      const { py } = g.toPx(0, cm);
      if (py >= 20 && py <= H) ctx.fillRect(W - 10, py, cm % 5 === 0 ? 8 : 4, 1);
    }
    if (showFocus) {
      const fy = g.toPx(0, Math.min(b.focus, b.depth)).py;
      if (fy > 20 && fy < H) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(W - 14, fy); ctx.lineTo(W - 24, fy - 6); ctx.lineTo(W - 24, fy + 6); ctx.closePath(); ctx.fill();
      }
    }
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.textAlign = 'left';
    ctx.fillText(label, 8, 15);
    ctx.textAlign = 'right';
    ctx.fillText(`${view && view.zoom > 1 ? `Zoom ${view.zoom}×   ` : ''}D ${b.depth.toFixed(1)} cm   G ${Math.round(b.gain * 100)}`, W - 8, 15);
    ctx.textAlign = 'left';
    overlay?.(ctx, g, W, H);
    if (b.frozen) {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('❄ FROZEN', W - 30, H - 10);
      ctx.textAlign = 'left';
    }
  }, [b, view, color, overlay, tick, label, showFocus]);

  const handle = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onTap || !ref.current) return;
    const c = ref.current;
    const rect = c.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * (c.width / 2);
    const py = ((e.clientY - rect.top) / rect.height) * (c.height / 2);
    const g = geometry(c.width / 2, c.height / 2, b.depth, view);
    const w = g.toWorld(px, py);
    onTap({ ...w, ...toPolar(w.x, w.y) });
  };

  return (
    <canvas
      ref={ref} width={760} height={680} onPointerDown={handle}
      style={{ maxWidth: 'min(100%, 380px)' }}
      className={`mx-auto h-auto max-h-[36vh] w-auto rounded-2xl bg-black block touch-none ${onTap ? 'cursor-crosshair' : ''}`}
      aria-label={ariaLabel}
    />
  );
}

// ── Small controls ──────────────────────────────────────────────────────────
export function Panel({ title, value, ring, children }: { title: string; value?: ReactNode; ring?: string; children: ReactNode }) {
  return (
    <div className={`rounded-2xl p-3 bg-black/25 ${ring ?? ''}`}>
      <div className="flex justify-between text-[12px] mb-1.5">
        <span className="font-bold uppercase tracking-wide text-white/70">{title}</span>
        {value !== undefined && <span className="tabular-nums text-white/60">{value}</span>}
      </div>
      {children}
    </div>
  );
}

export function KeyButton({ label, onClick, children, active, className }: { label: string; onClick: () => void; children: ReactNode; active?: boolean; className?: string }) {
  return (
    <button onClick={onClick} aria-label={label} aria-pressed={active}
      className={`h-10 min-w-10 px-2 rounded-xl flex items-center justify-center gap-1.5 text-[13px] font-semibold ${active ? 'bg-sky-500 text-white' : 'bg-white/10 active:bg-white/25'} ${className ?? ''}`}>
      {children}
    </button>
  );
}

export function Choices<T extends string>({ options, value, correct, onPick }: { options: { id: T; label: string }[]; value: T | null | undefined; correct: T; onPick: (v: T) => void }) {
  return (
    <div className="mt-2.5 flex flex-wrap gap-2">
      {options.map((o) => {
        const picked = value === o.id;
        const tone = !picked ? 'bg-white/10 border-white/15' : o.id === correct ? 'bg-emerald-500/25 border-emerald-400/60' : 'bg-red-500/20 border-red-400/60';
        return (
          <button key={o.id} onClick={() => onPick(o.id)} className={`rounded-xl border px-3.5 py-2 text-[13px] font-semibold ${tone}`}>{o.label}</button>
        );
      })}
    </div>
  );
}
