import type { ImageGuide } from './types';
import type { Pt, Shape, SceneSpec } from '@/components/imageGuide/engine';

/*
 * Renal artery duplex. Curved probe throughout.
 * Transverse = patient's right on screen left. Sagittal / coronal = head on
 * screen left (upper pole of the kidney on screen left).
 * Colour maps are shown with arteries red and veins blue (as most labs invert
 * them to display); spectral traces show arterial flow above the baseline.
 */

// ── Helpers ─────────────────────────────────────────────────────────────────

/** Skin, subcutaneous fat and abdominal wall muscle. */
const wall = (fat = 1.2, muscle = 0.7): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.18, echo: 1.0 },
  { kind: 'layer', top: 0.18, bottom: fat, echo: 0.28, texture: 'coarse' },
  { kind: 'layer', top: fat, bottom: fat + muscle, echo: 0.36, texture: 'striated' },
];

/** Kidney in long axis: cortex, pyramids, echogenic sinus fat, bright capsule. */
function kidney(c: Pt, len: number, rot: number): Shape[] {
  const a = (rot * Math.PI) / 180;
  const along = (d: number, off: number): Pt => [c[0] + d * Math.cos(a) - off * Math.sin(a), c[1] + d * Math.sin(a) + off * Math.cos(a)];
  const pyr: Shape[] = [-0.55, -0.2, 0.2, 0.55].flatMap((f) => [
    { kind: 'ellipse', c: along(f * len * 0.5, -1.05), r: [0.45, 0.32], rot, echo: 0.12 } as Shape,
    { kind: 'ellipse', c: along(f * len * 0.5, 1.05), r: [0.45, 0.32], rot, echo: 0.12 } as Shape,
  ]);
  return [
    { kind: 'ellipse', c, r: [len / 2, 2.25], rot, echo: 0.3, wall: { echo: 1.0, width: 0.15 } },
    ...pyr,
    { kind: 'ellipse', c, r: [len / 2 - 1.3, 0.75], rot, echo: 0.95, texture: 'coarse' },
  ];
}

const art = (pts: Pt[], radius: number): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 0.9, width: 0.07 }, flow: { dir: 1 } });
const vein = (pts: Pt[], radius: number): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, flow: { dir: -1 } });

/** Doppler angle (degrees) between a curved-probe beam through `at` and a vessel running at `vessel` degrees. */
function dopplerAngle(at: Pt, vessel: number): number {
  const u = Math.atan2(at[0], at[1] + 4);
  const b: Pt = [Math.sin(u), Math.cos(u)];
  const v: Pt = [Math.cos((vessel * Math.PI) / 180), Math.sin((vessel * Math.PI) / 180)];
  return Math.round((Math.acos(Math.abs(b[0] * v[0] + b[1] * v[1])) * 180) / Math.PI);
}
const slope = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const mid = (a: Pt, b: Pt, t = 0.5): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/**
 * Transverse aorta at the renal level (anterior approach), shifted up by dy cm.
 * Aorta just left of midline (screen right), IVC on the patient's right,
 * SMA in front with its fat collar, left renal vein between SMA and aorta,
 * right renal artery behind the IVC, left renal artery behind the LRV.
 */
