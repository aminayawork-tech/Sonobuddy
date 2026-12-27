'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Minus, Plus, RotateCcw, RotateCw, Snowflake } from 'lucide-react';
import { renderScene, scenePick, type Pt, type SceneSpec, type Shape } from '@/components/imageGuide/engine';
import { Choices, KeyButton, LessonShell, Panel, useLessonRunner, type LessonStep } from './LessonShell';

/*
 * Spectral Doppler setup on a carotid (CCA) long-axis view. The vessel slopes
 * 10° and the beam is steered 20°, so the true Doppler angle is 60°. The
 * displayed velocity follows the angle the learner sets with the cursor:
 * shown = true × cos(60°) ÷ cos(set angle).
 */

const STEER = 20;                 // beam steer (deg)
const VESSEL = 10;                // vessel slope (deg, down toward screen right)
const TRUE_PSV = 90, TRUE_EDV = 22;
const P0: Pt = [-2.4, 1.45], P1: Pt = [2.4, 1.45 + 4.8 * Math.tan((VESSEL * Math.PI) / 180)];
const R = 0.33;

interface S {
  gate: Pt;
  size: number;       // sample volume (mm)
  cursor: number;     // angle-correction cursor, degrees from horizontal
  baseline: number;   // 0 bottom … 1 top
  scale: number;      // scaleMax (cm/s): display covers 2 × scale
  frozen: boolean;
  answer: string | null;
}
const fresh = (): S => ({ gate: [0.2, 1.33], size: 4, cursor: 0, baseline: 0.5, scale: 150, frozen: false, answer: null });

const yAt = (x: number) => P0[1] + ((x - P0[0]) / (P1[0] - P0[0])) * (P1[1] - P0[1]);
/** Distance of the gate from the vessel centreline (cm). */
const offCentre = (g: Pt) => Math.abs(g[1] - yAt(g[0])) * Math.cos((VESSEL * Math.PI) / 180);
const centred = (s: S) => offCentre(s.gate) <= 0.09 && Math.abs(s.gate[0]) < 2;
const smallGate = (s: S) => s.size >= 1 && s.size <= 2;
/** Doppler angle the machine uses: between the beam and the cursor. */
const setAngle = (s: S) => {
  const beam = 90 - STEER;            // beam direction measured from horizontal (deg)
  let a = Math.abs(beam - s.cursor) % 180;
  if (a > 90) a = 180 - a;
  return a;
};
const angleOk = (s: S) => Math.abs(s.cursor - VESSEL) <= 3;
const shownPSV = (s: S) => TRUE_PSV * Math.cos((60 * Math.PI) / 180) / Math.cos((setAngle(s) * Math.PI) / 180);
const shownEDV = (s: S) => TRUE_EDV * Math.cos((60 * Math.PI) / 180) / Math.cos((setAngle(s) * Math.PI) / 180);
const top = (s: S) => 2 * s.scale * (1 - s.baseline);
const baselineOk = (s: S) => s.baseline <= 0.25;
const scaleOk = (s: S) => top(s) >= shownPSV(s) * 1.08 && top(s) <= shownPSV(s) * 1.7;

