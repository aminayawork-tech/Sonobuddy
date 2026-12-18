'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Check, ChevronDown, Minus, Plus, RotateCcw, X, Zap } from 'lucide-react';
import type { Protocol } from '@/data/protocols';
import type { ImageGuide } from '@/data/imageGuides/types';
import { renderScene, W, H, type CalloutOut, type SceneSpec } from '@/components/imageGuide/engine';
import { GuideCanvas } from '@/components/imageGuide/ImageGuideSheet';
import {
  canAdjust, gainOf, imageForStep, knobHint, knobOk, knobPlan, markPracticed, orderQuestion, sceneWith, type KnobState,
} from '@/lib/practice';
import { recordEvent } from '@/lib/tap-tracking';

type Stage = 'knobs' | 'find' | 'name' | 'order' | 'done';

/** Full-screen, hands-on practice for one protocol step. */
export default function StepPractice({ protocol, stepIndex, onStep, onClose, onPracticed }: {
  protocol: Protocol;
  stepIndex: number;
  onStep: (i: number) => void;
  onClose: () => void;
  onPracticed: (steps: number[]) => void;
}) {
  const step = protocol.steps[stepIndex];
  const image = useMemo(() => imageForStep(protocol, stepIndex), [protocol, stepIndex]);
  const scene = image?.guide.scene;
  const adjustable = canAdjust(scene);
  const question = useMemo(() => orderQuestion(protocol.steps, stepIndex), [protocol.steps, stepIndex]);
  const [targets, setTargets] = useState<CalloutOut[] | null>(null);

  const stages = useMemo(() => {
    const s: Stage[] = [];
    if (adjustable) s.push('knobs');
    if (scene) s.push('find');
    else if (image?.guide.sim) s.push('name');
    if (question) s.push('order');
    return s;
  }, [adjustable, scene, image, question]);
  const [stage, setStage] = useState<Stage>(stages[0] ?? 'done');
  const [readOpen, setReadOpen] = useState(false);
  const scroller = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setStage(stages[0] ?? 'done');
    setTargets(null);
    setReadOpen(false);
    scroller.current?.scrollTo({ top: 0 });
    recordEvent(`practice:start:${protocol.id}:${stepIndex + 1}`);
  }, [stages, protocol.id, stepIndex]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  const next = () => {
    const i = stages.indexOf(stage);
    const following = stages[i + 1];
    if (following) { setStage(following); return; }
    setStage('done');
    onPracticed(markPracticed(protocol.id, step.step));
    recordEvent(`practice:done:${protocol.id}:${stepIndex + 1}`);
  };

  const labels: Record<Stage, string> = { knobs: 'Set up', find: 'Find it', name: 'Name it', order: 'What’s next', done: 'Done' };
  const isLast = stepIndex === protocol.steps.length - 1;

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col" role="dialog" aria-modal="true" aria-label={`Practice: ${step.title}`}>
      {/* Header */}
      <div className="flex items-start gap-3 px-4 pt-[max(env(safe-area-inset-top),12px)] pb-3 border-b border-sono-border">
        <div className="flex-1 min-w-0 pt-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-sono-muted">{protocol.shortName} · Practice step {step.step} of {protocol.steps.length}</p>
          <h2 className="text-[17px] font-bold text-slate-900 leading-snug mt-0.5">{step.title}</h2>
        </div>
        <button onClick={onClose} aria-label="Close practice" className="p-2 -mr-2 rounded-full text-slate-500 active:bg-slate-100"><X className="w-6 h-6" /></button>
      </div>

      {/* Stage progress */}
      {stages.length > 0 && (
        <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-sono-border/60" aria-label="Practice progress">
          {stages.map((s, i) => {
            const cur = stages.indexOf(stage);
            const doneHere = stage === 'done' || i < cur;
            return (
              <div key={s} className="flex-1 flex flex-col gap-1">
                <div className={clsx('h-1 rounded-full', doneHere ? 'bg-green-500' : i === cur ? 'bg-sono-blue' : 'bg-slate-200')} />
                <span className={clsx('text-[11px] font-semibold', i === cur && stage !== 'done' ? 'text-sono-blue' : doneHere ? 'text-green-700' : 'text-slate-400')}>
                  {i + 1}. {labels[s]}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain">
        {/* The step itself, to read before or during the drill */}
        <div className="max-w-lg mx-auto px-4 pt-3">
          <button onClick={() => setReadOpen((v) => !v)} aria-expanded={readOpen} className="w-full flex items-center justify-between text-left py-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-sono-blue">Read the step</span>
            <ChevronDown className={clsx('w-4 h-4 text-sono-muted transition-transform', readOpen && 'rotate-180')} />
          </button>
          {readOpen && (
            <div className="pb-3 space-y-2">
              <p className="text-[14px] text-slate-700 leading-relaxed">{step.description}</p>
              {step.probe && <p className="text-xs text-sono-muted italic flex items-center gap-1"><Zap className="w-3 h-3 shrink-0" /> {step.probe}</p>}
              {step.tips?.length ? (
                <ul className="space-y-1">
                  {step.tips.map((t) => <li key={t} className="text-[13px] text-green-900 flex gap-2"><span className="text-green-600">→</span>{t}</li>)}
                </ul>
              ) : null}
            </div>
          )}
        </div>

        {stage === 'knobs' && scene && image && (
          <KnobStage key={`k-${stepIndex}`} scene={scene} seed={stepIndex} imageLabel={image.label} onDone={next} />
        )}
        {stage === 'find' && scene && image && (
          <FindStage key={`f-${stepIndex}`} scene={scene} imageLabel={image.label} targets={targets} onTargets={setTargets} onDone={next} />
        )}
        {stage === 'name' && image && (
          <NameStage key={`n-${stepIndex}`} guide={image.guide} imageLabel={image.label} seed={stepIndex} onDone={next} />
        )}
        {stage === 'order' && question && (
          <OrderStage key={`o-${stepIndex}`} question={question} onDone={next} />
        )}
        {stage === 'done' && (
          <div className="max-w-lg mx-auto px-4 py-6 text-center space-y-3">
            {image && (image.guide.scene || image.guide.sim) && (
              <div className="rounded-2xl overflow-hidden bg-black"><GuideCanvas guide={image.guide} labels className="w-full h-auto" /></div>
            )}
            <div className="mx-auto w-12 h-12 rounded-full bg-green-500 flex items-center justify-center check-pop"><Check className="w-7 h-7 text-white" /></div>
            <p className="text-[17px] font-bold text-slate-900">Step {step.step} practiced</p>
            <p className="text-[14px] text-slate-600">
              {stages.length ? 'Here’s the labeled reference image for this step.' : 'This step has no image to practice on yet. Read it above, then move on.'}
            </p>
          </div>
        )}
        <p className="max-w-lg mx-auto px-4 pb-4 text-[11px] text-sono-muted">Simulated teaching images. Real scans vary with the patient and machine.</p>
      </div>

      {/* Footer */}
      <div className="border-t border-sono-border px-3 pt-2 pb-[max(env(safe-area-inset-bottom),10px)] flex items-center gap-2 bg-white">
        {stage === 'done' ? (
          <>
            <button onClick={() => { setStage(stages[0] ?? 'done'); setTargets(null); }} disabled={!stages.length}
              className="h-11 px-4 rounded-xl border border-sono-border text-slate-700 font-semibold text-[14px] flex items-center gap-1.5 disabled:opacity-30">
              <RotateCcw className="w-4 h-4" />Again
            </button>
            <button onClick={() => (isLast ? onClose() : onStep(stepIndex + 1))} className="flex-1 h-11 rounded-xl bg-sono-blue text-white font-semibold text-[14px]">
              {isLast ? 'Finish protocol' : `Next: step ${stepIndex + 2}`}
            </button>
          </>
        ) : (
          <button onClick={next} className="flex-1 h-11 rounded-xl text-slate-500 font-semibold text-[13px]">Skip this part</button>
        )}
      </div>
    </div>
  );
}

/** Draws a scene on a 2× canvas, coalescing rapid changes into one frame. */
function useSceneCanvas(spec: SceneSpec, labels = false) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [callouts, setCallouts] = useState<CalloutOut[] | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const ctx = ref.current?.getContext('2d');
      if (ctx) setCallouts(renderScene(ctx, spec, { labels }));
    });
    return () => cancelAnimationFrame(id);
  }, [spec, labels]);
  return { ref, callouts };
}

