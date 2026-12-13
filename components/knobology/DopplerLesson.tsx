'use client';

import { useCallback, useState } from 'react';
import { Minus, Plus, Snowflake } from 'lucide-react';
import { GB, PV, fromPolar, hash, optimizedBMode, pvDist, velColor, type BMode, type Geometry, type Rgb } from './sim';
import { Choices, KeyButton, LessonShell, Panel, UsCanvas, useLessonRunner, type LessonStep, type TapPoint } from './LessonShell';

interface S {
  b: BMode;
  colorOn: boolean;
  box: { r: number; a: number };
  scale: number;   // cm/s at the ends of the colour bar (PRF)
  cgain: number;   // colour gain
  answer: 'toward' | 'away' | null;
}

const BOX_R = 1.4;   // half-height of the colour box along the beam (cm)
const BOX_A = 0.3;   // half-width across the sector (−1…1 units)
const VPEAK = 22;    // portal vein centre-stream velocity toward the probe (cm/s)
const NOISE = 2.3;   // colour gain above which noise appears in tissue

const fresh = (): S => ({ b: optimizedBMode(13, PV.r), colorOn: false, box: { r: GB.r, a: GB.a }, scale: 8, cgain: 0.7, answer: null });
const boxOnVessel = (s: S) => Math.abs(s.box.r - PV.r) <= BOX_R - 0.55 && Math.abs(s.box.a - PV.a) <= BOX_A - 0.12;

const STEPS: LessonStep<S>[] = [
  {
    id: 'color', title: 'Color',
    task: 'Turn on color Doppler to check flow in the portal vein (the larger black tube on the left).',
    hint: 'Tap the Color button.',
    why: 'Color shows the direction and speed of blood flow on top of the gray-scale image.',
    done: (s) => s.colorOn,
  },
  {
    id: 'box', title: 'Box',
    task: 'The color box is sitting on the gallbladder. Tap the portal vein to move the box over it.',
    hint: 'Tap the middle of the larger black tube on the left side, below the gallbladder.',
    why: 'Keep the color box just big enough to cover the vessel. A bigger box lowers the frame rate.',
    done: (s) => s.colorOn && boxOnVessel(s),
  },
  {
    id: 'scale', title: 'Scale',
    task: 'See the mix of red, yellow and blue in the middle of the vein? That\'s aliasing. Raise the Scale until the vein fills with one color.',
    hint: 'Tap Scale + until the color in the vein stops wrapping into blue (around 24–40 cm/s here).',
    why: 'Aliasing happens when flow is faster than the scale (PRF) can show. Too high a scale and slow flow disappears, so set it just above the flow speed.',
    done: (s) => s.colorOn && boxOnVessel(s) && s.scale >= 24 && s.scale <= 40,
  },
  {
    id: 'cgain', title: 'Color gain',
    task: 'The color doesn\'t reach the vessel walls. Turn up Color gain until speckles of color appear in the liver, then back off until they just disappear.',
    hint: 'Push Color gain right until color noise shows up outside the vein, then bring it back a little.',
    why: 'Set color gain just below where noise appears. Too low misses slow flow (and can mimic a clot); too high paints color where there is no flow.',
    done: (s) => s.colorOn && boxOnVessel(s) && s.scale >= 24 && s.scale <= 40 && s.cgain >= 1.7 && s.cgain <= NOISE,
  },
  {
    id: 'direction', title: 'Direction',
    task: 'The vein is red. Look at the color bar on the left: is flow going toward or away from the probe?',
    hint: 'The color at the top of the bar is flow toward the probe; the bottom is flow away.',
    why: 'Here red means toward the probe. Always read the color bar, because it can be inverted.',
    done: (s) => s.answer === 'toward',
  },
  {
    id: 'freeze', title: 'Freeze',
    task: 'Clean color fill, no aliasing, no noise. Freeze and save it.',
    hint: 'Tap Freeze.',
    why: 'This is the image that documents normal flow in the portal vein.',
    done: (s) => s.b.frozen,
  },
];

