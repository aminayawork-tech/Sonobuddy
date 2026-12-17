/**
 * Simulated reference images for vascular protocol views: a linear-probe
 * B-mode / color image and, for Doppler views, a spectral trace underneath —
 * laid out like a duplex screen. Everything is drawn from a small anatomical
 * model so labels can point at real structures. These are teaching sketches,
 * not patient images.
 */

import { blitImage, canvasScale, logDisplay, speckleFields } from './bmode';

export type VascScene = 'long' | 'trans' | 'bifurcation' | 'vertebral' | 'plaque';
export type Waveform = 'cca' | 'ica' | 'eca' | 'vert';

export interface VascSpec {
  scene: VascScene;
  vessel?: 'CCA' | 'ICA' | 'ECA';   // which vessel the long-axis view is centred on
  color?: boolean;
  spectral?: Waveform;
  gateX?: number;                   // gate position across the image (0…1)
  annotation: string;               // on-screen text, e.g. "RT CCA PROX"
  measure?: 'diameter' | 'plaque';
  psv?: number;
  edv?: number;
  ratio?: string;                   // e.g. ICA/CCA ratio text
  tap?: boolean;                    // show temporal-tap oscillations (ECA)
}

type Pt = [number, number];
interface Tube { name: string; pts: Pt[]; r: number[]; kind: 'artery' | 'vein'; flow: 1 | -1 }
interface Label { text: string; at: Pt; to: Pt; tone?: 'blue' | 'amber' }

const W = 400, H = 300;
const HEADER = 18;
const SPLIT = 172;          // top of the spectral area in Doppler views
const PROBE_W = 4;          // linear footprint (cm)
const STEER = (20 * Math.PI) / 180;
const SLOPE = Math.tan((10 * Math.PI) / 180);

function hash(i: number, j: number): number {
  let h = (i * 374761393 + j * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Beam speckle for the linear image (columns = beams) in device pixels, finer near the focus. */
function speckle(dx: number, dy: number, ss: number): number {
  const sp = speckleFields(H * ss, W * ss, { seed: 5, gamma: 1 });
  const i = Math.min(H * ss - 1, Math.max(0, dy)) * W * ss + Math.min(W * ss - 1, Math.max(0, dx));
  const w = Math.min(1, Math.abs(dy / ss - H * 0.5) / (H * 0.45));
  return sp.sharp[i] * (1 - w) + sp.blur[i] * w;
}

function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = dx * dx + dy * dy || 1e-9;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
  return { d: Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy), t };
}

/** Normalized distance (distance / local radius) from a tube's centreline. */
function tubeDn(t: Tube, p: Pt): number {
  if (t.pts.length === 1) return Math.hypot(p[0] - t.pts[0][0], p[1] - t.pts[0][1]) / t.r[0];
  let best = Infinity;
  for (let i = 0; i < t.pts.length - 1; i++) {
    const { d, t: u } = segDist(p, t.pts[i], t.pts[i + 1]);
    const r = t.r[i] * (1 - u) + t.r[i + 1] * u;
    best = Math.min(best, d / r);
  }
  return best;
}

interface Scene {
  depth: number;
  tubes: Tube[];
  extra?: (x: number, y: number) => number | null;  // non-vessel structures (thyroid, bone…)
  gate?: Pt;
  labels: Label[];
  calipers?: [Pt, Pt][];
  colorBox?: { x0: number; x1: number; y0: number; y1: number };
  bulbReversal?: (x: number, y: number) => boolean;
}

function line(x0: number, y0: number, x1: number, y1: number, n = 6): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n] as Pt);
}