function KnobStage({ scene, seed, imageLabel, onDone }: { scene: SceneSpec; seed: number; imageLabel: string; onDone: () => void }) {
  const plan = useMemo(() => knobPlan(scene, seed), [scene, seed]);
  const [k, setK] = useState<KnobState>(plan.start);
  const spec = useMemo(() => sceneWith(scene, plan, k), [scene, plan, k]);
  const { ref } = useSceneCanvas(spec);
  const ok = { depth: knobOk.depth(k), gain: knobOk.gain(k), focus: knobOk.focus(k) };
  const all = ok.depth && ok.gain && ok.focus;
  const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

  return (
    <div className="max-w-lg mx-auto">
      <div className="px-4 pb-2">
        <p className="text-[15px] font-semibold text-slate-900">Set up this image: {imageLabel}</p>
        <p className="text-[13px] text-slate-600 mt-0.5">The machine is on the wrong settings. Fix depth, gain and focus.</p>
      </div>
      <div className="bg-black relative">
        <canvas ref={ref} width={W * 2} height={H * 2} className="block w-full h-auto" role="img" aria-label={`Simulated image: ${imageLabel}`} />
        {/* Focus marker on the right edge */}
        <span className="absolute right-1 w-0 h-0 border-y-[6px] border-y-transparent border-r-[9px] border-r-yellow-400 -translate-y-1/2 transition-[top]"
          style={{ top: `${((18 + 2 + (spec.focus! / spec.depth) * (H - 26)) / H) * 100}%` }} aria-hidden />
      </div>
      <div className={clsx('mx-4 mt-3 rounded-xl px-3 py-2.5 text-[13px] leading-snug', all ? 'bg-green-50 text-green-900 border border-green-200' : 'bg-amber-50 text-amber-900 border border-amber-200')} aria-live="polite">
        {knobHint(k)}
      </div>
      <div className="px-4 py-3 space-y-3">
        <Stepper label="Depth" value={`${fmt(spec.depth)} cm`} ok={ok.depth}
          onMinus={() => setK((s) => ({ ...s, depthK: Math.max(plan.depthMin, s.depthK - 1) }))}
          onPlus={() => setK((s) => ({ ...s, depthK: Math.min(plan.depthMax, s.depthK + 1) }))} />
        <div className="flex items-center gap-3">
          <KnobLabel label="Gain" value={`${Math.round(gainOf(k.gain) * 50)}`} ok={ok.gain} />
          <input type="range" min={0} max={100} value={k.gain} aria-label="Gain"
            onChange={(e) => setK((s) => ({ ...s, gain: Number(e.target.value) }))} className="flex-1 accent-sky-500 h-8" />
        </div>
        <Stepper label="Focus" value={`${fmt(spec.focus!)} cm`} ok={ok.focus} minusLabel="Focus up" plusLabel="Focus down"
          onMinus={() => setK((s) => ({ ...s, focusK: s.focusK - 1 }))}
          onPlus={() => setK((s) => ({ ...s, focusK: s.focusK + 1 }))} />
      </div>
      <div className="px-4 pb-4">
        <button onClick={onDone} disabled={!all} className="w-full h-11 rounded-xl bg-sono-blue text-white font-semibold text-[14px] disabled:bg-slate-200 disabled:text-slate-500">
          {all ? 'Looks good. Next' : 'Fix all three to continue'}
        </button>
      </div>
    </div>
  );
}

