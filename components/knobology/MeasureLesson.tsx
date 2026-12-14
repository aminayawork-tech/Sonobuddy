'use client';

import { useCallback, useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Snowflake, ZoomIn } from 'lucide-react';
import { CBD, cbdDist, fromPolar, gbDist, optimizedBMode, pvDist, toPolar, type BMode, type Geometry } from './sim';
import { Choices, KeyButton, LessonShell, Panel, UsCanvas, useLessonRunner, type LessonStep, type TapPoint } from './LessonShell';

type Pt = { x: number; y: number };
interface S {
  b: BMode;
  found: boolean;
  zoom: boolean;
  msg: string | null;
  c1: Pt | null;
  c2: Pt | null;
  active: 1 | 2;
  answer: 'normal' | 'dilated' | null;
}

const fresh = (): S => ({ b: optimizedBMode(11, CBD.r), found: false, zoom: false, msg: null, c1: null, c2: null, active: 1, answer: null });
const TOL = 0.12; // cm: how close to the inner wall a caliper must be
const NUDGE = 0.03; // cm per arrow tap

/** Distance (cm) from the inner edge of the duct's top or bottom wall; Infinity if off to the side. */
function edgeErr(p: Pt | null, which: 'top' | 'bottom'): number {
  if (!p) return Infinity;
  const { r, a } = toPolar(p.x, p.y);
  const u = (a - CBD.a) / CBD.lat;
  if (Math.abs(u) > 0.75) return Infinity;
  const half = CBD.rad * Math.sqrt(1 - u * u);
  return Math.abs(r - (which === 'top' ? CBD.r - half : CBD.r + half));
}
/** Plain-language feedback for a caliper that isn't on its wall yet. */
function caliperTip(p: Pt, which: 'top' | 'bottom'): string | null {
  const { r, a } = toPolar(p.x, p.y);
  const u = (a - CBD.a) / CBD.lat;
  if (Math.abs(u) > 0.75) return 'Too close to the end of the duct. Tap nearer the middle, where the duct is widest.';
  const half = CBD.rad * Math.sqrt(1 - u * u);
  const target = which === 'top' ? CBD.r - half : CBD.r + half;
  if (Math.abs(r - target) <= TOL) return null;
  return r < target ? 'A little too high. Nudge it down onto the inner edge of the wall.' : 'A little too low. Nudge it up onto the inner edge of the wall.';
}
const mm = (s: S) => (s.c1 && s.c2 ? Math.hypot(s.c1.x - s.c2.x, s.c1.y - s.c2.y) * 10 : null);

const STEPS: LessonStep<S>[] = [
  {
    id: 'find', title: 'Find',
    task: 'Tap the common bile duct (CBD): the small black tube with bright walls sitting just above the portal vein.',
    hint: 'Look left of and below the gallbladder. The larger tube is the portal vein; the duct is the thin one right on top of it.',
    why: 'The CBD runs anterior to the portal vein. Finding the portal vein first is the easiest way to find the duct.',
    done: (s) => s.found,
  },
  {
    id: 'zoom', title: 'Zoom',
    task: 'The duct is only a few millimeters wide. Zoom in on it before measuring.',
    hint: 'Tap the Zoom button.',
    why: 'Zoom makes small structures bigger on screen, so a small caliper error matters less.',
    done: (s) => s.zoom,
  },
  {
    id: 'freeze', title: 'Freeze',
    task: 'Freeze the image so you can place calipers.',
    hint: 'Tap Freeze.',
    why: 'Calipers go on a frozen image. Scroll back through cine if the best frame was a moment earlier.',
    done: (s) => s.b.frozen,
  },
  {
    id: 'c1', title: 'Caliper 1',
    task: 'Tap to place the first caliper on the inner edge of the duct\'s top wall, where the bright wall meets the black lumen.',
    hint: 'Tap close, then use the arrow buttons to nudge the caliper exactly onto the inner edge of the top wall.',
    why: 'Measure inner wall to inner wall. Including the walls makes a normal duct look dilated.',
    done: (s) => edgeErr(s.c1, 'top') <= TOL,
  },
  {
    id: 'c2', title: 'Caliper 2',
    task: 'Now place the second caliper straight across, on the inner edge of the bottom wall.',
    hint: 'Keep the two calipers in a straight line across the duct (perpendicular to its walls), then nudge onto the inner edge.',
    why: 'A measurement taken at an angle across a tube comes out too big. Stay perpendicular to the walls.',
    done: (s) => edgeErr(s.c2, 'bottom') <= TOL && edgeErr(s.c1, 'top') <= TOL,
  },
  {
    id: 'judge', title: 'Interpret',
    task: 'Is this duct within normal limits for an adult who still has a gallbladder?',
    hint: 'A CBD up to about 6 mm is generally considered normal in adults with a gallbladder.',
    why: 'Up to about 6 mm is generally normal; slightly larger can be acceptable in older patients and after cholecystectomy. Follow your department\'s protocol.',
    done: (s) => s.answer === 'normal',
  },
];

function drawCaliper(ctx: CanvasRenderingContext2D, x: number, y: number, active: boolean) {
  ctx.strokeStyle = active ? '#facc15' : '#fde68a';
  ctx.lineWidth = active ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y);
  ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7);
  ctx.stroke();
}

