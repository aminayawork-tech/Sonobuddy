'use client';

import { memo, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { BODY_ART } from './bodyArt';
import { ORGANS, REGIONS, VESSELS, fitToBody, type P, type Region, type Sex, type Spot, type System } from '@/data/anatomy';

/** One place to put the probe: a spot on one side of the body. side +1 = patient's right. */
export interface Pin { spot: Spot; side: 1 | -1; x: number; y: number }

const NO_MOTION = '(prefers-reduced-motion: reduce)';

/** Smooth path through points (Catmull-Rom). */
function curve(pts: P[], closed = false): string {
  const n = pts.length;
  const g = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const f = (v: number) => v.toFixed(1);
  let s = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    s += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return closed ? `${s}Z` : s;
}

/** [side, y] → canvas point for this body, side and view. */
function place(p: P, sex: Sex, side: 1 | -1, back: boolean): P {
  const [s, y] = fitToBody(p, sex);
  const x = s * side;
  return [back ? 200 + x : 200 - x, y];
}

export function pinsFor(spots: Spot[], sex: Sex, back: boolean): Pin[] {
  return spots.flatMap((spot) =>
    (spot.both ? ([1, -1] as const) : ([1] as const)).map((side) => {
      const [x, y] = place(spot.at, sex, side, back);
      return { spot, side, x, y };
    }));
}

// ── Landmark bones, faint ───────────────────────────────────────────────────
const BONES: { pts: P[]; w: number; both?: boolean }[] = [
  { w: 7, pts: [[0, 130], [0, 180], [0, 300], [0, 408]] },
  { w: 5, both: true, pts: [[6, 184], [30, 179], [55, 184], [84, 190]] },
  { w: 9, pts: [[0, 190], [0, 262]] },
  { w: 3, both: true, pts: [[6, 200], [34, 196], [50, 208]] },
  { w: 3, both: true, pts: [[6, 214], [38, 210], [58, 228]] },
  { w: 3, both: true, pts: [[6, 228], [40, 226], [62, 248]] },
  { w: 3, both: true, pts: [[6, 242], [40, 244], [63, 268]] },
  { w: 3, both: true, pts: [[6, 256], [36, 266], [60, 290]] },
  { w: 3, both: true, pts: [[10, 268], [30, 286], [52, 312]] },
  { w: 6, both: true, pts: [[8, 404], [26, 388], [48, 384], [58, 400], [50, 424], [44, 444]] },
  { w: 5, both: true, pts: [[40, 440], [22, 444], [4, 460]] },
  { w: 9, both: true, pts: [[52, 446], [48, 480], [40, 560], [34, 634]] },
  { w: 8, both: true, pts: [[33, 654], [31, 740], [28, 836]] },
  { w: 3.5, both: true, pts: [[42, 662], [41, 740], [37, 832]] },
  { w: 7, both: true, pts: [[93, 208], [104, 274], [115, 334]] },
  { w: 4, both: true, pts: [[121, 348], [131, 392], [142, 440]] },
  { w: 4, both: true, pts: [[114, 348], [122, 392], [133, 441]] },
];

const sides = (both?: boolean) => (both ? ([1, -1] as const) : ([1] as const));

const Figure = memo(function Figure({ sex, back }: { sex: Sex; back: boolean }) {
  const art = BODY_ART[sex];
  const hair = '#0b1a2b';
  return (
    <g>
      <defs>
        <linearGradient id="an-skin" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#1b3853" /><stop offset=".5" stopColor="#2a5072" /><stop offset="1" stopColor="#1b3853" />
        </linearGradient>
      </defs>
      {sex === 'woman' && <circle cx="200" cy="15" r="13" fill={hair} stroke="#4f86ad" strokeWidth="1" />}
      <path d={art.body} fill="url(#an-skin)" stroke="#6fb4e0" strokeWidth="1.3" />
      <g fill="none" stroke="#cfe6f7" strokeLinecap="round" opacity=".1">
        {BONES.flatMap((b, i) => sides(b.both).map((s) => (
          <path key={`${i}${s}`} strokeWidth={b.w} d={curve(b.pts.map((p) => place(p, sex, s, back)))} />
        )))}
        {sides(true).map((s) => { const [x, y] = place([33, 640], sex, s, back); return <circle key={s} cx={x} cy={y} r="8" strokeWidth="3" />; })}
      </g>
      <path d={art.shorts} fill="#0f2338" opacity=".86" />
      {art.top && <path d={art.top} fill="#0f2338" opacity=".86" />}
      {back ? (
        <path fill={hair} d={sex === 'man'
          ? 'M164 78C158 36 178 17 200 17S242 36 236 78C232 98 222 110 200 110S168 98 164 78Z'
          : 'M166 80C161 36 178 17 200 17S239 36 234 80C231 102 219 114 200 114S169 102 166 80Z'} />
      ) : (
        <g>
          <path fill={hair} d={sex === 'man'
            ? 'M163.5 74C158 34 178 16 200 16S242 34 236.5 74C234 62 231 54 224 47C210 52 190 51 177 45C169 53 166 62 163.5 74Z'
            : 'M166 84C159 36 178 16 200 16S241 36 234 84C232 62 222 46 203 38C188 44 169 58 166 84Z'} />
          {[-1, 1].map((k) => (
            <g key={k}>
              <ellipse cx={200 + k * 14} cy="76" rx="5.6" ry="3" fill="#d7e6f2" />
              <circle cx={200 + k * 14} cy="76" r="2.5" fill="#14293d" />
              <path d={`M${200 + k * 7.5} 68.5Q${200 + k * 14} 64.5 ${200 + k * 21} 68`} fill="none" stroke={hair} strokeWidth={sex === 'man' ? 2.4 : 1.6} strokeLinecap="round" />
            </g>
          ))}
          <path d="M200 78L196.5 91Q200 94 203.5 91" fill="none" stroke="#7fb0d2" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M190 103Q200 108.5 210 103" fill="none" stroke="#c98f95" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
});

const Insides = memo(function Insides({ sex, back, system, lit, litSide }: { sex: Sex; back: boolean; system: System; lit: string; litSide: 1 | -1 | 0 }) {
  const on = useMemo(() => new Set(lit.split(',').filter(Boolean)), [lit]);
  const organs = system === 'organs';
  const color = { arteries: '#f2545b', veins: '#4c8dff' } as const;
  const vessels = [...VESSELS].sort((a, b) => Number(a.system === system) - Number(b.system === system));
  return (
    <g>
      {!back && ORGANS.filter((o) => !o.sex || o.sex === sex).flatMap((o) => sides(o.both).map((s) => {
        const hot = (on.has(o.id) && (!o.both || !litSide || litSide === s)) || on.has(`${o.id}-${s === 1 ? 'r' : 'l'}`);
        const context = o.id === 'lung';
        return (
          <path key={`${o.id}${s}`} d={curve(o.pts.map((p) => place(p, sex, s, back)), true)} fill={o.color}
            stroke={hot ? '#fff' : o.color} strokeWidth={hot ? 1.4 : 0.6}
            opacity={context ? (organs ? 0.22 : 0.08) : organs ? (hot ? 1 : on.size ? 0.42 : 0.72) : o.id === 'heart' ? 0.4 : 0.12} />
        );
      }))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {vessels.flatMap((v) => sides(v.both).map((s) => {
          const mine = v.system === system;
          const hot = mine && on.has(v.id) && (!v.both || !litSide || litSide === s);
          const d = curve(v.pts.map((p) => place(p, sex, s, back)));
          return (
            <g key={`${v.id}${s}`} opacity={organs ? 0.14 : !mine ? 0.2 : hot ? 1 : v.id === 'mca' ? 0.45 : on.size ? 0.62 : 1}>
              {hot && <path d={d} stroke="#fff" strokeWidth={v.w + 2.6} opacity=".85" />}
              <path d={d} stroke={color[v.system]} strokeWidth={hot ? v.w + 0.6 : v.w} />
            </g>
          );
        }))}
      </g>
    </g>
  );
});

/** Linear-probe shape; the tip (top centre) is the point that touches the skin. */
function ProbeIcon({ flip }: { flip: boolean }) {
  return (
    <svg width="42" height="63" viewBox="0 0 52 78" aria-hidden style={flip ? { transform: 'rotate(180deg)' } : undefined}>
      <path d="M14 2h24a4 4 0 0 1 4 4v9c0 5-4 7-5 12l-2 24a5 5 0 0 1-5 5h-8a5 5 0 0 1-5-5l-2-24c-1-5-5-7-5-12V6a4 4 0 0 1 4-4Z" fill="#e8eef4" stroke="#0b1a2b" strokeWidth="1.5" />
      <path d="M12 2h28v6H12z" fill="#38bdf8" /><path d="M26 56v20" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
      <circle cx="17" cy="14" r="2" fill="#0ea5e9" />
    </svg>
  );
}

export default function BodyMap({
  sex, back, system, region, pins, active, lit, probe, long, tone, hidePins, onProbe, onDrop,
}: {
  sex: Sex; back: boolean; system: System; region: Region; pins: Pin[];
  active: Pin | null;
  lit: string;                       // ids to light up, comma separated
  probe: P | null;                   // where the probe is, canvas units
  long?: boolean;                    // probe turned lengthwise along the vessel or organ
  tone: 'blue' | 'green' | 'red';
  hidePins?: boolean;
  onProbe: (pin: Pin | null, at: P) => void;  // while moving
  onDrop: (pin: Pin | null, at: P) => void;   // tap or let go
}) {
  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<[number, number]>([216, 470]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize([el.clientWidth || 216, el.clientHeight || 470]));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Smooth zoom between regions. The box always has the container's shape.
  const target = useMemo(() => {
    const [cx, cy, w0] = REGIONS.find((r) => r.id === region)!.box;
    const w = region === 'body' ? Math.max(w0, (892 * size[0]) / size[1]) : w0;
    const h = (w * size[1]) / size[0];
    const top = Math.min(cy - h / 2, 898 - h);
    return [back ? 400 - cx - w / 2 : cx - w / 2, region === 'body' ? cy - h / 2 : top, w, h] as const;
  }, [region, size, back]);
  const [view, setView] = useState<readonly [number, number, number, number]>(target);
  const from = useRef(view);
  useEffect(() => {
    const a = from.current;
    if (window.matchMedia(NO_MOTION).matches) { from.current = target; setView(target); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 280), e = 1 - (1 - k) ** 3;
      const v = [0, 1, 2, 3].map((i) => a[i] + (target[i] - a[i]) * e) as unknown as readonly [number, number, number, number];
      from.current = v; setView(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  const k = size[0] / view[2];
  const toBody = (px: number, py: number): P => [view[0] + px / k, view[1] + py / k];
  const nearest = ([x, y]: P): Pin | null => {
    let best: Pin | null = null, d = 34 / k;
    for (const p of pins.filter(inView)) { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = p; } }
    return best;
  };
  const local = (e: PointerEvent): [number, number] => {
    const r = box.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  // Dots cut in half by the edge of the view are noise, so leave them out.
  const inView = (p: Pin) => { const x = (p.x - view[0]) * k, y = (p.y - view[1]) * k; return x > 7 && y > 7 && x < size[0] - 7 && y < size[1] - 7; };

  const drag = useRef<[number, number] | null>(null);
  const px: [number, number] | null = probe && [(probe[0] - view[0]) * k, (probe[1] - view[1]) * k];
  const flip = !!px && px[1] > size[1] - 60;
  const ring = { blue: '#38bdf8', green: '#34d399', red: '#fb7185' }[tone];
  const dot = Math.max(1, 5.5 / k);
  // Where the face of the probe sits: across the vessel, or turned along it.
  const turn = active && active.spot.guides.length > 1 ? (active.spot.lie ?? 0) * active.side * (back ? -1 : 1) + (long ? 90 : 0) : 0;

  return (
    <div ref={box} className="relative h-full w-full overflow-hidden rounded-2xl bg-[#04101d] border border-white/10 select-none">
      <svg viewBox={view.join(' ')} className="absolute inset-0 w-full h-full" role="img"
        aria-label={`${sex === 'man' ? 'Man' : 'Woman'}, ${back ? 'back' : 'front'} view. Tap the body to place the probe.`}
        onClick={(e) => {
          const r = box.current!.getBoundingClientRect();
          const at = toBody(e.clientX - r.left, e.clientY - r.top);
          onDrop(nearest(at), at);
        }}>
        <Figure sex={sex} back={back} />
        <Insides sex={sex} back={back} system={system} lit={lit} litSide={active?.spot.both ? active.side : 0} />
        {!hidePins && pins.filter(inView).map((p) => {
          const hot = active?.spot.id === p.spot.id && active.side === p.side;
          return <circle key={`${p.spot.id}${p.side}`} cx={p.x} cy={p.y} r={hot ? dot * 1.5 : dot * 0.8} fill={hot ? ring : '#fff'} stroke="#04101d" strokeWidth={dot * 0.35} opacity={hot ? 1 : 0.9} />;
        })}
        {active && (
          <g style={{ transform: `translate(${active.x}px, ${active.y}px) rotate(${turn}deg)`, transition: 'transform .25s' }}>
            <rect x={-dot * 4.2} y={-dot * 0.95} width={dot * 8.4} height={dot * 1.9} rx={dot * 0.95} fill={ring} fillOpacity={0.35} stroke="#04101d" strokeWidth={dot * 0.9} />
            <rect x={-dot * 4.2} y={-dot * 0.95} width={dot * 8.4} height={dot * 1.9} rx={dot * 0.95} fill="none" stroke={ring} strokeWidth={dot * 0.5} />
          </g>
        )}
      </svg>
      <span className="absolute left-2 bottom-1.5 text-[11px] font-semibold text-white/55 pointer-events-none">{back ? 'Left' : 'Right'}</span>
      <span className="absolute right-2 bottom-1.5 text-[11px] font-semibold text-white/55 pointer-events-none">{back ? 'Right' : 'Left'}</span>
      {px && (
        <div data-probe className="absolute w-[42px] h-[63px] cursor-grab active:cursor-grabbing drop-shadow-lg"
          style={{ left: px[0] - 21, top: flip ? px[1] - 68 : px[1] + 5, touchAction: 'none' }}
          onPointerDown={(e) => {
            const [x, y] = local(e);
            drag.current = [px[0] - x, px[1] - y];
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const [x, y] = local(e);
            const at = toBody(Math.max(4, Math.min(size[0] - 4, x + drag.current[0])), Math.max(4, Math.min(size[1] - 4, y + drag.current[1])));
            onProbe(nearest(at), at);
          }}
          onPointerUp={() => { if (drag.current && probe) { drag.current = null; onDrop(nearest(probe), probe); } }}
          onPointerCancel={() => { drag.current = null; }}>
          <ProbeIcon flip={flip} />
        </div>
      )}
    </div>
  );
}
