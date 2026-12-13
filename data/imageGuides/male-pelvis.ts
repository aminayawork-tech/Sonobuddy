import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Male pelvis. Bladder and prostate: transabdominal curved probe, sagittal =
 * head on screen left, transverse = patient's right on screen left.
 * Scrotum: linear probe on the front of the scrotum; sagittal = upper pole on
 * screen left, transverse = lateral on one side, medial on the other.
 */

/** Skin, fat and rectus muscle for transabdominal views. */
const wall = (fat = 1.1, muscle = 0.7): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.15, echo: 1.0 },
  { kind: 'layer', top: 0.15, bottom: fat, echo: 0.28, texture: 'coarse' },
  { kind: 'layer', top: fat, bottom: fat + muscle, echo: 0.36, texture: 'striated' },
];
const bladder = (c: Pt, r: Pt, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c, r, echo: 0.02, texture: 'fluid', wall: { echo: 0.95, width: 0.14 }, enhance: 1.3, side });
const rectum = (c: Pt, rx: number, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c, r: [rx, 0.55], echo: 0.7, texture: 'coarse', shadow: 0.75, side });

/** Scrotal wall (skin + dartos). */
const scrotalWall: Shape[] = [
  { kind: 'layer', top: 0, bottom: 0.08, echo: 1.0 },
  { kind: 'layer', top: 0.08, bottom: 0.35, echo: 0.42, texture: 'fine' },
];
/** Testis: even, medium-level echoes with a thin bright tunica. */
const testis = (c: Pt, r: Pt, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c, r, echo: 0.5, texture: 'fine', wall: { echo: 0.95, width: 0.05 }, side });
const artery = (pts: Pt[], dir: 1 | -1, radius = 0.045, side?: 'L' | 'R'): Shape => ({ kind: 'tube', pts, radius, echo: 0.05, flow: { dir }, side });

const BG = { echo: 0.3, texture: 'coarse' as const };
const SCROTAL_BG = { echo: 0.25, texture: 'coarse' as const };

const BLADDER_SETTINGS = [
  'Abdominal or bladder preset, curved probe, just above the pubic bone.',
  'Depth so the whole bladder fits with a little room below it.',
  'Gain so the urine is black and the wall is crisp.',
];
const SCROTAL_SETTINGS = [
  'Small parts / scrotal preset, high-frequency linear probe.',
  'Support the scrotum on a rolled towel; plenty of warm gel, light pressure.',
  'Depth and focus at the testis; use a wider field (trapezoid or split screen) if the testis does not fit.',
];
const BLADDER_BASIS = 'AIUM practice parameter for ultrasound of the urinary tract. Follow your department\'s protocol.';
const SCROTAL_BASIS = 'AIUM–ACR–SRU practice parameter for scrotal ultrasound. Follow your department\'s protocol.';

const TESTIS_NORMAL = [
  'Even, medium-gray texture throughout, like fine sand.',
  'Adult testis roughly 4–5 cm long and 2–3 cm in width and AP; both sides similar in size and brightness.',
  'Mediastinum testis: a bright line (sagittal) or bright spot (transverse) at the back of the testis.',
];

