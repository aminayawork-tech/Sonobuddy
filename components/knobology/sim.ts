/**
 * Shared ultrasound simulator for the Knobology Trainer.
 *
 * A curvilinear (abdominal) sector through the right upper quadrant: liver,
 * gallbladder, common bile duct, portal vein and diaphragm, with speckle,
 * depth attenuation, gain, TGC, depth, focus and zoom behaving the way they
 * do on a real machine. Geometry is in cm: x is lateral, y is depth along the
 * centre beam, and (r, a) are polar coordinates from the probe face
 * (r = depth along the beam, a = lateral position −1…1 across the sector).
 */

import { blitImage, canvasScale, logDisplay, speckleFields } from '@/components/imageGuide/bmode';

export const MAX_DEPTH = 20;            // cm represented in the tissue map
export const NR = 840;                  // tissue map rows (depth)
export const NA = 520;                  // tissue map columns (lateral)
export const HALF_ANGLE = 0.62;         // sector half-angle (rad)
export const PROBE_R = 3.2;             // curvilinear probe radius (cm)
export const ATTEN = 0.095;             // per-cm attenuation the TGC must undo
export const TGC_BANDS = 6;
export const LIVER = 0.45;

export const GB = { r: 6.4, a: 0.08, rr: 1.55, ra: 0.33 };     // gallbladder
export const PV = { r: 9.6, a: -0.42, rad: 0.55, lat: 0.55 / 4.2 }; // portal vein
export const CBD = { r: 8.45, a: -0.4, rad: 0.22, lat: 0.12 };      // common bile duct

export interface BMode { depth: number; gain: number; tgc: number[]; focus: number; frozen: boolean }
export interface View { zoom: number; cx: number; cy: number }
/** Beam-space echo maps in dB: sharp (at the focus) and blurred (away from it). */
export interface Maps { sharp: Float32Array; blur: Float32Array }
export type Rgb = [number, number, number];

export function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** Deterministic 0…1 noise for a cell and frame (so a frozen frame stays put). */
export function hash(i: number, j: number, t: number): number {
  let h = (i * 374761393 + j * 668265263 + t * 2147483647) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const pvDist = (r: number, a: number) => Math.hypot((r - PV.r) / PV.rad, (a - PV.a) / PV.lat);
export const cbdDist = (r: number, a: number) => Math.hypot((r - CBD.r) / CBD.rad, (a - CBD.a) / CBD.lat);
export const gbDist = (r: number, a: number) => ((r - GB.r) / GB.rr) ** 2 + ((a - GB.a) / GB.ra) ** 2;

/** Echogenicity of tissue at depth r (cm), lateral a (−1…1). */
export function tissue(r: number, a: number): number {
  if (r < 0.35) return 1.1;                                   // skin
  if (r < 1.4) return 0.32 + 0.18 * Math.sin(r * 23 + a * 4); // subcutaneous layers
  if (r < 1.65) return 0.85;                                  // liver capsule
  const gbd = gbDist(r, a);
  if (gbd < 1) return 0.015;                                  // bile: anechoic
  if (gbd < 1.18) return 0.95;                                // gallbladder wall
  const cd = cbdDist(r, a);
  if (cd < 1) return 0.02;                                    // duct lumen
  if (cd < 1.45) return 0.95;                                 // duct wall
  const pvd = pvDist(r, a);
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

export function buildMaps(): Maps {
  // Tissue along each beam, softened by the point-spread function so edges
  // aren't razor-sharp.
  const T = new Float32Array(NR * NA);
  for (let i = 0; i < NR; i++) {
    const r = ((i + 0.5) / NR) * MAX_DEPTH;
    for (let j = 0; j < NA; j++) T[i * NA + j] = tissue(r, (j / (NA - 1)) * 2 - 1);
  }
  const Ts = new Float32Array(NR * NA);
  for (let i = 0; i < NR; i++) {
    for (let j = 0; j < NA; j++) {
      let s = 0, n = 0;
      for (let di = -1; di <= 1; di++) for (let dj = -2; dj <= 2; dj++) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || ii >= NR || jj < 0 || jj >= NA) continue;
        const w = (di ? 0.6 : 1) * (1 - Math.abs(dj) * 0.25);
        s += T[ii * NA + jj] * w; n += w;
      }
      Ts[i * NA + j] = s / n;
    }
  }
  // Real speckle (see imageGuide/bmode.ts): fine at the focus, coarser away
  // from it. Interfaces facing the beam add a specular echo.
  const sp = speckleFields(NR, NA, { seed: 42, gamma: 1 });
  const sharp = new Float32Array(NR * NA), blur = new Float32Array(NR * NA);
  for (let i = 0; i < NR; i++) {
    for (let j = 0; j < NA; j++) {
      const o = i * NA + j;
      let spec = 0;
      if (i > 0 && i < NR - 1) {
        const d = Math.abs(Math.log(Math.max(0.03, Ts[o + NA])) - Math.log(Math.max(0.03, Ts[o - NA])));
        spec = Math.min(1, d * 0.5) * 0.28 * (0.55 + 0.45 * sp.sharp[o]);
      }
      // Stored in dB so live frames only add the gain and look up a grey level.
      sharp[o] = 20 * Math.log10(Math.max(1e-5, Ts[o] * sp.sharp[o] + spec));
      blur[o] = 20 * Math.log10(Math.max(1e-5, Ts[o] * sp.blur[o] + spec));
    }
  }
  return { sharp, blur };
}