const STEPS: LessonStep<S>[] = [
  {
    id: 'gate', title: 'Gate',
    task: 'The sample gate is sitting on the near wall. Tap the middle of the CCA to move the gate into the centre of the flow.',
    hint: 'Tap halfway between the two bright walls of the vessel.',
    why: 'Flow is fastest and smoothest in the middle of the vessel. A gate on the wall picks up slow flow and wall noise.',
    done: centred,
  },
  {
    id: 'size', title: 'Gate size',
    task: 'The gate is 4 mm, almost as wide as the vessel, so it collects slow flow near the walls. That fills in the spectral window. Make it smaller.',
    hint: 'Tap Gate − until it reads 1.5–2 mm.',
    why: 'A small gate (about 1.5–2 mm) mid-stream gives a clean envelope with a clear window under the peak.',
    done: (s) => centred(s) && smallGate(s),
  },
  {
    id: 'angle', title: 'Angle',
    task: 'The angle cursor is flat, so the machine thinks the angle is 70° and the velocity reads too high. Rotate the cursor until it lines up with the vessel walls.',
    hint: 'Use the rotate buttons until the green cursor runs parallel to the walls. The angle should read 60°.',
    why: 'Velocity is calculated from the angle you set. Line the cursor up with the walls and keep the angle at 60° or less: errors grow fast above 60°.',
    done: (s) => centred(s) && smallGate(s) && angleOk(s),
  },
  {
    id: 'baseline', title: 'Baseline',
    task: 'All of the flow is toward the probe, but half the display sits below the baseline doing nothing. Move the baseline down.',
    hint: 'Tap Baseline ▼ until the baseline is near the bottom of the trace.',
    why: 'Dropping the baseline gives the forward flow more room, which also helps avoid aliasing.',
    done: (s) => angleOk(s) && baselineOk(s),
  },
  {
    id: 'scale', title: 'Scale',
    task: 'Now the waveform is tiny and hard to measure. Lower the scale until the waveform fills most of the display, without the peaks wrapping around.',
    hint: 'Tap Scale − a few times. If the peaks wrap to the bottom (aliasing), go back up one step.',
    why: 'Set the scale so the waveform fills about two-thirds of the display. Too high and it is tiny; too low and the peaks alias.',
    done: (s) => angleOk(s) && baselineOk(s) && scaleOk(s),
  },
  {
    id: 'freeze', title: 'Freeze',
    task: 'Clean envelope, clear window, correct angle and scale. Freeze the trace.',
    hint: 'Tap Freeze.',
    why: 'Freeze with 2–3 clean cycles on screen, then measure PSV at the top of systole and EDV just before the next upstroke.',
    done: (s) => s.frozen && scaleOk(s),
  },
  {
    id: 'quiz', title: 'Check',
    task: 'Your PSV reads about 90 cm/s at 60°. If you had left the cursor flat (70°), what would the machine have shown?',
    hint: 'A larger angle has a smaller cosine, so the machine divides by a smaller number.',
    why: 'About 130 cm/s: a 10° cursor error inflated the PSV by almost half, enough to change a stenosis grade. Always line up the cursor.',
    done: (s) => s.answer === 'high',
  },
];

/** The duplex image for a given setup (also used by the course). */
export const spectralScene = (patch: Partial<S>): SceneSpec => scene({ ...fresh(), ...patch });

function scene(s: S): SceneSpec {
  const vessel: Shape = { kind: 'tube', pts: [[P0[0] - 0.5, yAt(P0[0] - 0.5)], [P1[0] + 0.5, yAt(P1[0] + 0.5)]], radius: R, echo: 0.02, wall: { echo: 1.0, width: 0.09 }, flow: { dir: 1 } };
  const psv = shownPSV(s), edv = shownEDV(s);
  const broad = !centred(s) || !smallGate(s);
  return {
    probe: 'linear', depth: 3, width: 4, annotation: 'RT CCA PROX',
    shapes: [
      { kind: 'layer', top: 0, bottom: 0.12, echo: 1.0 },
      { kind: 'layer', top: 0.12, bottom: 0.7, echo: 0.27, texture: 'coarse' },
      { kind: 'layer', top: 0.7, bottom: 1.05, echo: 0.34, texture: 'striated' },
      vessel,
    ],
    color: { box: [-1.1, 0.85, 1.0, 2.3], steer: STEER },
    gate: { at: s.gate, vessel: s.cursor, steer: STEER, size: s.size / 10 },
    readouts: [`θ ${Math.round(setAngle(s))}°`, `SV ${s.size.toFixed(1)} mm`, `PSV ${Math.round(psv)}`, `EDV ${Math.round(edv)}`],
    spectral: {
      wave: 'cca', peak: psv, low: edv, scaleMax: s.scale, baseline: s.baseline,
      fill: broad ? 'broad' : 'laminar', beats: 3,
      marks: s.frozen ? [{ t: 2.1, label: 'PSV' }, { t: 2.985, label: 'EDV' }] : undefined,
    },
  };
}

function SpectralCanvas({ s, onTap }: { s: S; onTap?: (p: Pt) => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const spec = useMemo(() => scene(s), [s]);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    renderScene(ctx, spec, { labels: false });
    if (s.frozen) {
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
      ctx.fillText('❄ FROZEN', 8, 166);
    }
  }, [spec, s.frozen]);
  const handle = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onTap || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const hit = scenePick(spec, ((e.clientX - r.left) / r.width) * 400, ((e.clientY - r.top) / r.height) * 300);
    if (hit) onTap(hit.at);
  };
  return (
    <canvas ref={ref} width={800} height={600} onPointerDown={handle}
      style={{ maxWidth: 'min(100%, 400px)' }}
      className={`mx-auto h-auto max-h-[36vh] w-auto rounded-2xl bg-black block touch-none ${onTap ? 'cursor-crosshair' : ''}`}
      role="img" aria-label="Simulated carotid duplex image with a spectral Doppler trace. Tap the image to move the gate." />
  );
}