function KnobLabel({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="w-24 shrink-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-sono-muted flex items-center gap-1">
        {label}{ok && <Check className="w-3.5 h-3.5 text-green-600" aria-label="set" />}
      </p>
      <p className="text-[15px] font-bold text-slate-900 tabular-nums">{value}</p>
    </div>
  );
}

function Stepper({ label, value, ok, onMinus, onPlus, minusLabel, plusLabel }: {
  label: string; value: string; ok: boolean; onMinus: () => void; onPlus: () => void; minusLabel?: string; plusLabel?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <KnobLabel label={label} value={value} ok={ok} />
      <div className="flex-1 flex gap-2">
        <button onClick={onMinus} aria-label={minusLabel ?? `${label} decrease`} className="flex-1 h-10 rounded-xl border border-sono-border flex items-center justify-center text-slate-700 active:bg-slate-100"><Minus className="w-4 h-4" /></button>
        <button onClick={onPlus} aria-label={plusLabel ?? `${label} increase`} className="flex-1 h-10 rounded-xl border border-sono-border flex items-center justify-center text-slate-700 active:bg-slate-100"><Plus className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

function FindStage({ scene, imageLabel, targets, onTargets, onDone }: {
  scene: SceneSpec; imageLabel: string; targets: CalloutOut[] | null; onTargets: (t: CalloutOut[]) => void; onDone: () => void;
}) {
  const { ref, callouts } = useSceneCanvas(scene);
  const [i, setI] = useState(0);
  const [misses, setMisses] = useState(0);
  const [taps, setTaps] = useState<{ x: number; y: number; hit: boolean }[]>([]);
  const [found, setFound] = useState<CalloutOut[]>([]);

  // Up to three different structures with a known position.
  useEffect(() => {
    if (targets || !callouts) return;
    onTargets(findTargets(callouts));
  }, [callouts, targets, onTargets]);

  const list = targets ?? [];
  const target = list[i];
  const finished = targets !== null && i >= list.length;
  useEffect(() => { if (targets && !list.length) onDone(); }, [targets, list.length, onDone]);

  const onTap = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!target) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
    const hit = Math.hypot(x - target.x!, y - target.y!) <= 28;
    setTaps((t) => [...t.slice(-4), { x, y, hit }]);
    if (hit) {
      setFound((f) => [...f, target]);
      setMisses(0);
      setTimeout(() => { setI((n) => n + 1); setTaps([]); }, 650);
    } else setMisses((m) => m + 1);
  }, [target]);

  const reveal = () => { if (!target) return; setFound((f) => [...f, target]); setMisses(0); setTaps([]); setI((n) => n + 1); };
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  return (
    <div className="max-w-lg mx-auto">
      <div className="px-4 pb-2">
        <p className="text-[15px] font-semibold text-slate-900">{imageLabel}</p>
        <p className="text-[13px] text-slate-600 mt-0.5" aria-live="polite">
          {finished ? 'All found.' : target ? <>Tap: <b className="text-slate-900">{target.text.split(/[:(]/)[0].trim()}</b> <span className="text-sono-muted">({i + 1} of {list.length})</span></> : 'Loading the image…'}
        </p>
      </div>
      <div className="bg-black relative touch-manipulation select-none" onPointerDown={onTap}>
        <canvas ref={ref} width={W * 2} height={H * 2} className="block w-full h-auto" role="img" aria-label={`Simulated image: ${imageLabel}. Tap the structure named above.`} />
        {found.map((c) => (
          <span key={c.text} className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none" style={{ left: pct(c.x!, W), top: pct(c.y!, H) }}>
            <span className="block w-6 h-6 rounded-full bg-green-500 border-2 border-white flex items-center justify-center check-pop"><Check className="w-3.5 h-3.5 text-white" /></span>
            <span className="absolute left-1/2 -translate-x-1/2 top-7 whitespace-nowrap text-[11px] font-semibold text-white bg-black/70 rounded px-1.5 py-0.5 max-w-[40vw] truncate">{c.text.split(/[:(]/)[0].trim()}</span>
          </span>
        ))}
        {taps.filter((t) => !t.hit).map((t, n) => (
          <span key={n} className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 border-red-400 pointer-events-none" style={{ left: pct(t.x, W), top: pct(t.y, H) }} />
        ))}
        {target && misses >= 2 && (
          <span className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-[3px] border-yellow-300 animate-ping pointer-events-none" style={{ left: pct(target.x!, W), top: pct(target.y!, H) }} />
        )}
      </div>
      <div className="px-4 py-3 space-y-2">
        {target && misses > 0 && (
          <p className="text-[13px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            {misses >= 2 ? 'It’s where the ring is pulsing. Tap it, or show the answer.' : 'Not quite. Try again.'}
          </p>
        )}
        {target && misses >= 1 && (
          <button onClick={reveal} className="text-[13px] font-semibold text-sono-blue">Show me</button>
        )}
        {finished && (
          <button onClick={onDone} className="w-full h-11 rounded-xl bg-sono-blue text-white font-semibold text-[14px]">Next</button>
        )}
      </div>
    </div>
  );
}

/** Callouts that name something you can point at (not instructions like "Measure here"), up to three. */
const MEASURE_WORD = /^(length|width|height|depth|diameter|ap|trv|sag|sagittal|transverse|coronal|long|short|darker|brighter)$/i;
const DESCRIPTION = /(caliper|mmHg|^ap |^difference|^over |^length and|^always|^both |^black|^back wall|^left |^right (?!lobe|testis|kidney|vertebral|renal|ovary))/i;
const INSTRUCTION = /^(measure|set|keep|angle|place|put|use|turn|check|include|avoid|don.t|no |trace|sample|line|tilt|align|box|gate|cursor|caliper|compress|freeze|zoom|focus|scale|steer|baseline)/i;
function findTargets(callouts: CalloutOut[]): CalloutOut[] {
  const seen = new Set<string>();
  const ok = callouts.filter((c) => {
    if (c.x === undefined || c.y === undefined || seen.has(c.text)) return false;
    seen.add(c.text);
    return true;
  });
  const named = ok.filter((c) => {
    const head = c.text.split(/[:(,]/)[0].trim();
    return !INSTRUCTION.test(c.text) && !MEASURE_WORD.test(head) && !DESCRIPTION.test(c.text);
  });
  const short = (c: CalloutOut) => c.text.split(/[:(,]/)[0].trim().length <= 40;
  return named.filter(short).slice(0, 3);
}

/** For images drawn by the vascular simulator: name the numbered markers. */
function NameStage({ guide, imageLabel, seed, onDone }: { guide: ImageGuide; imageLabel: string; seed: number; onDone: () => void }) {
  const [callouts, setCallouts] = useState<{ n: number; text: string }[] | null>(null);
  const onCallouts = useCallback((c: { n: number; text: string }[]) => setCallouts((prev) => prev ?? c), []);
  const short = (t: string) => t.split(/[:(]/)[0].trim();
  const questions = useMemo(() => {
    if (!callouts) return null;
    const uniq = callouts.filter((c, i) => callouts.findIndex((d) => short(d.text) === short(c.text)) === i);
    if (uniq.length < 3) return [];
    const order = uniq.map((c, i) => ({ c, r: (i * 37 + seed * 11) % 17 })).sort((a, b) => a.r - b.r).map((x) => x.c);
    return order.slice(0, 2).map((c, qi) => {
      const others = uniq.filter((d) => d !== c);
      const pick = [c, others[(seed + qi) % others.length], others[(seed + qi + 1) % others.length]];
      const rot = (seed + qi) % 3;
      const options = [...pick.slice(rot), ...pick.slice(0, rot)].map((d) => short(d.text));
      return { n: c.n, options, correct: options.indexOf(short(c.text)) };
    });
  }, [callouts, seed]);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => { if (questions && !questions.length) onDone(); }, [questions, onDone]);
  const q = questions?.[qi];
  const right = q && picked === q.correct;
  return (
    <div className="max-w-lg mx-auto">
      <div className="px-4 pb-2">
        <p className="text-[15px] font-semibold text-slate-900">{imageLabel}</p>
        <p className="text-[13px] text-slate-600 mt-0.5">{q ? <>What is marker <b className="text-slate-900">{q.n}</b>? <span className="text-sono-muted">({qi + 1} of {questions!.length})</span></> : 'Loading the image…'}</p>
      </div>
      <div className="bg-black"><GuideCanvas guide={guide} labels onCallouts={onCallouts} className="w-full h-auto" /></div>
      {q && (
        <div className="px-4 py-3 space-y-2">
          {q.options.map((o, i) => (
            <button key={o} onClick={() => !right && setPicked(i)} aria-pressed={picked === i}
              className={clsx('w-full text-left rounded-xl border px-4 py-3 text-[14px] font-medium',
                picked === i ? (right ? 'bg-green-50 border-green-400 text-green-900' : 'bg-red-50 border-red-300 text-red-900') : 'bg-sono-card border-sono-border text-slate-800')}>
              {o}
            </button>
          ))}
          {picked !== null && !right && <p className="text-[13px] text-red-800">Not this one. Try another.</p>}
          {right && (
            <button onClick={() => { if (qi + 1 < questions!.length) { setQi(qi + 1); setPicked(null); } else onDone(); }}
              className="w-full h-11 rounded-xl bg-sono-blue text-white font-semibold text-[14px]">Correct. Next</button>
          )}
        </div>
      )}
    </div>
  );
}

function OrderStage({ question, onDone }: { question: { prompt: string; options: string[]; correct: number }; onDone: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked === question.correct;
  return (
    <div className="max-w-lg mx-auto px-4 pb-4 space-y-3">
      <p className="text-[15px] font-semibold text-slate-900">{question.prompt}</p>
      <div className="space-y-2">
        {question.options.map((o, i) => {
          const show = picked !== null && (i === question.correct || i === picked);
          return (
            <button key={o} onClick={() => !right && setPicked(i)} aria-pressed={picked === i}
              className={clsx('w-full text-left rounded-xl border px-4 py-3 text-[14px] font-medium transition-colors',
                show && i === question.correct && right ? 'bg-green-50 border-green-400 text-green-900'
                  : show && i === picked ? 'bg-red-50 border-red-300 text-red-900' : 'bg-sono-card border-sono-border text-slate-800')}>
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && !right && <p className="text-[13px] text-red-800">Not this one. Try another.</p>}
      {right && (
        <button onClick={onDone} className="w-full h-11 rounded-xl bg-sono-blue text-white font-semibold text-[14px]">Correct. Finish step</button>
      )}
    </div>
  );
}
