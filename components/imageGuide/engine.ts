/**
 * General-purpose simulated ultrasound renderer for protocol image guides.
 *
 * A view is described declaratively (SceneSpec): probe geometry, tissue
 * shapes with echogenicity and texture, optional colour Doppler, spectral
 * Doppler, M-mode, calipers, traces and numbered callouts. Everything is in
 * centimetres in a Cartesian frame whose origin is the centre of the probe
 * face: x is lateral (negative = screen left), y is depth (down).
 *
 * These are teaching sketches, not patient images. Keep them anatomically
 * plausible and clearly labeled.
 */

import { blitImage, canvasScale, logDisplay, speckleFields, valueNoise } from './bmode';

export type Pt = [number, number];
export type Probe = 'linear' | 'curved' | 'phased' | 'endo';
export type Texture = 'tissue' | 'fine' | 'smooth' | 'coarse' | 'striated' | 'fibrillar' | 'fluid';

export interface Shape {
  /** ellipse: c + r (+rot deg) · tube: pts + radius · poly: poly · layer: top/bottom depth lines */
  kind: 'ellipse' | 'tube' | 'poly' | 'layer';
  c?: Pt; r?: Pt; rot?: number;
  pts?: Pt[]; radius?: number | number[];
  poly?: Pt[];
  /** layer bounds: a constant depth or a polyline of [x, depth] points */
  top?: number | Pt[]; bottom?: number | Pt[];
  /** echogenicity: 0 anechoic · 0.15 hypoechoic · 0.45 liver-like · 0.8 bright · 1.3 very bright (bone, calcium, gas) */
  echo: number;
  texture?: Texture;
  /** direction of striations/fibres for 'striated' | 'fibrillar', degrees from horizontal */
  grain?: number;
  /** bright rim just outside the boundary */
  wall?: { echo: number; width: number };
  /** acoustic shadow behind the shape, 0–1 (1 = black) */
  shadow?: number;
  /** posterior acoustic enhancement behind the shape, e.g. 1.4 */
  enhance?: number;
  /** blood flow inside (shown when colour is on): dir +1 red / −1 blue; mosaic = turbulent jet; swirl = yin-yang */
  flow?: { dir: 1 | -1; mosaic?: boolean; swirl?: boolean; power?: boolean };
  /** render only on one side of a dual layout */
  side?: 'L' | 'R';
}

export interface Caliper { a: Pt; b: Pt; label?: string; side?: 'L' | 'R' }
export interface Trace { pts: Pt[]; closed?: boolean; side?: 'L' | 'R' }

/**
 * Numbered callout. Give exactly one anchor:
 *  at   — image point in cm
 *  spec — spectral point [time in beats, value]; omit value to sit on the waveform
 *  mm   — M-mode point [time 0–1 across the panel, depth cm]
 *  row  — table row index
 */
export interface Callout { text: string; tone?: 'blue' | 'amber'; at?: Pt; side?: 'L' | 'R'; spec?: [number, number?]; mm?: Pt; row?: number }

export type WavePreset =
  | 'cca' | 'ica' | 'eca' | 'vert'            // carotid family
  | 'triphasic' | 'biphasic' | 'monophasic'  // peripheral arterial
  | 'tardus'                                 // tardus-parvus (downstream of a stenosis)
  | 'lowres'                                 // low resistance organ artery (renal, intrarenal, testicular, TCD)
  | 'highres'                                // high resistance (ophthalmic, resting limb, ECA-like)
  | 'stenosis'                               // very high velocity with broadening
  | 'fistula'                                // high velocity, high diastolic, turbulent
  | 'venous'                                 // respiratory phasic venous flow
  | 'augment'                                // venous flow with augmentation burst at t≈1.5
  | 'reflux'                                 // venous reflux after release (below baseline)
  | 'portal'                                 // gently undulating hepatopetal flow
  | 'mitral' | 'tdi' | 'lvot' | 'avcw' | 'trcw' // cardiac
  | 'hits'                                   // TCD with microembolic signals
  | 'pvr';                                   // plethysmographic pulse volume (line, no spectrum)

export interface SpectralSpec {
  wave: WavePreset;
  /** peak value and end-diastolic (or second) value in display units; meaning depends on preset */
  peak: number; low?: number;
  unit?: 'cm/s' | 'm/s' | 'mmHg';
  beats?: number;              // cycles across the trace (default 3)
  invert?: boolean;            // flow away from the probe (below baseline)
  fill?: 'laminar' | 'broad' | 'cw' | 'line';
  /** caliper marks on the trace: t in beats (0…beats) */
  marks?: { t: number; label: string }[];
  /** horizontal bracket, e.g. reflux duration */
  bracket?: { t0: number; t1: number; label: string };
  /** dashed outline of the envelope between t0 and t1 (VTI) */
  vti?: { t0: number; t1: number };
  /**
   * Fixed velocity scale (the machine's "scale"/PRF): the display covers
   * 2 × scaleMax in total. Flow faster than the top of the display wraps
   * around to the other side (aliasing).
   */
  scaleMax?: number;
  /** baseline position with scaleMax: 0 = bottom … 1 = top (default 0.5) */
  baseline?: number;
}

export interface MLayer { y: number; thick: number; echo: number; amp?: number; phase?: number; motion?: 'sine' | 'sniff' }
export interface MModeSpec {
  x: number;                   // lateral position of the M-line (cm)
  layers: MLayer[];
  cycles?: number;             // cardiac cycles across the panel (default 3)
  calipers?: { t: number; y0: number; y1: number; label: string }[];
}

export interface TableSpec { title: string; header: string[]; rows: string[][] }