function renalLevelTrv(dy: number) {
  const s = (p: Pt): Pt => [p[0], p[1] - dy];
  const rra: Pt[] = [[0.1, 8.5], [-0.9, 8.95], [-2.0, 9.65], [-3.5, 10.05], [-5.8, 10.15]].map((p) => s(p as Pt));
  const lra: Pt[] = [[1.5, 8.5], [2.8, 9.2], [4.2, 9.6], [6.2, 9.7]].map((p) => s(p as Pt));
  const shapes: Shape[] = [
    ...wall(1.1, 0.7),
    { kind: 'poly', poly: [[-11, 1.8], [0.5, 1.8], [-1.2, 4.2 - dy], [-4.5, 6.6 - dy], [-11, 7.6 - dy]], echo: 0.45, texture: 'fine' },
    { kind: 'tube', pts: [s([-1.9, 11.85]), s([-0.85, 11.26]), s([0.4, 11.1]), s([1.65, 11.26]), s([2.7, 11.85])], radius: 0.17, echo: 1.3, shadow: 0.93 },
    { kind: 'ellipse', c: s([4.6, 11.6]), r: [1.1, 1.3], echo: 0.24, texture: 'coarse' },
    { kind: 'ellipse', c: s([-3.9, 11.8]), r: [1.1, 1.3], echo: 0.24, texture: 'coarse' },
    // kidneys at the edges of the image, hilum facing the vessels
    { kind: 'ellipse', c: s([-8.0, 10.6]), r: [1.6, 2.3], echo: 0.3, wall: { echo: 1.0, width: 0.15 } },
    { kind: 'ellipse', c: s([-7.4, 10.5]), r: [0.6, 1.0], echo: 0.95, texture: 'coarse' },
    { kind: 'ellipse', c: s([8.3, 10.8]), r: [1.6, 2.3], echo: 0.3, wall: { echo: 1.0, width: 0.15 } },
    { kind: 'ellipse', c: s([7.7, 10.7]), r: [0.6, 1.0], echo: 0.95, texture: 'coarse' },
    // vessels
    { kind: 'ellipse', c: s([-2.4, 8.3]), r: [1.15, 0.65], echo: 0.02, flow: { dir: -1 } },
    { kind: 'ellipse', c: s([0.8, 9.0]), r: [1.0, 1.0], echo: 0.02, wall: { echo: 0.95, width: 0.13 }, flow: { dir: 1 } },
    art(rra, 0.24),
    art(lra, 0.24),
    vein([[7.3, 9.4], [6.2, 7.9], [4.0, 7.6], [2.2, 7.5], [0.8, 7.55], [-1.5, 8.1]].map((p) => s(p as Pt)), 0.24),
    { kind: 'ellipse', c: s([0.8, 6.35]), r: [0.32, 0.32], echo: 0.02, wall: { echo: 1.1, width: 0.3 }, flow: { dir: 1 } },
  ];
  return { shapes, rra, lra, s };
}

/**
 * Kidney in coronal long axis with interlobar arteries (red, toward the
 * probe on the near side) and their veins. Returns the shapes plus the
 * near-side interlobar artery at the requested position for the gate.
 */
function intrarenal(c: Pt, L: number, gateAt: 'upper' | 'mid' | 'lower') {
  const halfH = (d: number) => 2.25 * Math.sqrt(Math.max(0, 1 - (d / (L / 2)) ** 2));
  const ds = [-0.74, -0.375, 0, 0.375, 0.74].map((f) => f * (L / 2));
  const vessels: Shape[] = [];
  const near: Record<string, [Pt, Pt]> = {};
  for (const d of ds) {
    for (const side of [-1, 1]) {
      const pole = Math.abs(d) > L * 0.3;
      const d0 = d * 0.85, d1 = pole ? d * 1.1 : d;
      const a0: Pt = [c[0] + d0, c[1] + side * 0.62];
      const a1: Pt = [c[0] + d1, c[1] + side * 0.85 * halfH(d1)];
      const vOff = d >= 0 ? 0.2 : -0.2;
      vessels.push({ kind: 'tube', pts: [[a0[0] + vOff, a0[1]], [a1[0] + vOff, a1[1]]], radius: 0.1, echo: 0.02, flow: { dir: (side === -1 ? -1 : 1) as 1 | -1 } });
      vessels.push({ kind: 'tube', pts: [a0, a1], radius: 0.085, echo: 0.02, flow: { dir: (side === -1 ? 1 : -1) as 1 | -1 } });
      if (side === -1) near[d < -0.1 ? (pole ? 'upper' : 'uppermid') : d > 0.1 ? (pole ? 'lower' : 'lowermid') : 'mid'] = [a0, a1];
    }
  }
  // segmental arteries branching in the sinus from the hilum (deep, centre) to each interlobar artery
  for (const d of ds) {
    for (const side of [-1, 1]) {
      const d0 = d * 0.85;
      vessels.push({ kind: 'tube', pts: [[c[0] + d * 0.25, c[1] + 0.45], [c[0] + d0 * 0.75, c[1] + side * 0.25], [c[0] + d0, c[1] + side * 0.62]], radius: 0.085, echo: 0.02, flow: { dir: (side === -1 ? 1 : -1) as 1 | -1 } });
    }
  }
  const [g0, g1] = near[gateAt];
  const gate = mid(g0, g1, 0.55);
  return { shapes: [...kidney(c, L, 0), ...vessels], gate, vessel: slope(g0, g1) };
}

// ── Shared text ─────────────────────────────────────────────────────────────

const BASIS = 'Common renal duplex criteria: renal artery PSV over about 180–200 cm/s and RAR over 3.5 suggest ≥60% stenosis; intrarenal RI normally under 0.70; acceleration time over 0.07 s suggests tardus-parvus (SRU / IAC-style practice). Thresholds vary: follow your department\'s protocol.';

