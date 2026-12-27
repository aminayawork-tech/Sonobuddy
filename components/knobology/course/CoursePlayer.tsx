'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { renderScene, type SceneSpec } from '@/components/imageGuide/engine';
import { recordEvent } from '@/lib/tap-tracking';
import { drawColorBox, flowColor } from '../colorFlow';
import { Choices, UsCanvas } from '../LessonShell';
import { ProbePreview } from '../PresetsLesson';
import type { Geometry } from '../sim';
import type { CourseLesson, Dial, Visual } from './types';

// ── Progress (per device) ───────────────────────────────────────────────────
const LEARNED_KEY = 'knobology:learned';
export function getLearned(): string[] {
  try { return JSON.parse(localStorage.getItem(LEARNED_KEY) || '[]'); } catch { return []; }
}
function markLearned(id: string) {
  try { localStorage.setItem(LEARNED_KEY, JSON.stringify(Array.from(new Set([...getLearned(), id])))); } catch { /* storage unavailable */ }
}

// ── Narration ───────────────────────────────────────────────────────────────
const MUTE_KEY = 'knobology:muted';
function useNarration() {
  const el = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    try { setMuted(localStorage.getItem(MUTE_KEY) === '1'); } catch { /* default on */ }
    return () => { el.current?.pause(); };
  }, []);
  const stop = useCallback(() => { el.current?.pause(); }, []);
  const play = useCallback((name?: string) => {
    el.current?.pause();
    let off = false;
    try { off = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* default on */ }
    if (!name || off) return;
    const a = el.current ?? (el.current = new Audio());
    a.src = `/audio/knobology/${name}.mp3`;
    // Everything said is also on screen, so a blocked or failed play is fine.
    a.play().catch(() => undefined);
  }, []);
  const toggle = (name?: string) => {
    const next = !muted;
    setMuted(next);
    try { localStorage.setItem(MUTE_KEY, next ? '1' : '0'); } catch { /* not remembered */ }
    if (next) stop(); else play(name);
  };
  return { muted, play, stop, toggle };
}

