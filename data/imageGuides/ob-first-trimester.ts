import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * First trimester OB. Most views are endovaginal (apex at top). Sagittal TV
 * views show anterior (bladder side) on screen left, so an anteverted uterus
 * has its fundus pointing down-left and the cervix near the probe tip.
 * The NT view is transabdominal (curved probe), fetus supine, head on screen left.
 */

/** Point along a tilted organ axis: d along the axis, off across it (+ = posterior / down-right). */
function axisFrame(c: Pt, rot: number) {
  const a = (rot * Math.PI) / 180;
  return (d: number, off = 0): Pt => [c[0] + d * Math.cos(a) - off * Math.sin(a), c[1] + d * Math.sin(a) + off * Math.cos(a)];
}

/** Uterus in TV sagittal: body ellipse + cervix tube, anteverted (fundus down-left). */
function uterusTV(c: Pt, rot: number, rx: number, ry: number, side?: 'L' | 'R'): Shape[] {
  const at = axisFrame(c, rot);
  return [
    { kind: 'ellipse', c, r: [rx, ry], rot, echo: 0.45, texture: 'smooth', side },
    { kind: 'tube', pts: [at(rx * 0.55), at(rx + 1.7)], radius: [ry * 0.55, ry * 0.45], echo: 0.48, texture: 'smooth', side },
  ];
}

const TV_SETTINGS = [
  'Endovaginal probe, early OB preset; patient has emptied her bladder.',
  'Depth so the uterus fills most of the image; zoom in before you measure.',
  'Focus at the gestational sac.',
  'Keep the thermal index low and scan time short (ALARA).',
];

const SRU = 'SRU multispecialty consensus on early first trimester pregnancy (Doubilet et al., NEJM 2013); AIUM–ACR–ACOG–SMFM–SRU practice parameter for obstetric ultrasound. Follow your department\'s protocol.';

// OB-1 geometry: uterus with sac
const U1 = axisFrame([-1.9, 4.3], -35);
// OB-4/5 sac geometry
const SAC5: Pt = [0.3, 3.4];