function buildScene(spec: VascSpec): Scene {
  const split = !!spectralOf(spec);
  const depth = split ? 3.0 : 3.2;
  const yc = (x: number) => 1.75 + SLOPE * (x - 2); // vessel slopes up toward the head (screen left)
  const gx = (spec.gateX ?? 0.5) * PROBE_W;

  switch (spec.scene) {
    case 'trans': {
      const thyroid = (x: number, y: number) => {
        const d = ((x - 3.35) / 0.75) ** 2 + ((y - 1.55) / 0.55) ** 2;
        return d < 1 ? 0.78 : null;
      };
      return {
        depth,
        tubes: [
          { name: 'CCA', pts: [[2.3, 1.8]], r: [0.34], kind: 'artery', flow: 1 },
          { name: 'IJV', pts: [[1.25, 1.35], [1.75, 1.3]], r: [0.32, 0.32], kind: 'vein', flow: -1 },
        ],
        extra: (x, y) => {
          const scm = ((x - 1.35) / 1.45) ** 2 + ((y - 0.62) / 0.3) ** 2;
          if (scm < 1) return 0.22 + 0.2 * Math.sin(x * 26 + y * 9) ** 2;
          if (x > 3.85 && y > 1.0) { // trachea: bright air interface with shadow
            const top = 1.0 + 0.25 * ((x - 4) ** 2);
            if (Math.abs(y - top) < 0.06) return 1.3;
            if (y > top) return 0.07 + 0.05 * Math.sin(y * 18) ** 2;
          }
          return thyroid(x, y);
        },
        labels: [
          { text: 'CCA (round, pulsatile)', at: [2.3, 2.75], to: [2.08, 1.72] },
          { text: 'IJV (lateral, compressible)', at: [0.85, 0.55], to: [1.4, 1.1] },
          { text: 'Thyroid', at: [3.3, 2.7], to: [3.3, 1.9] },
          { text: 'SCM (muscle over the vessels)', at: [0.35, 2.4], to: [0.75, 0.6] },
        ],
        calipers: spec.measure === 'diameter' ? [[[2.3, 1.46], [2.3, 2.14]]] : undefined,
      };
    }
    case 'bifurcation': {
      const split0 = 1.9;
      const ica: Tube = { name: 'ICA', pts: [[split0 - 0.4, yc(split0 - 0.4) + 0.05], [split0 + 0.3, yc(split0) + 0.22], [split0 + 1.0, yc(split0) + 0.38], [PROBE_W + 0.2, yc(split0) + 0.55]], r: [0.36, 0.44, 0.34, 0.3], kind: 'artery', flow: 1 };
      const eca: Tube = { name: 'ECA', pts: [[split0 - 0.2, yc(split0) - 0.05], [split0 + 0.6, yc(split0) - 0.45], [PROBE_W + 0.2, yc(split0) - 0.95]], r: [0.22, 0.2, 0.18], kind: 'artery', flow: 1 };
      const sup: Tube = { name: 'branch', pts: [[split0 + 0.95, yc(split0) - 0.62], [split0 + 1.35, yc(split0) - 1.05]], r: [0.07, 0.06], kind: 'artery', flow: 1 };
      const cca: Tube = { name: 'CCA', pts: line(-0.2, yc(-0.2), split0, yc(split0), 4), r: [0.34, 0.34, 0.34, 0.35, 0.36], kind: 'artery', flow: 1 };
      return {
        depth,
        tubes: [cca, ica, eca, sup],
        colorBox: spec.color ? { x0: 0.2, x1: 3.9, y0: 0.55, y1: 2.85 } : undefined,
        bulbReversal: (x, y) => { const m = split0 + 0.35, hw = 0.45; const k = Math.abs(x - m) / hw; return k < 1 && y > yc(x) + 0.32 && tubeDn(ica, [x, y]) > 0.5 + 0.3 * k * k; },
        labels: [
          { text: 'CCA', at: [0.5, 2.7], to: [0.7, yc(0.7) + 0.2] },
          { text: 'ICA (deeper, larger, no branches)', at: [2.2, 2.85], to: [3.2, yc(split0) + 0.6] },
          { text: 'ECA (branches)', at: [3.0, 0.4], to: [2.75, yc(split0) - 0.55] },
          { text: 'Bulb: a little reversed flow along the outer wall is normal', at: [0.3, 0.45], to: [split0 + 0.35, yc(split0 + 0.35) + 0.62], tone: 'amber' },
        ],
      };
    }
    case 'vertebral': {
      const ya = 2.25;
      const procs = [0.55, 2.35, 4.15];
      return {
        depth,
        tubes: [
          { name: 'VA', pts: line(-0.2, ya + 0.18, PROBE_W + 0.2, ya - 0.18, 4), r: [0.17, 0.17, 0.17, 0.17, 0.17], kind: 'artery', flow: 1 },
          { name: 'VV', pts: line(-0.2, ya - 0.22, PROBE_W + 0.2, ya - 0.58, 4), r: [0.15, 0.15, 0.15, 0.15, 0.15], kind: 'vein', flow: -1 },
        ],
        extra: (x, y) => {
          for (const p of procs) {
            if (Math.abs(x - p) < 0.32) {
              const top = 1.2 + 0.35 * ((x - p) / 0.32) ** 2;
              if (Math.abs(y - top) < 0.07) return 1.35;
              if (y > top) return 0.04;
            }
          }
          return null;
        },
        colorBox: spec.color ? { x0: 0.45, x1: 3.8, y0: 1.0, y1: 2.65 } : undefined,
        gate: [1.45, ya + 0.06],
        labels: [
          { text: 'Vertebral artery', at: [0.2, 2.85], to: [1.2, ya + 0.08] },
          { text: 'Vertebral vein (opposite color)', at: [1.35, 0.55], to: [3.2, ya - 0.48] },
          { text: 'Transverse process: bright edge, shadow below', at: [2.2, 2.85], to: [2.35, 2.6], tone: 'amber' },
        ],
      };
    }
    case 'plaque': {
      const cca: Tube = { name: 'CCA', pts: line(-0.2, yc(-0.2), PROBE_W + 0.2, yc(PROBE_W + 0.2), 4), r: [0.34, 0.35, 0.4, 0.42, 0.4], kind: 'artery', flow: 1 };
      const px0 = 1.5, px1 = 3.1;
      const plaqueTop = (x: number) => yc(x) + 0.4 - 0.34 * Math.sin(Math.PI * (x - px0) / (px1 - px0));
      return {
        depth,
        tubes: [cca],
        extra: (x, y) => {
          if (x > px0 && x < px1) {
            const floor = yc(x) + 0.38;
            const top = plaqueTop(x);
            if (y > top && y < floor) return Math.abs(x - 2.7) < 0.13 && y < top + 0.08 ? 1.4 : 0.55 + 0.25 * Math.sin(x * 30 + y * 20);
            if (Math.abs(x - 2.7) < 0.13 && y > top + 0.08) return 0.05; // shadow behind the calcified part
          }
          return null;
        },
        labels: [
          { text: 'Plaque on the far wall', at: [0.25, 2.95], to: [1.95, plaqueTop(1.95) + 0.14] },
          { text: 'Calcium: bright, with a shadow behind it', at: [2.6, 2.95], to: [2.7, plaqueTop(2.7) + 0.75], tone: 'amber' },
          { text: 'Residual lumen (where blood still flows)', at: [2.3, 0.6], to: [2.0, yc(2.0) - 0.18] },
        ],
        calipers: spec.measure === 'plaque' ? [[[px0 + 0.05, yc(px0 + 0.05) + 0.4], [px1 - 0.05, yc(px1 - 0.05) + 0.4]], [[2.3, plaqueTop(2.3) + 0.01], [2.3, yc(2.3) + 0.39]]] : undefined,
      };
    }
    case 'long':
    default: {
      const tube: Tube = { name: spec.vessel ?? 'CCA', pts: line(-0.2, yc(-0.2), PROBE_W + 0.2, yc(PROBE_W + 0.2), 4), r: Array(5).fill(spec.vessel === 'ECA' ? 0.22 : spec.vessel === 'ICA' ? 0.3 : 0.34), kind: 'artery', flow: 1 };
      return {
        depth,
        tubes: [tube],
        colorBox: spec.color ? { x0: gx - 1.1, x1: gx + 1.1, y0: 0.9, y1: 2.6 } : undefined,
        gate: [gx, yc(gx)],
        labels: [
          { text: spec.vessel ?? 'CCA', at: [0.15, 2.75], to: [0.6, yc(0.6) + 0.15] },
          { text: 'Gate: small, mid-stream', at: [2.55, 0.5], to: [gx + 0.05, yc(gx) - 0.08] },
        ],
      };
    }
  }
}

