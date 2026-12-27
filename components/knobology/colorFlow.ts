import { fromPolar, hash, pvDist, velColor, type Geometry, type Rgb } from './sim';

/** Portal vein color Doppler, shared by the practice lesson and the course. */
export const BOX_R = 1.4;   // half-height of the colour box along the beam (cm)
export const BOX_A = 0.3;   // half-width across the sector (−1…1 units)
const VPEAK = 22;           // portal vein centre-stream velocity toward the probe (cm/s)
export const NOISE = 2.3;   // colour gain above which noise appears in tissue

export interface ColorBox { r: number; a: number }

export function flowColor(box: ColorBox, scale: number, cgain: number, r: number, a: number, t: number): Rgb | null {
  if (Math.abs(r - box.r) > BOX_R || Math.abs(a - box.a) > BOX_A) return null;
  const d = pvDist(r, a);
  const ci = Math.floor(r * 30), cj = Math.floor(a * 260);
  if (d < 1) {
    const prof = 1 - d * d;                                  // laminar: fastest in the middle
    if (cgain * (0.3 + 0.7 * prof) < 0.5) return null;     // too little gain to detect the slow edges
    let v = VPEAK * prof * (1 + 0.08 * Math.sin(t * 0.6));
    if (v < scale * 0.08) return null;                     // wall filter removes the slowest flow
    v = ((v + scale) % (2 * scale)) - scale;           // aliasing: wraps past the scale
    return velColor(v / scale);
  }
  if (hash(ci, cj, t) * cgain > NOISE) return velColor(hash(cj, ci, t + 7) * 2 - 1); // colour noise
  return null;
}

export function drawColorBox(ctx: CanvasRenderingContext2D, g: Geometry, box: ColorBox, scale: number) {
  // Colour box: follows the sector's shape (two arcs, two radial sides).
  const pts: { px: number; py: number }[] = [];
  const r0 = box.r - BOX_R, r1 = box.r + BOX_R, a0 = box.a - BOX_A, a1 = box.a + BOX_A;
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
  ctx.fillText(`+${scale}`, x + 13, y0 + 8);
  ctx.fillText(`−${scale}`, x + 13, y0 + h);
  ctx.fillText('cm/s', x + 13, y0 + h / 2 + 4);
}