export const OB_FIRST_TRIMESTER_GUIDES: Record<string, ImageGuide> = {
  'ob-first-trimester-1': {
    view: 'Sagittal midline uterus, endovaginal',
    annotate: 'UT SAG TV',
    onScreen: [
      'The whole uterus from fundus to cervix, with the gestational sac inside it.',
      'Enough myometrium around the sac to show it is inside the uterine cavity, not at the edge.',
      'Cervix and canal, so the sac location is clear.',
    ],
    settings: TV_SETTINGS,
    normal: [
      'Round or oval black (anechoic) sac in the upper uterus (body or fundus).',
      'Thick, bright rim around the sac (decidual reaction).',
      'Sac sits beside the thin cavity line, surrounded by myometrium on all sides.',
    ],
    mistakes: [
      'Calling a fluid collection in the cavity a sac: a pseudosac has no bright rim and sits in the cavity line. Look for a yolk sac.',
      'Not showing the cervix and fundus, so the sac location cannot be judged.',
      'Missing a second sac: sweep the whole uterus in two planes.',
    ],
    scene: {
      probe: 'endo', depth: 7, fov: 110, annotation: 'UT SAG TV', background: { echo: 0.3, texture: 'coarse' },
      shapes: [
        { kind: 'ellipse', c: [-2.9, 1.55], r: [0.9, 0.4], rot: -30, echo: 0.02, wall: { echo: 0.8, width: 0.08 } },
        ...uterusTV([-1.9, 4.3], -35, 2.4, 1.9),
        { kind: 'ellipse', c: U1(-0.4), r: [1.95, 1.1], rot: -35, echo: 0.7, texture: 'smooth' },
        { kind: 'tube', pts: [U1(-2.0, -0.6), U1(-0.6, -0.92), U1(0.8, -0.4), U1(1.8, 0), U1(4.0, 0)], radius: 0.04, echo: 1.0 },
        { kind: 'ellipse', c: U1(-0.6, 0.12), r: [0.95, 0.68], rot: -35, echo: 0.02, texture: 'fluid', wall: { echo: 0.95, width: 0.2 }, enhance: 1.2 },
        { kind: 'ellipse', c: U1(-0.25, 0.3), r: [0.16, 0.16], echo: 0.02, wall: { echo: 1.1, width: 0.06 } },
      ],
      callouts: [
        { at: U1(-1.05, 0.05), text: 'Gestational sac in the upper uterus' },
        { at: U1(-0.6, 1.02), text: 'Thick, bright decidual rim around the sac', tone: 'amber' },
        { at: U1(0.9, -0.36), text: 'Thin cavity line runs beside the sac' },
        { at: U1(3.1, 0), text: 'Cervix: closed, no sac in the canal' },
        { at: U1(-1.3, 1.5), text: 'Myometrium all around the sac: check it in two planes', tone: 'amber' },
        { at: [-3.0, 1.45], text: 'Bladder (anterior, screen left)' },
      ],
    },
    basis: SRU,
  },
  'ob-first-trimester-2': {
    view: 'Gestational sac in sagittal and transverse, zoomed',
    annotate: 'GS SAG / GS TRV',
    onScreen: [
      'Sagittal: the sac in its longest length, with length and AP calipers.',
      'Transverse: the sac turned 90°, with the width caliper.',
      'Mean sac diameter (MSD) shown on screen or in the report.',
    ],
    settings: [...TV_SETTINGS.slice(0, 3), 'Zoom so the sac fills about a third of the screen.'],
    measure: [
      'Inner edge to inner edge of the fluid space; do not include the bright rim.',
      'Length and AP on the sagittal, width on the transverse, all at right angles.',
      'MSD = (length + AP + width) ÷ 3.',
    ],
    normal: [
      'An embryo should be seen once the MSD reaches 25 mm (SRU 2013). MSD 25 mm or more with no embryo meets the criteria for pregnancy failure.',
      'MSD 16–24 mm with no embryo is suspicious, not diagnostic: report it and follow up as directed.',
    ],
    mistakes: [
      'Including the bright decidual rim in the calipers, which oversizes the sac.',
      'Measuring an oblique cut, so the "three planes" are not at right angles.',
      'Using MSD to date the pregnancy once an embryo is seen; use CRL instead.',
    ],
    scene: {
      probe: 'endo', depth: 4.5, fov: 70, annotation: 'GS SAG | TRV', layout: 'dual', dualLabels: ['Sagittal', 'Transverse'], background: { echo: 0.3, texture: 'coarse' },
      shapes: [
        { kind: 'ellipse', c: [-0.6, 3.1], r: [3.2, 2.0], rot: -30, echo: 0.45, texture: 'smooth', side: 'L' },
        { kind: 'ellipse', c: [-0.3, 2.9], r: [1.55, 1.15], rot: -30, echo: 0.7, texture: 'smooth', side: 'L' },
        { kind: 'ellipse', c: [-0.3, 2.9], r: [0.7, 0.5], rot: -30, echo: 0.02, texture: 'fluid', wall: { echo: 0.95, width: 0.18 }, side: 'L' },
        { kind: 'ellipse', c: [-0.05, 3.05], r: [0.12, 0.12], echo: 0.02, wall: { echo: 1.1, width: 0.05 }, side: 'L' },
        { kind: 'ellipse', c: [0.1, 3.0], r: [2.6, 1.9], echo: 0.45, texture: 'smooth', side: 'R' },
        { kind: 'ellipse', c: [0.1, 2.9], r: [1.3, 1.1], echo: 0.7, texture: 'smooth', side: 'R' },
        { kind: 'ellipse', c: [0.1, 2.9], r: [0.6, 0.48], echo: 0.02, texture: 'fluid', wall: { echo: 0.95, width: 0.18 }, side: 'R' },
        { kind: 'ellipse', c: [0.3, 3.1], r: [0.12, 0.12], echo: 0.02, wall: { echo: 1.1, width: 0.05 }, side: 'R' },
      ],
      calipers: [
        { a: [-0.906, 3.25], b: [0.306, 2.55], side: 'L' },
        { a: [-0.55, 2.467], b: [-0.05, 3.333], side: 'L' },
        { a: [-0.5, 2.9], b: [0.7, 2.9], side: 'R' },
      ],
      readouts: ['L 14 · AP 10 · W 12 mm', 'MSD 12 mm'],
      callouts: [
        { at: [-1.3, 3.55], text: 'Sagittal: length along the long axis, AP at right angles', side: 'L', tone: 'amber' },
        { at: [-0.3, 1.85], text: 'Calipers on the inner edge: leave the bright rim out', side: 'L', tone: 'amber' },
        { at: [0.9, 3.9], text: 'Myometrium', side: 'L' },
        { at: [0.1, 3.75], text: 'Transverse: width at the widest point', side: 'R', tone: 'amber' },
      ],
    },
    basis: SRU,
  },
  'ob-first-trimester-3': {
    view: 'Gestational sac zoomed on the yolk sac',
    annotate: 'YS',
    onScreen: ['The yolk sac inside the gestational sac, zoomed in.', 'Its size, if your department measures it.'],
    settings: [...TV_SETTINGS.slice(0, 3), 'Zoom in close; a yolk sac is only a few millimetres.'],
    measure: ['Inner edge to inner edge of the ring, at its widest.'],
    normal: [
      'Round, thin bright ring with a black centre.',
      'Usually a few millimetres across. A yolk sac larger than 7 mm is a suspicious finding (SRU 2013): report it.',
      'A yolk sac inside the gestational sac confirms an intrauterine pregnancy.',
    ],
    mistakes: [
      'Calling the bright rim around a fluid collection a yolk sac; the yolk sac is a separate small ring inside the sac.',
      'Too much gain, which thickens the ring and hides the black centre.',
    ],
    scene: {
      probe: 'endo', depth: 4.5, fov: 80, annotation: 'YS', background: { echo: 0.3, texture: 'coarse' },
      shapes: [
        { kind: 'ellipse', c: [-0.4, 3.0], r: [3.4, 2.1], rot: -25, echo: 0.45, texture: 'smooth' },
        { kind: 'ellipse', c: [0, 2.8], r: [1.7, 1.3], rot: -20, echo: 0.7, texture: 'smooth' },
        { kind: 'ellipse', c: [0, 2.8], r: [1.05, 0.78], rot: -20, echo: 0.02, texture: 'fluid', wall: { echo: 0.95, width: 0.2 }, enhance: 1.2 },
        { kind: 'ellipse', c: [0.35, 2.95], r: [0.22, 0.22], echo: 0.02, wall: { echo: 1.15, width: 0.07 } },
      ],
      calipers: [{ a: [0.13, 2.95], b: [0.57, 2.95] }],
      readouts: ['YS 4 mm'],
      callouts: [
        { at: [0.35, 2.58], text: 'Yolk sac: thin bright ring, black centre', tone: 'amber' },
        { at: [-0.55, 2.65], text: 'Gestational sac fluid' },
        { at: [-0.9, 3.75], text: 'Bright decidual rim of the gestational sac' },
      ],
    },
    basis: SRU,
  },
  'ob-first-trimester-4': {
    view: 'Mid-sagittal embryo, zoomed, neutral position',
    annotate: 'CRL',
    onScreen: [
      'The whole embryo in its longest straight line, crown to rump.',
      'The embryo filling most of the zoomed image.',
    ],
    settings: [...TV_SETTINGS.slice(0, 3), 'Zoom so the embryo takes up most of the screen.'],
    measure: [
      'Straight line from the top of the head (crown) to the bottom of the rump.',
      'Leave out the yolk sac and the limbs.',
      'Take three measurements and use the average, or as your department directs.',
    ],
    normal: [
      'CRL is the most accurate dating method in the first trimester (up to 13 weeks 6 days).',
      'Redate if the CRL date differs from the LMP by more than 5 days before 9 weeks, or more than 7 days from 9w0d to 13w6d (ACOG).',
      'CRL 7 mm or more with no cardiac activity meets the criteria for pregnancy failure (SRU 2013): report it promptly.',
    ],
    mistakes: [
      'Including the yolk sac at one end, which makes the CRL too long.',
      'Measuring a flexed embryo (too short) or a hyperextended one (too long).',
      'Measuring an oblique cut instead of the true longest length.',
    ],
    scene: {
      probe: 'endo', depth: 5.5, fov: 80, annotation: 'CRL', background: { echo: 0.3, texture: 'coarse' },
      shapes: [
        { kind: 'ellipse', c: [0, 3.3], r: [3.4, 2.3], rot: -10, echo: 0.45, texture: 'smooth' },
        { kind: 'ellipse', c: [0, 3.2], r: [2.0, 1.5], rot: -10, echo: 0.68, texture: 'smooth' },
        { kind: 'ellipse', c: [0, 3.2], r: [1.75, 1.28], rot: -10, echo: 0.07, texture: 'fluid', enhance: 1.15 },
        { kind: 'ellipse', c: [-0.1, 3.62], r: [1.15, 0.6], rot: 6, echo: 0.015, texture: 'fluid', wall: { echo: 0.85, width: 0.035 } },
        { kind: 'tube', pts: [[-0.75, 3.55], [-0.2, 3.75], [0.35, 3.82], [0.65, 3.72]], radius: [0.33, 0.3, 0.25, 0.18], echo: 0.78, texture: 'smooth' },
        { kind: 'ellipse', c: [-0.8, 3.5], r: [0.12, 0.09], echo: 0.15 },
        { kind: 'ellipse', c: [1.15, 2.6], r: [0.19, 0.19], echo: 0.02, wall: { echo: 1.1, width: 0.06 } },
      ],
      calipers: [{ a: [-1.08, 3.53], b: [0.83, 3.7] }],
      readouts: ['CRL 1.9 cm'],
      callouts: [
        { at: [-1.15, 3.15], text: 'Crown: caliper at the top of the head', tone: 'amber' },
        { at: [0.95, 4.05], text: 'Rump: caliper at the bottom of the trunk', tone: 'amber' },
        { at: [1.15, 2.6], text: 'Yolk sac: outside the amnion, never in the CRL', tone: 'amber' },
        { at: [0.2, 3.05], text: 'Amnion: thin line around the embryo' },
        { at: [-1.4, 2.3], text: 'Gestational sac' },
      ],
    },
    basis: 'SRU 2013 early pregnancy consensus; ACOG Committee Opinion 700 (methods for estimating the due date). Follow your department\'s protocol.',
  },
  'ob-first-trimester-5': {
    view: 'Embryo zoomed, M-mode line through the heart',
    annotate: 'FHR M-MODE',
    onScreen: [
      'Top: the embryo with the M-mode line crossing the beating heart.',
      'Bottom: the M-mode trace showing regular wall motion, with heart rate calipers.',
    ],
    settings: [
      'Use M-mode, not pulsed or color Doppler, in the first trimester (ALARA).',
      'Zoom on the embryo so the heart is easy to target.',
      'Sweep speed fast enough to separate the beats.',
      'Keep the thermal index low and the time on M-mode short.',
    ],
    measure: ['Calipers from one peak to the same point on the next peak (one or two cycles); the machine calculates the rate.'],
    normal: [
      'Regular, rhythmic motion of the heart walls.',
      'Heart rate rises from about 100–120 bpm at 6 weeks to its highest around 9 weeks, then settles slightly. A slow rate can be normal very early: report it and follow up as directed.',
      'CRL 7 mm or more with no cardiac activity meets the criteria for pregnancy failure (SRU 2013).',
    ],
    mistakes: [
      'Using pulsed Doppler on an embryo: it gives a higher energy dose. Use M-mode.',
      'Recording maternal pulsation from a nearby vessel instead of the embryo\'s heart.',
      'Calling "no cardiac activity" before checking zoomed, with M-mode, for long enough. Get a second look per department policy.',
    ],
    scene: {
      probe: 'endo', depth: 6, fov: 90, annotation: 'FHR M-MODE', background: { echo: 0.3, texture: 'coarse' },
      shapes: [
        { kind: 'ellipse', c: [0.3, 3.4], r: [3.4, 2.6], echo: 0.45, texture: 'smooth' },
        { kind: 'ellipse', c: SAC5, r: [1.85, 1.4], echo: 0.68, texture: 'smooth' },
        { kind: 'ellipse', c: SAC5, r: [1.6, 1.15], echo: 0.06, texture: 'fluid' },
        { kind: 'ellipse', c: [0.2, 3.72], r: [1.2, 0.62], echo: 0.015, texture: 'fluid', wall: { echo: 0.85, width: 0.035 } },
        { kind: 'ellipse', c: [0.15, 3.75], r: [0.95, 0.42], echo: 0.48, texture: 'smooth' },
        { kind: 'ellipse', c: [-0.6, 3.68], r: [0.38, 0.38], echo: 0.48, texture: 'smooth' },
        { kind: 'ellipse', c: [0.3, 3.72], r: [0.2, 0.2], echo: 0.1, wall: { echo: 0.9, width: 0.06 } },
      ],
      mmode: {
        x: 0.3, cycles: 5,
        layers: [
          { y: 0.9, thick: 1.6, echo: 0.45 },
          { y: 2.12, thick: 0.25, echo: 0.8 },
          { y: 3.33, thick: 0.1, echo: 0.6 },
          { y: 3.47, thick: 0.13, echo: 0.95, amp: 0.13 },
          { y: 3.97, thick: 0.13, echo: 0.95, amp: 0.13, phase: 0.5 },
          { y: 4.15, thick: 0.1, echo: 0.6 },
          { y: 4.68, thick: 0.25, echo: 0.8 },
          { y: 5.5, thick: 1.0, echo: 0.45 },
        ],
        calipers: [
          { t: 0.25, y0: 3.6, y1: 3.6, label: '' },
          { t: 0.45, y0: 3.6, y1: 3.6, label: '' },
        ],
      },
      readouts: ['FHR 152 bpm'],
      callouts: [
        { at: [0.3, 3.72], text: 'M-mode line through the embryo\'s heart', tone: 'amber' },
        { at: [1.25, 2.75], text: 'Gestational sac' },
        { mm: [0.72, 3.72], text: 'Heart walls: regular wavy lines = cardiac activity' },
        { mm: [0.35, 3.25], text: 'Calipers peak to peak (1–2 beats)', tone: 'amber' },
        { mm: [0.08, 2.12], text: 'Sac wall: straight line, does not move' },
      ],
    },
    basis: 'AIUM statements on the safe use of Doppler and M-mode in the embryo (ALARA: M-mode, not pulsed Doppler); SRU 2013 early pregnancy consensus.',
  },
  'ob-first-trimester-6': {
    view: 'Mid-sagittal fetal profile, magnified, neutral neck (11w0d–13w6d)',
    annotate: 'NT',
    onScreen: [
      'True mid-sagittal profile: nose tip, nasal bone, palate and the midline brain.',
      'Only the head and upper chest, filling most of the image.',
      'The NT space at the back of the neck, with the amnion seen separately.',
      'CRL 45–84 mm documented on this exam.',
    ],
    settings: [
      'Transabdominal curved probe (transvaginal if TA views are poor).',
      'Magnify so each small caliper step is 0.1 mm.',
      'Lower the gain so the NT lines are thin and crisp.',
      'Wait for the fetus to move away from the amnion and into a neutral position.',
    ],
    measure: [
      'At the widest part of the NT, at right angles to the long axis of the fetus.',
      'Calipers placed on the lines bordering the NT space, not out in the fluid.',
      'Take several measurements; record the largest one that meets all criteria (FMF).',
    ],
    normal: [
      'A thin black line at the back of the neck, under the skin.',
      'NT 3.5 mm or more is commonly reported as increased: report it so the provider can offer counselling.',
    ],
    mistakes: [
      'Measuring the amnion as the skin line. Wait for the fetus to move, or ask the patient to cough.',
      'Neck flexed (NT too small) or hyperextended (NT too large).',
      'View not truly mid-sagittal: no nasal bone or nose tip, or the zygoma in view.',
      'Image not magnified enough, so the caliper steps are too coarse.',
    ],
    scene: {
      probe: 'curved', depth: 6, fov: 50, annotation: 'NT', background: { echo: 0.4, texture: 'tissue' },
      shapes: [
        { kind: 'layer', top: 0, bottom: 0.12, echo: 1.0 },
        { kind: 'layer', top: 0.12, bottom: 0.8, echo: 0.28, texture: 'coarse' },
        { kind: 'layer', top: 0.8, bottom: 1.5, echo: 0.45, texture: 'smooth' },
        { kind: 'layer', top: 1.5, bottom: 5.1, echo: 0.02, texture: 'fluid' },
        { kind: 'layer', top: 5.1, bottom: 6, echo: 0.45, texture: 'smooth' },
        { kind: 'tube', pts: [[-3.2, 4.62], [0, 4.55], [3.2, 4.5]], radius: 0.03, echo: 0.9 },
        { kind: 'ellipse', c: [1.3, 3.25], r: [1.3, 0.85], echo: 0.32, texture: 'fine' },
        { kind: 'tube', pts: [[-0.4, 3.25], [0.4, 3.3]], radius: 0.62, echo: 0.32, texture: 'fine' },
        { kind: 'ellipse', c: [-1.3, 3.0], r: [1.1, 0.95], echo: 0.3, texture: 'fine', wall: { echo: 1.0, width: 0.07 } },
        { kind: 'ellipse', c: [-1.35, 3.08], r: [0.8, 0.66], echo: 0.1 },
        { kind: 'ellipse', c: [-1.2, 3.2], r: [0.32, 0.22], echo: 0.03 },
        { kind: 'tube', pts: [[-1.2, 2.05], [-0.82, 1.98]], radius: 0.05, echo: 1.25 },
        { kind: 'ellipse', c: [-0.7, 1.98], r: [0.16, 0.1], echo: 0.45 },
        { kind: 'tube', pts: [[-0.95, 2.38], [-0.45, 2.48]], radius: 0.06, echo: 1.1 },
        { kind: 'tube', pts: [[-0.6, 3.78], [0.5, 3.85], [2.3, 3.82]], radius: 0.07, echo: 1.1 },
        { kind: 'tube', pts: [[-1.0, 3.98], [0, 4.05], [1.0, 4.02]], radius: 0.08, echo: 0.02 },
        { kind: 'tube', pts: [[-1.6, 4.02], [-1.0, 4.13], [0, 4.18], [1.0, 4.14], [2.2, 4.12]], radius: 0.03, echo: 0.95 },
      ],
      calipers: [{ a: [0, 3.97], b: [0, 4.13] }],
      readouts: ['NT 1.6 mm', 'CRL 62 mm'],
      callouts: [
        { at: [0.75, 4.05], text: 'NT: black space under the skin; measure its widest part', tone: 'amber' },
        { at: [2.0, 4.5], text: 'Amnion: a separate line below. Do not measure it as skin', tone: 'amber' },
        { at: [-1.0, 1.95], text: 'Nose tip and nasal bone: proof of a true midline view' },
        { at: [-1.25, 3.2], text: 'Midline brain (diencephalon)' },
        { at: [0.15, 3.1], text: 'Neck neutral: not flexed, not extended' },
      ],
    },
    basis: 'Fetal Medicine Foundation (FMF) NT measurement criteria; ISUOG first trimester practice guideline. Follow your department\'s protocol and credentialing.',
  },
  'ob-first-trimester-7': {
    view: 'Each adnexa, endovaginal (example: transverse)',
    annotate: 'RT ADNEXA / LT ADNEXA',
    onScreen: [
      'Each ovary, labeled right and left.',
      'The space between the ovary and the uterus on each side.',
      'Corpus luteum, if seen, and any free fluid.',
    ],
    settings: [...TV_SETTINGS.slice(0, 2), 'Use the iliac vessels as a landmark; the ovary sits just in front of them.', 'Color Doppler on the ovary and any mass; keep it brief (ALARA).'],
    normal: [
      'Corpus luteum: a round cyst with a thick, bright, sometimes wavy wall inside the ovary; often has a ring of flow.',
      'No mass separate from the ovary, and no more than a little free fluid.',
    ],
    mistakes: [
      'Calling the corpus luteum an ectopic. It is inside the ovary and moves with it; an ectopic is separate from the ovary.',
      'Not scanning the adnexa when no intrauterine pregnancy is seen: this is when it matters most.',
      'Missing free fluid in the cul-de-sac.',
    ],
    scene: {
      probe: 'endo', depth: 5, fov: 70, annotation: 'RT ADNEXA | LT ADNEXA', layout: 'dual', dualLabels: ['Right ovary', 'Left ovary'], background: { echo: 0.3, texture: 'coarse' },
      shapes: [
        { kind: 'tube', pts: [[-4, 4.4], [4, 4.75]], radius: 0.38, echo: 0.02 },
        // right adnexa (uterus medial = screen right)
        { kind: 'ellipse', c: [2.7, 3.0], r: [1.1, 2.0], echo: 0.48, texture: 'smooth', side: 'L' },
        { kind: 'ellipse', c: [-0.6, 2.6], r: [1.25, 0.9], echo: 0.5, texture: 'fine', side: 'L' },
        { kind: 'ellipse', c: [-0.4, 2.6], r: [0.5, 0.45], echo: 0.12, wall: { echo: 0.95, width: 0.16 }, side: 'L' },
        { kind: 'ellipse', c: [-1.4, 2.45], r: [0.18, 0.16], echo: 0.02, side: 'L' },
        { kind: 'ellipse', c: [-1.2, 2.95], r: [0.14, 0.13], echo: 0.02, side: 'L' },
        // left adnexa (uterus medial = screen left)
        { kind: 'ellipse', c: [-2.7, 3.0], r: [1.1, 2.0], echo: 0.48, texture: 'smooth', side: 'R' },
        { kind: 'ellipse', c: [0.6, 2.6], r: [1.2, 0.85], echo: 0.5, texture: 'fine', side: 'R' },
        ...([[0.2, 2.35, 0.22], [0.95, 2.3, 0.18], [0.7, 2.95, 0.24], [1.35, 2.75, 0.15], [-0.15, 2.8, 0.16]] as const).map(([x, y, r]): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r * 0.9], echo: 0.02, side: 'R' })),
      ],
      callouts: [
        { at: [-0.4, 2.6], text: 'Corpus luteum: thick bright wall, inside the ovary', side: 'L' },
        { at: [1.0, 2.9], text: 'Check between ovary and uterus: no separate mass', side: 'L', tone: 'amber' },
        { at: [-1.0, 4.45], text: 'Iliac vessels: the ovary sits in front of them', side: 'L' },
        { at: [0.6, 3.25], text: 'Left ovary with small follicles', side: 'R' },
        { at: [-2.2, 3.4], text: 'Uterus (medial)', side: 'R' },
      ],
    },
    basis: SRU,
  },
  'ob-first-trimester-8': {
    view: 'Sagittal cervix, endovaginal',
    annotate: 'CX SAG TV',
    onScreen: [
      'The whole cervical canal from the internal os to the external os.',
      'The bladder (if any urine) and the lower uterus for orientation.',
    ],
    settings: [
      'Empty bladder; probe in the anterior fornix.',
      'Pull back until the image blurs, then advance just enough to see the cervix clearly; do not press.',
      'Zoom so the cervix fills about two thirds of the image.',
    ],
    measure: [
      'If asked for cervical length: internal os to external os along the canal (straight, or traced if curved).',
      'Take three measurements and record the shortest good one.',
    ],
    normal: [
      'Closed canal: a thin line, often with bright mucosa around it.',
      'Cervical length screening is usually done from 16 weeks. In the first trimester, document the cervix and any mass, and measure if your department or the provider asks.',
      'Under 25 mm (when measured 16–24 weeks) is commonly reported as short: report it.',
    ],
    mistakes: [
      'Pressing too hard, which makes the cervix look longer.',
      'Measuring the lower uterine segment as cervix. Find the internal os where the canal meets the cavity.',
      'A full bladder, which can falsely lengthen the cervix.',
    ],
    scene: {
      probe: 'endo', depth: 6, fov: 110, annotation: 'CX SAG TV', background: { echo: 0.3, texture: 'coarse' },
      shapes: [
        { kind: 'ellipse', c: [-2.3, 1.05], r: [0.85, 0.35], rot: -20, echo: 0.02, wall: { echo: 0.8, width: 0.06 } },
        { kind: 'ellipse', c: [-3.3, 4.0], r: [2.1, 1.75], rot: -35, echo: 0.45, texture: 'smooth' },
        { kind: 'ellipse', c: [-3.5, 4.25], r: [0.85, 0.65], rot: -35, echo: 0.04, texture: 'fluid', wall: { echo: 0.9, width: 0.15 } },
        { kind: 'tube', pts: [[1.15, 0.85], [-0.5, 1.75], [-2.15, 2.8]], radius: [0.85, 1.0, 1.05], echo: 0.48, texture: 'smooth' },
        { kind: 'tube', pts: [[0.9, 1.0], [-0.5, 1.75], [-2.0, 2.7]], radius: 0.17, echo: 0.85, texture: 'smooth' },
        { kind: 'tube', pts: [[0.9, 1.0], [-0.5, 1.75], [-2.0, 2.7]], radius: 0.03, echo: 0.1 },
      ],
      calipers: [{ a: [-2.0, 2.7], b: [0.9, 1.0] }],
      readouts: ['CL 3.4 cm'],
      callouts: [
        { at: [-1.75, 3.15], text: 'Internal os: where the canal meets the uterine cavity', tone: 'amber' },
        { at: [1.45, 1.35], text: 'External os, near the probe tip', tone: 'amber' },
        { at: [-0.4, 2.05], text: 'Canal: closed thin line with bright mucosa' },
        { at: [-2.3, 1.05], text: 'Bladder: nearly empty' },
        { at: [-3.5, 4.25], text: 'Gestational sac in the uterus above' },
      ],
    },
    basis: 'SMFM and ISUOG guidance on transvaginal cervical length. Follow your department\'s protocol.',
  },
};
