'use client';

import { useEffect, useRef, useState } from 'react';
import { rng } from './sim';
import { LessonShell, useLessonRunner, type LessonStep } from './LessonShell';

export type Probe = 'curvi' | 'linear' | 'phased' | 'endo';
type Preset = 'abdomen' | 'smallparts' | 'vascular' | 'cardiac' | 'obgyn' | 'msk';
type Picks = Record<string, { probe?: Probe; preset?: Preset }>;

const PROBES: { id: Probe; name: string; freq: string; about: string; icon: string }[] = [
  { id: 'curvi', name: 'Curvilinear', freq: '~1–6 MHz', about: 'Low frequency, deep penetration, wide field of view. Abdomen and OB.', icon: 'M9 2h6v6h3v6a6 4.5 0 0 1-12 0V8h3z' },
  { id: 'linear', name: 'Linear', freq: '~4–15 MHz', about: 'High frequency, fine detail, shallow. Thyroid, vessels, breast, MSK.', icon: 'M9 2h6v8h4v9H5v-9h4z' },
  { id: 'phased', name: 'Phased array', freq: '~1–5 MHz', about: 'Small footprint that fits between the ribs. The heart.', icon: 'M9.5 2h5v10h2v8h-9v-8h2z' },
  { id: 'endo', name: 'Endocavitary', freq: '~5–9 MHz', about: 'High frequency from up close. Transvaginal pelvis and early OB.', icon: 'M9.5 2h5v6h-1.5v13a1 1 0 0 1-2 0V8H9.5z' },
];
const PRESETS: { id: Preset; name: string }[] = [
  { id: 'abdomen', name: 'Abdomen' }, { id: 'smallparts', name: 'Small parts' }, { id: 'vascular', name: 'Vascular' },
  { id: 'cardiac', name: 'Cardiac' }, { id: 'obgyn', name: 'OB/GYN' }, { id: 'msk', name: 'MSK' },
];

const SCENARIOS: { id: string; title: string; task: string; probe: Probe; preset: Preset; hint: string; why: string }[] = [
  {
    id: 'ruq', title: 'RUQ', probe: 'curvi', preset: 'abdomen',
    task: 'Adult with right upper quadrant pain. You need to see the gallbladder and liver.',
    hint: 'The liver and gallbladder are several centimeters deep, so you need penetration and a wide view.',
    why: 'Deep abdominal organs need a low-frequency curvilinear probe for penetration and a wide field of view.',
  },
  {
    id: 'thyroid', title: 'Thyroid', probe: 'linear', preset: 'smallparts',
    task: 'Thyroid nodule follow-up.',
    hint: 'The thyroid sits just under the skin. Pick the probe with the most detail, and the preset for superficial organs.',
    why: 'Superficial structures get a high-frequency linear probe for the best detail. The thyroid usually lives under Small parts.',
  },
  {
    id: 'carotid', title: 'Carotid', probe: 'linear', preset: 'vascular',
    task: 'Carotid duplex for a patient with a recent TIA.',
    hint: 'The carotids are shallow, and you will be using Doppler on arteries.',
    why: 'Linear probe for superficial vessels. The vascular preset sets up Doppler scale, wall filter and angle correction for arteries.',
  },
  {
    id: 'echo', title: 'Echo', probe: 'phased', preset: 'cardiac',
    task: 'Adult transthoracic echocardiogram.',
    hint: 'You have to image through the small gaps between the ribs, and the heart moves fast.',
    why: 'A phased array\'s small footprint fits between the ribs, and the cardiac preset gives a high frame rate.',
  },
  {
    id: 'tv', title: 'Early OB', probe: 'endo', preset: 'obgyn',
    task: 'Early pregnancy, about 7 weeks. The ordering provider asked for a transvaginal exam.',
    hint: 'Transvaginal means the probe goes inside, close to the uterus.',
    why: 'Being close to the uterus lets the endocavitary probe use a higher frequency for detail. OB presets start with conservative output settings (ALARA).',
  },
  {
    id: 'dvt', title: 'DVT', probe: 'linear', preset: 'vascular',
    task: 'Leg swelling. Rule out DVT in the femoral and popliteal veins.',
    hint: 'You will compress the veins and use Doppler. Most leg veins are within a few centimeters of the skin.',
    why: 'Linear probe and vascular preset for vein compression and Doppler. In a large leg or deep calf veins, switch to a curvilinear probe.',
  },
];

const STEPS: LessonStep<Picks>[] = SCENARIOS.map((sc) => ({
  id: sc.id, title: sc.title, task: sc.task, hint: sc.hint, why: sc.why,
  done: (p) => p[sc.id]?.probe === sc.probe && p[sc.id]?.preset === sc.preset,
}));