let cachedMaps: Maps | null = null;
export function getMaps(): Maps {
  if (!cachedMaps) cachedMaps = buildMaps();
  return cachedMaps;
}

export function tgcAt(tgc: number[], frac: number): number {
  const x = Math.min(TGC_BANDS - 1, Math.max(0, frac * TGC_BANDS - 0.5));
  const i = Math.floor(x), t = x - i;
  return tgc[i] * (1 - t) + tgc[Math.min(TGC_BANDS - 1, i + 1)] * t;
}

/** Average displayed brightness of liver at a given depth (what the eye judges). */
export function liverBrightness(depth: number, gain: number, tgc: number[], r: number) {
  return LIVER * Math.exp(-ATTEN * r) * gain * tgcAt(tgc, r / depth);
}

/** A well-set B-mode image: even TGC, mid-gray liver, focus where asked. */
export function optimizedBMode(depth: number, focus: number): BMode {
  const tgc = Array.from({ length: TGC_BANDS }, (_, i) => {
    const r = ((i + 0.5) / TGC_BANDS) * depth;
    return Math.min(2.2, Math.max(0.3, Math.exp(ATTEN * (r - depth / 2))));
  });
  const gain = 0.3 / (LIVER * Math.exp((-ATTEN * depth) / 2));
  return { depth, gain, tgc, focus, frozen: false };
}

// ── Geometry ────────────────────────────────────────────────────────────────
export const toPolar = (x: number, y: number) => ({
  r: Math.hypot(x, y + PROBE_R) - PROBE_R,
  a: Math.atan2(x, y + PROBE_R) / HALF_ANGLE,
});
export const fromPolar = (r: number, a: number) => ({
  x: (r + PROBE_R) * Math.sin(a * HALF_ANGLE),
  y: (r + PROBE_R) * Math.cos(a * HALF_ANGLE) - PROBE_R,
});

export interface Geometry {
  scale: number;
  toWorld: (px: number, py: number) => { x: number; y: number };
  toPx: (x: number, y: number) => { px: number; py: number };
}

export const IMAGE_TOP = 26; // canvas px above the image for labels

export function geometry(W: number, H: number, depth: number, view?: View | null): Geometry {
  const span = H - IMAGE_TOP - 6;
  const scale = (span / depth) * (view?.zoom ?? 1);
  const cx = view ? view.cx : 0;
  const cy = view ? view.cy : depth / 2;
  const pcy = IMAGE_TOP + span / 2;
  return {
    scale,
    toWorld: (px, py) => ({ x: cx + (px - W / 2) / scale, y: cy + (py - pcy) / scale }),
    toPx: (x, y) => ({ px: W / 2 + (x - cx) * scale, py: pcy + (y - cy) * scale }),
  };
}

// Per-pixel polar coordinates for the current canvas, depth and view. They
// only change when the depth, zoom or canvas size does, so live frames reuse them.
interface PixelMap { key: string; r: Float32Array; a: Float32Array; fi: Float32Array; fj: Float32Array; inside: Uint8Array }
let pixelMap: PixelMap | null = null;
function pixelMapFor(W: number, H: number, ss: number, depth: number, g: Geometry, view?: View | null): PixelMap {
  const key = `${W}x${H}@${ss}:${depth}:${view ? `${view.zoom},${view.cx},${view.cy}` : ''}`;
  if (pixelMap?.key === key) return pixelMap;
  const n = W * ss * H * ss;
  const m: PixelMap = { key, r: new Float32Array(n), a: new Float32Array(n), fi: new Float32Array(n), fj: new Float32Array(n), inside: new Uint8Array(n) };
  for (let dy = 0, i = 0; dy < H * ss; dy++) {
    for (let dx = 0; dx < W * ss; dx++, i++) {
      const px = (dx + 0.5) / ss, py = (dy + 0.5) / ss;
      if (py < IMAGE_TOP - 2) continue;
      const w0 = g.toWorld(px, py);
      const { r, a } = toPolar(w0.x, w0.y);
      if (r < 0 || r > depth || Math.abs(a) > 1) continue;
      m.inside[i] = 1; m.r[i] = r; m.a[i] = a;
      m.fi[i] = Math.max(0, Math.min(NR - 1.001, (r / MAX_DEPTH) * NR - 0.5));
      m.fj[i] = ((a + 1) / 2) * (NA - 1);
    }
  }
  pixelMap = m;
  return m;
}

