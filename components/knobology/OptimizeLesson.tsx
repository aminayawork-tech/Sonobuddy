'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus, Snowflake } from 'lucide-react';
import { GB, MAX_DEPTH, TGC_BANDS, liverBrightness, type BMode } from './sim';
import { KeyButton, LessonShell, Panel, UsCanvas, useLessonRunner, type LessonStep } from './LessonShell';

const START: BMode = { depth: 20, gain: 0.22, tgc: [1, 1, 1, 0.75, 0.6, 0.55], focus: 15, frozen: false };
const midR = (d: number) => Math.min(d * 0.5, 13);
const farR = (d: number) => Math.min(d * 0.85, 13.8);

const STEPS: LessonStep<BMode>[] = [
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

export default function OptimizeLesson({ onBack }: { onBack: () => void }) {
  const [ctl, setCtl] = useState<BMode>({ ...START, tgc: [...START.tgc] });
  const runner = useLessonRunner('optimize', STEPS, ctl);
  const { ring, cur } = runner;

  // Changing any control unfreezes the image (except while learning Freeze).
  const set = (patch: Partial<BMode>) => setCtl((c) => ({ ...c, ...patch, frozen: cur?.id === 'freeze' ? c.frozen : false }));

  return (
    <LessonShell
      title="Optimize a gallbladder image"
      runner={runner}
      onBack={onBack}
      onRestart={() => setCtl({ ...START, tgc: [...START.tgc] })}
      summary="Depth → Gain → TGC → Focus → Freeze is the same order you'll use on any machine."
      image={<UsCanvas b={ctl} label="ABD · Gallbladder" ariaLabel="Simulated ultrasound image of the liver and gallbladder" />}
      controls={
        <>
          <Panel title="Gain" value={Math.round(ctl.gain * 100)} ring={ring('gain')}>
            <input type="range" min={0.1} max={2.5} step={0.05} value={ctl.gain} onChange={(e) => set({ gain: Number(e.target.value) })} className="w-full accent-sky-400" aria-label="Gain" />
          </Panel>
          <Panel title="TGC" value={<span className="text-white/40">near ↓ far</span>} ring={ring('tgc')}>
            <div className="space-y-1">
              {ctl.tgc.map((v, i) => (
                <input key={i} type="range" min={0.3} max={2.2} step={0.05} value={v}
                  onChange={(e) => { const t = [...ctl.tgc]; t[i] = Number(e.target.value); set({ tgc: t }); }}
                  className="w-full h-4 accent-slate-300" aria-label={`TGC band ${i + 1} of ${TGC_BANDS}`} />
              ))}
            </div>
          </Panel>
          <div className="grid grid-cols-3 gap-3">
            <div className={`rounded-2xl p-2 bg-black/25 text-center ${ring('depth')}`}>
              <p className="text-[11px] font-bold uppercase tracking-wide text-white/70 mb-1.5">Depth</p>
              <div className="flex justify-center gap-1.5">
                <KeyButton label="Depth decrease" onClick={() => set({ depth: Math.max(4, ctl.depth - 1) })}><Minus size={18} /></KeyButton>
                <KeyButton label="Depth increase" onClick={() => set({ depth: Math.min(MAX_DEPTH, ctl.depth + 1) })}><Plus size={18} /></KeyButton>
              </div>
            </div>
            <div className={`rounded-2xl p-2 bg-black/25 text-center ${ring('focus')}`}>
              <p className="text-[11px] font-bold uppercase tracking-wide text-white/70 mb-1.5">Focus</p>
              <div className="flex justify-center gap-1.5">
                <KeyButton label="Focus up" onClick={() => set({ focus: Math.max(1, ctl.focus - 0.5) })}><ChevronUp size={18} /></KeyButton>
                <KeyButton label="Focus down" onClick={() => set({ focus: Math.min(ctl.depth, ctl.focus + 0.5) })}><ChevronDown size={18} /></KeyButton>
              </div>
            </div>
            <div className={`rounded-2xl p-2 bg-black/25 text-center ${ring('freeze')}`}>
              <p className="text-[11px] font-bold uppercase tracking-wide text-white/70 mb-1.5">Freeze</p>
              <KeyButton label="Freeze" active={ctl.frozen} className="w-full" onClick={() => setCtl((c) => ({ ...c, frozen: !c.frozen }))}><Snowflake size={18} /></KeyButton>
            </div>
          </div>
        </>
      }
    />
  );
}
