/**
 * Realistic B-mode speckle, shared by the image guides and the Knobology
 * Trainer.
 *
 * Real speckle is the interference of many tiny scatterers inside the beam:
 * complex (phase + amplitude) noise blurred by the system's point-spread
 * function, which is short along the beam and wider across it, and widest
 * away from the focus. Its envelope is Rayleigh-distributed, and the scanner
 * then compresses it for display. Building it that way, rather than painting
 * random pixels, is what makes the grain look like a real scan.
 *
 * Fields are row-major: rows run down the beam (depth), columns across beams.
 */

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed + 0.5) / 4294967296;
  };
}

function gaussKernel(sigma: number): Float32Array {
  const rad = Math.max(1, Math.ceil(sigma * 2.6));
  const k = new Float32Array(rad * 2 + 1);
  let s = 0;
  for (let i = -rad; i <= rad; i++) { const v = Math.exp(-(i * i) / (2 * sigma * sigma)); k[i + rad] = v; s += v; }
  for (let i = 0; i < k.length; i++) k[i] /= s;
  return k;
}

/** Blur along rows (axis 'r', down the beam) or columns (axis 'c', across beams). */
function blur1d(src: Float32Array, rows: number, cols: number, sigma: number, axis: 'r' | 'c'): Float32Array {
  const k = gaussKernel(sigma), rad = (k.length - 1) / 2;
  const out = new Float32Array(src.length);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let s = 0;
      for (let t = -rad; t <= rad; t++) {
        const rr = axis === 'r' ? Math.min(rows - 1, Math.max(0, r + t)) : r;
        const cc = axis === 'c' ? Math.min(cols - 1, Math.max(0, c + t)) : c;
        s += src[rr * cols + cc] * k[t + rad];
      }
      out[r * cols + c] = s;
    }
  }
  return out;
}

export interface SpeckleFields {
  rows: number; cols: number;
  /** display-compressed speckle (mean 1) at the focus: finest grain */
  sharp: Float32Array;
  /** the same scatterers seen with a wider beam, away from the focus */
  blur: Float32Array;
}

const cache = new Map<string, SpeckleFields>();

/**
 * Speckle for a rows × cols beam grid. sigma values are in grid cells.
 * gamma < 1 compresses the envelope the way a scanner's log compression does.
 */
export function speckleFields(rows: number, cols: number, opts: { seed?: number; axial?: number; lateral?: number; lateralFar?: number; gamma?: number } = {}): SpeckleFields {
  const { seed = 7, axial = 0.8, lateral = 1.1, lateralFar = 2.6, gamma = 0.62 } = opts;
  const key = `${rows}x${cols}:${seed}:${axial}:${lateral}:${lateralFar}:${gamma}`;
  const hit = cache.get(key);
  if (hit) return hit;

  // Complex Gaussian scatterers (Box–Muller).
  const rand = rng(seed);
  const n = rows * cols;
  const re = new Float32Array(n), im = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.sqrt(-2 * Math.log(rand())), t = 2 * Math.PI * rand();
    re[i] = a * Math.cos(t); im[i] = a * Math.sin(t);
  }
  const reA = blur1d(re, rows, cols, axial, 'r'), imA = blur1d(im, rows, cols, axial, 'r');

  const envelope = (latSigma: number) => {
    const r2 = blur1d(reA, rows, cols, latSigma, 'c'), i2 = blur1d(imA, rows, cols, latSigma, 'c');
    const out = new Float32Array(n);
    let sum = 0;
    for (let i = 0; i < n; i++) { const v = Math.pow(Math.hypot(r2[i], i2[i]), gamma); out[i] = v; sum += v; }
    const mean = sum / n || 1;
    for (let i = 0; i < n; i++) out[i] /= mean;
    return out;
  };

  const f: SpeckleFields = { rows, cols, sharp: envelope(lateral), blur: envelope(lateralFar) };
  cache.set(key, f);
  return f;
}

/** Smooth 0…1 value noise on a unit grid (for coarse, mottled parenchyma). */
export function valueNoise(x: number, y: number, seed = 3): number {
  const h = (i: number, j: number) => {
    let v = (i * 374761393 + j * 668265263 + seed * 2246822519) >>> 0;
    v = Math.imul(v ^ (v >>> 13), 1274126177) >>> 0;
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  };
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const a = h(i, j) * (1 - su) + h(i + 1, j) * su;
  const b = h(i, j + 1) * (1 - su) + h(i + 1, j + 1) * su;
  return a * (1 - sv) + b * sv;
}

/**
 * Display compression for bright echoes: linear up to a knee, then rolling off
 * toward white instead of clipping, the way a scanner's log compression keeps
 * bright tissue grainy rather than salt-and-pepper.
 */
export function softClip(v: number, knee = 0.68): number {
  if (v <= knee) return Math.max(0, v);
  const room = 1 - knee;
  return knee + room * (1 - Math.exp(-(v - knee) / room));
}

/**
 * Scanner-style display mapping: echo intensity → decibels → grey level over a
 * fixed dynamic range, with a gentle curve. Log compression is what makes real
 * speckle look like soft, even grain instead of salt-and-pepper.
 * `ref` is the intensity shown as mid-grey (≈0.55).
 */
export function logDisplay(I: number, ref: number, dynRange = 46, curve = 1.6): number {
  const db = 20 * Math.log10(Math.max(1e-5, I / ref));
  const v = (db + dynRange * 0.69) / dynRange;
  return v <= 0 ? 0 : v >= 1 ? 1 : Math.pow(v, curve);
}

/**
 * Draw an ImageData through the current transform. putImageData ignores the
 * canvas transform, so high-resolution image layers go through a scratch
 * canvas and drawImage instead.
 */
let scratch: HTMLCanvasElement | null = null;
export function blitImage(ctx: CanvasRenderingContext2D, img: ImageData, x: number, y: number, w: number, h: number) {
  if (!scratch) scratch = document.createElement('canvas');
  if (scratch.width !== img.width || scratch.height !== img.height) { scratch.width = img.width; scratch.height = img.height; }
  scratch.getContext('2d')!.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(scratch, 0, 0, img.width, img.height, x, y, w, h);
  ctx.restore();
}

/** Device pixels per layout pixel for a canvas drawn in a W-wide layout. */
export function canvasScale(ctx: CanvasRenderingContext2D, layoutW: number): number {
  return Math.max(1, Math.round(ctx.canvas.width / layoutW));
}