const DOPPLER_SETTINGS = [
  'Renal or abdominal vascular preset, curved probe; patient fasting.',
  'Small colour box over the vessel; colour scale (PRF) set so the normal artery fills without aliasing.',
  'Small gate (about 2–3 mm) in the centre of the vessel; angle cursor parallel to the vessel wall, 60° or less.',
  'Sweep speed so 3–4 cardiac cycles fit across the trace.',
];

const INTRARENAL_SETTINGS = [
  'Coronal (flank) view of the kidney; low colour scale (PRF) so small intrarenal arteries fill.',
  'Gate (2–4 mm) on an interlobar artery, the vessel running between two pyramids.',
  'Spectral scale small enough that the waveform fills about two-thirds of the display; low wall filter.',
  'Ask for a short breath hold so the gate stays on the vessel.',
];

const INTRARENAL_MEASURE = [
  'PSV at the top of the systolic peak; EDV at the end of diastole, just before the next upstroke.',
  'RI = (PSV − EDV) ÷ PSV. Most machines calculate it from the two calipers.',
];

const INTRARENAL_NORMAL = [
  'Sharp systolic upstroke and continuous forward flow through diastole (low-resistance).',
  'RI under about 0.70.',
];

const INTRARENAL_MISTAKES = [
  'Sampling the main renal artery or a sinus vessel instead of an interlobar artery.',
  'Wall filter set too high, which cuts off end-diastolic flow and raises the RI.',
  'Placing the EDV caliper in mid-diastole instead of at the end, just before the next beat.',
];

/** Intrarenal duplex scene for one pole. */
function intrarenalScene(opts: {
  annotation: string; gateAt: 'upper' | 'mid' | 'lower'; peak: number; low: number;
  readouts: string[]; window: 'liver' | 'spleen'; gateText: string;
}): SceneSpec {
  const k = intrarenal([0, 5.0], 10.5, opts.gateAt);
  const windowShape: Shape = opts.window === 'liver'
    ? { kind: 'poly', poly: [[-10, 1.7], [0.5, 1.7], [-2.5, 2.4], [-5.5, 3.6], [-10, 4.8]], echo: 0.45, texture: 'fine' }
    : { kind: 'poly', poly: [[-10, 1.7], [-1.5, 1.7], [-3.5, 2.5], [-6, 3.8], [-10, 4.6]], echo: 0.52, texture: 'smooth' };
  const g = k.gate;
  return {
    probe: 'curved', depth: 9, annotation: opts.annotation,
    shapes: [...wall(1.0, 0.7), windowShape, ...k.shapes],
    color: { box: [-5.6, 2.4, 5.6, 7.6] },
    gate: { at: g, vessel: k.vessel },
    spectral: { wave: 'lowres', peak: opts.peak, low: opts.low, marks: [{ t: 1.123, label: 'PSV' }, { t: 1.97, label: 'EDV' }] },
    readouts: opts.readouts,
    callouts: [
      { at: [g[0], g[1] - 1.25], text: opts.gateText, tone: 'amber' },
      { at: [opts.gateAt === 'lower' ? -2.2 : 2.2, 5.55], text: 'Renal sinus (bright centre); interlobar arteries run out between the pyramids' },
      { spec: [1.123], text: 'PSV caliper at the top of the systolic peak', tone: 'amber' },
      { spec: [1.97], text: 'EDV caliper at end diastole, just before the next upstroke', tone: 'amber' },
      { spec: [2.55], text: 'Forward flow all through diastole (low resistance)' },
    ],
  };
}

// ── Scenes that need computed geometry ──────────────────────────────────────

// 1. Aorta sagittal at renal level, heel-toed so the aorta slopes for a usable angle.
const AO_SLOPE = 15;
const aoY = (x: number) => 7.6 + Math.tan((AO_SLOPE * Math.PI) / 180) * x;
const AO_GATE: Pt = [4.0, aoY(4.0)];
const AO_ANGLE = dopplerAngle(AO_GATE, AO_SLOPE);

// 3 + 5. Renal artery origins (transverse, shifted up for a bigger duplex image).
const T = renalLevelTrv(1.6);
const RRA_GATE = mid(T.rra[1], T.rra[2], 0.45);
const RRA_VES = slope(T.rra[1], T.rra[2]);
const RRA_ANGLE = dopplerAngle(RRA_GATE, RRA_VES);
const LRA_GATE = mid(T.lra[0], T.lra[1], 0.55);
const LRA_VES = slope(T.lra[0], T.lra[1]);
const LRA_ANGLE = dopplerAngle(LRA_GATE, LRA_VES);
const TRV2 = renalLevelTrv(0);

