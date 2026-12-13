'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lightbulb, Minus, Plus, Snowflake, ChevronUp, ChevronDown, RotateCcw } from 'lucide-react';

/**
 * Knobology Trainer — prototype of one lesson ("Optimize a gallbladder
 * image"). The ultrasound image is simulated live on a canvas: a curved
 * (abdominal) sector showing liver, gallbladder, portal vein and diaphragm,
 * with speckle, depth attenuation, gain, TGC, depth and focus all affecting
 * the picture the way they do on a real machine. Generic controls only; no
 * manufacturer layout or branding.
 */

// ── Simulation constants ────────────────────────────────────────────────────
const MAX_DEPTH = 20;            // cm represented in the tissue map
const NR = 260;                  // tissue map rows (depth)
const NA = 180;                  // tissue map columns (lateral)
const HALF_ANGLE = 0.62;         // sector half-angle (rad)
const PROBE_R = 3.2;             // curvilinear probe radius (cm)
const ATTEN = 0.095;             // per-cm attenuation the TGC must undo
const GB = { r: 6.4, a: 0.08, rr: 1.55, ra: 0.33 };   // gallbladder (depth cm, lateral, radii)
const PV = { r: 9.6, a: -0.42, rad: 0.55 };           // portal vein
const LIVER = 0.45;
const TGC_BANDS = 6;

const START = { depth: 20, gain: 0.22, tgc: [1, 1, 1, 0.75, 0.6, 0.55], focus: 15 };

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** Echogenicity of tissue at depth r (cm), lateral a (−1…1). */
function tissue(r: number, a: number): number {
  if (r < 0.35) return 1.1;                                   // skin
  if (r < 1.4) return 0.32 + 0.18 * Math.sin(r * 23 + a * 4); // subcutaneous layers
  if (r < 1.65) return 0.85;                                  // liver capsule
  const gbd = ((r - GB.r) / GB.rr) ** 2 + ((a - GB.a) / GB.ra) ** 2;
  if (gbd < 1) return 0.015;                                  // bile: anechoic
  if (gbd < 1.18) return 0.95;                                // gallbladder wall
  const pvd = Math.hypot((r - PV.r) / PV.rad, (a - PV.a) / (PV.rad / 4.2));
  if (pvd < 1) return 0.03;
  if (pvd < 1.25) return 0.9;                                 // bright portal walls
  const diaphragm = 14.2 + 1.1 * a * a;
  if (Math.abs(r - diaphragm) < 0.28) return 1.25;
  if (r > diaphragm) return 0.18;                             // beyond the diaphragm
  let v = LIVER;
  // posterior acoustic enhancement behind the gallbladder
  if (r > GB.r && Math.abs(a - GB.a) < GB.ra * 0.85) v *= 1.45;
  return v;
}

function buildMaps() {
  const rand = rng(42);
  const sharp = new Float32Array(NR * NA);
  for (let i = 0; i < NR; i++) {
    const r = (i / NR) * MAX_DEPTH;
    for (let j = 0; j < NA; j++) {
      const a = (j / (NA - 1)) * 2 - 1;
      const speckle = -Math.log(Math.max(1e-4, rand())) * 0.85 + 0.15; // Rayleigh-like
      sharp[i * NA + j] = tissue(r, a) * speckle;
    }
  }
  // Blurred copy: what tissue looks like away from the focal zone.
  const blur = new Float32Array(NR * NA);
  const k = 3;
  for (let i = 0; i < NR; i++) {
    for (let j = 0; j < NA; j++) {
      let s = 0, n = 0;
      for (let di = -1; di <= 1; di++) for (let dj = -k; dj <= k; dj++) {
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && ii < NR && jj >= 0 && jj < NA) { s += sharp[ii * NA + jj]; n++; }
      }
      blur[i * NA + j] = s / n;
    }
  }
  return { sharp, blur };
}

function tgcAt(tgc: number[], frac: number): number {
  const x = Math.min(TGC_BANDS - 1, Math.max(0, frac * TGC_BANDS - 0.5));
  const i = Math.floor(x), t = x - i;
  return tgc[i] * (1 - t) + tgc[Math.min(TGC_BANDS - 1, i + 1)] * t;
}

/** Average displayed brightness of liver at a given depth (what the eye judges). */
function liverBrightness(depth: number, gain: number, tgc: number[], r: number) {
  return LIVER * Math.exp(-ATTEN * r) * gain * tgcAt(tgc, r / depth);
}

// ── Lesson ──────────────────────────────────────────────────────────────────
type Ctl = { depth: number; gain: number; tgc: number[]; focus: number; frozen: boolean };
interface Step { id: string; title: string; task: string; hint: string; done: (c: Ctl) => boolean; why: string }

