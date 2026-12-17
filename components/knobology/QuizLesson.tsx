'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { renderScene, scenePick, scenePx, type CalloutOut, type Pt, type SceneSpec } from '@/components/imageGuide/engine';
import { Choices, KeyButton, LessonShell, Panel, useLessonRunner, type LessonStep } from './LessonShell';
import type { MeasureStep, QuizLessonData, QuizStep, TapStep } from './quiz';

type Answer = {
  choice?: string;
  tap?: { at: Pt; side?: 'L' | 'R' };
  c1?: Pt; c2?: Pt; active?: 1 | 2;
  order?: string[];
  msg?: string | null;
};
type S = Record<string, Answer>;

const near = (p: Pt | undefined, q: Pt, tol: number) => !!p && Math.hypot(p[0] - q[0], p[1] - q[1]) <= tol;

function measureOk(st: MeasureStep, a: Answer): boolean {
  return (near(a.c1, st.a, st.tol) && near(a.c2, st.b, st.tol)) || (near(a.c1, st.b, st.tol) && near(a.c2, st.a, st.tol));
}

function tapHit(st: TapStep, t: { at: Pt; side?: 'L' | 'R' }): boolean {
  return [st.target, ...(st.alsoTargets ?? [])].some((g) => (g.side ?? undefined) === (t.side ?? undefined) && near(t.at, g.at, g.r));
}

function isDone(st: QuizStep, a: Answer | undefined): boolean {
  if (!a) return false;
  switch (st.kind) {
    case 'choice': return a.choice === st.answer;
    case 'tap': return !!a.tap && tapHit(st, a.tap);
    case 'measure': return measureOk(st, a);
    case 'order': return (a.order?.length ?? 0) === st.items.length;
  }
}

function shuffled<T>(items: T[], seed: number): T[] {
  const a = [...items];
  let x = seed;
  for (let i = a.length - 1; i > 0; i--) { x = (x * 1103515245 + 12345) >>> 0; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  // never show an order puzzle already solved
  if (a.every((v, i) => v === items[i]) && a.length > 1) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

/** Canvas for a quiz step, with the learner's taps and calipers drawn on top. */
function QuizCanvas({ scene, labels, overlay, onTap, onCallouts }: {
  scene: SceneSpec; labels: boolean;
  overlay?: (ctx: CanvasRenderingContext2D) => void;
  onTap?: (px: number, py: number) => void;
  onCallouts?: (c: CalloutOut[]) => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const c = renderScene(ctx, scene, { labels });
    overlay?.(ctx);
    onCallouts?.(c);
  }, [scene, labels, overlay, onCallouts]);
  const handle = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onTap || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    onTap(((e.clientX - r.left) / r.width) * 400, ((e.clientY - r.top) / r.height) * 300);
  };
  return (
    <canvas ref={ref} width={800} height={600} onPointerDown={handle}
      style={{ maxWidth: 'min(100%, 400px)' }}
      className={`mx-auto h-auto max-h-[34vh] w-auto rounded-2xl bg-black block touch-none ${onTap ? 'cursor-crosshair' : ''}`}
      role="img" aria-label={`Simulated ultrasound image: ${scene.annotation}${onTap ? '. Tap the image to answer.' : ''}`} />
  );
}

function caliper(ctx: CanvasRenderingContext2D, x: number, y: number, active: boolean) {
  ctx.strokeStyle = active ? '#facc15' : '#fde68a'; ctx.lineWidth = active ? 2 : 1.5;
  ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y); ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7); ctx.stroke();
}

const NUDGE = 0.05; // cm per arrow tap