export default function DopplerLesson({ onBack }: { onBack: () => void }) {
  const [s, setS] = useState<S>(fresh);
  const runner = useLessonRunner('doppler', STEPS, s);
  const { ring, cur } = runner;

  // Changing a control unfreezes, as on a real machine.
  const set = (patch: Partial<S>) => setS((c) => ({ ...c, ...patch, b: { ...c.b, frozen: false } }));

  const color = useCallback((r: number, a: number, t: number): Rgb | null => {
    if (!s.colorOn || Math.abs(r - s.box.r) > BOX_R || Math.abs(a - s.box.a) > BOX_A) return null;
    const d = pvDist(r, a);
    const ci = Math.floor(r * 30), cj = Math.floor(a * 260);
    if (d < 1) {
      const prof = 1 - d * d;                                  // laminar: fastest in the middle
      if (s.cgain * (0.3 + 0.7 * prof) < 0.5) return null;     // too little gain to detect the slow edges
      let v = VPEAK * prof * (1 + 0.08 * Math.sin(t * 0.6));
      if (v < s.scale * 0.08) return null;                     // wall filter removes the slowest flow
      v = ((v + s.scale) % (2 * s.scale)) - s.scale;           // aliasing: wraps past the scale
      return velColor(v / s.scale);
    }
    if (hash(ci, cj, t) * s.cgain > NOISE) return velColor(hash(cj, ci, t + 7) * 2 - 1); // colour noise
    return null;
  }, [s.colorOn, s.box, s.scale, s.cgain]);

  const overlay = useCallback((ctx: CanvasRenderingContext2D, g: Geometry) => {
    if (!s.colorOn) return;
    // Colour box: follows the sector's shape (two arcs, two radial sides).
    const pts: { px: number; py: number }[] = [];
    const r0 = s.box.r - BOX_R, r1 = s.box.r + BOX_R, a0 = s.box.a - BOX_A, a1 = s.box.a + BOX_A;
    for (let k = 0; k <= 16; k++) { const w = fromPolar(r0, a0 + ((a1 - a0) * k) / 16); pts.push(g.toPx(w.x, w.y)); }
    for (let k = 0; k <= 16; k++) { const w = fromPolar(r1, a1 - ((a1 - a0) * k) / 16); pts.push(g.toPx(w.x, w.y)); }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    pts.forEach((p, k) => (k ? ctx.lineTo(p.px, p.py) : ctx.moveTo(p.px, p.py)));
    ctx.closePath(); ctx.stroke();

    // Colour bar with scale labels.
    const x = 8, y0 = 34, h = 96;
    for (let k = 0; k < h; k++) {
      const [R, G, B] = velColor(1 - (2 * k) / (h - 1));
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(x, y0 + k, 9, 1);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.9)'; ctx.fillRect(x, y0 + h / 2, 9, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(`+${s.scale}`, x + 13, y0 + 8);
    ctx.fillText(`−${s.scale}`, x + 13, y0 + h);
    ctx.fillText('cm/s', x + 13, y0 + h / 2 + 4);
  }, [s.colorOn, s.box, s.scale]);

  const onTap = (p: TapPoint) => {
    if (!s.colorOn || p.r < 0) return;
    set({ box: { r: Math.min(s.b.depth - BOX_R, Math.max(BOX_R + 1, p.r)), a: Math.min(1 - BOX_A, Math.max(-1 + BOX_A, p.a)) } });
  };

  return (
    <LessonShell
      title="Color Doppler: portal vein"
      runner={runner}
      onBack={onBack}
      onRestart={() => setS(fresh())}
      summary="Box over the vessel → Scale just above the flow → Color gain just below the noise → read the color bar. That's the routine for any color Doppler image."
      image={<UsCanvas b={s.b} label="ABD · Portal vein" color={color} overlay={overlay} onTap={onTap} ariaLabel="Simulated ultrasound image of the liver and portal vein with color Doppler. Tap to move the color box." />}
      taskExtra={cur?.id === 'direction' ? (
        <>
          <Choices options={[{ id: 'toward', label: 'Toward the probe' }, { id: 'away', label: 'Away from the probe' }]} value={s.answer} correct="toward" onPick={(v) => setS({ ...s, answer: v })} />
          {s.answer === 'away' && <p className="text-[13px] text-red-300 mt-2">Check the bar again: red sits at the top, the positive (toward) end.</p>}
        </>
      ) : null}
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Panel title="Color" ring={ring('color')}>
              <KeyButton label="Color Doppler" active={s.colorOn} className="w-full" onClick={() => set({ colorOn: !s.colorOn })}>{s.colorOn ? 'On' : 'Off'}</KeyButton>
            </Panel>
            <Panel title="Scale" value={`${s.scale} cm/s`} ring={ring('scale')}>
              <div className="flex gap-1.5">
                <KeyButton label="Scale decrease" className="flex-1" onClick={() => set({ scale: Math.max(4, s.scale - 2) })}><Minus size={18} /></KeyButton>
                <KeyButton label="Scale increase" className="flex-1" onClick={() => set({ scale: Math.min(80, s.scale + 2) })}><Plus size={18} /></KeyButton>
              </div>
            </Panel>
          </div>
          <Panel title="Color gain" value={Math.round(s.cgain * 30)} ring={ring('cgain')}>
            <input type="range" min={0.2} max={3.5} step={0.05} value={s.cgain} onChange={(e) => set({ cgain: Number(e.target.value) })} className="w-full accent-red-400" aria-label="Color gain" />
          </Panel>
          <div className={`rounded-2xl p-3 bg-black/25 flex items-center justify-between ${ring('box')}`}>
            <span className="text-[12px] font-bold uppercase tracking-wide text-white/70">Color box</span>
            <span className="text-[12px] text-white/50">Tap the image to move it</span>
          </div>
          <Panel title="Freeze" ring={ring('freeze')}>
            <KeyButton label="Freeze" active={s.b.frozen} className="w-full" onClick={() => setS({ ...s, b: { ...s.b, frozen: !s.b.frozen } })}><Snowflake size={18} /></KeyButton>
          </Panel>
        </>
      }
    />
  );
}
