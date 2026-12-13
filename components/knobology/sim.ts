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

export const MAX_DEPTH = 20;            // cm represented in the tissue map
export const NR = 260;                  // tissue map rows (depth)
export const NA = 180;                  // tissue map columns (lateral)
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
  const img = ctx.createImageData(W, H);
  const d = b.depth;
  const jitter = b.frozen ? 0 : (opts.tick % 3) - 1;
  const data = img.data;
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const o = (py * W + px) * 4;
      data[o + 3] = 255;
      if (py < IMAGE_TOP - 2) { data[o] = data[o + 1] = data[o + 2] = 0; continue; }
      const w0 = g.toWorld(px, py);
      const { r, a } = toPolar(w0.x, w0.y);
      if (r < 0 || r > d || Math.abs(a) > 1) { data[o] = data[o + 1] = data[o + 2] = 0; continue; }
      if (opts.color) {
        const c = opts.color(r, a, opts.tick);
        if (c) { data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; continue; }
      }
      const i = Math.min(NR - 1, Math.floor((r / MAX_DEPTH) * NR));
      const j = Math.min(NA - 1, Math.max(0, Math.floor(((a + 1) / 2) * (NA - 1)) + jitter));
      const w = Math.min(0.85, Math.abs(r - b.focus) / 3.2);
      const echo = maps.sharp[i * NA + j] * (1 - w) + maps.blur[i * NA + j] * w;
      const I = echo * Math.exp(-ATTEN * r) * b.gain * tgcAt(b.tgc, r / d);
      const v = Math.round(255 * Math.min(1, Math.pow(Math.max(0, I), 0.72)));
      data[o] = data[o + 1] = data[o + 2] = v;
    }
  }
  ctx.putImageData(img, 0, 0);
  return g;
}

/** Colour-Doppler map: +1 = fastest toward the probe (red→yellow), −1 = fastest away (blue→cyan). */
export function velColor(f: number): Rgb {
  const m = Math.min(1, Math.abs(f));
  const hi = m > 0.7 ? ((m - 0.7) / 0.3) * 210 : 0;
  const base = Math.round(110 + 145 * Math.min(1, m * 1.4));
  return f >= 0 ? [base, Math.round(hi), 0] : [0, Math.round(hi), base];
}
