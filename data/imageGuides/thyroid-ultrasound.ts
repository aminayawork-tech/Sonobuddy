import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Thyroid ultrasound. High-frequency linear probe, patient supine with the neck
 * extended. Transverse = patient's right on screen left, so for the RIGHT lobe
 * the lateral side (CCA, IJV) is screen left and the trachea is screen right;
 * the LEFT lobe is the mirror image. Sagittal = head (superior pole) on screen left.
 */

// ── helpers ──────────────────────────────────────────────────────────────────
const mx = (p: Pt): Pt => [-p[0], p[1]];
/** Mirror a shape left-right (for the left lobe). */
function mirror(s: Shape): Shape {
  const m: Shape = { ...s };
  if (s.c) m.c = mx(s.c);
  if (s.pts) m.pts = s.pts.map(mx);
  if (s.poly) m.poly = s.poly.map(mx);
  if (Array.isArray(s.top)) m.top = s.top.map(mx).reverse();
  if (Array.isArray(s.bottom)) m.bottom = s.bottom.map(mx).reverse();
  if (s.rot) m.rot = -s.rot;
  if (s.grain) m.grain = -s.grain;
  return m;
}
const side = (s: Shape, sd?: 'L' | 'R'): Shape => (sd ? { ...s, side: sd } : s);

const skin: Shape[] = [
  { kind: 'layer', top: 0, bottom: 0.1, echo: 1.0 },
  { kind: 'layer', top: 0.1, bottom: 0.32, echo: 0.3, texture: 'coarse' },
];
const BG = { echo: 0.26, texture: 'coarse' as const };
const THY = { echo: 0.66, texture: 'fine' as const };

/** Trachea in cross-section: dark cartilage ring, bright anterior air line, reverberations, then shadow. */
function trachea(cx: number, cy: number): Shape[] {
  const arc = (r: number, dy: number, a0: number, a1: number): Pt[] => {
    const p: Pt[] = [];
    for (let a = a0; a <= a1; a += 10) p.push([cx + r * Math.cos((a * Math.PI) / 180), cy + 0.1 + dy + r * Math.sin((a * Math.PI) / 180)]);
    return p;
  };
  return [
    { kind: 'ellipse', c: [cx, cy], r: [0.95, 0.95], echo: 0.18, texture: 'fine' },
    { kind: 'ellipse', c: [cx, cy + 0.1], r: [0.8, 0.8], echo: 0.04, shadow: 0.95 },
    { kind: 'tube', pts: arc(0.78, 0, -165, -15), radius: 0.05, echo: 1.35 },
    { kind: 'tube', pts: arc(0.78, 0.28, -140, -40), radius: 0.035, echo: 0.5 },
    { kind: 'tube', pts: arc(0.78, 0.56, -125, -55), radius: 0.03, echo: 0.3 },
  ];
}

/** Right lobe, transverse. Lateral = screen left. */
const RT_LOBE_POLY: Pt[] = [[-0.55, 1.15], [-0.2, 0.9], [0.5, 0.82], [1.15, 0.92], [1.45, 1.25], [1.42, 1.9], [1.15, 2.3], [0.5, 2.45], [-0.15, 2.3], [-0.5, 1.85]];
function rtLobeTrv(sd?: 'L' | 'R', extra: Shape[] = []): Shape[] {
  const s: Shape[] = [
    ...skin,
    // SCM: anterolateral, over the vessels
    { kind: 'ellipse', c: [-1.55, 0.72], r: [1.05, 0.34], rot: 10, echo: 0.3, texture: 'striated', grain: 10 },
    // strap muscles: thin band right over the lobe
    { kind: 'ellipse', c: [0.55, 0.6], r: [1.45, 0.2], rot: -4, echo: 0.3, texture: 'striated', grain: -4 },
    { kind: 'poly', poly: RT_LOBE_POLY, ...THY },
    ...extra,
    // CCA posterolateral, IJV lateral
    { kind: 'ellipse', c: [-1.05, 2.0], r: [0.38, 0.38], echo: 0.02, wall: { echo: 1.0, width: 0.07 }, flow: { dir: 1 } },
    { kind: 'ellipse', c: [-1.9, 1.5], r: [0.48, 0.32], echo: 0.02, wall: { echo: 0.7, width: 0.04 }, flow: { dir: -1 } },
    // longus colli behind the lobe
    { kind: 'ellipse', c: [0.55, 3.0], r: [1.0, 0.33], echo: 0.3, texture: 'striated' },
    ...trachea(2.35, 1.95),
  ];
  return s.map((x) => side(x, sd));
}
const ltLobeTrv = (sd?: 'L' | 'R', extra: Shape[] = []): Shape[] => {
  const base = rtLobeTrv(sd).map(mirror);
  // esophagus: posteromedial to the left lobe, beside the trachea
  const eso: Shape[] = [
    { kind: 'ellipse', c: [-1.25, 2.85], r: [0.5, 0.33], echo: 0.15, texture: 'fine' },
    { kind: 'ellipse', c: [-1.25, 2.85], r: [0.22, 0.1], echo: 0.9 },
  ].map((x) => side(x as Shape, sd));
  return [...base.slice(0, 5), ...extra.map((x) => side(x, sd)), ...base.slice(5), ...eso];
};