export interface SceneSpec {
  probe: Probe;
  depth: number;               // cm displayed
  width?: number;              // linear footprint (cm), default 4
  fov?: number;                // sector field of view in degrees (curved 70, phased 85, endo 140)
  annotation: string;          // on-screen label, e.g. "LIVER SAG"
  background?: { echo: number; texture?: Texture };
  shapes: Shape[];
  layout?: 'full' | 'duplex' | 'mmode' | 'dual' | 'spectral' | 'table';
  dualLabels?: [string, string];
  /**
   * Colour box: Cartesian rect [x0, y0, x1, y1] (cm); steer in degrees for linear probes.
   * fill 0–1: how much of each lumen fills (low = gaps at the walls, e.g. scale too high or gain too low).
   * noise 0–1: colour speckles in tissue inside the box (gain too high).
   */
  color?: { box: [number, number, number, number]; steer?: number; power?: boolean; fill?: number; noise?: number };
  /** overall B-mode gain multiplier (default 1) */
  gain?: number;
  /** transmit focus depth in cm (default 55% of the depth): finest grain there */
  focus?: number;
  /** 0–1 low-level clutter filling dark areas (e.g. harmonics off, too much gain, poor window) */
  haze?: number;
  /** Doppler gate with angle cursor; vessel = vessel direction in degrees from horizontal */
  gate?: { at: Pt; vessel?: number; steer?: number; angleText?: string; size?: number /* sample volume, cm */ };
  calipers?: Caliper[];
  traces?: Trace[];
  callouts?: Callout[];
  readouts?: string[];         // short text lines shown beside the image, e.g. "D1 6.1 cm"
  spectral?: SpectralSpec;
  mmode?: MModeSpec;
  table?: TableSpec;
}

// ── Constants ────────────────────────────────────────────────────────────────
export const W = 400, H = 300;
/** Beam-space resolution of the simulated B-mode image. */
const BEAMS = 480, SAMPLES = 520;
const HEADER = 18;
const SPLIT = 172;

// ── Noise ────────────────────────────────────────────────────────────────────
function hash(i: number, j: number): number {
  let h = (i * 374761393 + j * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/**
 * How a texture shapes tissue: [mean-level multiplier, speckle contrast 0–1].
 * The grain itself comes from the beam speckle (bmode.ts); textures add the
 * structure on top (fibres, striations, mottling) and set how grainy it is.
 */
function texMod(t: Texture, x: number, y: number, grain: number): [number, number] {
  switch (t) {
    case 'fine': return [1.02, 0.95];
    case 'smooth': return [1, 0.78];
    case 'coarse': return [0.62 + 0.76 * valueNoise(x / 0.32, y / 0.32), 1];
    case 'fluid': return [0.6, 1];
    case 'striated': {
      const g = (grain * Math.PI) / 180;
      const across = -x * Math.sin(g) + y * Math.cos(g);
      return [0.35 + 0.65 * Math.sin(across * 26 + Math.sin(x * 2.3 + y) * 1.5) ** 2, 0.92];
    }
    case 'fibrillar': {
      const g = (grain * Math.PI) / 180;
      const across = -x * Math.sin(g) + y * Math.cos(g);
      return [0.3 + 0.9 * Math.abs(Math.sin(across * 55 + valueNoise(x * 3, y * 3) * 0.6)) ** 6, 0.88];
    }
    default: return [1, 1];
  }
}

// ── Shapes ───────────────────────────────────────────────────────────────────
interface Hit { inside: boolean; edge: number; prof: number }  // edge: cm to boundary; prof: 1 centre → 0 edge

function depthAt(b: number | Pt[], x: number): number {
  if (typeof b === 'number') return b;
  if (x <= b[0][0]) return b[0][1];
  for (let i = 0; i < b.length - 1; i++) {
    const [x0, y0] = b[i], [x1, y1] = b[i + 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1e-9);
  }
  return b[b.length - 1][1];
}
function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = dx * dx + dy * dy || 1e-9;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
  return { d: Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy), t };
}
/** rr = depth along the beam; constant layer bounds follow the probe face on sector probes. */
function test(s: Shape, x: number, y: number, rr: number = y): Hit {
  switch (s.kind) {
    case 'ellipse': {
      const [cx, cy] = s.c!, [rx, ry] = s.r!;
      const a = ((s.rot ?? 0) * Math.PI) / 180;
      const dx = x - cx, dy = y - cy;
      const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
      const d = Math.hypot(u / rx, v / ry);
      return { inside: d < 1, edge: Math.abs(1 - d) * Math.min(rx, ry), prof: Math.max(0, 1 - d * d) };
    }
    case 'tube': {
      const pts = s.pts!;
      const rad = (i: number) => (Array.isArray(s.radius) ? s.radius[Math.min(i, s.radius.length - 1)] : s.radius ?? 0.3);
      let best = Infinity, br = 0.3;
      for (let i = 0; i < pts.length - 1; i++) {
        const { d, t } = segDist([x, y], pts[i], pts[i + 1]);
        const r = rad(i) * (1 - t) + rad(i + 1) * t;
        if (d / r < best) { best = d / r; br = r; }
      }
      if (pts.length === 1) { best = Math.hypot(x - pts[0][0], y - pts[0][1]) / rad(0); br = rad(0); }
      return { inside: best < 1, edge: Math.abs(1 - best) * br, prof: Math.max(0, 1 - best * best) };
    }
    case 'poly': {
      const p = s.poly!;
      let inside = false, edge = Infinity;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, yi] = p[i], [xj, yj] = p[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) inside = !inside;
        edge = Math.min(edge, segDist([x, y], p[j], p[i]).d);
      }
      return { inside, edge, prof: Math.min(1, edge / 0.35) };
    }
    case 'layer': {
      const t = depthAt(s.top ?? 0, x), b = depthAt(s.bottom ?? 99, x);
      const yt = typeof s.top === 'number' || s.top === undefined ? rr : y;
      const yb = typeof s.bottom === 'number' || s.bottom === undefined ? rr : y;
      const inside = yt >= t && yb <= b;
      const edge = inside ? Math.min(yt - t, b - yb) : Math.min(Math.abs(yt - t), Math.abs(yb - b));
      return { inside, edge, prof: Math.min(1, edge / 0.35) };
    }
  }
}

// ── Geometry ─────────────────────────────────────────────────────────────────
interface Geo {
  probe: Probe; R: number; half: number; lw: number; depth: number;
  scale: number; ox: number; oy: number;   // canvas px of the cm origin
  vis: (x: number, y: number) => boolean;
  u: (x: number, y: number) => number;     // ray coordinate (x for linear, angle for sectors)
  r: (x: number, y: number) => number;     // depth along the ray
  ray: (u: number, r: number) => Pt;
}