export default function QuizLesson({ data, onBack }: { data: QuizLessonData; onBack: () => void }) {
  const [s, setS] = useState<S>({});
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const steps: LessonStep<S>[] = useMemo(() => data.steps.map((st) => ({
    id: st.id, title: st.title, task: st.prompt, hint: st.hint, why: st.why,
    done: (state: S) => isDone(st, state[st.id]),
  })), [data.steps]);
  const runner = useLessonRunner(data.id, steps, s, { manual: true });
  const st = data.steps[runner.step] as QuizStep | undefined;
  const ans: Answer = useMemo(() => (st && s[st.id]) || {}, [st, s]);
  const done = !!st && isDone(st, ans);
  const set = (patch: Partial<Answer>) => st && setS((prev) => ({ ...prev, [st.id]: { ...prev[st.id], ...patch } }));

  const [, setCallouts] = useState<CalloutOut[]>([]);
  const onCallouts = useCallback((c: CalloutOut[]) => setCallouts(c), []);

  // Scene to show: the fixed image after a correct "fix it" answer.
  const scene: SceneSpec | undefined = st ? (done && st.kind === 'choice' && st.reveal ? st.reveal : st.scene) : data.steps[data.steps.length - 1]?.scene;

  const overlay = useCallback((ctx: CanvasRenderingContext2D) => {
    if (!st || !st.scene) return;
    if (st.kind === 'tap' && ans.tap) {
      const p = scenePx(st.scene, ans.tap.at, ans.tap.side);
      if (p) {
        ctx.strokeStyle = done ? '#4ade80' : '#f87171'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, Math.PI * 2); ctx.stroke();
      }
    }
    if (st.kind === 'measure') {
      const a = ans.c1 && scenePx(st.scene, ans.c1, st.side);
      const b = ans.c2 && scenePx(st.scene, ans.c2, st.side);
      if (a && b) { ctx.strokeStyle = 'rgba(253,230,138,0.8)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]); }
      const active = ans.active ?? (ans.c1 ? 2 : 1);
      if (a) caliper(ctx, a[0], a[1], active === 1);
      if (b) caliper(ctx, b[0], b[1], active === 2);
      if (ans.c1 && ans.c2) {
        const d = Math.hypot(ans.c1[0] - ans.c2[0], ans.c1[1] - ans.c2[1]);
        const txt = `${st.readout[0]} ${st.readout[1] === 'mm' ? (d * 10).toFixed(1) : d.toFixed(2)} ${st.readout[1]}`;
        ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
        const w = ctx.measureText(txt).width + 10;
        ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(6, 300 - 28, w, 20);
        ctx.fillStyle = '#facc15'; ctx.fillText(txt, 11, 300 - 14);
      }
    }
  }, [st, ans, done]);

  const onTap = (px: number, py: number) => {
    if (!st || !st.scene || done) return;
    const hit = scenePick(st.scene, px, py);
    if (!hit) return;
    if (st.kind === 'tap') {
      const t = st as TapStep;
      const decoy = t.decoys?.find((d) => (d.side ?? undefined) === (hit.side ?? undefined) && near(hit.at, d.at, d.r));
      const ok = tapHit(t, hit);
      set({ tap: hit, msg: ok ? null : decoy ? decoy.text : 'Not quite. Look again, or show a hint.' });
    }
    if (st.kind === 'measure') {
      const active = ans.active ?? (ans.c1 ? 2 : 1);
      const patch = active === 1 ? { c1: hit.at, active: (ans.c2 ? 1 : 2) as 1 | 2 } : { c2: hit.at, active: 2 as const };
      set({ ...patch, msg: null });
    }
  };

  const nudge = (dx: number, dy: number) => {
    if (!st || st.kind !== 'measure') return;
    const key = (ans.active ?? 1) === 1 ? 'c1' : 'c2';
    const p = ans[key];
    if (!p) return;
    set({ [key]: [p[0] + dx, p[1] + dy] as Pt });
  };

  // Feedback for calipers once both are placed.
  useEffect(() => {
    if (!st || st.kind !== 'measure' || !ans.c1 || !ans.c2 || done) return;
    const off = (p: Pt) => Math.min(Math.hypot(p[0] - st.a[0], p[1] - st.a[1]), Math.hypot(p[0] - st.b[0], p[1] - st.b[1]));
    const worst = off(ans.c1) > off(ans.c2) ? 1 : 2;
    const msg = `Caliper ${worst} isn't on its edge yet. Select it and nudge it with the arrows.`;
    if (ans.msg !== msg) set({ msg, active: worst as 1 | 2 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st, ans.c1, ans.c2, done]);

  const orderItems = useMemo(() => (st && st.kind === 'order' ? shuffled(st.items, seed + runner.step) : []), [st, seed, runner.step]);

  const taskExtra = (() => {
    if (!st) return null;
    if (st.kind === 'choice') {
      return (
        <>
          <Choices options={st.options} value={ans.choice ?? null} correct={st.answer} onPick={(v) => set({ choice: v })} />
          {ans.choice && ans.choice !== st.answer && (
            <p className="text-[13px] text-red-300 mt-2">{st.wrong?.[ans.choice] ?? 'Not quite. Try another answer, or show a hint.'}</p>
          )}
        </>
      );
    }
    if (st.kind === 'order') {
      const picked = ans.order ?? [];
      return (
        <>
          <ol className="mt-2 space-y-1">
            {picked.map((it, i) => <li key={it} className="text-[13px] text-emerald-300">{i + 1}. {it}</li>)}
          </ol>
          <div className="mt-2 flex flex-wrap gap-2">
            {orderItems.filter((it) => !picked.includes(it)).map((it) => (
              <button key={it} onClick={() => {
                const want = st.items[picked.length];
                if (it === want) set({ order: [...picked, it], msg: null });
                else set({ msg: `Not yet: "${it}" comes later. What comes next?` });
              }} className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-[13px] font-semibold text-left">{it}</button>
            ))}
          </div>
          {ans.msg && <p className="text-[13px] text-amber-200 mt-2">{ans.msg}</p>}
        </>
      );
    }
    return ans.msg ? <p className="text-[13px] text-amber-200 mt-2">{ans.msg}</p> : null;
  })();

  const controls = st && st.kind === 'measure' && !done ? (
    <Panel title="Calipers">
      <div className="flex items-center gap-3">
        <div className="flex flex-col gap-1.5">
          <KeyButton label="Select caliper 1" active={(ans.active ?? 1) === 1} onClick={() => set({ active: 1 })}>+1</KeyButton>
          <KeyButton label="Select caliper 2" active={ans.active === 2} onClick={() => set({ active: 2 })}>+2</KeyButton>
        </div>
        <div className="grid grid-cols-3 gap-1.5 ml-auto">
          <span />
          <KeyButton label="Nudge caliper up" onClick={() => nudge(0, -NUDGE)}><ArrowUp size={18} /></KeyButton>
          <span />
          <KeyButton label="Nudge caliper left" onClick={() => nudge(-NUDGE, 0)}><ArrowLeft size={18} /></KeyButton>
          <KeyButton label="Nudge caliper down" onClick={() => nudge(0, NUDGE)}><ArrowDown size={18} /></KeyButton>
          <KeyButton label="Nudge caliper right" onClick={() => nudge(NUDGE, 0)}><ArrowRight size={18} /></KeyButton>
        </div>
      </div>
      <div className="flex items-center justify-between mt-2">
        <p className="text-[12px] text-white/45">Tap the image to place the selected caliper.</p>
        <button onClick={() => set({ c1: undefined, c2: undefined, active: 1, msg: null })} className="text-[12px] text-white/60 flex items-center gap-1"><RotateCcw size={13} />Clear</button>
      </div>
    </Panel>
  ) : undefined;

  const tappable = !!st && !done && (st.kind === 'tap' || st.kind === 'measure');

  return (
    <LessonShell
      title={data.title}
      runner={runner}
      onBack={onBack}
      onRestart={() => { setS({}); setSeed(Math.floor(Math.random() * 1e9)); }}
      summary={data.summary}
      image={scene ? (
        <QuizCanvas scene={scene} labels={done} overlay={overlay} onTap={tappable ? onTap : undefined} onCallouts={onCallouts} />
      ) : null}
      taskExtra={taskExtra}
      controls={controls}
      // Only caliper steps have controls below the image; other quiz steps
      // scroll as one page so a tall answer list never gets pinned half off screen.
      pinned={!!controls}
    />
  );
}