function spectralOf(spec: VascSpec): Waveform | undefined { return spec.spectral; }

/** One cardiac cycle, phase 0…1 → velocity (cm/s). */
function waveform(kind: Waveform, psv: number, edv: number, phase: number, tap: boolean): number {
  const p = phase;
  const up = 0.03, peak = 0.1;
  const w = kind === 'eca' ? 0.04 : kind === 'cca' ? 0.055 : 0.075;
  const sw = p < peak ? up : w;
  const sys = (psv - edv) * Math.exp(-(((p - peak) / sw) ** 2));
  let dia: number;
  if (kind === 'eca') {
    dia = edv * (1 + 2.0 * Math.exp(-(((p - 0.3) / 0.05) ** 2))) * Math.min(1, p / 0.18 + 0.15);
    if (tap && p > 0.42) dia += 7 * Math.sin(p * 2 * Math.PI * 9);
  } else {
    const hump = kind === 'cca' ? 0.9 : 0.55;
    dia = edv * (1 + hump * Math.exp(-(((p - 0.32) / 0.16) ** 2)));
  }
  return Math.max(0, sys + dia);
}

export interface Callout { n: number; text: string; tone: 'blue' | 'amber' }

function drawMarker(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, tone: 'blue' | 'amber') {
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fillStyle = tone === 'amber' ? '#f59e0b' : '#0ea5e9';
  ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(n), x, y + 3.5);
  ctx.textAlign = 'left';
}