function makeGeo(spec: SceneSpec, area: { x: number; y: number; w: number; h: number }): Geo {
  const probe = spec.probe;
  const depth = spec.depth;
  const lw = spec.width ?? 4;
  const R = probe === 'curved' ? 4 : probe === 'endo' ? 0.8 : probe === 'phased' ? 0.15 : 0;
  const fov = spec.fov ?? (probe === 'curved' ? 70 : probe === 'phased' ? 85 : probe === 'endo' ? 140 : 0);
  const half = (fov * Math.PI) / 360;
  let xmin: number, xmax: number, ymin: number;
  if (probe === 'linear') { xmin = -lw / 2; xmax = lw / 2; ymin = 0; }
  else {
    xmax = (depth + R) * Math.sin(Math.min(half, Math.PI / 2));
    xmin = -xmax;
    ymin = R * Math.cos(half) - R;
  }
  const scale = Math.min(area.w / (xmax - xmin), area.h / (depth - ymin));
  const ox = area.x + area.w / 2 - ((xmax + xmin) / 2) * scale;
  const oy = area.y - ymin * scale + Math.max(0, (area.h - (depth - ymin) * scale) / 2) * 0;
  const geo: Geo = {
    probe, R, half, lw, depth, scale, ox, oy,
    vis: probe === 'linear'
      ? (x, y) => Math.abs(x) <= lw / 2 && y >= 0 && y <= depth
      : (x, y) => { const rr = Math.hypot(x, y + R) - R; return rr >= 0 && rr <= depth && Math.abs(Math.atan2(x, y + R)) <= half; },
    u: probe === 'linear' ? (x) => x : (x, y) => Math.atan2(x, y + R),
    r: probe === 'linear' ? (_x, y) => y : (x, y) => Math.hypot(x, y + R) - R,
    ray: probe === 'linear' ? (u, r) => [u, r] : (u, r) => [(r + R) * Math.sin(u), (r + R) * Math.cos(u) - R],
  };
  return geo;
}

// ── Waveforms ────────────────────────────────────────────────────────────────
const g = (p: number, c: number, w: number) => Math.exp(-(((p - c) / w) ** 2));

/** Velocity at time t (in beats) for a preset. Positive = toward the probe before any inversion. */
export function waveValue(s: SpectralSpec, t: number): number {
  const P = s.peak, L = s.low ?? 0;
  const p = t - Math.floor(t);
  const sys = (w: number, c = 0.1, up = 0.03) => g(p, c, p < c ? up : w);
  switch (s.wave) {
    case 'cca': return L * (1 + 0.9 * g(p, 0.32, 0.16)) + (P - L) * sys(0.055);
    case 'ica': case 'vert': return L * (1 + 0.55 * g(p, 0.32, 0.16)) + (P - L) * sys(0.075);
    case 'eca': case 'highres': return Math.max(0, L * (1 + 2 * g(p, 0.3, 0.05)) * Math.min(1, p / 0.18 + 0.15) + (P - L) * sys(0.04));
    case 'lowres': return L * (1 + 0.35 * g(p, 0.3, 0.2)) * (0.85 + 0.15 * (1 - p)) + (P - L) * sys(0.09, 0.12, 0.04);
    case 'triphasic': return P * sys(0.045, 0.1, 0.025) - 0.22 * P * g(p, 0.24, 0.045) + 0.1 * P * g(p, 0.36, 0.05);
    case 'biphasic': return P * sys(0.05, 0.1, 0.03) - 0.16 * P * g(p, 0.25, 0.05);
    case 'monophasic': return L + (P - L) * sys(0.12, 0.13, 0.05);
    case 'tardus': return L + (P - L) * g(p, 0.26, p < 0.26 ? 0.14 : 0.2);
    case 'stenosis': return L * (1 + 0.4 * g(p, 0.32, 0.2)) + (P - L) * sys(0.07);
    case 'fistula': return L * (1 + 0.25 * g(p, 0.35, 0.25)) + (P - L) * sys(0.1);
    case 'portal': return P * (0.85 + 0.15 * Math.sin(t * Math.PI * 0.7));
    case 'venous': return P * (0.55 + 0.45 * Math.sin((t / (s.beats ?? 3)) * Math.PI * 2 * 1.5) ** 2);
    case 'augment': {
      const base = P * 0.25 * (0.6 + 0.4 * Math.sin(t * 2.1) ** 2);
      return base + P * g(t, 1.5, 0.16) * (t < 1.5 ? 1 : 1);
    }
    case 'reflux': {
      // forward flow with compression, then retrograde flow after release
      if (t < 0.6) return P * 0.15;
      if (t < 1.0) return P * 0.15 + P * 0.85 * g(t, 0.8, 0.12);
      if (t < 2.4) return -L * Math.min(1, (t - 1.0) / 0.12) * (1 - 0.25 * ((t - 1.0) / 1.4));
      return -L * 0.75 * Math.max(0, 1 - (t - 2.4) / 0.15);
    }
    case 'mitral': return P * g(p, 0.45, 0.06) + L * g(p, 0.78, 0.05);       // E then A
    case 'tdi': return 0.8 * L * g(p, 0.18, 0.06) - P * g(p, 0.5, 0.05) - 0.7 * P * g(p, 0.82, 0.045); // s', e', a'
    case 'lvot': return P * Math.max(0, Math.sin(Math.min(1, Math.max(0, (p - 0.05) / 0.32)) * Math.PI)) ** 1.3;
    case 'avcw': return P * Math.max(0, Math.sin(Math.min(1, Math.max(0, (p - 0.05) / 0.34)) * Math.PI)) ** 1.1;
    case 'trcw': return P * Math.max(0, Math.sin(Math.min(1, Math.max(0, (p - 0.08) / 0.4)) * Math.PI)) ** 0.6;
    case 'hits': return L * (1 + 0.35 * g(p, 0.3, 0.2)) + (P - L) * sys(0.09, 0.12, 0.04);
    case 'pvr': return P * (g(p, 0.16, p < 0.16 ? 0.06 : 0.16) + 0.12 * g(p, 0.42, 0.06));
  }
}

function velColor(f: number, power = false): [number, number, number] {
  const m = Math.min(1, Math.abs(f));
  if (power) return [Math.round(150 + 105 * m), Math.round(60 + 140 * m * m), Math.round(10 + 30 * m)];
  const hi = m > 0.8 ? Math.round(((m - 0.8) / 0.2) * 170) : 0;
  const base = Math.round(110 + 145 * Math.min(1, m * 1.25));
  return f >= 0 ? [base, hi, 0] : [0, hi, base];
}

