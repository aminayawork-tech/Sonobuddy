window.SIM=(()=>{const M={};const def=(n,f)=>{const e={};f(e,q=>M[q]);M[n]=e};def('@/components/imageGuide/bmode',(exports,require)=>{"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.speckleFields = speckleFields;
exports.valueNoise = valueNoise;
exports.softClip = softClip;
exports.logDisplay = logDisplay;
exports.blitImage = blitImage;
exports.canvasScale = canvasScale;
function rng(seed) {
    return () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return (seed + 0.5) / 4294967296;
    };
}
function gaussKernel(sigma) {
    const rad = Math.max(1, Math.ceil(sigma * 2.6));
    const k = new Float32Array(rad * 2 + 1);
    let s = 0;
    for (let i = -rad; i <= rad; i++) {
        const v = Math.exp(-(i * i) / (2 * sigma * sigma));
        k[i + rad] = v;
        s += v;
    }
    for (let i = 0; i < k.length; i++)
        k[i] /= s;
    return k;
}
/** Blur along rows (axis 'r', down the beam) or columns (axis 'c', across beams). */
function blur1d(src, rows, cols, sigma, axis) {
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
const cache = new Map();
/**
 * Speckle for a rows × cols beam grid. sigma values are in grid cells.
 * gamma < 1 compresses the envelope the way a scanner's log compression does.
 */
function speckleFields(rows, cols, opts = {}) {
    const { seed = 7, axial = 0.8, lateral = 1.1, lateralFar = 2.6, gamma = 0.62 } = opts;
    const key = `${rows}x${cols}:${seed}:${axial}:${lateral}:${lateralFar}:${gamma}`;
    const hit = cache.get(key);
    if (hit)
        return hit;
    // Complex Gaussian scatterers (Box–Muller).
    const rand = rng(seed);
    const n = rows * cols;
    const re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 0; i < n; i++) {
        const a = Math.sqrt(-2 * Math.log(rand())), t = 2 * Math.PI * rand();
        re[i] = a * Math.cos(t);
        im[i] = a * Math.sin(t);
    }
    const reA = blur1d(re, rows, cols, axial, 'r'), imA = blur1d(im, rows, cols, axial, 'r');
    const envelope = (latSigma) => {
        const r2 = blur1d(reA, rows, cols, latSigma, 'c'), i2 = blur1d(imA, rows, cols, latSigma, 'c');
        const out = new Float32Array(n);
        let sum = 0;
        for (let i = 0; i < n; i++) {
            const v = Math.pow(Math.hypot(r2[i], i2[i]), gamma);
            out[i] = v;
            sum += v;
        }
        const mean = sum / n || 1;
        for (let i = 0; i < n; i++)
            out[i] /= mean;
        return out;
    };
    const f = { rows, cols, sharp: envelope(lateral), blur: envelope(lateralFar) };
    cache.set(key, f);
    return f;
}
/** Smooth 0…1 value noise on a unit grid (for coarse, mottled parenchyma). */
function valueNoise(x, y, seed = 3) {
    const h = (i, j) => {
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
function softClip(v, knee = 0.68) {
    if (v <= knee)
        return Math.max(0, v);
    const room = 1 - knee;
    return knee + room * (1 - Math.exp(-(v - knee) / room));
}
/**
 * Scanner-style display mapping: echo intensity → decibels → grey level over a
 * fixed dynamic range, with a gentle curve. Log compression is what makes real
 * speckle look like soft, even grain instead of salt-and-pepper.
 * `ref` is the intensity shown as mid-grey (≈0.55).
 */
function logDisplay(I, ref, dynRange = 46, curve = 1.6) {
    const db = 20 * Math.log10(Math.max(1e-5, I / ref));
    const v = (db + dynRange * 0.69) / dynRange;
    return v <= 0 ? 0 : v >= 1 ? 1 : Math.pow(v, curve);
}
/**
 * Draw an ImageData through the current transform. putImageData ignores the
 * canvas transform, so high-resolution image layers go through a scratch
 * canvas and drawImage instead.
 */
let scratch = null;
function blitImage(ctx, img, x, y, w, h) {
    if (!scratch)
        scratch = document.createElement('canvas');
    if (scratch.width !== img.width || scratch.height !== img.height) {
        scratch.width = img.width;
        scratch.height = img.height;
    }
    scratch.getContext('2d').putImageData(img, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(scratch, 0, 0, img.width, img.height, x, y, w, h);
    ctx.restore();
}
/** Device pixels per layout pixel for a canvas drawn in a W-wide layout. */
function canvasScale(ctx, layoutW) {
    return Math.max(1, Math.round(ctx.canvas.width / layoutW));
}
});def('sim',(exports,require)=>{"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.IMAGE_TOP = exports.fromPolar = exports.toPolar = exports.gbDist = exports.cbdDist = exports.pvDist = exports.CBD = exports.PV = exports.GB = exports.LIVER = exports.TGC_BANDS = exports.ATTEN = exports.PROBE_R = exports.HALF_ANGLE = exports.NA = exports.NR = exports.MAX_DEPTH = void 0;
exports.rng = rng;
exports.hash = hash;
exports.tissue = tissue;
exports.buildMaps = buildMaps;
exports.getMaps = getMaps;
exports.tgcAt = tgcAt;
exports.liverBrightness = liverBrightness;
exports.optimizedBMode = optimizedBMode;
exports.geometry = geometry;
exports.renderImage = renderImage;
exports.velColor = velColor;
const bmode_1 = require("@/components/imageGuide/bmode");
exports.MAX_DEPTH = 20; // cm represented in the tissue map
exports.NR = 840; // tissue map rows (depth)
exports.NA = 520; // tissue map columns (lateral)
exports.HALF_ANGLE = 0.62; // sector half-angle (rad)
exports.PROBE_R = 3.2; // curvilinear probe radius (cm)
exports.ATTEN = 0.095; // per-cm attenuation the TGC must undo
exports.TGC_BANDS = 6;
exports.LIVER = 0.45;
exports.GB = { r: 6.4, a: 0.08, rr: 1.55, ra: 0.33 }; // gallbladder
exports.PV = { r: 9.6, a: -0.42, rad: 0.55, lat: 0.55 / 4.2 }; // portal vein
exports.CBD = { r: 8.45, a: -0.4, rad: 0.22, lat: 0.12 }; // common bile duct
function rng(seed) {
    return () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}
/** Deterministic 0…1 noise for a cell and frame (so a frozen frame stays put). */
function hash(i, j, t) {
    let h = (i * 374761393 + j * 668265263 + t * 2147483647) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const pvDist = (r, a) => Math.hypot((r - exports.PV.r) / exports.PV.rad, (a - exports.PV.a) / exports.PV.lat);
exports.pvDist = pvDist;
const cbdDist = (r, a) => Math.hypot((r - exports.CBD.r) / exports.CBD.rad, (a - exports.CBD.a) / exports.CBD.lat);
exports.cbdDist = cbdDist;
const gbDist = (r, a) => ((r - exports.GB.r) / exports.GB.rr) ** 2 + ((a - exports.GB.a) / exports.GB.ra) ** 2;
exports.gbDist = gbDist;
/** Echogenicity of tissue at depth r (cm), lateral a (−1…1). */
function tissue(r, a) {
    if (r < 0.35)
        return 1.1; // skin
    if (r < 1.4)
        return 0.32 + 0.18 * Math.sin(r * 23 + a * 4); // subcutaneous layers
    if (r < 1.65)
        return 0.85; // liver capsule
    const gbd = (0, exports.gbDist)(r, a);
    if (gbd < 1)
        return 0.015; // bile: anechoic
    if (gbd < 1.18)
        return 0.95; // gallbladder wall
    const cd = (0, exports.cbdDist)(r, a);
    if (cd < 1)
        return 0.02; // duct lumen
    if (cd < 1.45)
        return 0.95; // duct wall
    const pvd = (0, exports.pvDist)(r, a);
    if (pvd < 1)
        return 0.03;
    if (pvd < 1.25)
        return 0.9; // bright portal walls
    const diaphragm = 14.2 + 1.1 * a * a;
    if (Math.abs(r - diaphragm) < 0.28)
        return 1.25;
    if (r > diaphragm)
        return 0.18; // beyond the diaphragm
    let v = exports.LIVER;
    // posterior acoustic enhancement behind the gallbladder
    if (r > exports.GB.r && Math.abs(a - exports.GB.a) < exports.GB.ra * 0.85)
        v *= 1.45;
    return v;
}
function buildMaps() {
    // Tissue along each beam, softened by the point-spread function so edges
    // aren't razor-sharp.
    const T = new Float32Array(exports.NR * exports.NA);
    for (let i = 0; i < exports.NR; i++) {
        const r = ((i + 0.5) / exports.NR) * exports.MAX_DEPTH;
        for (let j = 0; j < exports.NA; j++)
            T[i * exports.NA + j] = tissue(r, (j / (exports.NA - 1)) * 2 - 1);
    }
    const Ts = new Float32Array(exports.NR * exports.NA);
    for (let i = 0; i < exports.NR; i++) {
        for (let j = 0; j < exports.NA; j++) {
            let s = 0, n = 0;
            for (let di = -1; di <= 1; di++)
                for (let dj = -2; dj <= 2; dj++) {
                    const ii = i + di, jj = j + dj;
                    if (ii < 0 || ii >= exports.NR || jj < 0 || jj >= exports.NA)
                        continue;
                    const w = (di ? 0.6 : 1) * (1 - Math.abs(dj) * 0.25);
                    s += T[ii * exports.NA + jj] * w;
                    n += w;
                }
            Ts[i * exports.NA + j] = s / n;
        }
    }
    // Real speckle (see imageGuide/bmode.ts): fine at the focus, coarser away
    // from it. Interfaces facing the beam add a specular echo.
    const sp = (0, bmode_1.speckleFields)(exports.NR, exports.NA, { seed: 42, gamma: 1 });
    const sharp = new Float32Array(exports.NR * exports.NA), blur = new Float32Array(exports.NR * exports.NA);
    for (let i = 0; i < exports.NR; i++) {
        for (let j = 0; j < exports.NA; j++) {
            const o = i * exports.NA + j;
            let spec = 0;
            if (i > 0 && i < exports.NR - 1) {
                const d = Math.abs(Math.log(Math.max(0.03, Ts[o + exports.NA])) - Math.log(Math.max(0.03, Ts[o - exports.NA])));
                spec = Math.min(1, d * 0.5) * 0.28 * (0.55 + 0.45 * sp.sharp[o]);
            }
            // Stored in dB so live frames only add the gain and look up a grey level.
            sharp[o] = 20 * Math.log10(Math.max(1e-5, Ts[o] * sp.sharp[o] + spec));
            blur[o] = 20 * Math.log10(Math.max(1e-5, Ts[o] * sp.blur[o] + spec));
        }
    }
    return { sharp, blur };
}
let cachedMaps = null;
function getMaps() {
    if (!cachedMaps)
        cachedMaps = buildMaps();
    return cachedMaps;
}
function tgcAt(tgc, frac) {
    const x = Math.min(exports.TGC_BANDS - 1, Math.max(0, frac * exports.TGC_BANDS - 0.5));
    const i = Math.floor(x), t = x - i;
    return tgc[i] * (1 - t) + tgc[Math.min(exports.TGC_BANDS - 1, i + 1)] * t;
}
/** Average displayed brightness of liver at a given depth (what the eye judges). */
function liverBrightness(depth, gain, tgc, r) {
    return exports.LIVER * Math.exp(-exports.ATTEN * r) * gain * tgcAt(tgc, r / depth);
}
/** A well-set B-mode image: even TGC, mid-gray liver, focus where asked. */
function optimizedBMode(depth, focus) {
    const tgc = Array.from({ length: exports.TGC_BANDS }, (_, i) => {
        const r = ((i + 0.5) / exports.TGC_BANDS) * depth;
        return Math.min(2.2, Math.max(0.3, Math.exp(exports.ATTEN * (r - depth / 2))));
    });
    const gain = 0.3 / (exports.LIVER * Math.exp((-exports.ATTEN * depth) / 2));
    return { depth, gain, tgc, focus, frozen: false };
}
// ── Geometry ────────────────────────────────────────────────────────────────
const toPolar = (x, y) => ({
    r: Math.hypot(x, y + exports.PROBE_R) - exports.PROBE_R,
    a: Math.atan2(x, y + exports.PROBE_R) / exports.HALF_ANGLE,
});
exports.toPolar = toPolar;
const fromPolar = (r, a) => ({
    x: (r + exports.PROBE_R) * Math.sin(a * exports.HALF_ANGLE),
    y: (r + exports.PROBE_R) * Math.cos(a * exports.HALF_ANGLE) - exports.PROBE_R,
});
exports.fromPolar = fromPolar;
exports.IMAGE_TOP = 26; // canvas px above the image for labels
function geometry(W, H, depth, view) {
    const span = H - exports.IMAGE_TOP - 6;
    const scale = (span / depth) * (view?.zoom ?? 1);
    const cx = view ? view.cx : 0;
    const cy = view ? view.cy : depth / 2;
    const pcy = exports.IMAGE_TOP + span / 2;
    return {
        scale,
        toWorld: (px, py) => ({ x: cx + (px - W / 2) / scale, y: cy + (py - pcy) / scale }),
        toPx: (x, y) => ({ px: W / 2 + (x - cx) * scale, py: pcy + (y - cy) * scale }),
    };
}
let pixelMap = null;
function pixelMapFor(W, H, ss, depth, g, view) {
    const key = `${W}x${H}@${ss}:${depth}:${view ? `${view.zoom},${view.cx},${view.cy}` : ''}`;
    if (pixelMap?.key === key)
        return pixelMap;
    const n = W * ss * H * ss;
    const m = { key, r: new Float32Array(n), a: new Float32Array(n), fi: new Float32Array(n), fj: new Float32Array(n), inside: new Uint8Array(n) };
    for (let dy = 0, i = 0; dy < H * ss; dy++) {
        for (let dx = 0; dx < W * ss; dx++, i++) {
            const px = (dx + 0.5) / ss, py = (dy + 0.5) / ss;
            if (py < exports.IMAGE_TOP - 2)
                continue;
            const w0 = g.toWorld(px, py);
            const { r, a } = (0, exports.toPolar)(w0.x, w0.y);
            if (r < 0 || r > depth || Math.abs(a) > 1)
                continue;
            m.inside[i] = 1;
            m.r[i] = r;
            m.a[i] = a;
            m.fi[i] = Math.max(0, Math.min(exports.NR - 1.001, (r / exports.MAX_DEPTH) * exports.NR - 0.5));
            m.fj[i] = ((a + 1) / 2) * (exports.NA - 1);
        }
    }
    pixelMap = m;
    return m;
}
// Grey level for a decibel value: the log-compression curve, tabulated.
const LUT_MIN = -80, LUT_STEP = 0.05;
const grayLut = (() => {
    const t = new Uint8Array(Math.round(100 / LUT_STEP) + 1);
    for (let i = 0; i < t.length; i++)
        t[i] = Math.round(255 * (0, bmode_1.logDisplay)(Math.pow(10, (LUT_MIN + i * LUT_STEP) / 20), 0.3, 40, 1.5));
    return t;
})();
/**
 * Paint the B-mode image (and optional colour Doppler) into the canvas.
 * `color` is asked for every pixel inside the sector; returning a colour
 * paints it over the grayscale.
 */
function renderImage(ctx, W, H, maps, b, opts) {
    const g = geometry(W, H, b.depth, opts.view);
    // W × H is the layout size; the canvas may be backed at 2× for a sharper image.
    const ss = (0, bmode_1.canvasScale)(ctx, W);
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
        gainDb[k] = 20 * Math.log10(Math.max(1e-6, Math.exp(-exports.ATTEN * r) * b.gain * tgcAt(b.tgc, r / d)));
    }
    const lutMax = grayLut.length - 1;
    for (let i = 0, o = 0; i < pm.inside.length; i++, o += 4) {
        data[o + 3] = 255;
        if (!pm.inside[i]) {
            data[o] = data[o + 1] = data[o + 2] = 0;
            continue;
        }
        const r = pm.r[i];
        if (opts.color) {
            const c = opts.color(r, pm.a[i], opts.tick);
            if (c) {
                data[o] = c[0];
                data[o + 1] = c[1];
                data[o + 2] = c[2];
                continue;
            }
        }
        // Bilinear sample of the beam-space maps (in dB); live frames shift by a beam.
        const fi = pm.fi[i];
        const fj = Math.max(0, Math.min(exports.NA - 1.001, pm.fj[i] + jitter));
        const i0 = fi | 0, j0 = fj | 0, ti = fi - i0, tj = fj - j0;
        const o0 = i0 * exports.NA + j0;
        const S = maps.sharp, B = maps.blur;
        const sv = (S[o0] * (1 - tj) + S[o0 + 1] * tj) * (1 - ti) + (S[o0 + exports.NA] * (1 - tj) + S[o0 + exports.NA + 1] * tj) * ti;
        const bv = (B[o0] * (1 - tj) + B[o0 + 1] * tj) * (1 - ti) + (B[o0 + exports.NA] * (1 - tj) + B[o0 + exports.NA + 1] * tj) * ti;
        const w = Math.min(0.85, Math.abs(r - b.focus) / 3.2);
        const db = sv * (1 - w) + bv * w + gainDb[Math.min(NK, Math.round((r / d) * NK))];
        const li = Math.round((db - LUT_MIN) / LUT_STEP);
        data[o] = data[o + 1] = data[o + 2] = grayLut[li < 0 ? 0 : li > lutMax ? lutMax : li];
    }
    (0, bmode_1.blitImage)(ctx, img, 0, 0, W, H);
    return g;
}
/** Colour-Doppler map: +1 = fastest toward the probe (red→yellow), −1 = fastest away (blue→cyan). */
function velColor(f) {
    const m = Math.min(1, Math.abs(f));
    const hi = m > 0.7 ? ((m - 0.7) / 0.3) * 210 : 0;
    const base = Math.round(110 + 145 * Math.min(1, m * 1.4));
    return f >= 0 ? [base, Math.round(hi), 0] : [0, Math.round(hi), base];
}
});return M.sim})();