const midR = (d: number) => Math.min(d * 0.5, 13);
const farR = (d: number) => Math.min(d * 0.85, 13.8);

const STEPS: Step[] = [
  {
    id: 'depth', title: 'Depth',
    task: 'The gallbladder looks tiny at the top. Decrease the Depth so the gallbladder and the liver behind it fill the screen.',
    hint: 'Tap Depth − until the depth reads about 10–13 cm.',
    why: 'Too much depth wastes the screen and lowers resolution. Set it just deep enough to see what you need.',
    done: (c) => c.depth >= 9.5 && c.depth <= 13,
  },
  {
    id: 'gain', title: 'Gain',
    task: 'The whole image is too dark. Turn up the overall Gain until the liver looks a medium gray.',
    hint: 'Drag the Gain slider to the right. Stop when the liver is mid-gray, not white.',
    why: 'Gain brightens every depth equally. Too little hides findings; too much washes out the anechoic gallbladder.',
    done: (c) => { const b = liverBrightness(c.depth, c.gain, c.tgc, midR(c.depth)); return b >= 0.2 && b <= 0.42; },
  },
  {
    id: 'tgc', title: 'TGC',
    task: 'The bottom of the image is still darker than the top. Slide the lower TGC sliders to the right to even it out.',
    hint: 'The bottom 2–3 TGC sliders control the far field. Move them right until the deep liver matches the middle.',
    why: 'Sound weakens as it travels deeper. TGC (time gain compensation) adds gain only at certain depths to keep the image even.',
    done: (c) => {
      const m = liverBrightness(c.depth, c.gain, c.tgc, midR(c.depth));
      const f = liverBrightness(c.depth, c.gain, c.tgc, farR(c.depth));
      return m > 0 && f / m >= 0.75 && f / m <= 1.3;
    },
  },
  {
    id: 'focus', title: 'Focus',
    task: 'The focal zone (the ▸ marker on the right) is too deep. Move the Focus up to the level of the gallbladder.',
    hint: 'Tap Focus ▲ until the marker lines up with the middle of the gallbladder.',
    why: 'The beam is narrowest at the focus, so detail is sharpest there. Put it at, or just below, your area of interest.',
    done: (c) => Math.abs(c.focus - GB.r) <= 1.1 && c.focus < c.depth,
  },
  {
    id: 'freeze', title: 'Freeze',
    task: 'Great image! Freeze it so you can measure and save it.',
    hint: 'Tap the Freeze button.',
    why: 'Freeze holds the image (and the last few seconds of cine) so you can measure, annotate and store it.',
    done: (c) => c.frozen,
  },
];