// 4. Right renal artery mid segment, coronal from the right flank.
const RRA_MID: Pt[] = [[0.3, 5.9], [0.8, 7.3], [0.6, 8.7], [-0.2, 10.2]];
const RRA_MID_GATE = mid(RRA_MID[0], RRA_MID[1], 0.55);
const RRA_MID_VES = slope(RRA_MID[0], RRA_MID[1]);
const RRA_MID_ANGLE = dopplerAngle(RRA_MID_GATE, RRA_MID_VES);

// 12. Tardus-parvus in the right kidney, mid pole.
const TP = intrarenal([0, 5.0], 10.5, 'mid');

// ── Guides ──────────────────────────────────────────────────────────────────

export const RENAL_DUPLEX_GUIDES: Record<string, ImageGuide> = {
  'renal-duplex-1': {
    view: 'Sagittal aorta at the renal artery level, with spectral Doppler',
    annotate: 'AO PSV RENAL LEVEL',
    onScreen: [
      'Aorta in long axis just below the SMA origin, where the renal arteries arise.',
      'Gate in the middle of the lumen with the angle cursor parallel to the wall.',
      'Waveform with the PSV caliper and the angle shown. Also save a gray-scale image with the AP diameter.',
    ],
    settings: [
      ...DOPPLER_SETTINGS.slice(0, 1),
      'Heel-toe the probe (press harder at one end) so the aorta slopes across the screen; a flat aorta gives an angle near 90°.',
      ...DOPPLER_SETTINGS.slice(2),
    ],
    measure: ['PSV at the top of the systolic peak, angle corrected (60° or less).', 'This aortic PSV is the denominator of the renal-aortic ratio (RAR = renal PSV ÷ aortic PSV).'],
    normal: ['Sharp systolic upstroke with a narrow, clear window under the peak.', 'No colour aliasing in the aorta at a normal colour scale.'],
    mistakes: [
      'Sampling with an angle over 60°, which overstates the velocity and the RAR.',
      'Sampling far above or below the renal arteries, or near the wall.',
      'If the aortic PSV is very low or very high, the RAR is less reliable: report the renal PSV values on their own as well.',
    ],
    scene: {
      probe: 'curved', depth: 12, annotation: 'AO SAG RENAL LEVEL', background: { echo: 0.38 },
      shapes: [
        ...wall(1.1, 0.7),
        { kind: 'poly', poly: [[-11, 1.8], [2.5, 1.8], [0.0, 3.6], [-4, 4.4], [-11, 4.6]], echo: 0.55, texture: 'fine' },
        ...[-10.4, -6.6, -2.8, 1.0, 4.8, 8.6].map((x): Shape => ({ kind: 'tube', pts: [[x, aoY(x) + 2.0], [x + 2.9, aoY(x + 2.9) + 2.0]], radius: 0.14, echo: 1.3, shadow: 0.93 })),
        { kind: 'tube', pts: [[-11, aoY(-11)], [11, aoY(11)]], radius: 1.0, echo: 0.02, wall: { echo: 0.95, width: 0.13 }, flow: { dir: 1 } },
        art([[-0.6, aoY(-0.6) - 0.75], [-0.9, aoY(-0.6) - 1.9]], 0.27),
        art([[1.4, aoY(1.4) - 0.75], [1.6, aoY(1.4) - 1.75], [2.9, aoY(2.9) - 1.7], [9, aoY(9) - 1.6]], 0.28),
      ],
      color: { box: [2.6, aoY(2.6) - 1.3, 5.6, aoY(5.6) + 1.3] },
      gate: { at: AO_GATE, vessel: AO_SLOPE },
      spectral: { wave: 'biphasic', peak: 95, beats: 2, marks: [{ t: 1.1, label: 'PSV' }] },
      readouts: ['AO PSV', '95 cm/s', `Angle ${AO_ANGLE}°`],
      callouts: [
        { at: [-1.0, aoY(-0.6) - 2.55], text: 'Celiac trunk: first branch off the front' },
        { at: [7.0, aoY(7.0) - 1.62], text: 'SMA runs down in front of the aorta' },
        { at: [AO_GATE[0] - 1.6, AO_GATE[1] + 0.2], text: 'Gate mid-lumen just below the SMA origin; angle 60° or less', tone: 'amber' },
        { at: [-5.0, aoY(-5.0) + 2.0], text: 'Spine behind the aorta' },
        { spec: [1.1], text: 'Aortic PSV: used for the RAR', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'renal-duplex-2': {
    view: 'Transverse aorta at the renal level, colour Doppler',
    annotate: 'RT RA ORIGIN',
    onScreen: [
      'Aorta in cross-section with the right renal artery leaving its right lateral wall.',
      'IVC in front of the right renal artery: the artery passes behind it.',
      'Left renal vein crossing between the SMA and the aorta (confirms the renal level).',
    ],
    settings: [
      ...DOPPLER_SETTINGS.slice(0, 2),
      'Use the IVC and liver as a window; angle slightly toward the patient\'s right.',
      'Colour shows direction relative to the beam, not artery versus vein: invert if needed and keep the colour bar visible.',
    ],
    normal: ['Uniform colour filling the origin, with no aliasing (mosaic) beyond the origin.', 'Single right renal artery seen to the kidney, or report an accessory artery if present.'],
    mistakes: [
      'Calling the left renal vein or a lumbar vessel the renal artery. The artery comes off the aortic wall and runs behind the IVC.',
      'Colour scale too low: everything aliases and looks like a stenosis.',
      'Colour box too big, which slows the frame rate.',
    ],
    scene: {
      probe: 'curved', depth: 14, annotation: 'RT RA ORIGIN TRV',
      shapes: TRV2.shapes,
      color: { box: [-5.2, 7.0, 2.4, 10.8] },
      callouts: [
        { at: [1.25, 9.35], text: 'Aorta' },
        { at: [-2.8, 8.15], text: 'IVC (patient\'s right)' },
        { at: [-0.7, 8.6], text: 'Right renal artery origin at the aorta\'s right lateral wall', tone: 'amber' },
        { at: [-3.6, 10.6], text: 'Right renal artery passes behind the IVC' },
        { at: [3.4, 7.55], text: 'Left renal vein crossing between SMA and aorta' },
        { at: [1.75, 5.85], text: 'SMA with bright fat collar' },
      ],
    },
    basis: BASIS,
  },

  'renal-duplex-3': {
    view: 'Transverse aorta, spectral Doppler at the right renal artery origin',
    annotate: 'RT RA ORIGIN PSV',
    onScreen: [
      'Gate in the first 1 cm of the right renal artery, with the angle cursor parallel to the vessel.',
      'Waveform with the PSV caliper, the angle and the RAR.',
    ],
    settings: [...DOPPLER_SETTINGS, 'Walk the gate through the origin and keep the highest velocity you find.'],
    measure: ['PSV at the origin, angle corrected (60° or less).', 'RAR = renal PSV ÷ aortic PSV from the renal-level aorta image.'],
    normal: ['PSV under about 180 cm/s and RAR under 3.5.', 'Low-resistance waveform: sharp upstroke and forward flow through diastole.'],
    mistakes: [
      'Gate in the aorta instead of the origin.',
      'Angle over 60°: small angle errors make large velocity errors.',
      'Missing a short focal jet: sample origin, mid and distal, not just one spot.',
    ],
    scene: {
      probe: 'curved', depth: 11.5, annotation: 'RT RA ORIGIN',
      shapes: T.shapes,
      color: { box: [-4.0, 5.6, 1.9, 9.0] },
      gate: { at: RRA_GATE, vessel: RRA_VES },
      spectral: { wave: 'lowres', peak: 110, low: 38, marks: [{ t: 1.123, label: 'PSV' }] },
      readouts: ['RRA ORIG', 'PSV 115', 'cm/s', 'RAR 1.2', `Angle ${RRA_ANGLE}°`],
      callouts: [
        { at: [RRA_GATE[0] - 0.4, RRA_GATE[1] + 1.5], text: 'Gate in the origin; angle cursor along the vessel', tone: 'amber' },
        { at: [-2.6, T.s([0, 8.15])[1]], text: 'IVC: the artery passes behind it' },
        { at: [1.25, T.s([0, 9.35])[1]], text: 'Aorta' },
        { spec: [1.123], text: 'PSV caliper at the top of the peak', tone: 'amber' },
        { spec: [2.55], text: 'Forward flow through diastole' },
      ],
    },
    basis: BASIS,
  },

  'renal-duplex-4': {
    view: 'Coronal right flank view of the right renal artery, mid to distal segment',
    annotate: 'RT RA MID / DIST',
    onScreen: [
      'Right kidney with the renal artery running from the hilum toward the aorta.',
      'Gate in the mid (or distal) artery with an angle-corrected waveform and PSV.',
    ],
    settings: [
      ...DOPPLER_SETTINGS.slice(0, 1),
      'Patient left side down; scan from the right flank through the liver and kidney.',
      ...DOPPLER_SETTINGS.slice(1, 3),
    ],
    measure: ['PSV in the mid and distal segments, angle corrected.'],
    normal: ['PSV under about 180 cm/s with a low-resistance waveform.', 'No focal colour aliasing along the artery.'],
    mistakes: [
      'Sampling the renal vein, which runs beside the artery.',
      'Skipping the mid and distal artery: stenosis from fibromuscular dysplasia is often mid to distal, not at the origin.',
    ],
    scene: {
      probe: 'curved', depth: 10.5, annotation: 'RT RA MID',
      shapes: [
        ...wall(1.0, 0.8),
        { kind: 'poly', poly: [[-11, 1.8], [-0.5, 1.8], [-3.0, 2.6], [-6, 4.2], [-11, 5.2]], echo: 0.45, texture: 'fine' },
        ...kidney([0, 4.7], 10, 0),
        vein([[-0.5, 5.6], [-0.9, 7.2], [-1.7, 8.6], [-2.9, 9.8]], 0.33),
        art(RRA_MID, 0.2),
      ],
      color: { box: [-3.6, 5.3, 2.4, 10.4] },
      gate: { at: RRA_MID_GATE, vessel: RRA_MID_VES },
      spectral: { wave: 'lowres', peak: 95, low: 32, marks: [{ t: 1.123, label: 'PSV' }] },
      readouts: ['RRA MID', 'PSV 99', 'cm/s', `Angle ${RRA_MID_ANGLE}°`],
      callouts: [
        { at: [-3.2, 3.6], text: 'Right kidney: the flank view brings the artery toward the probe' },
        { at: [-2.4, 9.1], text: 'Renal vein beside the artery' },
        { at: [RRA_MID_GATE[0] + 1.6, RRA_MID_GATE[1] + 0.3], text: 'Gate in the mid renal artery: good angle from the flank', tone: 'amber' },
        { spec: [1.123], text: 'PSV caliper', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'renal-duplex-5': {
    view: 'Transverse aorta, left renal artery origin with colour and spectral Doppler',
    annotate: 'LT RA ORIGIN',
    onScreen: [
      'Left renal artery leaving the aorta\'s left lateral wall, behind the left renal vein.',
      'Colour plus a spectral waveform from the origin with PSV, angle and RAR.',
    ],
    settings: [
      ...DOPPLER_SETTINGS.slice(0, 1),
      'Supine from the midline, or turn the patient right side down and scan through the left flank if bowel gas is in the way.',
      ...DOPPLER_SETTINGS.slice(1, 3),
    ],
    measure: ['PSV at the origin, angle corrected (60° or less), and the RAR.'],
    normal: ['PSV under about 180 cm/s and RAR under 3.5.', 'Low-resistance waveform.'],
    mistakes: [
      'Mistaking the left renal vein for the artery: the vein is in front, between the SMA and the aorta.',
      'If the left renal artery cannot be seen, document the attempt and rely on the intrarenal waveforms.',
    ],
    scene: {
      probe: 'curved', depth: 11.5, annotation: 'LT RA ORIGIN',
      shapes: T.shapes,
      color: { box: [-0.4, 5.4, 4.8, 8.8] },
      gate: { at: LRA_GATE, vessel: LRA_VES },
      spectral: { wave: 'lowres', peak: 100, low: 34, marks: [{ t: 1.123, label: 'PSV' }] },
      readouts: ['LRA ORIG', 'PSV 105', 'cm/s', 'RAR 1.1', `Angle ${LRA_ANGLE}°`],
      callouts: [
        { at: [LRA_GATE[0] + 0.5, LRA_GATE[1] + 1.4], text: 'Gate in the left renal artery origin', tone: 'amber' },
        { at: [3.6, T.s([0, 7.6])[1]], text: 'Left renal vein in front of the artery' },
        { at: [0.35, T.s([0, 9.35])[1]], text: 'Aorta' },
        { spec: [1.123], text: 'PSV caliper at the top of the peak', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'renal-duplex-6': {
    view: 'Coronal right kidney, interlobar artery in the upper pole',
    annotate: 'RK UPPER RI',
    onScreen: ['Kidney with colour showing the interlobar arteries.', 'Gate on an upper-pole interlobar artery; waveform with PSV, EDV and RI.'],
    settings: INTRARENAL_SETTINGS,
    measure: INTRARENAL_MEASURE,
    normal: INTRARENAL_NORMAL,
    mistakes: INTRARENAL_MISTAKES,
    scene: intrarenalScene({ annotation: 'RK UPPER POLE', gateAt: 'upper', peak: 30, low: 14, readouts: ['RK UPPER', 'PSV 32', 'EDV 12', 'RI 0.63'], window: 'liver', gateText: 'Gate on an upper-pole interlobar artery' }),
    basis: BASIS,
  },

  'renal-duplex-7': {
    view: 'Coronal right kidney, interlobar artery in the mid pole',
    annotate: 'RK MID RI',
    onScreen: ['Kidney with colour showing the interlobar arteries.', 'Gate on a mid-kidney interlobar artery; waveform with PSV, EDV and RI.'],
    settings: INTRARENAL_SETTINGS,
    measure: INTRARENAL_MEASURE,
    normal: INTRARENAL_NORMAL,
    mistakes: INTRARENAL_MISTAKES,
    scene: intrarenalScene({ annotation: 'RK MID', gateAt: 'mid', peak: 32, low: 14, readouts: ['RK MID', 'PSV 34', 'EDV 12', 'RI 0.65'], window: 'liver', gateText: 'Gate on a mid-kidney interlobar artery' }),
    basis: BASIS,
  },

  'renal-duplex-8': {
    view: 'Coronal right kidney, interlobar artery in the lower pole',
    annotate: 'RK LOWER RI',
    onScreen: ['Kidney with colour showing the interlobar arteries.', 'Gate on a lower-pole interlobar artery; waveform with PSV, EDV and RI.'],
    settings: INTRARENAL_SETTINGS,
    measure: [...INTRARENAL_MEASURE, 'Average the upper, mid and lower RI for the report.'],
    normal: INTRARENAL_NORMAL,
    mistakes: INTRARENAL_MISTAKES,
    scene: intrarenalScene({ annotation: 'RK LOWER POLE', gateAt: 'lower', peak: 28, low: 13, readouts: ['RK LOWER', 'PSV 30', 'EDV 11', 'RI 0.63'], window: 'liver', gateText: 'Gate on a lower-pole interlobar artery' }),
    basis: BASIS,
  },

  'renal-duplex-9': {
    view: 'Coronal left kidney, interlobar arteries at the upper, mid and lower pole',
    annotate: 'LK UPPER / MID / LOWER RI',
    onScreen: ['One labelled waveform from each pole (three images), each with PSV, EDV and RI.', 'Spleen as the window to the upper pole.'],
    settings: [...INTRARENAL_SETTINGS.slice(0, 1), 'Patient right side down; scan from the left flank through the spleen.', ...INTRARENAL_SETTINGS.slice(1)],
    measure: [...INTRARENAL_MEASURE, 'Average the three RI values and compare with the right kidney.'],
    normal: [...INTRARENAL_NORMAL, 'Right and left average RI usually within about 0.05 of each other.'],
    mistakes: [...INTRARENAL_MISTAKES.slice(0, 2), 'Only sampling one pole: take all three and average them.'],
    scene: intrarenalScene({ annotation: 'LK MID', gateAt: 'mid', peak: 30, low: 13, readouts: ['LK RI', 'UP 0.64', 'MID 0.65', 'LOW 0.63', 'AVG 0.64'], window: 'spleen', gateText: 'Gate on a mid-kidney interlobar artery; repeat at each pole' }),
    basis: BASIS,
  },

  'renal-duplex-10': {
    view: 'Long axis (coronal) of the right kidney',
    annotate: 'RK LONG',
    onScreen: ['The whole kidney, pole to pole, in its longest plane, with the liver as the window.'],
    settings: [
      'Abdominal preset, curved probe; depth so the whole kidney fits.',
      'Focus at the level of the kidney.',
      'Coronal (flank) approach or a deep breath hold if ribs hide a pole.',
    ],
    measure: ['Pole to pole along the longest axis.', 'Cortical thickness if your lab asks for it: follow your department\'s method.'],
    normal: ['About 10–12 cm in adults.', 'Cortex the same as or slightly darker than the liver; clear pyramids and bright sinus.'],
    mistakes: ['Foreshortening: rock and fan until the length is longest.', 'Cutting off a pole.', 'A kidney more than about 2 cm shorter than the other side is worth reporting.'],
    scene: {
      probe: 'curved', depth: 14, annotation: 'RK LONG',
      shapes: [
        ...wall(1.1, 0.6),
        { kind: 'poly', poly: [[-11, 1.7], [1, 1.7], [-1.5, 3.8], [-5, 6.0], [-11, 7.2]], echo: 0.45, texture: 'fine' },
        ...kidney([0.8, 8.3], 10.8, 10),
      ],
      calipers: [{ a: [-4.52, 7.36], b: [6.12, 9.24] }],
      readouts: ['RK 10.8 cm'],
      callouts: [
        { at: [-5.5, 4.2], text: 'Liver as the window' },
        { at: [-4.52, 7.36], text: 'Upper pole caliper at the outer edge', tone: 'amber' },
        { at: [6.12, 9.24], text: 'Lower pole caliper at the outer edge', tone: 'amber' },
        { at: [0.8, 8.3], text: 'Central sinus fat' },
        { at: [-0.5, 9.9], text: 'Cortex and pyramids' },
      ],
    },
  },

  'renal-duplex-11': {
    view: 'Long axis (coronal) of the left kidney',
    annotate: 'LK LONG',
    onScreen: ['The whole left kidney, pole to pole, with the spleen as the window to the upper pole.'],
    settings: [
      'Abdominal preset, curved probe; depth so the whole kidney fits.',
      'Patient right side down; posterior-lateral approach with a deep breath in.',
    ],
    measure: ['Pole to pole along the longest axis.'],
    normal: ['About 10–12 cm; the left is often slightly longer than the right.', 'The two kidneys usually differ by less than about 2 cm.'],
    mistakes: ['Foreshortening.', 'Bowel gas hiding the lower pole: move more posterior.', 'A small kidney on one side can go with renal artery stenosis on that side: report the difference.'],
    scene: {
      probe: 'curved', depth: 14, annotation: 'LK LONG', background: { echo: 0.35, texture: 'coarse' },
      shapes: [
        ...wall(1.0, 0.8),
        { kind: 'poly', poly: [[-8, 1.8], [-1.5, 1.8], [-3.0, 4.6], [-8, 6.8]], echo: 0.5, texture: 'smooth' },
        ...kidney([0.8, 8.0], 11.2, 6),
      ],
      calipers: [{ a: [-4.75, 7.42], b: [6.35, 8.59] }],
      readouts: ['LK 11.2 cm'],
      callouts: [
        { at: [-4.8, 3.8], text: 'Spleen as the window' },
        { at: [-4.75, 7.42], text: 'Upper pole caliper', tone: 'amber' },
        { at: [6.35, 8.59], text: 'Lower pole caliper', tone: 'amber' },
        { at: [0.8, 8.0], text: 'Central sinus fat' },
      ],
    },
  },

  'renal-duplex-12': {
    view: 'Any abnormal waveform, labelled (example: intrarenal tardus-parvus)',
    annotate: 'RK MID TARDUS / RA STENOSIS',
    onScreen: [
      'The abnormal waveform with its measurements on screen and the site labelled.',
      'Tardus-parvus: acceleration time (AT) caliper from the start of systole to the first peak.',
      'Stenosis: highest PSV in the jet, plus a waveform just past it showing turbulence.',
    ],
    settings: [...INTRARENAL_SETTINGS.slice(0, 3), 'Sweep speed fast enough to spread out the upstroke for the AT caliper.'],
    measure: [
      'AT: from the start of the systolic upstroke to the first systolic peak.',
      'At a stenosis: PSV in the jet and the RAR (renal PSV ÷ aortic PSV).',
    ],
    normal: [
      'Normal AT is under about 0.07 s: a sharp upstroke.',
      'A slow, rounded rise (AT over 0.07 s) with a low peak can suggest a stenosis upstream. Report it.',
      'Renal PSV over about 180–200 cm/s with RAR over 3.5 can suggest ≥60% stenosis. Follow your department\'s protocol.',
    ],
    mistakes: [
      'Measuring AT to the late systolic peak instead of the first (early) peak.',
      'Not sampling the other kidney for comparison.',
      'Missing the jet: walk the gate slowly through any colour aliasing.',
    ],
    scene: {
      probe: 'curved', depth: 9, annotation: 'RK MID TARDUS',
      shapes: [
        ...wall(1.0, 0.7),
        { kind: 'poly', poly: [[-10, 1.7], [0.5, 1.7], [-2.5, 2.4], [-5.5, 3.6], [-10, 4.8]], echo: 0.45, texture: 'fine' },
        ...TP.shapes,
      ],
      color: { box: [-5.6, 2.4, 5.6, 7.6] },
      gate: { at: TP.gate, vessel: TP.vessel },
      spectral: { wave: 'tardus', peak: 22, low: 12, marks: [{ t: 1.26, label: 'PSV' }], bracket: { t0: 1.0, t1: 1.26, label: 'AT' } },
      readouts: ['RK MID', 'AT 0.20 s', 'PSV 22', 'RI 0.45'],
      callouts: [
        { at: [TP.gate[0], TP.gate[1] - 1.25], text: 'Gate on an interlobar artery', tone: 'amber' },
        { spec: [0.8, 0], text: 'AT caliper: start of systole to the first peak', tone: 'amber' },
        { spec: [1.26], text: 'Slow, rounded rise and low peak (tardus-parvus)' },
        { spec: [2.55], text: 'Compare: a normal upstroke is almost vertical' },
      ],
    },
    basis: BASIS,
  },
};