/** Lobe in long axis (sagittal). Superior pole = screen left. */
function lobeSag(sd?: 'L' | 'R', extra: Shape[] = [], len = 4.6): Shape[] {
  const s: Shape[] = [
    ...skin,
    { kind: 'layer', top: [[-3, 0.38], [3, 0.42]], bottom: [[-3, 0.72], [3, 0.78]], echo: 0.3, texture: 'striated', grain: 1 },
    { kind: 'ellipse', c: [0, 1.5], r: [len / 2, 0.68], rot: 2, ...THY },
    ...extra,
    { kind: 'layer', top: [[-3, 2.6], [3, 2.75]], bottom: [[-3, 3.2], [3, 3.35]], echo: 0.3, texture: 'striated', grain: 2 },
  ];
  return s.map((x) => side(x, sd));
}

const BASE_SETTINGS = [
  'Small parts or thyroid preset, linear probe at the highest frequency that reaches the back of the lobe.',
  'Depth so the lobe fills about two thirds of the image, with the longus colli just in view.',
  'Focus at the middle of the lobe; gain so the gland is mid-gray and brighter than the strap muscles.',
];
const BASIS = 'Follows common thyroid ultrasound practice (AIUM/ACR/SRU practice parameter) and ACR TI-RADS 2017. Follow your department\'s protocol.';