// ── Images ──────────────────────────────────────────────────────────────────
function SceneCanvas({ scene, labels }: { scene: SceneSpec; labels?: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [notes, setNotes] = useState<ReturnType<typeof renderScene>>([]);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const c = renderScene(ctx, scene, { labels: !!labels });
    setNotes(labels ? c : []);
  }, [scene, labels]);
  return (
    <>
      <canvas ref={ref} width={800} height={600} role="img" aria-label={`Simulated ultrasound image: ${scene.annotation}`}
        style={{ maxWidth: 'min(100%, 400px)' }} className="mx-auto h-auto max-h-[36vh] w-auto rounded-2xl bg-black block" />
      {notes.length > 0 && (
        <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1">
          {notes.map((c) => (
            <li key={c.n} className={`text-[13px] font-semibold ${c.tone === 'amber' ? 'text-amber-300' : 'text-sky-300'}`}>{c.n}. {c.text}</li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Plays the control once so the change is seen, then hands it to the learner. */
function useDial(dial?: Dial) {
  const [v, setV] = useState(dial?.from ?? 0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } };
  useEffect(() => {
    if (!dial) return;
    setV(dial.from);
    if (dial.from === dial.to) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setV(dial.to); return; }
    const t0 = Date.now() + 1300, ms = 2600;
    const snap = (x: number) => {
      const n = Math.round((x - dial.min) / dial.step) * dial.step + dial.min;
      return +Math.min(dial.max, Math.max(dial.min, n)).toFixed(3);
    };
    timer.current = setInterval(() => {
      const p = Math.min(1, Math.max(0, (Date.now() - t0) / ms));
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setV(snap(dial.from + (dial.to - dial.from) * e));
      if (p >= 1) stop();
    }, 90);
    return stop;
  }, [dial]);
  return { v, set: (x: number) => { stop(); setV(x); } };
}

function DialControl({ dial, v, onChange }: { dial: Dial; v: number; onChange: (v: number) => void }) {
  return (
    <div className="mt-3 rounded-2xl bg-white/[0.06] border border-white/10 px-4 pt-3 pb-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-1.5 text-[13px] font-bold"><SlidersHorizontal size={14} className="text-sky-400" />{dial.label}</span>
        <span className="text-[13px] font-semibold text-sky-300 tabular-nums text-right" aria-live="polite">{dial.format?.(v) ?? v}</span>
      </div>
      <input type="range" min={dial.min} max={dial.max} step={dial.step} value={v} aria-label={dial.label}
        aria-valuetext={dial.format?.(v)} onChange={(e) => onChange(Number(e.target.value))} className="w-full h-9 accent-sky-400" />
      {dial.ends && dial.ends[0] && <div className="flex justify-between text-[12px] text-white/50 -mt-1"><span>{dial.ends[0]}</span><span>{dial.ends[1]}</span></div>}
    </div>
  );
}

// Phones keep a video for a week. Raise this when a video is replaced under the
// same name, so nobody keeps hearing the old one.
const VIDEO_VERSION = 2;

/**
 * Narrated explainer. The iPhone app is a bundled copy of the site without
 * /social, so it plays from the live site; both need a connection.
 * Nothing downloads until play is tapped (preload="none").
 */
function Explainer({ file, onDone }: { file: string; onDone?: () => void }) {
  const [failed, setFailed] = useState(false);
  // The iPhone app runs from bundled files that leave the videos out, so it
  // streams straight from the site instead of trying a missing file first.
  const host = typeof window !== 'undefined' && !window.location.protocol.startsWith('http') ? 'https://www.sonobuddy.com' : '';
  if (failed) {
    return (
      <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-5 py-8 text-center">
        <p className="text-[15px] font-bold">The video needs an internet connection</p>
        <p className="mt-1 text-[14px] text-white/70">You can still do the lesson. Tap Next.</p>
        <button onClick={() => setFailed(false)} className="mt-4 min-h-[44px] rounded-xl bg-white/10 px-5 text-[14px] font-bold">Try again</button>
      </div>
    );
  }
  return (
    <video controls playsInline preload="none" poster={`/images/course/${file}.jpg`} aria-label="Explainer video with voice and captions"
      onPlay={() => recordEvent(`course:video:${file}`)} onEnded={() => { recordEvent(`course:video-end:${file}`); onDone?.(); }}
      className="mx-auto block w-auto max-w-full max-h-[62vh] aspect-[720/1106] rounded-2xl bg-slate-50">
      <source src={`${host}/social/course/${file}.mp4?v=${VIDEO_VERSION}`} type="video/mp4" onError={() => setFailed(true)} />
    </video>
  );
}

function VisualView({ visual, onDone }: { visual: Visual; onDone?: () => void }) {
  const dial = 'dial' in visual ? visual.dial : undefined;
  const { v, set } = useDial(dial);
  const [tab, setTab] = useState(0);

  const sim = visual.kind === 'sim' ? visual.image(v) : null;
  const c = sim?.color;
  const boxR = c?.box.r ?? 0, boxA = c?.box.a ?? 0, scale = c?.scale ?? 0, cgain = c?.gain ?? 0;
  const color = useCallback((r: number, a: number, t: number) => flowColor({ r: boxR, a: boxA }, scale, cgain, r, a, t), [boxR, boxA, scale, cgain]);
  const overlay = useCallback((ctx: CanvasRenderingContext2D, g: Geometry) => drawColorBox(ctx, g, { r: boxR, a: boxA }, scale), [boxR, boxA, scale]);

  if (visual.kind === 'video') return <Explainer file={visual.file} onDone={onDone} />;
  if (visual.kind === 'probe') return <ProbePreview probe={visual.probe} />;
  if (visual.kind === 'toggle') {
    const o = visual.options[Math.min(tab, visual.options.length - 1)];
    return (
      <>
        {o.sim ? <UsCanvas b={o.sim} label="ABD · Gallbladder" ariaLabel={`Simulated ultrasound image: ${o.label}`} /> : o.scene ? <SceneCanvas scene={o.scene} labels={visual.labels} /> : null}
        {visual.options.length > 1 && (
          <div role="group" aria-label="Compare images" className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-white/[0.06] border border-white/10 p-1">
            {visual.options.map((x, i) => (
              <button key={x.label} aria-pressed={tab === i} onClick={() => setTab(i)}
                className={`rounded-xl min-h-[44px] px-2 text-[14px] font-bold ${tab === i ? 'bg-sky-500 text-slate-950' : 'text-white/70'}`}>{x.label}</button>
            ))}
          </div>
        )}
      </>
    );
  }
  return (
    <>
      {visual.kind === 'sim' && sim
        ? <UsCanvas b={sim.b} label={visual.label} color={c ? color : null} overlay={c ? overlay : undefined} ariaLabel={`Simulated ultrasound image: ${visual.label}`} />
        : visual.kind === 'scene' ? <SceneAt scene={visual.scene} v={v} /> : null}
      {dial && <DialControl dial={dial} v={v} onChange={set} />}
    </>
  );
}
function SceneAt({ scene, v }: { scene: (v: number) => SceneSpec; v: number }) {
  const [spec, setSpec] = useState(() => scene(v));
  useEffect(() => setSpec(scene(v)), [scene, v]);
  return <SceneCanvas scene={spec} />;
}

const Headline = ({ text }: { text: string }) => (
  <h2 className="text-[27px] leading-[1.08] font-black tracking-tight text-balance">
    {text.split('*').map((t, i) => (i % 2 ? <span key={i} className="text-sky-400">{t}</span> : t))}
  </h2>
);

// ── Player ──────────────────────────────────────────────────────────────────
export default function CoursePlayer({ lesson, number, next, practice, onBack, onOpen }: {
  lesson: CourseLesson;
  number: number;
  /** the following lesson, if any */
  next?: { title: string; hash: string };
  practice: { title: string; hash: string; locked: boolean }[];
  onBack: () => void;
  onOpen: (hash: string) => void;
}) {
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  // The video just finished: Next lights up as "Next: try it", as the video says to tap it
  const [watched, setWatched] = useState(false);
  const { muted, play, stop, toggle } = useNarration();
  const st = lesson.steps[i];
  const end = i >= lesson.steps.length;
  const right = !!st?.check && answer === st.check.answer;
  const hasVoice = lesson.steps.some((s) => s.audio);

  useEffect(() => { recordEvent(`course:start:${lesson.id}`); }, [lesson.id]);
  useEffect(() => { play(lesson.steps[i]?.audio); window.scrollTo(0, 0); }, [i, lesson, play]);

  // The image can change size after an answer, so bring the explanation into view.
  const checkRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (right) checkRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [right]);

  const go = (n: number) => {
    setAnswer(null);
    setWatched(false);
    if (n >= lesson.steps.length) { stop(); markLearned(lesson.id); recordEvent(`course:done:${lesson.id}`); }
    setI(Math.max(0, n));
  };
  const choose = (id: string) => {
    if (right || !st?.check) return;
    setAnswer(id);
    if (id === st.check.answer && st.check.audio) play(st.check.audio);
  };
  const visual = right && st?.check?.after ? st.check.after : st?.visual;

  return (
    <div className="max-w-md mx-auto px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+7rem)]">
      <div className="flex items-center gap-2 mb-3">
        <button onClick={onBack} aria-label="All lessons" className="w-11 h-11 -ml-2 rounded-full flex items-center justify-center active:bg-white/10"><ChevronLeft size={24} /></button>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-bold text-sky-400">Lesson {number}</p>
          <h1 className="text-[17px] font-black tracking-tight truncate">{lesson.title}</h1>
        </div>
        {hasVoice && !end && (
          <button onClick={() => toggle(st?.audio)} aria-label={muted ? 'Turn voice on' : 'Turn voice off'} aria-pressed={!muted}
            className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center active:bg-white/20">{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
        )}
      </div>
      <div className="flex gap-1.5 mb-4" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={lesson.steps.length} aria-valuenow={Math.min(i + 1, lesson.steps.length)}>
        {lesson.steps.map((s, k) => <div key={s.id} className={`h-1.5 flex-1 rounded-full ${k < i ? 'bg-emerald-400' : k === i ? 'bg-sky-400' : 'bg-white/15'}`} />)}
      </div>

      {st && visual ? (
        <div key={st.id}>
          <VisualView key={right ? 'after' : 'before'} visual={visual} onDone={() => setWatched(true)} />
          <div className="mt-5"><Headline text={st.title} /></div>
          <p className="mt-2.5 text-[16px] leading-relaxed text-white/80">{st.body}</p>
          {(st.when || st.why) && (
            <dl className="mt-4 rounded-2xl bg-white/[0.06] border border-white/10 p-4 space-y-3 text-[15px] leading-relaxed">
              {st.when && <div><dt className="font-bold text-sky-300">When</dt><dd className="text-white/85">{st.when}</dd></div>}
              {st.why && <div><dt className="font-bold text-emerald-300">Why it matters</dt><dd className="text-white/85">{st.why}</dd></div>}
            </dl>
          )}
          {st.check && (
            <div ref={checkRef} className={`mt-5 scroll-mb-28 rounded-2xl border p-4 ${right ? 'bg-emerald-500/15 border-emerald-400/40' : 'bg-white/[0.06] border-white/10'}`}>
              <p className="text-[15px] font-bold leading-snug">{st.check.question}</p>
              <Choices options={st.check.options} value={answer} correct={st.check.answer} onPick={choose} />
              <div aria-live="polite">
                {right && <p className="mt-3 text-[14px] leading-relaxed text-emerald-200 flex gap-2"><Check size={18} className="shrink-0 mt-0.5" /><span>{st.check.why}</span></p>}
                {answer && !right && <p className="mt-3 text-[14px] text-amber-200">{st.check.nudge}</p>}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div>
          <Headline text="Now *practice* it" />
          <p className="mt-2 text-[16px] text-white/70">Here’s what to remember:</p>
          <ul className="mt-4 space-y-2.5">
            {lesson.recap.map((r) => (
              <li key={r} className="flex gap-2.5 text-[16px] leading-snug"><Check size={20} className="text-emerald-400 shrink-0" />{r}</li>
            ))}
          </ul>
          <div className="mt-7 space-y-2.5">
            {practice.map((p, k) => (
              <button key={p.hash} onClick={() => onOpen(p.hash)}
                className={`w-full min-h-[52px] rounded-2xl px-4 py-3 text-left flex items-center justify-between gap-3 text-[15px] font-bold ${k === 0 ? 'bg-sky-500 text-slate-950' : 'bg-white/10'}`}>
                <span>{k === 0 ? 'Practice: ' : 'More practice: '}{p.title}{p.locked ? ' (Pro)' : ''}</span><ArrowRight size={18} className="shrink-0" />
              </button>
            ))}
            {next && (
              <button onClick={() => onOpen(next.hash)} className="w-full min-h-[52px] rounded-2xl px-4 py-3 text-left flex items-center justify-between gap-3 text-[15px] font-bold border border-white/20">
                <span>Next lesson: {next.title}</span><ChevronRight size={18} className="shrink-0" />
              </button>
            )}
            <button onClick={() => go(0)} className="w-full min-h-[44px] text-[14px] font-semibold text-white/60">Go through it again</button>
          </div>
        </div>
      )}

      {!end && st && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-slate-950/95 backdrop-blur border-t border-white/10">
          <div className="max-w-md mx-auto px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] flex gap-2.5">
            {i > 0 && <button onClick={() => go(i - 1)} className="min-h-[50px] rounded-2xl bg-white/10 px-5 font-bold text-[15px]">Back</button>}
            <button onClick={() => go(i + 1)} disabled={!!st.check && !right}
              className={`flex-1 min-h-[50px] rounded-2xl bg-sky-500 text-slate-950 font-bold text-[16px] disabled:bg-white/10 disabled:text-white/50 ${watched ? 'ring-4 ring-sky-300/60 shadow-lg shadow-sky-500/50' : ''}`}>
              {st.check && !right ? 'Pick an answer' : i + 1 >= lesson.steps.length ? 'Finish' : watched ? 'Next: try it' : 'Next'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