/** Sketch of the image shape each probe makes. */
export function ProbePreview({ probe }: { probe?: Probe }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const W = c.width, H = c.height;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (!probe) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Pick a probe to see its image shape', W / 2, H / 2);
      return;
    }
    const img = ctx.createImageData(W, H);
    const rand = rng(7);
    const top = 22, depth = H - top - 6;
    const cx = W / 2;
    // Shape geometry: apex offset (px above top) and half-angle; linear is a rectangle.
    const geo = { curvi: { off: 60, half: 0.62 }, phased: { off: 2, half: 0.72 }, endo: { off: 14, half: 1.15 } } as const;
    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const o = (py * W + px) * 4;
        img.data[o + 3] = 255;
        let inside = false, r = 0;
        if (probe === 'linear') {
          inside = py >= top && Math.abs(px - cx) <= W * 0.3;
          r = py - top;
        } else {
          const g = geo[probe];
          const dx = px - cx, dy = py - (top - g.off);
          const R = Math.hypot(dx, dy);
          r = R - g.off;
          inside = r >= 0 && r <= depth && Math.abs(Math.atan2(dx, dy)) <= g.half;
        }
        if (!inside || r > depth) continue;
        const v = Math.min(255, 230 * (-Math.log(Math.max(1e-4, rand())) * 0.4 + 0.15) * Math.exp(-r / (probe === 'linear' || probe === 'endo' ? 120 : 260)));
        img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
      }
    }
    ctx.putImageData(img, 0, 0);
    const p = PROBES.find((x) => x.id === probe)!;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(p.name, 8, 15);
    ctx.textAlign = 'right';
    ctx.fillText(p.freq, W - 8, 15);
  }, [probe]);
  return <canvas ref={ref} width={380} height={200} className="mx-auto h-auto max-h-[24vh] w-auto max-w-full rounded-2xl bg-black block" aria-label="Sketch of the image shape the selected probe makes" />;
}

export default function PresetsLesson({ onBack }: { onBack: () => void }) {
  const [picks, setPicks] = useState<Picks>({});
  const runner = useLessonRunner('presets', STEPS, picks);
  const sc = SCENARIOS.find((x) => x.id === runner.cur?.id);
  const mine = sc ? picks[sc.id] ?? {} : {};
  const pick = (patch: { probe?: Probe; preset?: Preset }) => sc && setPicks((p) => ({ ...p, [sc.id]: { ...p[sc.id], ...patch } }));
  const probeInfo = PROBES.find((p) => p.id === mine.probe);

  const tone = (picked: boolean, right: boolean) =>
    !picked ? 'bg-white/[0.07] border-white/10' : right ? 'bg-emerald-500/20 border-emerald-400/60' : 'bg-red-500/15 border-red-400/60';

  return (
    <LessonShell
      title="Pick the probe and preset"
      runner={runner}
      onBack={onBack}
      onRestart={() => setPicks({})}
      summary="Deep → low-frequency curvilinear. Shallow → high-frequency linear. Between the ribs → phased array. Up close inside → endocavitary. Then pick the preset that matches the exam."
      image={<ProbePreview probe={mine.probe} />}
      taskExtra={probeInfo ? (
        <p className={`text-[13px] mt-2 ${mine.probe === sc?.probe ? 'text-emerald-300' : 'text-red-300'}`}>
          {mine.probe === sc?.probe ? '✓ ' : 'Not the best fit. '}{probeInfo.name}: {probeInfo.about}
        </p>
      ) : null}
      controls={sc ? (
        <>
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wide text-white/70 mb-2">Probe</p>
            <div className="grid grid-cols-2 gap-2">
              {PROBES.map((p) => (
                <button key={p.id} onClick={() => pick({ probe: p.id })} aria-pressed={mine.probe === p.id}
                  className={`rounded-2xl border p-2.5 flex items-center gap-2.5 text-left ${tone(mine.probe === p.id, p.id === sc.probe)}`}>
                  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden className="shrink-0 text-slate-300"><path d={p.icon} fill="currentColor" /></svg>
                  <span>
                    <span className="block text-[13px] font-semibold leading-tight">{p.name}</span>
                    <span className="block text-[11px] text-white/45">{p.freq}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wide text-white/70 mb-2">Preset</p>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((p) => (
                <button key={p.id} onClick={() => pick({ preset: p.id })} aria-pressed={mine.preset === p.id}
                  className={`rounded-xl border px-2 py-2.5 text-[13px] font-semibold ${tone(mine.preset === p.id, p.id === sc.preset)}`}>{p.name}</button>
              ))}
            </div>
          </div>
        </>
      ) : null}
    />
  );
}