export const THYROID_ULTRASOUND_GUIDES: Record<string, ImageGuide> = {
  'thyroid-ultrasound-1': {
    view: 'Transverse through the widest part of the right lobe',
    annotate: 'RT LOBE TRV',
    onScreen: [
      'The whole right lobe in cross-section, from the trachea (medial) to the CCA (lateral).',
      'Strap muscles in front, longus colli behind.',
      'Width and AP calipers on the same frozen image.',
    ],
    settings: [...BASE_SETTINGS, 'If the lobe is wider than the probe, use trapezoid / virtual convex or split screen.'],
    measure: ['Width: widest point, from the lateral edge to the medial edge at the trachea.', 'AP (height): front to back, at right angles to the width.'],
    normal: [
      'Even, fine "salt and pepper" texture, brighter than the strap muscles.',
      'Smooth outline. Lobe sizes vary with body size: follow your department\'s reference range.',
    ],
    mistakes: [
      'Measuring at the upper or lower pole instead of mid-lobe, where it is widest.',
      'Including the CCA wall or strap muscle in the caliper.',
      'Pressing hard: it flattens the lobe and shortens the AP measurement.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 4, width: 5, annotation: 'RT LOBE TRV',
      shapes: rtLobeTrv(),
      calipers: [{ a: [-0.52, 1.6], b: [1.44, 1.6] }, { a: [0.45, 0.83], b: [0.45, 2.44] }],
      readouts: ['W 2.0 cm', 'AP 1.6 cm'],
      callouts: [
        { at: [0.0, 2.05], text: 'Right lobe: even, fine texture' },
        { at: [0.9, 0.52], text: 'Strap muscles: darker than the thyroid' },
        { at: [-1.8, 0.62], text: 'Sternocleidomastoid (SCM)' },
        { at: [-1.05, 2.0], text: 'CCA (lateral); IJV just lateral to it' },
        { at: [2.3, 1.55], text: 'Trachea: bright air line + shadow (medial)' },
        { at: [-0.52, 1.6], text: 'Width caliper: lateral edge to trachea', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'thyroid-ultrasound-2': {
    view: 'Sagittal (long axis) through the right lobe',
    annotate: 'RT LOBE SAG',
    onScreen: ['The whole lobe from the superior pole (screen left) to the inferior pole.', 'Length calipers pole to pole.'],
    settings: [
      ...BASE_SETTINGS.slice(0, 2),
      'If both poles do not fit, use trapezoid / virtual convex, extended field of view, or a split screen. Do not guess the poles.',
    ],
    measure: ['Length: tip of the superior pole to tip of the inferior pole, along the long axis.'],
    normal: ['Smooth, oval lobe with tapered poles and the same even texture as in transverse.'],
    mistakes: [
      'Cutting off a pole, especially the inferior pole behind the clavicle. Angle down or ask the patient to swallow.',
      'Scanning off-axis (too medial or lateral), which shortens the length.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 4, width: 5.5, annotation: 'RT LOBE SAG',
      shapes: lobeSag(),
      calipers: [{ a: [-2.3, 1.42], b: [2.3, 1.58] }],
      readouts: ['L 4.6 cm'],
      callouts: [
        { at: [-1.6, 0.55], text: 'Strap muscles' },
        { at: [0.6, 1.9], text: 'Right lobe in long axis' },
        { at: [-2.3, 1.42], text: 'Superior pole: caliper on the tip', tone: 'amber' },
        { at: [2.3, 1.58], text: 'Inferior pole: caliper on the tip', tone: 'amber' },
        { at: [-0.8, 2.95], text: 'Longus colli muscle (behind the lobe)' },
      ],
    },
    basis: BASIS,
  },
  'thyroid-ultrasound-3': {
    view: 'Transverse through the widest part of the left lobe',
    annotate: 'LT LOBE TRV',
    onScreen: [
      'The whole left lobe in cross-section: trachea on screen left (medial), CCA on screen right (lateral).',
      'The esophagus often shows behind the trachea on this side.',
      'Width and AP calipers on the same frozen image.',
    ],
    settings: [...BASE_SETTINGS, 'Keep the same depth and gain as the right lobe so the two sides can be compared.'],
    measure: ['Width: widest point, from the trachea to the lateral edge.', 'AP (height): front to back, at right angles to the width.'],
    normal: ['Same texture and brightness as the right lobe.', 'Esophagus: round, with a dark muscle wall and a bright centre (a "target").'],
    mistakes: [
      'Calling the esophagus a nodule. Ask the patient to swallow: it moves and shows bright air.',
      'Labelling the side wrong after switching lobes. Check the annotation every time.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 4, width: 5, annotation: 'LT LOBE TRV',
      shapes: ltLobeTrv(),
      calipers: [{ a: [-1.44, 1.6], b: [0.52, 1.6] }, { a: [-0.45, 0.83], b: [-0.45, 2.44] }],
      readouts: ['W 1.9 cm', 'AP 1.6 cm'],
      callouts: [
        { at: [0.05, 2.05], text: 'Left lobe' },
        { at: [-2.3, 1.55], text: 'Trachea (medial, screen left)' },
        { at: [1.05, 2.0], text: 'CCA (lateral)' },
        { at: [-1.25, 2.85], text: 'Esophagus: target shape behind the lobe', tone: 'amber' },
        { at: [1.8, 0.62], text: 'SCM' },
      ],
    },
    basis: BASIS,
  },
  'thyroid-ultrasound-4': {
    view: 'Sagittal (long axis) through the left lobe',
    annotate: 'LT LOBE SAG',
    onScreen: ['The whole left lobe from the superior pole (screen left) to the inferior pole.', 'Length calipers pole to pole.'],
    settings: [
      ...BASE_SETTINGS.slice(0, 2),
      'If both poles do not fit, use trapezoid / virtual convex, extended field of view, or a split screen.',
    ],
    measure: ['Length: tip of the superior pole to tip of the inferior pole.', 'Volume (L × W × AP × 0.52) uses this length with the transverse width and AP.'],
    normal: ['Smooth oval lobe, similar in size and texture to the right.'],
    mistakes: [
      'Cutting off the inferior pole.',
      'Measuring length on a slightly oblique cut. Sweep medial to lateral and use the longest true long-axis view.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 4, width: 5.5, annotation: 'LT LOBE SAG',
      shapes: lobeSag(undefined, [], 4.4),
      calipers: [{ a: [-2.2, 1.42], b: [2.2, 1.58] }],
      readouts: ['L 4.4 cm'],
      callouts: [
        { at: [0.6, 1.9], text: 'Left lobe in long axis' },
        { at: [-2.2, 1.42], text: 'Superior pole tip', tone: 'amber' },
        { at: [2.2, 1.58], text: 'Inferior pole tip', tone: 'amber' },
        { at: [-1.6, 0.55], text: 'Strap muscles' },
      ],
    },
    basis: BASIS,
  },
  'thyroid-ultrasound-5': {
    view: 'Transverse, midline, over the trachea',
    annotate: 'ISTHMUS TRV',
    onScreen: ['The isthmus draped over the front of the trachea, joining the medial parts of both lobes.', 'One AP caliper at the thickest midline point.'],
    settings: [...BASE_SETTINGS.slice(0, 1), 'Shallow depth (about 3–4 cm); focus at the isthmus, just under the straps.', 'Very light probe pressure: the isthmus is thin and easy to flatten.'],
    measure: ['AP thickness only: front surface to back surface, at the midline over the trachea.'],
    normal: ['A thin band of the same texture as the lobes, a few millimetres thick. Follow your department\'s cut-off for "thickened".'],
    mistakes: [
      'Including the tracheal cartilage or the strap muscles in the caliper.',
      'Measuring off-midline, where the isthmus is already widening into a lobe.',
      'Missing a nodule in the isthmus: sweep it from top to bottom too.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 4, width: 6, annotation: 'ISTHMUS TRV',
      shapes: [
        ...skin,
        { kind: 'layer', top: [[-3, 0.38], [0, 0.34], [3, 0.38]], bottom: [[-3, 0.7], [0, 0.62], [3, 0.7]], echo: 0.3, texture: 'striated', grain: 0 },
        {
          kind: 'poly', ...THY,
          poly: [[-3, 0.78], [-1.5, 0.7], [0, 0.66], [1.5, 0.7], [3, 0.78], [3, 2.4], [2.0, 2.5], [1.15, 1.75], [0.6, 1.1], [0, 1.0], [-0.6, 1.1], [-1.15, 1.75], [-2.0, 2.5], [-3, 2.4]],
        },
        ...trachea(0, 2.05),
      ],
      calipers: [{ a: [0, 0.66], b: [0, 1.0] }],
      readouts: ['Isthmus AP 3.4 mm'],
      callouts: [
        { at: [0, 0.83], text: 'Caliper: front to back of the isthmus at midline', tone: 'amber' },
        { at: [0, 2.0], text: 'Trachea: bright curved air line with shadow' },
        { at: [-2.1, 1.75], text: 'Right lobe (screen left)' },
        { at: [2.1, 1.75], text: 'Left lobe (screen right)' },
        { at: [-1.6, 0.5], text: 'Strap muscles' },
      ],
    },
    basis: BASIS,
  },
  'thyroid-ultrasound-6': {
    view: 'Each nodule in transverse and sagittal, with three measurements',
    annotate: 'RT LOBE MID NODULE TRV / SAG (lobe, level, and nodule number if more than one)',
    onScreen: [
      'Transverse: the nodule at its widest, with width and AP calipers.',
      'Sagittal: the nodule at its longest, with the length caliper.',
      'One image of each plane without calipers, so the margins stay visible.',
    ],
    settings: [
      ...BASE_SETTINGS.slice(0, 1),
      'Depth and zoom so the nodule and some normal thyroid around it fill the image.',
      'Focus at the nodule. Use compound and harmonic imaging as your lab allows.',
    ],
    measure: [
      'Transverse: the longest dimension, then the AP at right angles to it on the same image.',
      'Sagittal: the longest craniocaudal length.',
      'Outer edge to outer edge, including any halo.',
    ],
    normal: [
      'Not applicable. Describe the five ACR TI-RADS features: composition, echogenicity, shape, margin, echogenic foci.',
      'Taller-than-wide is judged on the transverse image only.',
      'Under ACR TI-RADS, the points total plus the largest size decide FNA vs follow-up (e.g. TR3 FNA ≥2.5 cm, TR4 ≥1.5 cm, TR5 ≥1 cm).',
    ],
    mistakes: [
      'Measuring the nodule in only two planes.',
      'Different calipers at follow-up than last time. Measure the same way so growth can be judged.',
      'Calling a nodule taller-than-wide on a sagittal image.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.2, width: 4, annotation: 'RT LOBE MID NODULE', layout: 'dual', dualLabels: ['Transverse', 'Sagittal'],
      shapes: [
        ...rtLobeTrv('L', [{ kind: 'ellipse', c: [0.45, 1.62], r: [0.6, 0.4], echo: 0.48, texture: 'smooth', wall: { echo: 0.14, width: 0.06 } }]),
        ...lobeSag('R', [{ kind: 'ellipse', c: [0.3, 1.5], r: [0.75, 0.4], echo: 0.48, texture: 'smooth', wall: { echo: 0.14, width: 0.06 } }]),
      ],
      calipers: [
        { a: [-0.21, 1.62], b: [1.11, 1.62], side: 'L' },
        { a: [0.45, 1.16], b: [0.45, 2.08], side: 'L' },
        { a: [-0.51, 1.5], b: [1.11, 1.5], side: 'R' },
      ],
      readouts: ['TRV 1.2 × AP 0.8 cm', 'SAG L 1.5 cm'],
      callouts: [
        { at: [-0.21, 1.62], text: 'TRV: longest dimension, outer edge to outer edge', tone: 'amber', side: 'L' },
        { at: [0.45, 1.16], text: 'AP at right angles on the same image', tone: 'amber', side: 'L' },
        { at: [0.87, 1.92], text: 'Thin dark halo around the nodule', side: 'L' },
        { at: [1.11, 1.5], text: 'SAG: longest length', tone: 'amber', side: 'R' },
        { at: [-1.6, 1.5], text: 'Normal thyroid around the nodule for comparison', side: 'R' },
      ],
    },
    basis: BASIS,
  },
  'thyroid-ultrasound-7': {
    view: 'Transverse (and sagittal) of each lobe with color or power Doppler',
    annotate: 'RT LOBE TRV COLOR (repeat for LT)',
    onScreen: ['The color box over the whole lobe, not just part of it.', 'Representative image of each lobe; add any nodule with color.'],
    settings: [
      'Low velocity scale (PRF) and low wall filter for slow thyroid flow.',
      'Color gain up until speckles appear in tissue, then back off just until they go.',
      'Box no larger than the lobe: a big box slows the frame rate.',
      'Very light pressure: pressing squeezes out small vessels.',
    ],
    normal: ['Scattered small spots of color through the gland, similar on both sides.'],
    mistakes: [
      'Scale set too high, making the gland look avascular.',
      'Calling flow "increased" without comparing to the other lobe on the same settings.',
      'Diffusely increased flow through the whole gland can be seen with thyroiditis or Graves\' disease. Describe it and report it.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 4, width: 5, annotation: 'RT LOBE TRV COLOR',
      shapes: rtLobeTrv(undefined, [
        { kind: 'tube', pts: [[-0.3, 1.3], [0.3, 1.1], [0.8, 1.2]], radius: 0.04, echo: 0.02, flow: { dir: 1 } },
        { kind: 'tube', pts: [[0.1, 2.1], [0.7, 1.8]], radius: 0.04, echo: 0.02, flow: { dir: -1 } },
        { kind: 'tube', pts: [[0.9, 1.5], [1.2, 1.9]], radius: 0.035, echo: 0.02, flow: { dir: 1 } },
        { kind: 'tube', pts: [[-0.2, 1.75], [0.25, 1.6]], radius: 0.035, echo: 0.02, flow: { dir: -1 } },
      ]),
      color: { box: [-0.65, 0.75, 1.55, 2.55] },
      readouts: ['Scale low · wall filter low'],
      callouts: [
        { at: [0.3, 1.1], text: 'Small spots of flow scattered through the lobe' },
        { at: [-0.6, 2.62], text: 'Box covers the whole lobe and no more', tone: 'amber' },
        { at: [-1.05, 2.0], text: 'CCA outside the box (no color here)' },
        { at: [2.3, 1.55], text: 'Trachea' },
      ],
    },
    basis: BASIS,
  },
  'thyroid-ultrasound-8': {
    view: 'Transverse (and long axis) of any abnormal neck node, with its level',
    annotate: 'RT LEVEL IV NODE (side + neck level)',
    onScreen: [
      'The node with the IJV or CCA in view, so its level can be named.',
      'Short-axis measurement in transverse; long axis in the plane where it is longest.',
      'Color image to show the hilum (or abnormal flow).',
    ],
    settings: [
      'Same linear probe; sweep the central neck and the lateral neck along the IJV from the jaw angle to the clavicle.',
      'Depth so the node, IJV and CCA are all in view.',
      'Low color scale to show hilar flow.',
    ],
    measure: ['Short axis: the smallest diameter on the transverse image. Long axis on the longest view.', 'Follow your department\'s size cut-offs.'],
    normal: ['Oval (kidney-bean) shape, thin dark cortex, bright fatty hilum, flow entering at the hilum.'],
    mistakes: [
      'Only measuring size: shape and internal features matter more. Report a round node, no hilum, bright specks, cystic areas or flow around the edge.',
      'Not naming the side and neck level.',
      'Missing central-neck nodes beside the trachea and below the lower poles.',
    ],
    scene: {
      probe: 'linear', background: { echo: 0.36, texture: 'coarse' }, depth: 3, width: 3.6, annotation: 'RT LEVEL IV NODE', layout: 'dual', dualLabels: ['Normal node', 'Node to report'],
      shapes: [
        ...skin,
        { kind: 'ellipse', c: [0.3, 0.6], r: [2.4, 0.28], rot: 3, echo: 0.3, texture: 'striated', grain: 3 },
        { kind: 'ellipse', c: [1.0, 1.45], r: [0.45, 0.32], echo: 0.02, wall: { echo: 0.7, width: 0.04 } },
        { kind: 'ellipse', c: [1.35, 2.25], r: [0.34, 0.34], echo: 0.02, wall: { echo: 1.0, width: 0.07 } },
        // normal node: oval, thin cortex, bright hilum opening to one side
        { kind: 'ellipse', c: [-0.6, 1.5], r: [0.95, 0.38], rot: -5, echo: 0.12, texture: 'fine', side: 'L' },
        { kind: 'ellipse', c: [-0.45, 1.52], r: [0.68, 0.2], rot: -5, echo: 0.85, texture: 'smooth', side: 'L' },
        // node to report: round, no hilum, bright specks, small cystic area
        { kind: 'ellipse', c: [-0.55, 1.6], r: [0.62, 0.56], echo: 0.14, texture: 'fine', side: 'R' },
        { kind: 'ellipse', c: [-0.8, 1.42], r: [0.05, 0.05], echo: 1.35, side: 'R' },
        { kind: 'ellipse', c: [-0.4, 1.85], r: [0.05, 0.05], echo: 1.35, side: 'R' },
        { kind: 'ellipse', c: [-0.92, 1.85], r: [0.045, 0.045], echo: 1.35, side: 'R' },
        { kind: 'ellipse', c: [-0.3, 1.38], r: [0.18, 0.15], echo: 0.02, enhance: 1.2, side: 'R' },
      ],
      calipers: [{ a: [-0.55, 1.04], b: [-0.55, 2.16], side: 'R' }],
      readouts: ['Short axis 1.1 cm'],
      callouts: [
        { at: [-0.45, 1.52], text: 'Bright fatty hilum in the middle', side: 'L' },
        { at: [-1.4, 1.62], text: 'Thin, even dark cortex; oval shape', side: 'L' },
        { at: [1.0, 1.45], text: 'IJV', side: 'L' },
        { at: [1.35, 2.25], text: 'CCA', side: 'L' },
        { at: [-1.17, 1.6], text: 'Round, no hilum', tone: 'amber', side: 'R' },
        { at: [-0.55, 2.16], text: 'Short-axis caliper', tone: 'amber', side: 'R' },
        { at: [-0.3, 1.38], text: 'Bright specks + cystic area: report', tone: 'amber', side: 'R' },
      ],
    },
    basis: BASIS,
  },
};
