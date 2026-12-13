import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Female pelvis. Transabdominal (curved): sagittal = head on screen left,
 * bladder on top; transverse = patient's right on screen left.
 * Endovaginal (endo, apex at top): sagittal shows anterior (bladder side) on
 * screen left, so an anteverted uterus has its fundus down-left and the
 * cervix near the probe tip; transverse = patient's right on screen left.
 */

/** Point along a tilted organ axis: d along the axis, off across it (+ = posterior / down-right). */
function axisFrame(c: Pt, rot: number) {
  const a = (rot * Math.PI) / 180;
  return (d: number, off = 0): Pt => [c[0] + d * Math.cos(a) - off * Math.sin(a), c[1] + d * Math.sin(a) + off * Math.cos(a)];
}

/** Uterus in sagittal: body ellipse + cervix tube toward +axis. */
function uterus(c: Pt, rot: number, rx: number, ry: number, side?: 'L' | 'R'): Shape[] {
  const at = axisFrame(c, rot);
  return [
    { kind: 'ellipse', c, r: [rx, ry], rot, echo: 0.45, texture: 'smooth', side },
    { kind: 'tube', pts: [at(rx * 0.55), at(rx + 1.7)], radius: [ry * 0.55, ry * 0.45], echo: 0.48, texture: 'smooth', side },
  ];
}

/** Skin, fat and rectus muscle for transabdominal views. */
const wall = (fat = 1.1, muscle = 0.7): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.15, echo: 1.0 },
  { kind: 'layer', top: 0.15, bottom: fat, echo: 0.28, texture: 'coarse' },
  { kind: 'layer', top: fat, bottom: fat + muscle, echo: 0.36, texture: 'striated' },
];

const follicles = (list: [number, number, number][], side?: 'L' | 'R'): Shape[] =>
  list.map(([x, y, r]) => ({ kind: 'ellipse', c: [x, y], r: [r, r * 0.9], echo: 0.02, side }));

const BG = { echo: 0.3, texture: 'coarse' as const };

const TA_SETTINGS = [
  'Pelvic preset, curved probe; full bladder as the window.',
  'Depth so the whole uterus fits with the bladder on top.',
  'Focus at the uterus; gain so the bladder is black and the myometrium mid-gray.',
];
const TV_SETTINGS = [
  'Endovaginal probe, gyn preset; patient has emptied her bladder.',
  'Depth so the structure fills most of the image; zoom before you measure.',
  'Focus at the structure you are imaging.',
];
const BASIS = 'AIUM–ACR–ACOG–SPR–SRU practice parameter for ultrasound of the female pelvis. Follow your department\'s protocol.';

// Geometry shared by the TV sagittal views (anteverted uterus)
const TV_C: Pt = [-1.9, 4.3];
const TVU = axisFrame(TV_C, -35);
// TA sagittal geometry
const TAU = axisFrame([-0.8, 7.3], 12);
// TV endometrium zoom geometry
const EZ = axisFrame([-0.6, 3.0], -30);
// IUD sagittal geometry
const IU = axisFrame([-0.3, 3.6], -25);
// cul-de-sac fluid behind the uterus and cervix
const CDS: Pt[] = [TVU(3.7, 0.9), TVU(2.4, 1.2), TVU(1.0, 1.9), TVU(1.5, 2.45), TVU(2.9, 1.85)];