// ── Canvas ──────────────────────────────────────────────────────────────────
function UltrasoundCanvas({ ctl, maps }: { ctl: Ctl; maps: { sharp: Float32Array; blur: Float32Array } }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [tick, setTick] = useState(0);

  // "Live" imaging: speckle shimmers slightly until frozen.
  useEffect(() => {
    if (ctl.frozen) return;
    const t = setInterval(() => setTick((n) => n + 1), 140);
    return () => clearInterval(t);
  }, [ctl.frozen]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const W = c.width, H = c.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(W, H);
    const d = ctl.depth;
    const top = 26; // px above the image for the probe footprint
    const scale = (H - top - 6) / d; // px per cm
    const jitter = ctl.frozen ? 0 : (tick % 3) - 1;
    for (let py = 0; py < H; py++) {
      const yc = (py - top) / scale;
      for (let px = 0; px < W; px++) {
        const o = (py * W + px) * 4;
        const xc = (px - W / 2) / scale;
        const R = Math.hypot(xc, yc + PROBE_R);
        const r = R - PROBE_R;
        const th = Math.atan2(xc, yc + PROBE_R);
        if (r < 0 || r > d || Math.abs(th) > HALF_ANGLE) {
          img.data[o] = img.data[o + 1] = img.data[o + 2] = 0; img.data[o + 3] = 255; continue;
        }
        const a = th / HALF_ANGLE;
        const i = Math.min(NR - 1, Math.floor((r / MAX_DEPTH) * NR));
        const j = Math.min(NA - 1, Math.max(0, Math.floor(((a + 1) / 2) * (NA - 1)) + jitter));
        const w = Math.min(0.85, Math.abs(r - ctl.focus) / 3.2);
        const echo = maps.sharp[i * NA + j] * (1 - w) + maps.blur[i * NA + j] * w;
        const I = echo * Math.exp(-ATTEN * r) * ctl.gain * tgcAt(ctl.tgc, r / d);
        const v = Math.round(255 * Math.min(1, Math.pow(Math.max(0, I), 0.72)));
        img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Overlays: depth scale ticks, focus marker, labels.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '11px system-ui, sans-serif';
    for (let cm = 0; cm <= d; cm++) {
      const y = top + cm * scale;
      ctx.fillRect(W - 10, y, cm % 5 === 0 ? 8 : 4, 1);
    }
    const fy = top + Math.min(ctl.focus, d) * scale;
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(W - 14, fy); ctx.lineTo(W - 24, fy - 6); ctx.lineTo(W - 24, fy + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('ABD · Gallbladder', 8, 15);
    ctx.textAlign = 'right';
    ctx.fillText(`D ${d.toFixed(1)} cm   G ${Math.round(ctl.gain * 100)}`, W - 8, 15);
    ctx.textAlign = 'left';
    if (ctl.frozen) {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('❄ FROZEN', 8, H - 10);
    }
  }, [ctl, maps, tick]);

  return <canvas ref={ref} width={380} height={340} className="mx-auto h-auto max-h-[36vh] w-auto max-w-full rounded-2xl bg-black block" aria-label="Simulated ultrasound image of the liver and gallbladder" />;
}

// ── Page ────────────────────────────────────────────────────────────────────
export default function KnobologyPrototype() {
  const maps = useMemo(buildMaps, []);
  const [ctl, setCtl] = useState<Ctl>({ ...START, tgc: [...START.tgc], frozen: false });
  const [step, setStep] = useState(0);
  const [hint, setHint] = useState(false);
  const [hints, setHints] = useState(0);
  const [startedAt] = useState(() => Date.now());
  const [finishedAt, setFinishedAt] = useState<number | null>(null);

  const cur = STEPS[step];
  const stepDone = cur ? cur.done(ctl) : true;
  const finished = step >= STEPS.length;

  // Advance a moment after the current step's goal is met.
  useEffect(() => {
    if (!cur || !stepDone) return;
    const t = setTimeout(() => {
      setHint(false);
      if (step + 1 >= STEPS.length) setFinishedAt(Date.now());
      setStep((s) => s + 1);
    }, 1100);
    return () => clearTimeout(t);
  }, [cur, stepDone, step]);

  const set = (patch: Partial<Ctl>) => setCtl((c) => ({ ...c, ...patch, frozen: patch.frozen ?? (cur?.id === 'freeze' ? c.frozen : false) }));
  const restart = () => {
    setCtl({ ...START, tgc: [...START.tgc], frozen: false });
    setStep(0); setHint(false); setHints(0); setFinishedAt(null);
  };
  const secs = finishedAt ? Math.round((finishedAt - startedAt) / 1000) : 0;
  const highlight = (id: string) => (cur?.id === id ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-slate-900' : '');

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-md mx-auto px-4 pt-4 pb-10">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">Knobology Trainer · Prototype</p>
            <h1 className="text-[20px] font-black tracking-tight">Optimize a gallbladder image</h1>
          </div>
          <button onClick={restart} aria-label="Restart" className="p-2 rounded-full bg-white/10 active:bg-white/20"><RotateCcw size={18} /></button>
        </div>

        {/* Image and current task stay pinned while the controls scroll underneath */}
        <div className="sticky top-0 z-10 -mx-4 px-4 pt-2 pb-3 bg-slate-950/95 backdrop-blur">
        {/* Progress */}
        <div className="flex gap-1.5 mb-2">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex-1">
              <div className={`h-1.5 rounded-full ${i < step ? 'bg-emerald-400' : i === step ? 'bg-sky-400' : 'bg-white/15'}`} />
              <p className={`text-[10px] mt-1 text-center ${i === step ? 'text-sky-300 font-semibold' : 'text-white/40'}`}>{s.title}</p>
            </div>
          ))}
        </div>

        <UltrasoundCanvas ctl={ctl} maps={maps} />

        {/* Task card */}
        {!finished ? (
          <div className={`mt-2 rounded-2xl px-3.5 py-3 border ${stepDone ? 'bg-emerald-500/15 border-emerald-400/40' : 'bg-white/[0.06] border-white/10'}`}>
            <p className="text-[11px] font-bold uppercase tracking-wide text-sky-300 mb-1">Step {step + 1} of {STEPS.length} · {cur.title}</p>
            {stepDone ? (
              <p className="text-[14px] font-semibold flex items-start gap-2 text-emerald-300"><Check size={18} className="shrink-0 mt-0.5" /><span>Nice! {cur.why}</span></p>
            ) : (
              <>
                <p className="text-[14px] leading-snug">{cur.task}</p>
                {hint ? (
                  <p className="text-[13px] text-amber-200 mt-2 flex gap-1.5"><Lightbulb size={15} className="shrink-0 mt-0.5" />{cur.hint}</p>
                ) : (
                  <button onClick={() => { setHint(true); setHints((h) => h + 1); }} className="mt-2 text-[13px] text-white/60 underline underline-offset-2">Show a hint</button>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="mt-3 rounded-2xl p-5 bg-emerald-500/15 border border-emerald-400/40 text-center">
            <p className="text-[22px] font-black">Lesson complete 🎉</p>
            <p className="text-white/80 text-[14px] mt-1">Finished in {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')} with {hints} hint{hints === 1 ? '' : 's'}.</p>
            <p className="text-white/60 text-[13px] mt-3 leading-relaxed">Depth → Gain → TGC → Focus → Freeze is the same order you&apos;ll use on any machine. Next lessons: measuring, color Doppler and presets.</p>
            <button onClick={restart} className="mt-4 rounded-full bg-white text-slate-900 font-bold px-5 py-2.5 text-[14px]">Try again</button>
          </div>
        )}

        </div>

        {/* Control panel */}
        <div className="mt-2 rounded-3xl bg-gradient-to-b from-slate-800 to-slate-900 border border-white/10 p-4 space-y-4">
          <div className={`rounded-2xl p-3 bg-black/25 ${highlight('gain')}`}>
            <div className="flex justify-between text-[12px] mb-1.5"><span className="font-bold uppercase tracking-wide text-white/70">Gain</span><span className="tabular-nums text-white/60">{Math.round(ctl.gain * 100)}</span></div>
            <input type="range" min={0.1} max={2.5} step={0.05} value={ctl.gain} onChange={(e) => set({ gain: Number(e.target.value) })} className="w-full accent-sky-400" aria-label="Gain" />
          </div>

          <div className={`rounded-2xl p-3 bg-black/25 ${highlight('tgc')}`}>
            <div className="flex justify-between text-[12px] mb-1"><span className="font-bold uppercase tracking-wide text-white/70">TGC</span><span className="text-white/40">near ↓ far</span></div>
            <div className="space-y-1">
              {ctl.tgc.map((v, i) => (
                <input key={i} type="range" min={0.3} max={2.2} step={0.05} value={v}
                  onChange={(e) => { const t = [...ctl.tgc]; t[i] = Number(e.target.value); set({ tgc: t }); }}
                  className="w-full h-4 accent-slate-300" aria-label={`TGC band ${i + 1} of ${TGC_BANDS}`} />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className={`rounded-2xl p-2 bg-black/25 text-center ${highlight('depth')}`}>
              <p className="text-[11px] font-bold uppercase tracking-wide text-white/70 mb-1.5">Depth</p>
              <div className="flex justify-center gap-1.5">
                <button onClick={() => set({ depth: Math.max(4, ctl.depth - 1) })} aria-label="Depth decrease" className="w-10 h-10 rounded-xl bg-white/10 active:bg-white/25 flex items-center justify-center"><Minus size={18} /></button>
                <button onClick={() => set({ depth: Math.min(MAX_DEPTH, ctl.depth + 1) })} aria-label="Depth increase" className="w-10 h-10 rounded-xl bg-white/10 active:bg-white/25 flex items-center justify-center"><Plus size={18} /></button>
              </div>
            </div>
            <div className={`rounded-2xl p-2 bg-black/25 text-center ${highlight('focus')}`}>
              <p className="text-[11px] font-bold uppercase tracking-wide text-white/70 mb-1.5">Focus</p>
              <div className="flex justify-center gap-1.5">
                <button onClick={() => set({ focus: Math.max(1, ctl.focus - 0.5) })} aria-label="Focus up" className="w-10 h-10 rounded-xl bg-white/10 active:bg-white/25 flex items-center justify-center"><ChevronUp size={18} /></button>
                <button onClick={() => set({ focus: Math.min(ctl.depth, ctl.focus + 0.5) })} aria-label="Focus down" className="w-10 h-10 rounded-xl bg-white/10 active:bg-white/25 flex items-center justify-center"><ChevronDown size={18} /></button>
              </div>
            </div>
            <div className={`rounded-2xl p-2 bg-black/25 text-center ${highlight('freeze')}`}>
              <p className="text-[11px] font-bold uppercase tracking-wide text-white/70 mb-1.5">Freeze</p>
              <button onClick={() => setCtl((c) => ({ ...c, frozen: !c.frozen }))} aria-label="Freeze" className={`w-full h-10 rounded-xl flex items-center justify-center ${ctl.frozen ? 'bg-sky-500' : 'bg-white/10 active:bg-white/25'}`}><Snowflake size={18} /></button>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-white/35 text-center mt-4 leading-relaxed">
          Simulated image for practice. Controls are generic; real machines label and place them differently.
        </p>
      </div>
    </div>
  );
}
