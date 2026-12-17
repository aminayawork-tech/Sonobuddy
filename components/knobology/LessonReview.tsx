'use client';

import { useEffect, useRef } from 'react';
import { renderScene, scenePx, sceneScale, type SceneSpec } from '@/components/imageGuide/engine';
import { LESSONS } from './registry';
import type { QuizLessonData, QuizStep } from './quiz';
import { ARTIFACTS_LESSON } from './lessons/artifacts';
import { WAVEFORMS_LESSON } from './lessons/waveforms';
import { STRUCTURES_LESSON } from './lessons/structures';
import { ECHOVIEWS_LESSON } from './lessons/echoviews';
import { MEASURE2_LESSON } from './lessons/measure2';
import { COLOR2_LESSON } from './lessons/color2';
import { OPTIMIZE2_LESSON } from './lessons/optimize2';
import { ORDER_LESSON } from './lessons/order';
import { TIRADS_LESSON } from './lessons/tirads';

/** Internal review (/try/guides/?p=lesson:<id>): every step's image with its answer drawn in magenta. */
const DATA: Record<string, QuizLessonData> = Object.fromEntries(
  [ARTIFACTS_LESSON, WAVEFORMS_LESSON, STRUCTURES_LESSON, ECHOVIEWS_LESSON, MEASURE2_LESSON, COLOR2_LESSON, OPTIMIZE2_LESSON, ORDER_LESSON, TIRADS_LESSON].map((d) => [d.id, d]),
);

function StepCanvas({ scene, step, labels }: { scene: SceneSpec; step: QuizStep; labels: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    renderScene(ctx, scene, { labels });
    ctx.strokeStyle = '#ff00ff'; ctx.lineWidth = 2;
    const circle = (at: [number, number], r: number, side?: 'L' | 'R') => {
      const p = scenePx(scene, at, side); if (!p) return;
      ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(4, r * sceneScale(scene, side)), 0, Math.PI * 2); ctx.stroke();
    };
    if (step.kind === 'tap') [step.target, ...(step.alsoTargets ?? [])].forEach((g) => circle(g.at, g.r, g.side));
    if (step.kind === 'measure') { circle(step.a, step.tol, step.side); circle(step.b, step.tol, step.side); }
  }, [scene, step, labels]);
  return <canvas ref={ref} width={800} height={600} className="w-full h-auto bg-black" />;
}

export function LessonReview({ id }: { id: string }) {
  const data = DATA[id];
  const entry = LESSONS.find((l) => l.id === id);
  if (!data) return <p className="p-4">Unknown lesson {id}</p>;
  return (
    <div className="min-h-screen bg-slate-100 p-3 max-w-lg mx-auto space-y-3">
      <h1 className="text-lg font-bold">{data.title} <span className="text-sm text-slate-500">({data.steps.length} steps{entry ? '' : ', not registered'})</span></h1>
      {data.steps.map((st, i) => (
        <section key={st.id} data-guide-card className="rounded-2xl bg-white overflow-hidden">
          <p className="px-3 py-2 text-[13px] font-semibold">{i + 1}. [{st.kind}] {st.title}: {st.prompt}</p>
          {st.scene && <StepCanvas scene={st.scene} step={st} labels />}
          {st.kind === 'choice' && st.reveal && <><p className="px-3 pt-2 text-[12px] font-semibold text-emerald-700">After correct answer:</p><StepCanvas scene={st.reveal} step={st} labels /></>}
          <div className="px-3 py-2 text-[12px] text-slate-600 space-y-1">
            {st.kind === 'choice' && <p><b>Options:</b> {st.options.map((o) => (o.id === st.answer ? `✅ ${o.label}` : o.label)).join(' · ')}</p>}
            {st.kind === 'order' && <p><b>Order:</b> {st.items.join(' → ')}</p>}
            <p><b>Hint:</b> {st.hint}</p>
            <p><b>Why:</b> {st.why}</p>
          </div>
        </section>
      ))}
    </div>
  );
}