// ── Drawing helpers ──────────────────────────────────────────────────────────
function caliperMark(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); ctx.stroke();
}
function marker(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, tone: 'blue' | 'amber') {
  x = Math.max(9, Math.min(W - 9, x)); y = Math.max(HEADER + 9, Math.min(H - 9, y));
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fillStyle = tone === 'amber' ? '#f59e0b' : '#0ea5e9'; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui, -apple-system, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(n), x, y + 3.5); ctx.textAlign = 'left';
}

// ── Image panel ──────────────────────────────────────────────────────────────
function renderImagePanel(ctx: CanvasRenderingContext2D, img: ImageData, spec: SceneSpec, area: { x: number; y: number; w: number; h: number }, side: 'L' | 'R' | null, ss = 1) {
  const geo = makeGeo(spec, area);
  const shapes = spec.shapes.filter((s) => !s.side || !side || s.side === side);
  const bg = spec.background ?? { echo: 0.42, texture: 'tissue' as Texture };
  const data = img.data;

  // ── 1. Tissue along the beams ──────────────────────────────────────────
  // The image is formed the way a scanner forms it: echo strength sampled
  // along each beam line, then speckle, interface echoes and shadowing in
  // beam space, then scan-converted to the screen (see bmode.ts).
  const NB = BEAMS, NS = SAMPLES;
  const u0 = geo.probe === 'linear' ? -geo.lw / 2 : -geo.half, u1 = -u0;
  const dr = spec.depth / (NS - 1);
  const E = new Float32Array(NB * NS);   // mean echo (with texture structure)
  const C = new Float32Array(NB * NS);   // speckle contrast 0–1
  const F = new Float32Array(NB * NS);   // shadow (<1) / enhancement (>1) along the beam
  const haze = spec.haze ?? 0;
  for (let b = 0; b < NB; b++) {
    const u = u0 + ((u1 - u0) * b) / (NB - 1);
    let f = 1;
    const inside = new Array(shapes.length).fill(false);
    for (let k = 0; k < NS; k++) {
      const r = k * dr;
      const [x, y] = geo.ray(u, r);
      let echo = bg.echo, tex: Texture = bg.texture ?? 'tissue', grain = 0;
      for (let si = 0; si < shapes.length; si++) {
        const s = shapes[si];
        const h = test(s, x, y, r);
        if (h.inside) { echo = s.echo; tex = s.texture ?? 'tissue'; grain = s.grain ?? 0; }
        else if (s.wall && h.edge < s.wall.width) { echo = s.wall.echo; tex = 'tissue'; }
        if (s.shadow || s.enhance) {
          if (inside[si] && !h.inside) {
            if (s.shadow) f *= 1 - s.shadow;
            if (s.enhance) f *= s.enhance;
          }
          inside[si] = h.inside;
        }
      }
      if (haze && echo < 0.2) echo += haze * 0.3 * (0.4 + 0.6 * hash(b >> 1, k >> 1));
      const [mod, con] = texMod(tex, x, y, grain);
      const i = k * NB + b;
      E[i] = echo * mod; C[i] = con; F[i] = Math.min(2, f);
    }
  }

  // ── 2. Point-spread blur of the tissue map (no razor-sharp edges) ───────
  const Es = new Float32Array(NB * NS);
  for (let k = 0; k < NS; k++) {
    for (let b = 0; b < NB; b++) {
      let s = 0, n = 0;
      for (let dk = -1; dk <= 1; dk++) for (let db = -1; db <= 1; db++) {
        const kk = k + dk, bb = b + db;
        if (kk < 0 || kk >= NS || bb < 0 || bb >= NB) continue;
        const w = (dk ? 0.6 : 1) * (db ? 0.75 : 1);
        s += E[kk * NB + bb] * w; n += w;
      }
      Es[k * NB + b] = s / n;
    }
  }

  // ── 3. Speckle, interface echoes, focus, compression ────────────────────
  const sp = speckleFields(NS, NB, { gamma: 1 });
  const focus = spec.focus ?? spec.depth * 0.55;
  const gainK = spec.gain ?? 1;
  const G = new Float32Array(NB * NS);
  for (let k = 0; k < NS; k++) {
    const r = k * dr;
    const w = Math.min(1, Math.abs(r - focus) / Math.max(1.2, spec.depth * 0.45));
    const focal = 1 + 0.07 * Math.exp(-(((r - focus) / Math.max(0.6, spec.depth * 0.1)) ** 2));
    for (let b = 0; b < NB; b++) {
      const i = k * NB + b;
      const e = Es[i];
      // Specular echo where tissue changes along the beam (walls, capsules, fascia).
      let spec_ = 0;
      if (k > 0 && k < NS - 1) {
        const d = Math.abs(Math.log(Math.max(0.03, Es[i + NB])) - Math.log(Math.max(0.03, Es[i - NB])));
        spec_ = Math.min(1, d * 0.5) * (0.55 + 0.45 * sp.sharp[i]);
      }
      const s = sp.sharp[i] * (1 - w) + sp.blur[i] * w;
      const A = Math.max(0, e * F[i] * gainK * focal);
      const I = A * (1 - C[i] + C[i] * s) + spec_ * 0.3 * Math.min(1.6, F[i] * gainK);
      G[i] = logDisplay(I, 0.45);
    }
  }

  // ── 4. Colour box ───────────────────────────────────────────────────────
  const box = spec.color?.box;
  const steer = Math.tan(((spec.color?.steer ?? 0) * Math.PI) / 180);
  let boxTest: ((x: number, y: number) => boolean) | null = null;
  if (box) {
    const [bx0, by0, bx1, by1] = box;
    if (geo.probe === 'linear') {
      boxTest = (x, y) => { const xs = x - steer * (y - by0); return xs >= bx0 && xs <= bx1 && y >= by0 && y <= by1; };
    } else {
      const ym = (by0 + by1) / 2;
      const ua = geo.u(bx0, ym), ub = geo.u(bx1, ym), ra = geo.r(0, by0), rb = geo.r(0, by1);
      boxTest = (x, y) => { const uu = geo.u(x, y), rr = geo.r(x, y); return uu >= ua && uu <= ub && rr >= ra && rr <= rb; };
    }
  }
  const power = !!spec.color?.power;

  // ── 5. Scan conversion to the screen ────────────────────────────────────
  // Loop over device pixels (ss per layout pixel) for a sharp, fine-grained image.
  const DW = W * ss;
  const x0 = Math.max(0, Math.floor(area.x * ss)), x1 = Math.min(DW, Math.ceil((area.x + area.w) * ss));
  const y0 = Math.max(0, Math.floor(area.y * ss)), y1 = Math.min(H * ss, Math.ceil((area.y + area.h) * ss));
  for (let dy = y0; dy < y1; dy++) {
    for (let dx = x0; dx < x1; dx++) {
      const o = (dy * DW + dx) * 4;
      const px = (dx + 0.5) / ss, py = (dy + 0.5) / ss;
      const x = (px - geo.ox) / geo.scale, y = (py - geo.oy) / geo.scale;
      data[o + 3] = 255;
      if (!geo.vis(x, y)) { data[o] = data[o + 1] = data[o + 2] = 0; continue; }
      if (boxTest && boxTest(x, y)) {
        let flowShape: Shape | null = null, prof = 0;
        const rr = geo.r(x, y);
        for (const s of shapes) {
          const h = test(s, x, y, rr);
          if (h.inside) { flowShape = s.flow ? s : null; prof = h.prof; }
          else if (s.wall && h.edge < s.wall.width) flowShape = null;
        }
        const fillK = spec.color?.fill ?? 1;
        if (flowShape && prof >= 1 - fillK - 0.001) {
          const fl = flowShape.flow!;
          let f = (0.35 + 0.65 * prof) * fl.dir;
          if (fl.swirl) f = (x < (flowShape.c?.[0] ?? 0) ? 1 : -1) * (0.35 + 0.65 * prof);
          if (fl.mosaic) { const hsh = hash(Math.floor(px / 2), Math.floor(py / 2)); f = hsh < 0.4 ? 1 : hsh < 0.7 ? -0.95 : 0.85 * fl.dir; }
          const c = velColor(f, power || fl.power);
          data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2];
          continue;
        }
        if (spec.color?.noise && !flowShape && hash(Math.floor(px / 2) + 7, Math.floor(py / 2)) < spec.color.noise * 0.35) {
          const c = velColor(hash(Math.floor(py / 2), Math.floor(px / 2)) > 0.5 ? 0.7 : -0.7, power);
          data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2];
          continue;
        }
      }
      // Bilinear sample of the beam-space image.
      const fb = Math.max(0, Math.min(NB - 1.001, ((geo.u(x, y) - u0) / (u1 - u0)) * (NB - 1)));
      const fk = Math.max(0, Math.min(NS - 1.001, geo.r(x, y) / dr));
      const b0 = Math.floor(fb), k0 = Math.floor(fk), tb = fb - b0, tk = fk - k0;
      const i0 = k0 * NB + b0;
      const v = (G[i0] * (1 - tb) + G[i0 + 1] * tb) * (1 - tk) + (G[i0 + NB] * (1 - tb) + G[i0 + NB + 1] * tb) * tk;
      data[o] = data[o + 1] = data[o + 2] = Math.round(255 * v);
    }
  }
  return { geo, boxTest };
}