export const PELVIC_US_GUIDES: Record<string, ImageGuide> = {
  'pelvic-us-1': {
    view: 'Sagittal midline uterus, transabdominal',
    annotate: 'UT SAG',
    onScreen: [
      'The whole uterus, fundus to cervix, behind the full bladder.',
      'The endometrium as a line down the middle.',
      'The vagina continuing from the cervix.',
    ],
    settings: TA_SETTINGS,
    measure: ['Length: outer edge of the fundus to the external os of the cervix, along the long axis.'],
    normal: [
      'Even, mid-gray myometrium with a bright central endometrium.',
      'Adult uterine size varies with age and number of pregnancies (smaller before puberty and after menopause). Follow your department\'s reference range.',
      'Anteverted: fundus tipped toward the bladder. Retroverted: fundus points back, away from it.',
    ],
    mistakes: [
      'Bladder too empty to see the fundus, or so full it squashes the uterus.',
      'Off-midline cut that shortens the uterus: rock until the endometrium runs the full length.',
      'Stopping the caliper at the internal os instead of the external os.',
    ],
    scene: {
      probe: 'curved', depth: 14, annotation: 'UT SAG', background: BG,
      shapes: [
        ...wall(1.1, 0.7),
        { kind: 'poly', poly: [[-3.6, 2.4], [-1.5, 2.15], [1.5, 2.15], [3.6, 2.5], [5.0, 3.6], [5.3, 5.0], [4.6, 6.4], [2.8, 6.6], [1.0, 5.6], [-1.2, 5.0], [-3.4, 4.9], [-4.7, 4.2], [-4.8, 3.2]], echo: 0.02, texture: 'fluid', wall: { echo: 0.9, width: 0.12 }, enhance: 1.3 },
        { kind: 'tube', pts: [TAU(4.6), TAU(8.4, 0.2)], radius: 0.38, echo: 0.36, texture: 'smooth' },
        { kind: 'tube', pts: [TAU(4.6), TAU(8.4, 0.2)], radius: 0.05, echo: 1.0 },
        ...uterus([-0.8, 7.3], 12, 2.8, 2.0),
        { kind: 'ellipse', c: TAU(-0.3), r: [2.0, 0.32], rot: 12, echo: 0.85, texture: 'smooth' },
        { kind: 'tube', pts: [TAU(1.7), TAU(4.7)], radius: 0.05, echo: 0.85 },
      ],
      calipers: [{ a: TAU(-2.8), b: TAU(4.85) }],
      readouts: ['UT L 7.7 cm'],
      callouts: [
        { at: [0.3, 3.6], text: 'Full bladder: the acoustic window' },
        { at: TAU(-2.3, 0.5), text: 'Fundus: caliper on its outer edge', tone: 'amber' },
        { at: TAU(4.5, 0.55), text: 'External os: the other caliper', tone: 'amber' },
        { at: TAU(0.2), text: 'Endometrium: bright line down the middle' },
        { at: TAU(6.9, 0.15), text: 'Vagina: thin bright line behind the bladder' },
      ],
    },
    basis: BASIS,
  },
  'pelvic-us-2': {
    view: 'Transverse uterus at its widest, transabdominal',
    annotate: 'UT TRV',
    onScreen: [
      'Uterus in cross-section at its widest point (usually the upper body).',
      'Bladder on top; ovaries on either side if seen.',
    ],
    settings: [...TA_SETTINGS, 'Turn 90° from sagittal and sweep from fundus to cervix before freezing.'],
    measure: ['Width: outer edge to outer edge, side to side, at the widest point.'],
    normal: [
      'Oval uterus with the endometrium in the centre.',
      'Smooth outline, even myometrium.',
    ],
    mistakes: [
      'Measuring at the cervix or low body, which is narrower than the true width.',
      'An oblique cut: the endometrium should sit in the middle of the oval.',
      'Mixing up sides: patient\'s right is screen left.',
    ],
    scene: {
      probe: 'curved', depth: 14, annotation: 'UT TRV', background: BG,
      shapes: [
        ...wall(1.1, 0.7),
        { kind: 'poly', poly: [[-3.4, 2.4], [-1.3, 2.15], [1.3, 2.15], [3.4, 2.4], [4.7, 3.4], [5.0, 4.6], [4.0, 5.6], [1.8, 5.95], [-1.8, 5.95], [-4.0, 5.6], [-5.0, 4.6], [-4.7, 3.4]], echo: 0.02, texture: 'fluid', wall: { echo: 0.9, width: 0.12 }, enhance: 1.3 },
        { kind: 'ellipse', c: [0, 7.8], r: [2.4, 1.8], echo: 0.45, texture: 'smooth' },
        { kind: 'ellipse', c: [0, 7.8], r: [1.1, 0.28], echo: 0.85, texture: 'smooth' },
        { kind: 'ellipse', c: [-4.6, 8.0], r: [1.3, 0.9], echo: 0.48, texture: 'fine' },
        { kind: 'ellipse', c: [4.7, 7.8], r: [1.3, 0.9], echo: 0.48, texture: 'fine' },
        ...follicles([[-4.9, 7.8, 0.25], [-4.2, 8.3, 0.2], [4.4, 7.6, 0.25], [5.1, 8.1, 0.2]]),
      ],
      calipers: [{ a: [-2.4, 7.8], b: [2.4, 7.8] }],
      readouts: ['UT W 4.8 cm'],
      callouts: [
        { at: [0, 3.8], text: 'Bladder' },
        { at: [1.4, 8.9], text: 'Width: outer edge to outer edge at the widest point', tone: 'amber' },
        { at: [0, 7.8], text: 'Endometrium centred in the oval' },
        { at: [-4.6, 8.9], text: 'Right ovary (screen left)' },
        { at: [4.7, 8.7], text: 'Left ovary (screen right)' },
      ],
    },
    basis: BASIS,
  },
  'pelvic-us-3': {
    view: 'Sagittal midline uterus, endovaginal',
    annotate: 'UT SAG TV',
    onScreen: [
      'The whole uterus, fundus to external os, with the endometrium running its full length.',
      'Length and AP calipers.',
    ],
    settings: TV_SETTINGS,
    measure: [
      'Length: outer edge of the fundus to the external os.',
      'AP: front wall to back wall at the widest part of the body, at right angles to the length.',
    ],
    normal: [
      'Even myometrium; smooth outline.',
      'Endometrium running from the fundus to the cervix in one plane.',
      'Size varies with age and pregnancies; follow your department\'s reference range.',
    ],
    mistakes: [
      'Off-midline cut: the endometrium breaks up instead of running the full length.',
      'Including the cervix in the AP, or measuring AP at an angle.',
      'Fundus cut off: increase depth or angle the probe.',
    ],
    scene: {
      probe: 'endo', depth: 7, fov: 110, annotation: 'UT SAG TV', background: BG,
      shapes: [
        { kind: 'ellipse', c: [-2.9, 1.55], r: [0.9, 0.4], rot: -30, echo: 0.02, wall: { echo: 0.8, width: 0.08 } },
        ...uterus(TV_C, -35, 2.4, 1.9),
        { kind: 'ellipse', c: TVU(-0.3), r: [1.9, 0.3], rot: -35, echo: 0.85, texture: 'smooth' },
        { kind: 'tube', pts: [TVU(1.6), TVU(4.8)], radius: 0.05, echo: 0.9 },
      ],
      calipers: [
        { a: TVU(-2.4), b: TVU(4.95) },
        { a: TVU(0.25, -1.88), b: TVU(0.25, 1.88) },
      ],
      readouts: ['UT L 7.4 cm', 'UT AP 3.8 cm'],
      callouts: [
        { at: TVU(-1.9, 0.75), text: 'Fundus: length caliper on the outer edge', tone: 'amber' },
        { at: TVU(4.4, 0.55), text: 'External os: other length caliper', tone: 'amber' },
        { at: TVU(0.25, -1.3), text: 'AP: front to back wall at the widest point', tone: 'amber' },
        { at: TVU(-1.0), text: 'Endometrium' },
        { at: [-2.9, 1.55], text: 'Bladder (anterior = screen left)' },
      ],
    },
    basis: BASIS,
  },
  'pelvic-us-4': {
    view: 'Sagittal midline uterus, endovaginal, zoomed on the endometrium',
    annotate: 'ET SAG TV',
    onScreen: [
      'The endometrium in true midline, seen from fundus toward cervix.',
      'Zoomed so the endometrium fills a good part of the image.',
    ],
    settings: [...TV_SETTINGS, 'Zoom in; set focus at the endometrium.'],
    measure: [
      'Thickest part, outer bright edge (front) to outer bright edge (back), at right angles to the cavity line.',
      'If there is fluid in the cavity, measure each layer and add them; leave the fluid out.',
    ],
    normal: [
      'Changes through the cycle: thin (about 2–4 mm) during menses, a "triple line" in the proliferative phase, thicker and bright in the secretory phase.',
      'Postmenopausal bleeding: 4 mm or less is reassuring (ACOG). Thicker, or not clearly seen, needs further evaluation: report it.',
    ],
    mistakes: [
      'Measuring off-midline or obliquely, which overstates the thickness.',
      'Including the dark inner myometrium (halo) in the measurement.',
      'Relying on the transabdominal view; measure on TV.',
    ],
    scene: {
      probe: 'endo', depth: 5.5, fov: 80, annotation: 'ET SAG TV', background: BG,
      shapes: [
        { kind: 'ellipse', c: [-0.6, 3.0], r: [2.8, 1.9], rot: -30, echo: 0.45, texture: 'smooth' },
        { kind: 'tube', pts: [EZ(1.6), EZ(5)], radius: [1.05, 0.9], echo: 0.48, texture: 'smooth' },
        { kind: 'ellipse', c: EZ(-0.2), r: [2.1, 0.5], rot: -30, echo: 0.3, texture: 'smooth' },
        { kind: 'ellipse', c: EZ(-0.2), r: [2.0, 0.32], rot: -30, echo: 0.22, texture: 'smooth', wall: { echo: 1.0, width: 0.08 } },
        { kind: 'tube', pts: [EZ(-2.1), EZ(2.4), EZ(4.5)], radius: 0.035, echo: 1.1 },
      ],
      calipers: [{ a: EZ(-0.4, -0.4), b: EZ(-0.4, 0.4) }],
      readouts: ['ET 8 mm'],
      callouts: [
        { at: EZ(-0.4, -1.0), text: 'Caliper on the outer bright edge (front)', tone: 'amber' },
        { at: EZ(-0.4, 1.0), text: 'Caliper on the outer bright edge (back)', tone: 'amber' },
        { at: EZ(1.3), text: 'Central cavity line: proves you are in midline' },
        { at: EZ(-1.2, 0.2), text: 'Functional layer (dark in the proliferative phase)' },
        { at: EZ(1.2, 1.3), text: 'Myometrium: not part of the measurement' },
      ],
    },
    basis: 'ACOG Committee Opinion 734 (endometrial thickness in postmenopausal bleeding); AIUM female pelvis practice parameter. Follow your department\'s protocol.',
  },
  'pelvic-us-5': {
    view: 'Right ovary in sagittal and transverse, endovaginal',
    annotate: 'RT OV SAG / RT OV TRV',
    onScreen: [
      'The right ovary in its longest length (sagittal) and in transverse.',
      'Length, AP and width calipers.',
    ],
    settings: [...TV_SETTINGS, 'Turn the probe toward the right side; find the internal iliac vessels and look just in front of them.'],
    measure: [
      'Sagittal: longest length, and AP at right angles to it.',
      'Transverse: width at the widest point.',
      'Outer edge to outer edge; volume = 0.523 × L × W × AP.',
    ],
    normal: [
      'Oval, mid-gray ovary with small black follicles, often near the edge.',
      'A dominant follicle up to about 2.5 cm is normal before ovulation.',
      'After menopause the ovaries are smaller, with few or no follicles, and may be hard to find; document if not seen.',
    ],
    mistakes: [
      'Calling the internal iliac vein a cyst: it is tubular and has flow on color.',
      'Measuring bowel next to the ovary; bowel moves and has a layered wall.',
      'Length and width taken in the same plane instead of two planes at right angles.',
    ],
    scene: {
      probe: 'endo', depth: 5, fov: 70, annotation: 'RT OV SAG | TRV', layout: 'dual', dualLabels: ['Sagittal', 'Transverse'], background: BG,
      shapes: [
        { kind: 'tube', pts: [[-3.5, 3.75], [3.5, 4.45]], radius: 0.32, echo: 0.02, side: 'L' },
        { kind: 'ellipse', c: [1.35, 3.95], r: [0.36, 0.3], echo: 0.02, side: 'R' },
        { kind: 'ellipse', c: [0.55, 4.05], r: [0.25, 0.25], echo: 0.02, wall: { echo: 0.9, width: 0.05 }, side: 'R' },
        { kind: 'ellipse', c: [0, 2.6], r: [1.6, 1.0], rot: -10, echo: 0.5, texture: 'fine', side: 'L' },
        ...follicles([[-1.0, 2.7, 0.2], [-0.4, 2.0, 0.22], [0.5, 2.3, 0.18], [1.0, 2.75, 0.2], [0.1, 3.2, 0.16]], 'L'),
        { kind: 'ellipse', c: [0, 2.6], r: [1.25, 0.95], echo: 0.5, texture: 'fine', side: 'R' },
        ...follicles([[-0.6, 2.3, 0.2], [0.5, 2.25, 0.2], [0.7, 3.0, 0.16], [-0.35, 3.05, 0.18]], 'R'),
      ],
      calipers: [
        { a: [-1.576, 2.878], b: [1.576, 2.322], side: 'L' },
        { a: [-0.174, 1.615], b: [0.174, 3.585], side: 'L' },
        { a: [-1.25, 2.6], b: [1.25, 2.6], side: 'R' },
      ],
      readouts: ['RT OV 3.2 × 2.0 × 2.5 cm', 'Vol 8.4 mL'],
      callouts: [
        { at: [-1.0, 2.7], text: 'Follicles: small black circles', side: 'L' },
        { at: [1.0, 2.0], text: 'Length (long axis) and AP at right angles', side: 'L', tone: 'amber' },
        { at: [-1.4, 3.96], text: 'Internal iliac vessels: the landmark behind the ovary', side: 'L' },
        { at: [0.0, 2.6], text: 'Transverse: width at the widest point', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'pelvic-us-6': {
    view: 'Left ovary in sagittal and transverse, endovaginal',
    annotate: 'LT OV SAG / LT OV TRV',
    onScreen: [
      'The left ovary in its longest length (sagittal) and in transverse.',
      'Length, AP and width calipers.',
    ],
    settings: [...TV_SETTINGS, 'Turn the probe toward the left side; find the iliac vessels and look just in front of them.', 'The sigmoid colon often sits near the left ovary: wait for it to move, or press gently on the abdomen.'],
    measure: [
      'Sagittal: longest length, and AP at right angles to it.',
      'Transverse: width at the widest point.',
      'Measure the whole ovary, not the follicle.',
    ],
    normal: [
      'Oval ovary with small follicles; a single dominant follicle (up to about 2.5 cm) is normal before ovulation.',
      'Size similar to the right ovary.',
    ],
    mistakes: [
      'Measuring only the dominant follicle instead of the whole ovary.',
      'Mistaking sigmoid colon for the ovary: bowel has a layered wall and moves.',
      'Not labeling the side.',
    ],
    scene: {
      probe: 'endo', depth: 5, fov: 70, annotation: 'LT OV SAG | TRV', layout: 'dual', dualLabels: ['Sagittal', 'Transverse'], background: BG,
      shapes: [
        { kind: 'tube', pts: [[-3.5, 4.0], [3.5, 4.6]], radius: 0.32, echo: 0.02, side: 'L' },
        { kind: 'ellipse', c: [-1.35, 4.15], r: [0.36, 0.3], echo: 0.02, side: 'R' },
        { kind: 'ellipse', c: [-0.55, 4.25], r: [0.25, 0.25], echo: 0.02, wall: { echo: 0.9, width: 0.05 }, side: 'R' },
        { kind: 'ellipse', c: [0, 2.6], r: [1.8, 1.2], rot: -10, echo: 0.5, texture: 'fine', side: 'L' },
        { kind: 'ellipse', c: [0.2, 2.6], r: [0.9, 0.82], echo: 0.02, texture: 'fluid', side: 'L' },
        ...follicles([[-1.25, 2.85, 0.18], [1.35, 2.2, 0.15]], 'L'),
        { kind: 'ellipse', c: [0, 2.6], r: [1.35, 1.1], echo: 0.5, texture: 'fine', side: 'R' },
        { kind: 'ellipse', c: [0.15, 2.6], r: [0.88, 0.82], echo: 0.02, texture: 'fluid', side: 'R' },
        ...follicles([[-1.0, 2.3, 0.15]], 'R'),
      ],
      calipers: [
        { a: [-1.773, 2.913], b: [1.773, 2.287], side: 'L' },
        { a: [-0.208, 1.418], b: [0.208, 3.782], side: 'L' },
        { a: [-1.35, 2.6], b: [1.35, 2.6], side: 'R' },
      ],
      readouts: ['LT OV 3.6 × 2.4 × 2.7 cm', 'Vol 12.2 mL'],
      callouts: [
        { at: [0.2, 2.6], text: 'Dominant follicle: normal, but measure the whole ovary', side: 'L' },
        { at: [1.25, 3.45], text: 'Length and AP across the whole ovary', side: 'L', tone: 'amber' },
        { at: [1.7, 4.45], text: 'Iliac vessels', side: 'L' },
        { at: [0.15, 3.5], text: 'Transverse: width at the widest point', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'pelvic-us-7': {
    view: 'Any ovarian cyst: two planes, then color Doppler',
    annotate: 'RT/LT OV CYST (+ COLOR)',
    onScreen: [
      'The cyst in two planes with three measurements.',
      'Its wall, any septations, and any solid part or internal echoes.',
      'Color (or power) Doppler over the cyst and any solid part.',
    ],
    settings: [...TV_SETTINGS, 'Color Doppler with a low scale (PRF) so slow ovarian flow shows.', 'Lower gain to check the inside is truly black.'],
    measure: ['Largest size in the long view, then the two other sizes at right angles; outer wall to outer wall.'],
    normal: [
      'A simple cyst: black inside, thin smooth wall, bright band behind it, no flow inside.',
      'Ovarian tissue around part of the cyst shows it comes from the ovary.',
      'Describe it with the O-RADS US lexicon your department uses; any solid part with flow should be reported.',
    ],
    mistakes: [
      'Gain too high, which fills a simple cyst with false echoes.',
      'Missing a small solid part or septation: sweep through the whole cyst.',
      'Calling flow in the surrounding ovary "flow in the cyst".',
    ],
    scene: {
      probe: 'endo', depth: 5.5, fov: 80, annotation: 'RT OV CYST', background: BG,
      color: { box: [-2.4, 1.1, 2.5, 4.6], power: false },
      shapes: [
        { kind: 'ellipse', c: [0, 2.9], r: [2.0, 1.65], echo: 0.5, texture: 'fine' },
        ...follicles([[-1.7, 2.2, 0.15], [1.8, 3.7, 0.13]]),
        { kind: 'tube', pts: [[-1.85, 3.1], [-1.75, 3.7], [-1.2, 4.25]], radius: 0.045, echo: 0.02, flow: { dir: 1 } },
        { kind: 'tube', pts: [[1.65, 1.95], [1.95, 2.6]], radius: 0.045, echo: 0.02, flow: { dir: -1 } },
        { kind: 'tube', pts: [[-0.6, 1.4], [0.4, 1.35]], radius: 0.04, echo: 0.02, flow: { dir: 1 } },
        { kind: 'ellipse', c: [0.1, 2.9], r: [1.5, 1.25], echo: 0.0, texture: 'fluid', wall: { echo: 0.9, width: 0.05 }, enhance: 1.5 },
      ],
      calipers: [
        { a: [-1.45, 2.9], b: [1.65, 2.9] },
        { a: [0.1, 1.6], b: [0.1, 4.2] },
      ],
      readouts: ['Cyst 3.1 × 2.6 × 2.8 cm'],
      callouts: [
        { at: [-0.7, 2.4], text: 'Black inside, no internal echoes' },
        { at: [1.25, 2.15], text: 'Thin, smooth wall', tone: 'amber' },
        { at: [0.7, 3.5], text: 'No flow inside the cyst' },
        { at: [-1.8, 3.6], text: 'Flow only in the ovarian tissue around it' },
        { at: [0.6, 4.95], text: 'Bright band behind: posterior enhancement' },
      ],
    },
    basis: 'ACR O-RADS US lexicon and risk stratification; AIUM female pelvis practice parameter. Follow your department\'s protocol.',
  },
  'pelvic-us-8': {
    view: 'Sagittal midline, endovaginal, including the posterior cul-de-sac',
    annotate: 'CDS SAG TV',
    onScreen: [
      'The space behind the uterus and cervix (pouch of Douglas).',
      'Any fluid, and whether it is clear or has echoes.',
    ],
    settings: [...TV_SETTINGS, 'Include the area behind the cervix and upper vagina in the sagittal view.'],
    normal: [
      'No fluid, or a small amount of clear (anechoic) fluid, which is common in women of reproductive age.',
      'Fluid with echoes, or a large amount, can suggest blood: report it and check the upper abdomen (Morison\'s pouch) as your department directs.',
    ],
    mistakes: [
      'Not including the cul-de-sac in the sagittal view.',
      'Mistaking fluid-filled bowel for free fluid: bowel has a wall and moves.',
      'Gain too low, which hides echoes in fluid.',
    ],
    scene: {
      probe: 'endo', depth: 7, fov: 110, annotation: 'CDS SAG TV', background: BG,
      shapes: [
        { kind: 'ellipse', c: [-2.9, 1.55], r: [0.9, 0.4], rot: -30, echo: 0.02, wall: { echo: 0.8, width: 0.08 } },
        { kind: 'ellipse', c: TVU(2.0, 2.95), r: [1.6, 0.6], rot: -35, echo: 0.5, texture: 'coarse', wall: { echo: 0.75, width: 0.06 }, shadow: 0.35 },
        { kind: 'poly', poly: CDS, echo: 0.02, texture: 'fluid' },
        ...uterus(TV_C, -35, 2.4, 1.9),
        { kind: 'ellipse', c: TVU(-0.3), r: [1.9, 0.3], rot: -35, echo: 0.85, texture: 'smooth' },
        { kind: 'tube', pts: [TVU(1.6), TVU(4.8)], radius: 0.05, echo: 0.9 },
      ],
      callouts: [
        { at: TVU(2.2, 1.75), text: 'Small clear fluid behind the uterus: pouch of Douglas', tone: 'amber' },
        { at: TVU(-0.8, 1.35), text: 'Back wall of the uterus' },
        { at: TVU(3.6), text: 'Cervix' },
        { at: TVU(2.0, 2.95), text: 'Rectum / bowel behind the fluid' },
        { at: [-2.9, 1.55], text: 'Bladder (anterior)' },
      ],
    },
    basis: BASIS,
  },
  'pelvic-us-9': {
    view: 'Sagittal cervix, endovaginal',
    annotate: 'CX SAG TV',
    onScreen: ['The whole cervix from the internal os to the external os, with the canal.', 'Any nabothian cysts or masses.'],
    settings: [...TV_SETTINGS, 'Pull the probe back slightly; the cervix sits right at the probe tip.'],
    measure: ['If asked: length from internal to external os along the canal; any cyst or mass in two planes.'],
    normal: [
      'Mid-gray cervix with a thin, bright canal (mucosa).',
      'Nabothian cysts: small, round, black cysts in the cervix; common and benign.',
    ],
    mistakes: [
      'Probe too far in, so the cervix is cut off at the top of the image.',
      'Missing a polyp or mass in the canal: sweep side to side.',
    ],
    scene: {
      probe: 'endo', depth: 6, fov: 110, annotation: 'CX SAG TV', background: BG,
      shapes: [
        { kind: 'ellipse', c: [-2.3, 1.05], r: [0.85, 0.35], rot: -20, echo: 0.02, wall: { echo: 0.8, width: 0.06 } },
        { kind: 'ellipse', c: [-3.3, 4.0], r: [2.1, 1.75], rot: -35, echo: 0.45, texture: 'smooth' },
        { kind: 'ellipse', c: [-3.35, 4.05], r: [1.5, 0.25], rot: -35, echo: 0.85, texture: 'smooth' },
        { kind: 'tube', pts: [[1.15, 0.85], [-0.5, 1.75], [-2.15, 2.8]], radius: [0.85, 1.0, 1.05], echo: 0.48, texture: 'smooth' },
        { kind: 'tube', pts: [[0.9, 1.0], [-0.5, 1.75], [-2.0, 2.7]], radius: 0.15, echo: 0.85, texture: 'smooth' },
        { kind: 'tube', pts: [[0.9, 1.0], [-0.5, 1.75], [-2.0, 2.7]], radius: 0.03, echo: 0.2 },
        { kind: 'ellipse', c: [-0.6, 2.4], r: [0.38, 0.3], echo: 0.02, enhance: 1.3 },
        { kind: 'ellipse', c: [0.55, 1.75], r: [0.18, 0.15], echo: 0.02, enhance: 1.3 },
      ],
      callouts: [
        { at: [-1.75, 3.15], text: 'Internal os' },
        { at: [1.45, 1.35], text: 'External os, at the probe tip' },
        { at: [-1.2, 1.9], text: 'Canal: thin bright line' },
        { at: [-0.3, 2.72], text: 'Nabothian cyst: small black cyst, benign', tone: 'amber' },
        { at: [-3.7, 4.3], text: 'Uterine body' },
      ],
    },
    basis: BASIS,
  },
  'pelvic-us-10': {
    view: 'IUD: sagittal for the shaft, transverse at the fundus for the arms',
    annotate: 'IUD SAG / IUD TRV',
    onScreen: [
      'Sagittal: the whole IUD shaft in the endometrial cavity, with the fundus in view.',
      'Transverse at the fundus: the arms spreading side to side.',
      'A 3D coronal view shows the whole "T" best, if your machine has it.',
    ],
    settings: [...TV_SETTINGS, 'Zoom on the uterine body; the IUD is bright and casts a shadow.'],
    normal: [
      'Bright IUD centred in the endometrial cavity, with the top of the shaft at the upper (fundal) part of the cavity.',
      'Arms extending sideways at the top of the cavity.',
      'A copper IUD is very bright along its length; a hormonal IUD may show mainly its ends and a shadow.',
    ],
    mistakes: [
      'Calling it normal without seeing the top of the shaft at the fundal cavity: a low IUD (in the lower uterus or cervix) must be reported.',
      'Missing an arm in the myometrium: check both arms in transverse or 3D.',
      'No IUD seen: say so and report it; do not assume it was expelled.',
    ],
    scene: {
      probe: 'endo', depth: 6, fov: 90, annotation: 'IUD SAG | TRV', layout: 'dual', dualLabels: ['Sagittal', 'Transverse (fundus)'], background: BG,
      shapes: [
        ...uterus([-0.3, 3.6], -25, 2.2, 1.6, 'L'),
        { kind: 'ellipse', c: IU(-0.3), r: [1.7, 0.28], rot: -25, echo: 0.8, texture: 'smooth', side: 'L' },
        { kind: 'tube', pts: [IU(-1.7), IU(1.1)], radius: 0.07, echo: 1.35, shadow: 0.5, side: 'L' },
        { kind: 'ellipse', c: [0, 3.3], r: [2.5, 1.7], echo: 0.45, texture: 'smooth', side: 'R' },
        { kind: 'ellipse', c: [0, 3.3], r: [1.9, 0.3], echo: 0.8, texture: 'smooth', side: 'R' },
        { kind: 'tube', pts: [[-1.55, 3.3], [1.55, 3.3]], radius: 0.07, echo: 1.35, shadow: 0.5, side: 'R' },
      ],
      callouts: [
        { at: IU(-0.4), text: 'Shaft centred in the cavity', side: 'L' },
        { at: IU(-1.7, -0.45), text: 'Top of the IUD at the fundal cavity', side: 'L', tone: 'amber' },
        { at: IU(0.3, 2.1), text: 'Shadow behind the IUD', side: 'L' },
        { at: [-1.2, 3.3], text: 'Arms spread across the top of the cavity', side: 'R', tone: 'amber' },
        { at: [1.95, 2.7], text: 'Myometrium all around: arms not in the wall', side: 'R' },
      ],
    },
    basis: 'AIUM female pelvis practice parameter. Follow your department\'s protocol.',
  },
};