export default function MeasureLesson({ onBack }: { onBack: () => void }) {
  const [s, setS] = useState<S>(fresh);
  const runner = useLessonRunner('measure', STEPS, s);
  const { ring, cur } = runner;
  const activeCal: 1 | 2 = cur?.id === 'c1' ? 1 : cur?.id === 'c2' ? 2 : s.active;

  const view = useMemo(() => {
    if (!s.zoom) return null;
    const c = fromPolar(CBD.r, CBD.a);
    return { zoom: 3, cx: c.x, cy: c.y };
  }, [s.zoom]);

  const onTap = (p: TapPoint) => {
    if (cur?.id === 'find' || (!s.found && !s.b.frozen)) {
      if (pvDist(p.r, p.a) < 1.3) return setS({ ...s, msg: 'That\'s the portal vein. The duct is the thinner tube just above it.' });
      if (cbdDist(p.r, p.a) < 2.3) return setS({ ...s, found: true, msg: null });
      if (gbDist(p.r, p.a) < 1.25) return setS({ ...s, msg: 'That\'s the gallbladder. The duct is lower down, on the left.' });
      return setS({ ...s, msg: 'Not quite. Look for a small black tube with bright walls just above the portal vein.' });
    }
    if (!s.b.frozen) return;
    const pt = { x: p.x, y: p.y };
    const tip = cur?.id === 'c1' || cur?.id === 'c2' ? caliperTip(pt, activeCal === 1 ? 'top' : 'bottom') : null;
    setS(activeCal === 1 ? { ...s, c1: pt, active: 1, msg: tip } : { ...s, c2: pt, active: 2, msg: tip });
  };

  const nudge = (dx: number, dy: number) => setS((cur0) => {
    const key = activeCal === 1 ? 'c1' : 'c2';
    const p = cur0[key];
    if (!p) return cur0;
    const np = { x: p.x + dx, y: p.y + dy };
    const tip = cur?.id === 'c1' || cur?.id === 'c2' ? caliperTip(np, activeCal === 1 ? 'top' : 'bottom') : null;
    return { ...cur0, [key]: np, msg: tip };
  });

  const overlay = useCallback((ctx: CanvasRenderingContext2D, g: Geometry, _W: number, H: number) => {
    const p1 = s.c1 && g.toPx(s.c1.x, s.c1.y);
    const p2 = s.c2 && g.toPx(s.c2.x, s.c2.y);
    if (p1 && p2) {
      ctx.strokeStyle = 'rgba(253,230,138,0.8)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(p1.px, p1.py); ctx.lineTo(p2.px, p2.py); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (p1) drawCaliper(ctx, p1.px, p1.py, activeCal === 1);
    if (p2) drawCaliper(ctx, p2.px, p2.py, activeCal === 2);
    const d = mm(s);
    if (d !== null) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(6, H - 30, 118, 22);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`CBD  ${d.toFixed(1)} mm`, 12, H - 14);
    }
  }, [s, activeCal]);

  const d = mm(s);

  return (
    <LessonShell
      title="Measure the bile duct"
      runner={runner}
      onBack={onBack}
      onRestart={() => setS(fresh())}
      summary="Find → Zoom → Freeze → calipers inner wall to inner wall, perpendicular to the walls. The same routine works for any small structure."
      image={<UsCanvas b={s.b} view={view} label="ABD · CBD" overlay={overlay} onTap={onTap} ariaLabel="Simulated ultrasound image of the liver, bile duct and portal vein. Tap to select or place calipers." />}
      taskExtra={
        cur?.id === 'judge' ? (
          <>
            <p className="text-[13px] text-white/60 mt-1">Your measurement: <span className="tabular-nums font-semibold text-white">{d ? `${d.toFixed(1)} mm` : '—'}</span></p>
            <Choices options={[{ id: 'normal', label: 'Within normal limits' }, { id: 'dilated', label: 'Dilated' }]} value={s.answer} correct="normal" onPick={(v) => setS({ ...s, answer: v })} />
            {s.answer === 'dilated' && <p className="text-[13px] text-red-300 mt-2">Not quite. Compare your number with the usual upper limit of about 6 mm.</p>}
          </>
        ) : s.msg ? <p className="text-[13px] text-amber-200 mt-2">{s.msg}</p> : null
      }
      controls={
        <>
          <div className="grid grid-cols-2 gap-3">
            <Panel title="Zoom" ring={ring('zoom')}>
              <KeyButton label="Zoom" active={s.zoom} className="w-full" onClick={() => setS({ ...s, zoom: !s.zoom })}><ZoomIn size={18} />{s.zoom ? '3×' : 'Off'}</KeyButton>
            </Panel>
            <Panel title="Freeze" ring={ring('freeze')}>
              <KeyButton label="Freeze" active={s.b.frozen} className="w-full" onClick={() => setS({ ...s, b: { ...s.b, frozen: !s.b.frozen } })}><Snowflake size={18} /></KeyButton>
            </Panel>
          </div>
          <Panel title="Calipers" value={d !== null ? `${d.toFixed(1)} mm` : undefined} ring={cur?.id === 'c1' || cur?.id === 'c2' ? ring(cur.id) : ''}>
            <div className="flex items-center gap-3">
              <div className="flex flex-col gap-1.5">
                <KeyButton label="Select caliper 1" active={activeCal === 1} onClick={() => setS({ ...s, active: 1 })}>+1</KeyButton>
                <KeyButton label="Select caliper 2" active={activeCal === 2} onClick={() => setS({ ...s, active: 2 })}>+2</KeyButton>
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
            <p className="text-[12px] text-white/45 mt-2">Tap the frozen image to place the selected caliper, then nudge it.</p>
          </Panel>
        </>
      }
    />
  );
}