function drawImageOverlays(ctx: CanvasRenderingContext2D, spec: SceneSpec, geo: Geo, side: 'L' | 'R' | null) {
  const P = (p: Pt) => [geo.ox + p[0] * geo.scale, geo.oy + p[1] * geo.scale] as const;
  // colour box outline
  if (spec.color) {
    const [bx0, by0, bx1, by1] = spec.color.box;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; ctx.beginPath();
    if (geo.probe === 'linear') {
      const s = Math.tan(((spec.color.steer ?? 0) * Math.PI) / 180);
      const c = [[bx0, by0], [bx1, by0], [bx1 + s * (by1 - by0), by1], [bx0 + s * (by1 - by0), by1]].map((q) => P(q as Pt));
      c.forEach(([X, Y], i) => (i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y)));
    } else {
      const ym = (by0 + by1) / 2;
      const ua = geo.u(bx0, ym), ub = geo.u(bx1, ym), ra = geo.r(0, by0), rb = geo.r(0, by1);
      const pts: Pt[] = [];
      for (let k = 0; k <= 12; k++) pts.push(geo.ray(ua + ((ub - ua) * k) / 12, ra));
      for (let k = 12; k >= 0; k--) pts.push(geo.ray(ua + ((ub - ua) * k) / 12, rb));
      pts.map(P).forEach(([X, Y], i) => (i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y)));
    }
    ctx.closePath(); ctx.stroke();
  }
  // gate, beam line and angle cursor
  if (spec.gate) {
    const [gx, gy] = spec.gate.at;
    const gp = P([gx, gy]);
    let top: readonly [number, number];
    let bdx: number, bdy: number;
    if (geo.probe === 'linear') {
      const s = Math.tan(((spec.gate.steer ?? 0) * Math.PI) / 180);
      top = P([gx - s * gy, 0]); const L = Math.hypot(s, 1); bdx = s / L; bdy = 1 / L;
    } else {
      const u = geo.u(gx, gy); top = P(geo.ray(u, 0)); bdx = Math.sin(u); bdy = Math.cos(u);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(gp[0], gp[1]); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    const gh = spec.gate.size ? Math.max(3, (spec.gate.size * geo.scale) / 2) : 5;
    for (const k of [-1, 1]) {
      const cx = gp[0] + k * bdx * gh, cy = gp[1] + k * bdy * gh;
      ctx.beginPath(); ctx.moveTo(cx - bdy * 6, cy + bdx * 6); ctx.lineTo(cx + bdy * 6, cy - bdx * 6); ctx.stroke();
    }
    if (spec.gate.vessel !== undefined) {
      const a = (spec.gate.vessel * Math.PI) / 180;
      ctx.strokeStyle = '#4ade80';
      ctx.beginPath(); ctx.moveTo(gp[0] - Math.cos(a) * 16, gp[1] - Math.sin(a) * 16); ctx.lineTo(gp[0] + Math.cos(a) * 16, gp[1] + Math.sin(a) * 16); ctx.stroke();
    }
  }
  // traces
  for (const t of spec.traces ?? []) {
    if (side && t.side && t.side !== side) continue;
    ctx.strokeStyle = 'rgba(250,204,21,0.9)'; ctx.lineWidth = 1.3; ctx.setLineDash([3, 2]);
    ctx.beginPath(); t.pts.map(P).forEach(([X, Y], i) => (i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y)));
    if (t.closed) ctx.closePath();
    ctx.stroke(); ctx.setLineDash([]);
  }
  // calipers
  for (const c of spec.calipers ?? []) {
    if (side && c.side && c.side !== side) continue;
    const a = P(c.a), b = P(c.b);
    ctx.strokeStyle = 'rgba(250,204,21,0.7)'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
    caliperMark(ctx, a[0], a[1]); caliperMark(ctx, b[0], b[1]);
  }
  return P;
}