function drawCaliper(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y);
  ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
  ctx.stroke();
}

export function renderVascular(ctx: CanvasRenderingContext2D, spec: VascSpec, opts: { labels: boolean }): Callout[] {
  const scene = buildScene(spec);
  const wave = spectralOf(spec);
  const imgBottom = wave ? SPLIT - 2 : H;
  const scale = (imgBottom - HEADER) / scene.depth;          // px per cm
  const imgW = PROBE_W * scale;
  const x0 = (W - imgW) / 2;
  const toPx = (p: Pt) => [x0 + p[0] * scale, HEADER + p[1] * scale] as const;

  // Canvases may be backed at 2× for a sharper image; layout stays in W × H units.
  const ss = canvasScale(ctx, W);
  ctx.setTransform(ss, 0, 0, ss, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const img = ctx.createImageData(W * ss, H * ss);
  const data = img.data;
  const box = scene.colorBox;
  const tanS = Math.tan(STEER);

  for (let dy = 0; dy < imgBottom * ss; dy++) {
    for (let dx = 0; dx < W * ss; dx++) {
      const o = (dy * W * ss + dx) * 4;
      const px = (dx + 0.5) / ss, py = (dy + 0.5) / ss;
      data[o + 3] = 255;
      if (py < HEADER || px < x0 || px >= x0 + imgW) { data[o] = data[o + 1] = data[o + 2] = 0; continue; }
      const x = (px - x0) / scale, y = (py - HEADER) / scale;
      const p: Pt = [x, y];

      // Echogenicity of the background layers.
      let e: number;
      if (y < 0.08) e = 1.1;
      else if (y < 0.3) e = 0.3;
      else if (y < 1.0 && spec.scene !== 'vertebral') e = 0.28 + 0.22 * Math.sin(y * 34 + Math.sin(x * 3) * 2) ** 2; // SCM striations
      else e = 0.42;

      // Vessels.
      let lumen: Tube | null = null, lumenDn = 9;
      for (const t of scene.tubes) {
        const dn = tubeDn(t, p);
        if (dn < lumenDn) { lumenDn = dn; lumen = t; }
      }
      if (lumen) {
        if (lumen.kind === 'artery') {
          if (lumenDn < 0.82) e = 0.025;
          else if (lumenDn < 0.88) e = 0.85;       // intima
          else if (lumenDn < 0.95) e = 0.2;        // media
          else if (lumenDn < 1.12) e = 1.05;       // adventitia
          else lumen = null;
        } else {
          if (lumenDn < 0.95) e = 0.04;
          else if (lumenDn < 1.08) e = 0.7;
          else lumen = null;
        }
      }
      const ex = scene.extra?.(x, y);
      if (ex != null) { e = ex; lumen = null; }

      // Colour Doppler inside the steered box.
      if (box && lumen && (lumen.kind === 'vein' ? lumenDn < 0.95 : lumenDn < 0.82)) {
        const xs = x - tanS * (y - box.y0);
        if (xs >= box.x0 && xs <= box.x1 && y >= box.y0 && y <= box.y1) {
          const speed = 0.35 + 0.65 * (1 - lumenDn * lumenDn);
          let sign = lumen.flow;
          if (scene.bulbReversal?.(x, y)) sign = -1;
          const m = Math.min(1, speed);
          const base = Math.round(110 + 145 * m);
          const hi = m > 0.82 ? Math.round(((m - 0.82) / 0.18) * 160) : 0;
          if (sign > 0) { data[o] = base; data[o + 1] = hi; data[o + 2] = 0; }
          else { data[o] = 0; data[o + 1] = hi; data[o + 2] = base; }
          continue;
        }
      }

      const v = Math.round(255 * logDisplay(Math.max(0, e) * speckle(dx, dy, ss), 0.42));
      data[o] = data[o + 1] = data[o + 2] = v;
    }
  }
  blitImage(ctx, img, 0, 0, W, H);

  // Colour box outline.
  if (box) {
    const c = [[box.x0, box.y0], [box.x1, box.y0], [box.x1 + tanS * (box.y1 - box.y0), box.y1], [box.x0 + tanS * (box.y1 - box.y0), box.y1]].map((q) => toPx(q as Pt));
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    c.forEach(([X, Y], i) => (i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y)));
    ctx.closePath(); ctx.stroke();
  }

  // Doppler beam, gate and angle cursor.
  let gatePx: readonly [number, number] | null = null;
  if (wave && scene.gate) {
    const [gx, gy] = scene.gate;
    gatePx = toPx([gx, gy]);
    const top = toPx([gx - tanS * gy, 0]);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(gatePx[0], gatePx[1]); ctx.stroke();
    ctx.setLineDash([]);
    // gate marks perpendicular to the beam
    const bx = Math.sin(STEER), by = Math.cos(STEER);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    for (const k of [-1, 1]) {
      const cx = gatePx[0] + k * bx * 5, cy = gatePx[1] + k * by * 5;
      ctx.beginPath(); ctx.moveTo(cx - by * 6, cy + bx * 6); ctx.lineTo(cx + by * 6, cy - bx * 6); ctx.stroke();
    }
    // angle-correction line parallel to the vessel wall
    const dx = Math.cos(Math.atan(SLOPE)), dy = Math.sin(Math.atan(SLOPE));
    ctx.strokeStyle = '#4ade80';
    ctx.beginPath(); ctx.moveTo(gatePx[0] - dx * 16, gatePx[1] - dy * 16); ctx.lineTo(gatePx[0] + dx * 16, gatePx[1] + dy * 16); ctx.stroke();
  }

  // Calipers.
  scene.calipers?.forEach(([a, b]) => {
    const pa = toPx(a), pb = toPx(b);
    ctx.strokeStyle = 'rgba(250,204,21,0.7)';
    ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    ctx.setLineDash([]);
    drawCaliper(ctx, pa[0], pa[1]); drawCaliper(ctx, pb[0], pb[1]);
  });

  // Header text, as on a machine.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '600 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(spec.annotation, 6, 13);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText(`Linear · ${scene.depth.toFixed(1)} cm`, W - 6, 13);
  ctx.textAlign = 'left';

  // Side readouts beside a split-screen image.
  if (wave) {
    ctx.font = '10px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('θ 60°', 6, 40);
    ctx.fillText('SV 1.5 mm', 6, 54);
    ctx.fillStyle = '#facc15';
    const rx = x0 + imgW + 8;
    if (spec.psv) ctx.fillText(`PSV ${spec.psv}`, rx, 40);
    if (spec.edv) ctx.fillText(`EDV ${spec.edv}`, rx, 54);
    if (spec.ratio) ctx.fillText(spec.ratio, rx, 68);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText('cm/s', rx, 82);
  }

  // Spectral trace.
  let specMap: ((phase: number, v: number) => [number, number]) | null = null;
  if (wave) {
    const psv = spec.psv ?? 80, edv = spec.edv ?? 20;
    const top = SPLIT + 4, base = H - 14, left = 6, right = W - 34;
    const vmax = Math.ceil((psv * 1.35) / 25) * 25;
    const beats = 3;
    const spec2 = ctx.createImageData(right - left, base - top);
    const sd = spec2.data;
    const sw = right - left, sh = base - top;
    for (let cx = 0; cx < sw; cx++) {
      const t = (cx / sw) * beats;
      const phase = t - Math.floor(t);
      const v = waveform(wave, psv, edv, phase, !!spec.tap && t > 1 && t < 2);
      const vy = (v / vmax) * sh;
      for (let cy = 0; cy < sh; cy++) {
        const o = ((sh - 1 - cy) * sw + cx) * 4;
        sd[o + 3] = 255;
        let I = 0;
        if (cy <= vy) {
          const frac = cy / Math.max(1, vy);
          // laminar flow: bright band near the envelope, clear "window" underneath
          I = frac > 0.68 ? 0.55 + 0.45 * hash(cx, cy) : frac < 0.06 ? 0.4 * hash(cy, cx) : 0.06 * hash(cx * 3, cy);
        }
        const g = Math.round(255 * I);
        sd[o] = sd[o + 1] = sd[o + 2] = g;
      }
    }
    ctx.fillStyle = '#000'; ctx.fillRect(0, SPLIT, W, H - SPLIT);
    blitImage(ctx, spec2, left, top, sw, sh);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(left, base + 0.5); ctx.lineTo(right, base + 0.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '10px system-ui, -apple-system, sans-serif';
    for (let v = 0; v <= vmax; v += vmax >= 150 ? 50 : 25) {
      const y = base - (v / vmax) * sh;
      ctx.fillRect(right + 2, y, 4, 1);
      ctx.fillText(String(v), right + 8, y + 3);
    }
    specMap = (phase: number, v: number) => [left + ((2 + phase) / beats) * sw, base - (v / vmax) * sh];
    // PSV / EDV calipers on the last beat
    const [px, py] = specMap(0.1, waveform(wave, psv, edv, 0.1, false));
    const [ex, ey] = specMap(0.985, waveform(wave, psv, edv, 0.985, false));
    drawCaliper(ctx, px, py);
    drawCaliper(ctx, ex, ey);
  }

  // Callouts: numbered markers on the image, explained in a key below it.
  const marks: { text: string; x: number; y: number; tone: 'blue' | 'amber' }[] = [];
  for (const l of scene.labels) { const t = toPx(l.to); marks.push({ text: l.text, x: t[0], y: t[1], tone: l.tone ?? 'blue' }); }
  if (gatePx) marks.push({ text: 'Angle 60° or less, cursor parallel to the wall', x: gatePx[0] + 14, y: gatePx[1] + 12, tone: 'amber' });
  if (specMap && wave) {
    const psv = spec.psv ?? 80, edv = spec.edv ?? 20;
    const desc: Record<Waveform, [string, number]> = {
      cca: ['Sharp upstroke, forward flow all through diastole', 0.4],
      ica: ['Low resistance: broad peak, high diastolic flow', 0.4],
      eca: ['High resistance: sharp peak, notch, low diastolic flow', 0.24],
      vert: ['Low resistance, flow toward the head', 0.4],
    };
    const [txt, ph] = desc[wave];
    const d = specMap(ph - 1, waveform(wave, psv, edv, ph, false));
    marks.push({ text: txt, x: d[0], y: d[1] - 12, tone: 'blue' });
    if (wave !== 'eca') { const w = specMap(-0.88, psv * 0.3); marks.push({ text: 'Clear spectral window under the peak (laminar flow)', x: w[0], y: w[1], tone: 'blue' }); }
    const pk = specMap(0.1, waveform(wave, psv, edv, 0.1, false));
    marks.push({ text: 'PSV: caliper at the top of systole', x: pk[0] - 16, y: pk[1] + 2, tone: 'amber' });
    const ed = specMap(0.985, waveform(wave, psv, edv, 0.985, false));
    marks.push({ text: 'EDV: caliper at end diastole, just before the next upstroke', x: ed[0] - 14, y: ed[1] - 14, tone: 'amber' });
    if (spec.tap) { const tp = specMap(-0.3, waveform(wave, psv, edv, 0.7, true)); marks.push({ text: 'Ripples from tapping the temporal artery confirm the ECA', x: tp[0], y: tp[1] - 14, tone: 'amber' }); }
  }
  if (opts.labels) marks.forEach((m, i) => drawMarker(ctx, i + 1, Math.max(9, Math.min(W - 9, m.x)), Math.max(HEADER + 9, Math.min(H - 9, m.y)), m.tone));
  return marks.map((m, i) => ({ n: i + 1, text: m.text, tone: m.tone }));
}

export const GUIDE_CANVAS = { W, H };