export const MALE_PELVIS_GUIDES: Record<string, ImageGuide> = {
  'male-pelvis-1': {
    view: 'Sagittal midline bladder, full (pre-void)',
    annotate: 'BLADDER SAG PRE',
    onScreen: [
      'The whole bladder from dome to base, in its longest length.',
      'Length (head to foot) and height (front to back) calipers.',
      'The prostate below the bladder base, if seen.',
    ],
    settings: BLADDER_SETTINGS,
    measure: [
      'Length: longest head-to-foot size, inner wall to inner wall.',
      'Height: front to back, at right angles to the length.',
      'Wall: if asked, measure the front wall thickness, outer to inner edge.',
    ],
    normal: [
      'Black urine, smooth thin wall (about 3 mm or less when full).',
      'No echoes, stones or wall masses inside.',
    ],
    mistakes: [
      'Cutting off the dome or the base: increase depth or angle down behind the pubic bone.',
      'Measuring outer wall to outer wall for volume; use the inner (lumen) edges.',
      'Gain too high, filling the bladder with false echoes.',
    ],
    scene: {
      probe: 'curved', depth: 14, annotation: 'BLADDER SAG PRE', background: BG,
      shapes: [
        ...wall(1.1, 0.7),
        { kind: 'ellipse', c: [1.0, 11.4], r: [1.1, 0.3], rot: 15, echo: 0.2 },
        { kind: 'ellipse', c: [3.7, 11.6], r: [1.9, 1.45], rot: -20, echo: 0.42, texture: 'fine' },
        rectum([1.5, 13.4], 3.2),
        bladder([0, 7.0], [5.1, 4.0]),
      ],
      calipers: [
        { a: [-5.1, 7.0], b: [5.1, 7.0] },
        { a: [0, 3.0], b: [0, 11.0] },
      ],
      readouts: ['L 10.2 cm', 'H 8.0 cm'],
      callouts: [
        { at: [-3.6, 6.4], text: 'Length: dome to base, inner wall to inner wall', tone: 'amber' },
        { at: [0.6, 3.6], text: 'Height: front to back at right angles', tone: 'amber' },
        { at: [2.4, 4.8], text: 'Smooth, thin bright wall' },
        { at: [3.9, 11.8], text: 'Prostate below the bladder base' },
        { at: [-1.5, 13.2], text: 'Rectum with gas shadow' },
      ],
    },
    basis: BLADDER_BASIS,
  },
  'male-pelvis-2': {
    view: 'Transverse bladder at its widest, full (pre-void)',
    annotate: 'BLADDER TRV PRE',
    onScreen: [
      'The bladder in cross-section at its widest point.',
      'Width caliper; the machine then gives the volume.',
    ],
    settings: [...BLADDER_SETTINGS, 'Turn 90° from sagittal; sweep from top to bottom and freeze at the widest point.'],
    measure: [
      'Width: side to side, inner wall to inner wall, at the widest point.',
      'Volume = L × W × H × 0.52 (many machines use this; follow your department).',
    ],
    normal: [
      'Rounded, symmetric bladder with a smooth wall.',
      'Normal capacity is commonly about 300–500 mL; report the measured volume.',
    ],
    mistakes: [
      'Taking width from a lower, narrower level.',
      'Measuring length and width on the same plane.',
      'Forgetting to note that this is the pre-void volume.',
    ],
    scene: {
      probe: 'curved', depth: 14, annotation: 'BLADDER TRV PRE', background: BG,
      shapes: [
        ...wall(1.1, 0.7),
        { kind: 'ellipse', c: [-1.6, 11.6], r: [1.2, 0.35], rot: -12, echo: 0.2 },
        { kind: 'ellipse', c: [1.6, 11.6], r: [1.2, 0.35], rot: 12, echo: 0.2 },
        rectum([0, 13.0], 2.6),
        bladder([0, 7.1], [4.8, 3.9]),
      ],
      calipers: [{ a: [-4.8, 7.1], b: [4.8, 7.1] }],
      readouts: ['W 9.6 cm', 'Vol 407 mL (pre-void)'],
      callouts: [
        { at: [3.2, 6.5], text: 'Width: side to side at the widest point', tone: 'amber' },
        { at: [0, 5.0], text: 'Black urine: no echoes' },
        { at: [-1.6, 11.6], text: 'Seminal vesicles behind the bladder' },
        { at: [-4.1, 4.3], text: 'Patient\'s right = screen left' },
      ],
    },
    basis: BLADDER_BASIS,
  },
  'male-pelvis-3': {
    view: 'Transverse prostate through the full bladder, angled toward the feet',
    annotate: 'PROSTATE TRV',
    onScreen: [
      'The prostate in cross-section at its widest, under the bladder base.',
      'Width and AP calipers.',
    ],
    settings: [...BLADDER_SETTINGS, 'Angle the probe toward the feet, behind the pubic bone.', 'Focus at the prostate; increase depth if needed.'],
    measure: [
      'Width: side to side at the widest point.',
      'AP: front to back, at right angles to the width.',
      'Volume = L × W × AP × 0.52 (length from the sagittal view).',
    ],
    normal: [
      'Rounded, symmetric gland, smooth outline.',
      'Under about 30 mL is commonly used as normal in adults; follow your department.',
      'Any focal dark (hypoechoic) nodule should be reported; TRUS or MRI shows the gland better.',
    ],
    mistakes: [
      'Bladder too empty: the prostate is hard to see without the window.',
      'Including the seminal vesicles or bladder wall in the measurements.',
      'Measuring a tilted, oblique cut that oversizes the width.',
    ],
    scene: {
      probe: 'curved', depth: 13, annotation: 'PROSTATE TRV', background: BG,
      shapes: [
        ...wall(1.1, 0.7),
        bladder([0, 5.4], [4.2, 3.0]),
        { kind: 'ellipse', c: [0, 10.3], r: [2.15, 1.45], echo: 0.48, texture: 'fine' },
        { kind: 'ellipse', c: [0, 10.0], r: [1.3, 0.9], echo: 0.34, texture: 'coarse' },
        { kind: 'ellipse', c: [0, 9.95], r: [0.12, 0.12], echo: 0.9 },
        rectum([0, 12.3], 2.8),
      ],
      calipers: [
        { a: [-2.15, 10.3], b: [2.15, 10.3] },
        { a: [0, 8.85], b: [0, 11.75] },
      ],
      readouts: ['W 4.3 cm', 'AP 2.9 cm'],
      callouts: [
        { at: [-1.7, 10.9], text: 'Width: side to side at the widest point', tone: 'amber' },
        { at: [0.45, 11.35], text: 'AP: front to back', tone: 'amber' },
        { at: [0.9, 9.8], text: 'Central gland: a little darker and more mottled' },
        { at: [0, 5.0], text: 'Bladder: the window' },
        { at: [-2.6, 12.3], text: 'Rectum behind the prostate' },
      ],
    },
    basis: 'AIUM practice parameter for ultrasound of the urinary tract; prostate volume by the ellipsoid formula. Follow your department\'s protocol.',
  },
  'male-pelvis-4': {
    view: 'Sagittal midline prostate through the full bladder',
    annotate: 'PROSTATE SAG',
    onScreen: [
      'The prostate in its longest length, from base (at the bladder neck) to apex.',
      'Length caliper; prostate volume shown.',
    ],
    settings: [...BLADDER_SETTINGS, 'Angle toward the feet behind the pubic bone.'],
    measure: [
      'Length: base to apex along the long axis of the gland.',
      'Volume = L × W × AP × 0.52.',
    ],
    normal: [
      'Smooth, rounded gland under the bladder neck.',
      'Gland tissue bulging up into the bladder base can be an enlarged median lobe: report it.',
    ],
    mistakes: [
      'Missing the apex, which is low and behind the pubic bone; angle further toward the feet.',
      'Including the seminal vesicles (above and behind the base).',
    ],
    scene: {
      probe: 'curved', depth: 13, annotation: 'PROSTATE SAG', background: BG,
      shapes: [
        ...wall(1.1, 0.7),
        bladder([-1.5, 5.4], [4.0, 3.0]),
        { kind: 'ellipse', c: [-1.3, 9.4], r: [1.1, 0.3], rot: 18, echo: 0.2 },
        { kind: 'ellipse', c: [1.6, 10.2], r: [1.8, 1.4], rot: -15, echo: 0.46, texture: 'fine' },
        rectum([0.5, 12.3], 3.2),
      ],
      calipers: [{ a: [-0.14, 10.67], b: [3.34, 9.73] }],
      readouts: ['L 3.6 cm', 'Vol 23 mL (0.52 × L × W × AP)'],
      callouts: [
        { at: [0.1, 10.0], text: 'Base: at the bladder neck', tone: 'amber' },
        { at: [3.2, 10.3], text: 'Apex: low, toward the feet', tone: 'amber' },
        { at: [-1.3, 9.4], text: 'Seminal vesicle: leave it out' },
        { at: [-1.5, 5.0], text: 'Bladder (head = screen left)' },
      ],
    },
    basis: 'AIUM practice parameter for ultrasound of the urinary tract; prostate volume by the ellipsoid formula. Follow your department\'s protocol.',
  },
  'male-pelvis-5': {
    view: 'Bladder sagittal and transverse right after voiding',
    annotate: 'BLADDER PVR',
    onScreen: [
      'The bladder in two planes after the patient voids, with all three calipers.',
      'The residual volume, and the time since voiding.',
    ],
    settings: [...BLADDER_SETTINGS, 'Scan within a few minutes of voiding; a delay lets the bladder refill.'],
    measure: ['Same as pre-void: length and height on sagittal, width on transverse, inner wall to inner wall.'],
    normal: [
      'Under about 50 mL is generally normal. Over about 200 mL is commonly treated as significant retention: tell the provider. Follow your department\'s thresholds.',
      'Document whether the patient voided, and how long ago.',
    ],
    mistakes: [
      'Waiting too long after voiding, which falsely raises the PVR.',
      'Mistaking a pelvic fluid collection or cyst for the bladder: the bladder is midline and has a wall.',
      'Not writing down the time after voiding.',
    ],
    scene: {
      probe: 'curved', depth: 10, fov: 50, annotation: 'BLADDER PVR', layout: 'dual', dualLabels: ['Sagittal', 'Transverse'], background: BG,
      shapes: [
        ...wall(1.0, 0.7),
        bladder([0, 5.0], [2.5, 1.6], 'L'),
        bladder([0, 5.0], [2.7, 1.6], 'R'),
        rectum([0.8, 8.6], 2.6),
      ],
      calipers: [
        { a: [-2.5, 5.0], b: [2.5, 5.0], side: 'L' },
        { a: [0, 3.4], b: [0, 6.6], side: 'L' },
        { a: [-2.7, 5.0], b: [2.7, 5.0], side: 'R' },
      ],
      readouts: ['L 5.0 · H 3.2 · W 5.4 cm', 'PVR 45 mL (5 min post void)'],
      callouts: [
        { at: [-1.5, 4.4], text: 'Length and height on the sagittal', side: 'L', tone: 'amber' },
        { at: [1.2, 4.4], text: 'Width on the transverse', side: 'R', tone: 'amber' },
        { at: [0.8, 8.6], text: 'Rectum', side: 'R' },
      ],
    },
    basis: BLADDER_BASIS,
  },
  'male-pelvis-6': {
    view: 'Sagittal right testis, longest length',
    annotate: 'RT TESTIS SAG',
    onScreen: [
      'The whole right testis, upper to lower pole, in its longest length.',
      'Length and AP calipers; width comes from the transverse view.',
      'The epididymal head at the upper pole.',
    ],
    settings: SCROTAL_SETTINGS,
    measure: [
      'Length: upper pole to lower pole along the long axis.',
      'AP: front to back at right angles to the length.',
      'Report all three sizes (L × W × AP).',
    ],
    normal: TESTIS_NORMAL,
    mistakes: [
      'Foreshortening: rock the probe until the length is longest.',
      'Including the epididymis in the length.',
      'Pressing too hard, which flattens the testis.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 6, annotation: 'RT TESTIS SAG', background: SCROTAL_BG,
      shapes: [
        ...scrotalWall,
        { kind: 'ellipse', c: [-2.55, 1.15], r: [0.55, 0.45], echo: 0.58, texture: 'coarse' },
        testis([0.15, 1.9], [2.15, 1.2]),
        { kind: 'ellipse', c: [0.3, 2.78], r: [1.3, 0.07], rot: -3, echo: 1.0 },
      ],
      calipers: [
        { a: [-2.0, 1.9], b: [2.3, 1.9] },
        { a: [0.15, 0.7], b: [0.15, 3.1] },
      ],
      readouts: ['RT TESTIS L 4.3 · AP 2.4 cm', '(W 2.8 cm on transverse)'],
      callouts: [
        { at: [-1.75, 1.55], text: 'Upper pole: length caliper', tone: 'amber' },
        { at: [2.05, 2.3], text: 'Lower pole: length caliper', tone: 'amber' },
        { at: [0.6, 1.2], text: 'AP: front to back', tone: 'amber' },
        { at: [-2.55, 1.15], text: 'Epididymal head at the upper pole' },
        { at: [1.3, 2.78], text: 'Mediastinum testis: bright line at the back' },
      ],
    },
    basis: SCROTAL_BASIS,
  },
  'male-pelvis-7': {
    view: 'Transverse right testis, mid level',
    annotate: 'RT TESTIS TRV',
    onScreen: [
      'The right testis in cross-section at its widest (mid) level, with the width caliper.',
      'Sweep and save upper, mid and lower levels if your department asks.',
    ],
    settings: [...SCROTAL_SETTINGS, 'Also save a transverse view with both testes side by side to compare brightness.'],
    measure: ['Width: side to side at the widest point.'],
    normal: TESTIS_NORMAL,
    mistakes: [
      'Width taken off-centre (near a pole), which undersizes it.',
      'Gain too high or too low, which hides a subtle mass; compare with the other side.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 4.5, annotation: 'RT TESTIS TRV', background: SCROTAL_BG,
      shapes: [
        ...scrotalWall,
        testis([0, 1.9], [1.4, 1.2]),
        { kind: 'ellipse', c: [0.35, 2.75], r: [0.3, 0.13], echo: 1.0 },
      ],
      calipers: [{ a: [-1.4, 1.9], b: [1.4, 1.9] }],
      readouts: ['RT TESTIS W 2.8 cm'],
      callouts: [
        { at: [-1.1, 2.4], text: 'Width: side to side at the widest point', tone: 'amber' },
        { at: [-0.4, 1.3], text: 'Even, medium-gray texture' },
        { at: [0.35, 2.75], text: 'Mediastinum: bright spot at the back' },
        { at: [0.75, 0.88], text: 'Thin bright tunica around the testis' },
        { at: [-1.8, 0.2], text: 'Scrotal wall' },
      ],
    },
    basis: SCROTAL_BASIS,
  },
  'male-pelvis-8': {
    view: 'Sagittal left testis, longest length',
    annotate: 'LT TESTIS SAG',
    onScreen: [
      'The whole left testis, upper to lower pole, in its longest length.',
      'Length and AP calipers; width from the transverse view.',
    ],
    settings: [...SCROTAL_SETTINGS, 'Keep the same gain and depth as the right side so the two can be compared.'],
    measure: [
      'Length: upper pole to lower pole along the long axis.',
      'AP: front to back at right angles to the length.',
    ],
    normal: [...TESTIS_NORMAL.slice(0, 2), 'Same brightness as the right testis at the same settings.'],
    mistakes: [
      'Changing the settings between sides, which makes one testis look brighter.',
      'Foreshortening the length.',
      'Not labeling the side.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 6, annotation: 'LT TESTIS SAG', background: SCROTAL_BG,
      shapes: [
        ...scrotalWall,
        { kind: 'ellipse', c: [-2.6, 1.2], r: [0.5, 0.42], echo: 0.58, texture: 'coarse' },
        testis([0.1, 1.95], [2.2, 1.25]),
        { kind: 'ellipse', c: [0.25, 2.88], r: [1.3, 0.07], rot: -3, echo: 1.0 },
      ],
      calipers: [
        { a: [-2.1, 1.95], b: [2.3, 1.95] },
        { a: [0.1, 0.7], b: [0.1, 3.2] },
      ],
      readouts: ['LT TESTIS L 4.4 · AP 2.5 cm', '(W 2.9 cm on transverse)'],
      callouts: [
        { at: [-1.85, 1.6], text: 'Upper pole: length caliper', tone: 'amber' },
        { at: [2.05, 2.35], text: 'Lower pole: length caliper', tone: 'amber' },
        { at: [0.55, 1.2], text: 'AP: front to back', tone: 'amber' },
        { at: [-0.9, 2.4], text: 'Same brightness as the right side' },
      ],
    },
    basis: SCROTAL_BASIS,
  },
  'male-pelvis-9': {
    view: 'Transverse left testis, mid level',
    annotate: 'LT TESTIS TRV',
    onScreen: [
      'The left testis in cross-section at its widest level, with the width caliper.',
      'A small amount of fluid around the testis, if present.',
    ],
    settings: [...SCROTAL_SETTINGS, 'Also save a transverse view with both testes side by side to compare brightness.'],
    measure: ['Width: side to side at the widest point.'],
    normal: [...TESTIS_NORMAL, 'A thin sliver of fluid around the testis is common; a larger amount (hydrocele) should be reported.'],
    mistakes: [
      'Width taken near a pole.',
      'Calling the mediastinum a mass: it is a normal bright band at the back.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 4.5, annotation: 'LT TESTIS TRV', background: SCROTAL_BG,
      shapes: [
        ...scrotalWall,
        { kind: 'ellipse', c: [-0.2, 1.82], r: [1.55, 1.3], echo: 0.02, texture: 'fluid' },
        testis([0, 1.95], [1.45, 1.22]),
        { kind: 'ellipse', c: [-0.35, 2.8], r: [0.3, 0.13], echo: 1.0 },
      ],
      calipers: [{ a: [-1.45, 1.95], b: [1.45, 1.95] }],
      readouts: ['LT TESTIS W 2.9 cm'],
      callouts: [
        { at: [1.1, 2.45], text: 'Width: side to side at the widest point', tone: 'amber' },
        { at: [0.4, 1.3], text: 'Even, medium-gray texture' },
        { at: [-0.35, 2.8], text: 'Mediastinum: normal bright band, not a mass' },
        { at: [-1.3, 1.0], text: 'Thin sliver of fluid: common', tone: 'amber' },
      ],
    },
    basis: SCROTAL_BASIS,
  },
  'male-pelvis-10': {
    view: 'Sagittal through each upper pole, on the epididymal head',
    annotate: 'RT EPID HEAD / LT EPID HEAD',
    onScreen: ['The epididymal head on each side, just above the upper pole of the testis, with a measurement.'],
    settings: [...SCROTAL_SETTINGS, 'Same settings on both sides so size and brightness can be compared.'],
    measure: ['Largest size of the epididymal head, outer edge to outer edge.'],
    normal: [
      'Rounded head sitting on the upper pole; same or slightly brighter than the testis.',
      'Usually about 1 cm or less, and similar on both sides. Follow your department\'s reference range.',
      'Small black cysts here are common (epididymal cyst or spermatocele): measure and report them.',
    ],
    mistakes: [
      'Measuring the upper pole of the testis instead of the epididymis.',
      'Missing an enlarged, hyperemic epididymis: add color and compare sides.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'RT | LT EPID HEAD', layout: 'dual', dualLabels: ['Right', 'Left'], background: SCROTAL_BG,
      shapes: [
        ...scrotalWall,
        testis([1.4, 1.85], [2.0, 1.15], 'L'),
        { kind: 'ellipse', c: [-0.75, 1.2], r: [0.4, 0.38], echo: 0.58, texture: 'coarse', side: 'L' },
        testis([1.4, 1.85], [2.0, 1.15], 'R'),
        { kind: 'ellipse', c: [-0.75, 1.25], r: [0.35, 0.34], echo: 0.58, texture: 'coarse', side: 'R' },
      ],
      calipers: [
        { a: [-1.15, 1.2], b: [-0.35, 1.2], side: 'L' },
        { a: [-1.1, 1.25], b: [-0.4, 1.25], side: 'R' },
      ],
      readouts: ['RT 8 mm · LT 7 mm'],
      callouts: [
        { at: [-0.75, 0.68], text: 'Epididymal head: outer edge to outer edge', side: 'L', tone: 'amber' },
        { at: [1.4, 2.0], text: 'Upper pole of the testis', side: 'L' },
        { at: [-0.75, 1.75], text: 'Compare size and brightness with the right', side: 'R' },
      ],
    },
    basis: SCROTAL_BASIS,
  },
  'male-pelvis-11': {
    view: 'Sagittal right testis with color Doppler and an intratesticular waveform',
    annotate: 'RT TESTIS COLOR',
    onScreen: [
      'Color flow inside the testis, not just around it.',
      'A spectral waveform from an artery inside the testis, if your department asks.',
    ],
    settings: [
      'Low-flow settings: low scale (PRF), low wall filter, color gain just below noise.',
      'Small color box over the testis; power Doppler can help show slow flow.',
      'Set up on the side without symptoms first, then keep the same settings for the other side.',
    ],
    measure: ['If a waveform is taken: peak systolic and end-diastolic velocity; the machine gives the RI.'],
    normal: [
      'Flow seen inside the testis, similar on both sides.',
      'Low-resistance waveform: flow continues through diastole.',
    ],
    mistakes: [
      'Scale too high or filter too high, so normal slow flow is missed and looks "absent".',
      'Showing flow only in the scrotal wall or around the testis; it must be inside.',
      'Different settings on each side, so a difference is not real.',
    ],
    scene: {
      probe: 'linear', depth: 3.5, width: 5, annotation: 'RT TESTIS COLOR', background: SCROTAL_BG,
      color: { box: [-1.9, 0.45, 1.9, 3.0] },
      gate: { at: [0.4, 1.55], vessel: 70 },
      shapes: [
        ...scrotalWall,
        testis([0, 1.75], [2.1, 1.1]),
        { kind: 'ellipse', c: [0.2, 2.6], r: [1.2, 0.07], echo: 1.0 },
        artery([[-1.6, 1.05], [-0.8, 0.75], [0.2, 0.7], [1.2, 0.8], [1.7, 1.1]], 1),
        artery([[-0.6, 0.8], [-0.4, 1.5], [-0.2, 2.2]], -1, 0.04),
        artery([[0.6, 0.75], [0.4, 1.5], [0.3, 2.3]], 1, 0.04),
        artery([[1.3, 0.85], [1.1, 1.6]], -1, 0.035),
        artery([[-1.3, 2.4], [-0.6, 2.65]], 1, 0.035),
      ],
      spectral: { wave: 'lowres', peak: 10, low: 4, unit: 'cm/s', marks: [{ t: 1.12, label: 'PSV' }, { t: 1.92, label: 'EDV' }] },
      readouts: ['PSV 10 cm/s', 'EDV 4 cm/s', 'RI 0.60'],
      callouts: [
        { at: [-0.4, 1.5], text: 'Color inside the testis' },
        { at: [-1.2, 0.85], text: 'Capsular artery along the edge' },
        { at: [0.4, 1.55], text: 'Gate on an artery inside the testis', tone: 'amber' },
        { spec: [1.6], text: 'Low resistance: flow all through diastole' },
      ],
    },
    basis: SCROTAL_BASIS,
  },
  'male-pelvis-12': {
    view: 'Left testis with color, compared side by side with the right (transverse)',
    annotate: 'LT TESTIS COLOR / TRV BOTH',
    onScreen: [
      'Left testis with color flow inside it, with the same settings as the right.',
      'A transverse view with both testes side by side in one image to compare flow (shown here).',
    ],
    settings: [
      'Same low-flow settings as the right side: do not change scale, filter or gain.',
      'Probe across the midline (median raphe) so both testes fit; use a wider field if needed.',
    ],
    normal: [
      'Similar amount of flow in both testes.',
      'Clearly less flow on one side, or much more on one side, can suggest a problem: report it to the radiologist right away when the patient has acute pain.',
    ],
    mistakes: [
      'Judging asymmetry with different settings on each side.',
      'Box too large, which lowers the frame rate and sensitivity.',
      'Not labeling right and left on the side-by-side image.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 7, annotation: 'TRV RT | LT COLOR', background: SCROTAL_BG,
      color: { box: [-3.3, 0.6, 3.3, 3.3] },
      shapes: [
        ...scrotalWall,
        { kind: 'tube', pts: [[0, 0.4], [0, 3.4]], radius: 0.05, echo: 0.8 },
        testis([-1.75, 2.0], [1.45, 1.2]),
        testis([1.75, 2.0], [1.45, 1.2]),
        artery([[-2.9, 1.4], [-2.3, 0.95], [-1.6, 0.82]], 1),
        artery([[-2.1, 1.1], [-1.9, 1.8], [-1.6, 2.5]], -1, 0.04),
        artery([[-1.2, 1.0], [-1.3, 1.9]], 1, 0.04),
        artery([[2.9, 1.4], [2.3, 0.95], [1.6, 0.82]], 1),
        artery([[2.1, 1.1], [1.9, 1.8], [1.6, 2.5]], -1, 0.04),
        artery([[1.2, 1.0], [1.3, 1.9]], 1, 0.04),
      ],
      callouts: [
        { at: [-1.6, 1.5], text: 'Right testis (screen left): flow inside' },
        { at: [1.6, 1.5], text: 'Left testis: similar flow at the same settings', tone: 'amber' },
        { at: [0, 3.0], text: 'Median raphe between the two sides' },
      ],
    },
    basis: SCROTAL_BASIS,
  },
  'male-pelvis-13': {
    view: 'Any mass or abnormality in two planes, grayscale then color',
    annotate: 'RT/LT TESTIS + location, e.g. RT TESTIS MID MASS',
    onScreen: [
      'Grayscale of the finding in two planes, with three measurements.',
      'Color (or power) Doppler over it, at low-flow settings.',
      'Whether it is inside the testis or outside it (extratesticular).',
    ],
    settings: [...SCROTAL_SETTINGS, 'Low-flow color settings; small box over the finding.'],
    measure: ['Largest size, then the other sizes at right angles in the second plane.'],
    normal: [
      'Not applicable: describe where it is (in or outside the testis, which pole), its size, echoes, and whether it has flow.',
      'A solid mass inside the testis should be reported to the radiologist promptly.',
    ],
    mistakes: [
      'Only one plane, or no color image.',
      'Not saying whether the finding is inside or outside the testis: this changes everything.',
      'Missing small lesions because the gain is too high; compare with the other testis.',
    ],
    scene: {
      probe: 'linear', depth: 3.5, width: 5, annotation: 'RT TESTIS MID MASS', background: SCROTAL_BG,
      color: { box: [-0.45, 0.85, 1.65, 2.55] },
      shapes: [
        ...scrotalWall,
        testis([0, 1.75], [2.2, 1.15]),
        { kind: 'ellipse', c: [0.6, 1.7], r: [0.7, 0.55], rot: 8, echo: 0.18, texture: 'tissue' },
        artery([[0.1, 1.5], [0.6, 1.65], [1.1, 1.55]], 1, 0.04),
        artery([[0.5, 1.25], [0.75, 1.95]], -1, 0.035),
      ],
      calipers: [
        { a: [-0.1, 1.6], b: [1.3, 1.8] },
        { a: [0.65, 1.15], b: [0.55, 2.25] },
      ],
      readouts: ['Mass 1.4 × 1.1 cm (3rd size on TRV)'],
      callouts: [
        { at: [-0.05, 2.05], text: 'Darker (hypoechoic) area inside the testis', tone: 'amber' },
        { at: [0.85, 1.45], text: 'Internal flow on color' },
        { at: [-1.4, 1.4], text: 'Normal testis around it for comparison' },
        { at: [1.6, 2.4], text: 'Calipers in two directions; third on transverse', tone: 'amber' },
      ],
    },
    basis: SCROTAL_BASIS,
  },
  'male-pelvis-14': {
    view: 'Veins above and behind the testis, at rest and with Valsalva',
    annotate: 'LT VARICOCELE REST / VALSALVA',
    onScreen: [
      'The pampiniform plexus veins above the testis, with the largest vein measured.',
      'Color and a spectral trace during Valsalva, showing whether flow reverses.',
    ],
    settings: [
      'Low-flow color settings; scan supine and, if possible, standing.',
      'Ask the patient to bear down (Valsalva) while you record.',
      'Measure at rest and during Valsalva.',
    ],
    measure: ['Largest vein diameter, inner wall to inner wall, at rest and with Valsalva.', 'Duration of reversed flow, if your department grades it.'],
    normal: [
      'Normal veins are small and do not fill or reverse much with Valsalva.',
      'Veins larger than about 3 mm, or flow that reverses with Valsalva, can suggest a varicocele. Thresholds and grading vary: follow your department.',
      'A right-sided varicocele on its own is uncommon: report it so the provider can consider why.',
    ],
    mistakes: [
      'Only scanning lying down; some varicoceles fill only when standing.',
      'No Valsalva, so reversal is never shown.',
      'Scale too high, so slow venous flow is missed.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'LT VARICOCELE VALSALVA', background: SCROTAL_BG,
      color: { box: [-1.95, 0.45, 0.75, 2.85] },
      shapes: [
        ...scrotalWall,
        testis([1.6, 2.1], [1.5, 0.95]),
        { kind: 'tube', pts: [[-2.1, 0.85], [-1.4, 1.1], [-0.8, 0.85], [-0.2, 1.1], [0.5, 0.9]], radius: 0.16, echo: 0.02, flow: { dir: -1 } },
        { kind: 'tube', pts: [[-2.1, 1.55], [-1.2, 1.5], [-0.5, 1.75], [0.2, 1.6]], radius: 0.18, echo: 0.02, flow: { dir: 1 } },
        { kind: 'tube', pts: [[-1.8, 2.35], [-1.0, 2.2], [-0.4, 2.5], [0.1, 2.35]], radius: 0.15, echo: 0.02, flow: { dir: -1 } },
      ],
      calipers: [{ a: [-1.2, 1.32], b: [-1.2, 1.68] }],
      spectral: { wave: 'reflux', peak: 8, low: 12, unit: 'cm/s', fill: 'broad', bracket: { t0: 1.0, t1: 2.4, label: 'Valsalva' } },
      readouts: ['Vein 3.6 mm', 'Rev 1.4 s'],
      callouts: [
        { at: [-0.5, 1.75], text: 'Dilated, winding veins above the testis' },
        { at: [-1.45, 1.5], text: 'Largest vein: inner wall to inner wall', tone: 'amber' },
        { at: [1.6, 2.3], text: 'Upper pole of the testis' },
        { spec: [1.7], text: 'Flow reverses during Valsalva', tone: 'amber' },
      ],
    },
    basis: SCROTAL_BASIS,
  },
};