// ── Spectral panel ───────────────────────────────────────────────────────────
function renderSpectral(ctx: CanvasRenderingContext2D, s: SpectralSpec, area: { x: number; y: number; w: number; h: number }) {
  const beats = s.beats ?? 3;
  const left = area.x + 4, right = area.x + area.w - 34, top = area.y + 4, bottom = area.y + area.h - 12;
  const sw = Math.round(right - left), sh = Math.round(bottom - top);
  // value range
  let vmax = 0, vmin = 0;
  for (let i = 0; i <= 400; i++) { const v = waveValue(s, (i / 400) * beats) * (s.invert ? -1 : 1); vmax = Math.max(vmax, v); vmin = Math.min(vmin, v); }
  const span = Math.max(vmax, -vmin) * 1.3 || 1;
  let hasNeg = vmin < -0.02 * span;
  const hasPos = vmax > 0.02 * span;
  let topV = hasPos ? (hasNeg ? vmax * 1.25 : span) : span * 0.15;
  let botV = hasNeg ? (hasPos ? vmin * 1.25 : -span) : -span * 0.08;
  if (s.scaleMax) {
    const b = Math.min(0.95, Math.max(0.05, s.baseline ?? 0.5));
    topV = 2 * s.scaleMax * (1 - b); botV = -2 * s.scaleMax * b; hasNeg = true;
  }
  const range = topV - botV;
  /** what the machine displays: velocities past the edge of the scale wrap around */
  const shown = (v: number) => (s.scaleMax && (v > topV || v < botV) ? ((((v - botV) % range) + range) % range) + botV : v);
  const yOf = (v: number) => top + ((topV - v) / (topV - botV)) * sh;
  const xOf = (t: number) => left + (t / beats) * sw;
  const unit = s.unit ?? 'cm/s';

  ctx.fillStyle = '#000'; ctx.fillRect(area.x, area.y, area.w, area.h);
  const im = ctx.createImageData(sw, sh);
  const d = im.data;
  const fill = s.fill ?? 'laminar';
  if (fill !== 'line') {
    for (let cx = 0; cx < sw; cx++) {
      const t = (cx / sw) * beats;
      const raw = waveValue(s, t) * (s.invert ? -1 : 1);
      const v = shown(raw);
      const wrapped = v !== raw;
      const yv = yOf(v), y0 = yOf(0);
      for (let cy = 0; cy < sh; cy++) {
        const o = (cy * sw + cx) * 4; d[o + 3] = 255;
        const yy = top + cy;
        // aliased signal: the part above the top edge reappears from the bottom edge
        const within = wrapped
          ? (raw >= 0 ? (yy >= top && yy <= y0) || (yy >= yOf(v) && yy <= bottom && v < 0) : (yy <= bottom && yy >= y0) || (yy <= yOf(v) && yy >= top && v > 0))
          : v >= 0 ? yy >= yv && yy <= y0 : yy <= yv && yy >= y0;
        let I = 0;
        if (within) {
          const frac = Math.abs(yy - y0) / Math.max(1, Math.abs(yv - y0));
          if (fill === 'cw') I = 0.35 + 0.55 * hash(cx, cy) * (0.5 + frac * 0.6);
          else if (fill === 'broad') I = 0.25 + 0.6 * hash(cx, cy);
          else I = frac > 0.7 ? 0.55 + 0.45 * hash(cx, cy) : frac < 0.05 ? 0.35 * hash(cy, cx) : 0.05 * hash(cx * 3, cy);
        }
        // HITS: short, very bright streaks inside the spectrum, on one side of the baseline only
        if (s.wave === 'hits' && within && [0.45, 1.62, 2.3].some((h) => Math.abs(t - h) < 0.008) && Math.abs(yy - yv) < sh * 0.22) I = 1;
        const gv = Math.round(255 * Math.min(1, I));
        d[o] = d[o + 1] = d[o + 2] = gv;
      }
    }
    blitImage(ctx, im, Math.round(left), Math.round(top), sw, sh);
  } else {
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let cx = 0; cx <= sw; cx++) { const t = (cx / sw) * beats; const y = yOf(waveValue(s, t)); cx ? ctx.lineTo(left + cx, y) : ctx.moveTo(left + cx, y); }
    ctx.stroke();
  }
  // baseline + scale
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(left, yOf(0) + 0.5); ctx.lineTo(right, yOf(0) + 0.5); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '10px system-ui, -apple-system, sans-serif';
  if (fill !== 'line') {
    const stepRaw = (topV - botV) / 4;
    const mag = 10 ** Math.floor(Math.log10(stepRaw));
    const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= stepRaw) ?? stepRaw;
    for (let v = Math.ceil(botV / step) * step; v <= topV; v += step) {
      const y = yOf(v); ctx.fillRect(right + 2, y, 4, 1);
      ctx.fillText(String(Math.round(v * 100) / 100), right + 8, y + 3);
    }
    ctx.fillText(unit, right + 4, area.y + area.h - 2);
  }
  // marks
  for (const m of s.marks ?? []) {
    const v = shown(waveValue(s, m.t) * (s.invert ? -1 : 1));
    caliperMark(ctx, xOf(m.t), yOf(v));
  }
  if (s.bracket) {
    const yb = yOf(0) + (hasNeg && !hasPos ? -10 : 10) * (s.invert ? -1 : 1);
    const ya = Math.min(bottom - 2, Math.max(top + 2, hasNeg ? yOf(vmin) + 8 : yb));
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(xOf(s.bracket.t0), ya - 4); ctx.lineTo(xOf(s.bracket.t0), ya); ctx.lineTo(xOf(s.bracket.t1), ya); ctx.lineTo(xOf(s.bracket.t1), ya - 4); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.font = '600 10px system-ui, -apple-system, sans-serif';
    ctx.fillText(s.bracket.label, (xOf(s.bracket.t0) + xOf(s.bracket.t1)) / 2 - 20, Math.min(bottom - 2, ya + 12));
  }
  if (s.vti) {
    ctx.strokeStyle = 'rgba(250,204,21,0.9)'; ctx.setLineDash([3, 2]); ctx.beginPath();
    for (let k = 0; k <= 60; k++) { const t = s.vti.t0 + ((s.vti.t1 - s.vti.t0) * k) / 60; const X = xOf(t), Y = yOf(waveValue(s, t) * (s.invert ? -1 : 1)); k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  return { xOf, yOf, val: (t: number) => shown(waveValue(s, t) * (s.invert ? -1 : 1)) };
}

// ── M-mode panel ─────────────────────────────────────────────────────────────
function mPos(l: MLayer, t: number, cycles: number): number {
  const a = l.amp ?? 0;
  if (l.motion === 'sniff') {
    const tt = t * cycles;
    const breath = tt > 1.6 && tt < 2.2 ? Math.sin(((tt - 1.6) / 0.6) * Math.PI) : 0;
    return l.y + a * breath + 0.04 * Math.sin(tt * Math.PI * 2);
  }
  return l.y + a * Math.sin((t * cycles + (l.phase ?? 0)) * Math.PI * 2);
}
function renderMMode(ctx: CanvasRenderingContext2D, m: MModeSpec, depth: number, area: { x: number; y: number; w: number; h: number }) {
  const cycles = m.cycles ?? 3;
  const sw = Math.round(area.w - 40), sh = Math.round(area.h - 8);
  const left = area.x + 4, top = area.y + 4;
  const im = ctx.createImageData(sw, sh); const d = im.data;
  for (let cx = 0; cx < sw; cx++) {
    const t = cx / sw;
    for (let cy = 0; cy < sh; cy++) {
      const y = (cy / sh) * depth;
      let e = 0.05;
      for (const l of m.layers) {
        const c = mPos(l, t, cycles);
        if (Math.abs(y - c) < l.thick / 2) e = Math.max(e, l.echo);
      }
      const n = 0.55 + 0.45 * hash(cy, 7) * (0.8 + 0.2 * hash(cx >> 2, cy));
      const v = Math.round(255 * Math.min(1, Math.pow(e * n * 0.9, 0.8)));
      const o = (cy * sw + cx) * 4; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
  }
  ctx.fillStyle = '#000'; ctx.fillRect(area.x, area.y, area.w, area.h);
  blitImage(ctx, im, left, top, sw, sh);
  const yOf = (y: number) => top + (y / depth) * sh, xOf = (t: number) => left + t * sw;
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '10px system-ui, -apple-system, sans-serif';
  for (let cm = 0; cm <= depth; cm += depth > 10 ? 2 : 1) { ctx.fillRect(left + sw + 2, yOf(cm), 4, 1); ctx.fillText(String(cm), left + sw + 8, yOf(cm) + 3); }
  for (const c of m.calipers ?? []) {
    const X = xOf(c.t);
    ctx.strokeStyle = 'rgba(250,204,21,0.8)'; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(X, yOf(c.y0)); ctx.lineTo(X, yOf(c.y1)); ctx.stroke(); ctx.setLineDash([]);
    caliperMark(ctx, X, yOf(c.y0)); caliperMark(ctx, X, yOf(c.y1));
  }
  return { xOf, yOf };
}

// ── Table panel ──────────────────────────────────────────────────────────────
function renderTable(ctx: CanvasRenderingContext2D, t: TableSpec) {
  ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e2e8f0'; ctx.font = '600 12px system-ui, -apple-system, sans-serif';
  ctx.fillText(t.title, 12, 36);
  const cols = t.header.length, cw = (W - 24) / cols, top = 48, rh = Math.min(26, (H - top - 10) / (t.rows.length + 1));
  ctx.fillStyle = 'rgba(14,165,233,0.25)'; ctx.fillRect(12, top, W - 24, rh);
  ctx.font = '600 11px system-ui, -apple-system, sans-serif'; ctx.fillStyle = '#7dd3fc';
  t.header.forEach((h, i) => ctx.fillText(h, 18 + i * cw, top + rh * 0.65));
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  const rowY: number[] = [];
  t.rows.forEach((r, ri) => {
    const y = top + rh * (ri + 1);
    rowY.push(y + rh / 2);
    if (ri % 2) { ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(12, y, W - 24, rh); }
    r.forEach((c, ci) => { ctx.fillStyle = ci === 0 ? '#cbd5e1' : '#facc15'; ctx.fillText(c, 18 + ci * cw, y + rh * 0.65); });
  });
  return rowY;
}

// ── Layout ───────────────────────────────────────────────────────────────────
type Area = { x: number; y: number; w: number; h: number };
function imageAreas(spec: SceneSpec): { main?: Area; L?: Area; R?: Area } {
  const layout = spec.layout ?? (spec.spectral ? 'duplex' : spec.mmode ? 'mmode' : 'full');
  if (layout === 'table' || layout === 'spectral') return {};
  if (layout === 'dual') {
    const half = (W - 6) / 2;
    return { L: { x: 0, y: HEADER + 14, w: half, h: H - HEADER - 18 }, R: { x: half + 6, y: HEADER + 14, w: half, h: H - HEADER - 18 } };
  }
  const split = layout === 'duplex' || layout === 'mmode';
  return { main: { x: split ? 70 : 4, y: HEADER + 2, w: split ? W - 140 : W - 8, h: (split ? SPLIT : H) - HEADER - 6 } };
}

/** Canvas pixel (0…400, 0…300) → image point in cm, or null outside the image. */
export function scenePick(spec: SceneSpec, px: number, py: number): { at: Pt; side?: 'L' | 'R' } | null {
  const areas = imageAreas(spec);
  for (const side of ['main', 'L', 'R'] as const) {
    const a = areas[side];
    if (!a || px < a.x || px > a.x + a.w || py < a.y || py > a.y + a.h) continue;
    const geo = makeGeo(spec, a);
    const x = (px - geo.ox) / geo.scale, y = (py - geo.oy) / geo.scale;
    if (!geo.vis(x, y)) return null;
    return { at: [x, y], side: side === 'main' ? undefined : side };
  }
  return null;
}

/** Image point in cm → canvas pixel. */
export function scenePx(spec: SceneSpec, at: Pt, side?: 'L' | 'R'): [number, number] | null {
  const areas = imageAreas(spec);
  const a = side ? areas[side] : areas.main;
  if (!a) return null;
  const geo = makeGeo(spec, a);
  return [geo.ox + at[0] * geo.scale, geo.oy + at[1] * geo.scale];
}

/** Centimetres per canvas pixel for the image panel (for tolerances). */
export function sceneScale(spec: SceneSpec, side?: 'L' | 'R'): number {
  const areas = imageAreas(spec);
  const a = side ? areas[side] : areas.main ?? areas.L;
  return a ? makeGeo(spec, a).scale : 1;
}

// ── Entry point ──────────────────────────────────────────────────────────────
/** A numbered callout and where its marker sits, in layout units (W × H). */
export interface CalloutOut { n: number; text: string; tone: 'blue' | 'amber'; x?: number; y?: number }

export function renderScene(ctx: CanvasRenderingContext2D, spec: SceneSpec, opts: { labels: boolean }): CalloutOut[] {
  const layout = spec.layout ?? (spec.spectral ? 'duplex' : spec.mmode ? 'mmode' : 'full');
  // Canvases may be backed at 2× (or more) for a sharper image; layout stays in W × H units.
  const ss = canvasScale(ctx, W);
  ctx.setTransform(ss, 0, 0, ss, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const marks: { text: string; x: number; y: number; tone: 'blue' | 'amber' }[] = [];
  const push = (c: Callout, x: number, y: number) => marks.push({ text: c.text, x, y, tone: c.tone ?? 'blue' });

  if (layout === 'table' && spec.table) {
    const rowY = renderTable(ctx, spec.table);
    for (const c of spec.callouts ?? []) if (c.row !== undefined) push(c, W - 22, rowY[c.row] ?? 60);
  } else if (layout === 'spectral' && spec.spectral) {
    const sp = renderSpectral(ctx, spec.spectral, { x: 0, y: HEADER + 4, w: W, h: H - HEADER - 6 });
    for (const c of spec.callouts ?? []) if (c.spec) push(c, sp.xOf(c.spec[0]), sp.yOf(c.spec[1] ?? sp.val(c.spec[0])) - 12);
  } else if (layout === 'dual') {
    const img = ctx.createImageData(W * ss, H * ss);
    const half = (W - 6) / 2;
    const areas = { L: { x: 0, y: HEADER + 14, w: half, h: H - HEADER - 18 }, R: { x: half + 6, y: HEADER + 14, w: half, h: H - HEADER - 18 } };
    const gL = renderImagePanel(ctx, img, spec, areas.L, 'L', ss).geo;
    const gR = renderImagePanel(ctx, img, spec, areas.R, 'R', ss).geo;
    blitImage(ctx, img, 0, 0, W, H);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, HEADER + 14); ctx.fillRect(half, HEADER, 6, H);
    const PL = drawImageOverlays(ctx, spec, gL, 'L');
    const PR = drawImageOverlays(ctx, spec, gR, 'R');
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '600 10px system-ui, -apple-system, sans-serif';
    const [la, lb] = spec.dualLabels ?? ['', ''];
    ctx.fillText(la, 6, HEADER + 10); ctx.fillText(lb, half + 12, HEADER + 10);
    for (const c of spec.callouts ?? []) if (c.at) { const p = (c.side === 'R' ? PR : PL)(c.at); push(c, p[0], p[1]); }
  } else {
    const split = layout === 'duplex' || layout === 'mmode';
    const area = { x: split ? 70 : 4, y: HEADER + 2, w: split ? W - 140 : W - 8, h: (split ? SPLIT : H) - HEADER - 6 };
    const img = ctx.createImageData(W * ss, H * ss);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
    const { geo } = renderImagePanel(ctx, img, spec, area, null, ss);
    blitImage(ctx, img, 0, 0, W, H);
    const P = drawImageOverlays(ctx, spec, geo, null);
    for (const c of spec.callouts ?? []) if (c.at) { const p = P(c.at); push(c, p[0], p[1]); }
    if (layout === 'duplex' && spec.spectral) {
      const sp = renderSpectral(ctx, spec.spectral, { x: 0, y: SPLIT, w: W, h: H - SPLIT });
      for (const c of spec.callouts ?? []) if (c.spec) push(c, sp.xOf(c.spec[0]), sp.yOf(c.spec[1] ?? sp.val(c.spec[0])) - 12);
    }
    if (layout === 'mmode' && spec.mmode) {
      // M-line on the image
      const mx = spec.mmode.x;
      const a = P(geo.probe === 'linear' ? [mx, 0] : geo.ray(geo.u(mx, spec.depth / 2), 0));
      const b = P(geo.probe === 'linear' ? [mx, spec.depth] : geo.ray(geo.u(mx, spec.depth / 2), spec.depth));
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
      const mm = renderMMode(ctx, spec.mmode, spec.depth, { x: 0, y: SPLIT, w: W, h: H - SPLIT });
      for (const c of spec.callouts ?? []) if (c.mm) push(c, mm.xOf(c.mm[0]), mm.yOf(c.mm[1]));
    }
  }

  // Header and readouts.
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, HEADER);
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '600 11px system-ui, -apple-system, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(spec.annotation, 6, 13);
  if (layout !== 'table' && layout !== 'spectral') {
    const probeName = { linear: 'Linear', curved: 'Curved', phased: 'Phased', endo: 'Endocavitary' }[spec.probe];
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(`${probeName} · ${spec.depth} cm`, W - 6, 13); ctx.textAlign = 'left';
  }
  if (spec.readouts?.length) {
    ctx.font = '600 10px system-ui, -apple-system, sans-serif';
    const split = layout === 'duplex' || layout === 'mmode';
    spec.readouts.forEach((r, i) => {
      const y = split ? HEADER + 18 + i * 13 : H - 8 - (spec.readouts!.length - 1 - i) * 13;
      const x = split ? W - 66 : 6;
      const w = ctx.measureText(r).width + 8;
      if (!split) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 2, y - 10, w, 13); }
      ctx.fillStyle = '#facc15'; ctx.fillText(r, x + 2, y);
    });
  }

  if (opts.labels) marks.forEach((m, i) => marker(ctx, i + 1, m.x, m.y, m.tone));
  return marks.map((m, i) => ({ n: i + 1, text: m.text, tone: m.tone, x: m.x, y: m.y }));
}