// Grey level for a decibel value: the log-compression curve, tabulated.
const LUT_MIN = -80, LUT_STEP = 0.05;
const grayLut = (() => {
  const t = new Uint8Array(Math.round(100 / LUT_STEP) + 1);
  for (let i = 0; i < t.length; i++) t[i] = Math.round(255 * logDisplay(Math.pow(10, (LUT_MIN + i * LUT_STEP) / 20), 0.3, 40, 1.5));
  return t;
})();

/**
 * Paint the B-mode image (and optional colour Doppler) into the canvas.
 * `color` is asked for every pixel inside the sector; returning a colour
 * paints it over the grayscale.
 */
export function renderImage(
  ctx: CanvasRenderingContext2D, W: number, H: number, maps: Maps, b: BMode,
  opts: { view?: View | null; tick: number; color?: ((r: number, a: number, tick: number) => Rgb | null) | null },
): Geometry {
  const g = geometry(W, H, b.depth, opts.view);
  // W × H is the layout size; the canvas may be backed at 2× for a sharper image.
  const ss = canvasScale(ctx, W);
  ctx.setTransform(ss, 0, 0, ss, 0, 0);
  const img = ctx.createImageData(W * ss, H * ss);
  const d = b.depth;
  const jitter = b.frozen ? 0 : (opts.tick % 3) - 1;
  const data = img.data;
  const pm = pixelMapFor(W, H, ss, d, g, opts.view);

  // Depth-dependent gain in dB (attenuation, overall gain, TGC), tabulated along the beam.
  const NK = 512;
  const gainDb = new Float32Array(NK + 1);
  for (let k = 0; k <= NK; k++) {
    const r = (k / NK) * d;
    gainDb[k] = 20 * Math.log10(Math.max(1e-6, Math.exp(-ATTEN * r) * b.gain * tgcAt(b.tgc, r / d)));
  }
  const lutMax = grayLut.length - 1;

  for (let i = 0, o = 0; i < pm.inside.length; i++, o += 4) {
    data[o + 3] = 255;
    if (!pm.inside[i]) { data[o] = data[o + 1] = data[o + 2] = 0; continue; }
    const r = pm.r[i];
    if (opts.color) {
      const c = opts.color(r, pm.a[i], opts.tick);
      if (c) { data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; continue; }
    }
    // Bilinear sample of the beam-space maps (in dB); live frames shift by a beam.
    const fi = pm.fi[i];
    const fj = Math.max(0, Math.min(NA - 1.001, pm.fj[i] + jitter));
    const i0 = fi | 0, j0 = fj | 0, ti = fi - i0, tj = fj - j0;
    const o0 = i0 * NA + j0;
    const S = maps.sharp, B = maps.blur;
    const sv = (S[o0] * (1 - tj) + S[o0 + 1] * tj) * (1 - ti) + (S[o0 + NA] * (1 - tj) + S[o0 + NA + 1] * tj) * ti;
    const bv = (B[o0] * (1 - tj) + B[o0 + 1] * tj) * (1 - ti) + (B[o0 + NA] * (1 - tj) + B[o0 + NA + 1] * tj) * ti;
    const w = Math.min(0.85, Math.abs(r - b.focus) / 3.2);
    const db = sv * (1 - w) + bv * w + gainDb[Math.min(NK, Math.round((r / d) * NK))];
    const li = Math.round((db - LUT_MIN) / LUT_STEP);
    data[o] = data[o + 1] = data[o + 2] = grayLut[li < 0 ? 0 : li > lutMax ? lutMax : li];
  }
  blitImage(ctx, img, 0, 0, W, H);
  return g;
}

/** Colour-Doppler map: +1 = fastest toward the probe (red→yellow), −1 = fastest away (blue→cyan). */
export function velColor(f: number): Rgb {
  const m = Math.min(1, Math.abs(f));
  const hi = m > 0.7 ? ((m - 0.7) / 0.3) * 210 : 0;
  const base = Math.round(110 + 145 * Math.min(1, m * 1.4));
  return f >= 0 ? [base, Math.round(hi), 0] : [0, Math.round(hi), base];
}