export default function SpectralLesson({ onBack }: { onBack: () => void }) {
  const [s, setS] = useState<S>(fresh);
  const runner = useLessonRunner('spectral', STEPS, s);
  const { ring, cur } = runner;
  // Changing anything unfreezes, as on a real machine.
  const set = (patch: Partial<S>) => setS((c) => ({ ...c, frozen: false, ...patch }));

  const aliasing = shownPSV(s) > top(s);

  return (
    <LessonShell
      title="Spectral Doppler setup"
      runner={runner}
      onBack={onBack}
      onRestart={() => setS(fresh())}
      summary="Gate mid-stream and small → cursor parallel to the wall (60° or less) → baseline down → scale to fill the display → freeze. That's the setup for any spectral Doppler image."
      image={<SpectralCanvas s={s} onTap={(p) => set({ gate: p })} />}
      taskExtra={
        cur?.id === 'quiz' ? (
          <>
            <Choices
              options={[{ id: 'same', label: 'About 90 cm/s' }, { id: 'high', label: 'About 130 cm/s' }, { id: 'low', label: 'About 60 cm/s' }]}
              value={s.answer as 'same' | 'high' | 'low' | null} correct="high"
              onPick={(v) => setS((c) => ({ ...c, answer: v }))} />
            {s.answer && s.answer !== 'high' && <p className="text-[13px] text-red-300 mt-2">Not quite. With the cursor flat the set angle is 70°, and cos 70° is much smaller than cos 60°.</p>}
          </>
        ) : aliasing && cur?.id === 'scale' ? (
          <p className="text-[13px] text-amber-200 mt-2">The peaks are wrapping around to the bottom: that&apos;s aliasing. Raise the scale a step.</p>
        ) : null
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Panel title="Gate size" value={`${s.size.toFixed(1)} mm`} ring={ring('size')}>
              <div className="flex gap-1.5">
                <KeyButton label="Gate size decrease" className="flex-1" onClick={() => set({ size: Math.max(0.5, +(s.size - 0.5).toFixed(1)) })}><Minus size={18} /></KeyButton>
                <KeyButton label="Gate size increase" className="flex-1" onClick={() => set({ size: Math.min(6, +(s.size + 0.5).toFixed(1)) })}><Plus size={18} /></KeyButton>
              </div>
            </Panel>
            <Panel title="Angle" value={`${Math.round(setAngle(s))}°`} ring={ring('angle')}>
              <div className="flex gap-1.5">
                <KeyButton label="Rotate cursor counterclockwise" className="flex-1" onClick={() => set({ cursor: s.cursor - 2 })}><RotateCcw size={18} /></KeyButton>
                <KeyButton label="Rotate cursor clockwise" className="flex-1" onClick={() => set({ cursor: s.cursor + 2 })}><RotateCw size={18} /></KeyButton>
              </div>
            </Panel>
            <Panel title="Baseline" ring={ring('baseline')}>
              <div className="flex gap-1.5">
                <KeyButton label="Baseline up" className="flex-1" onClick={() => set({ baseline: Math.min(0.9, +(s.baseline + 0.1).toFixed(2)) })}><ArrowUp size={18} /></KeyButton>
                <KeyButton label="Baseline down" className="flex-1" onClick={() => set({ baseline: Math.max(0.1, +(s.baseline - 0.1).toFixed(2)) })}><ArrowDown size={18} /></KeyButton>
              </div>
            </Panel>
            <Panel title="Scale" value={`±${s.scale}`} ring={ring('scale')}>
              <div className="flex gap-1.5">
                <KeyButton label="Scale decrease" className="flex-1" onClick={() => set({ scale: Math.max(20, s.scale - 10) })}><Minus size={18} /></KeyButton>
                <KeyButton label="Scale increase" className="flex-1" onClick={() => set({ scale: Math.min(250, s.scale + 10) })}><Plus size={18} /></KeyButton>
              </div>
            </Panel>
          </div>
          <div className={`rounded-2xl p-3 bg-black/25 flex items-center justify-between ${ring('gate')}`}>
            <span className="text-[12px] font-bold uppercase tracking-wide text-white/70">Gate position</span>
            <span className="text-[12px] text-white/50">Tap the image to move it</span>
          </div>
          <Panel title="Freeze" ring={ring('freeze')}>
            <KeyButton label="Freeze" active={s.frozen} className="w-full" onClick={() => setS((c) => ({ ...c, frozen: !c.frozen }))}><Snowflake size={18} /></KeyButton>
          </Panel>
        </>
      }
    />
  );
}
