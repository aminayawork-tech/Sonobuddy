import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Breast ultrasound. High-frequency linear probe. Every image is labelled with
 * side, clock position, distance from the nipple (cm) and probe orientation
 * (RAD / ARAD, or TRV / SAG), per the ACR BI-RADS US lexicon.
 * Layers from the top: skin, subcutaneous fat lobules with Cooper's ligaments,
 * fibroglandular tissue, retromammary fat, pectoralis, ribs and pleura.
 */

const side = (s: Shape, sd?: 'L' | 'R'): Shape => (sd ? { ...s, side: sd } : s);
const BG = { echo: 0.22, texture: 'coarse' as const };

/** Points along part of an ellipse (angles in degrees, 0 = screen right, 90 = down). */
function arc(c: Pt, r: Pt, a0: number, a1: number, step = 10): Pt[] {
  const p: Pt[] = [];
  for (let a = a0; a <= a1; a += step) p.push([c[0] + r[0] * Math.cos((a * Math.PI) / 180), c[1] + r[1] * Math.sin((a * Math.PI) / 180)]);
  return p;
}

/** Skin: bright epidermis line, slightly darker dermis, bright inner line. `t` = total thickness (cm). */
const skin = (t = 0.18, top = 0): Shape[] => [
  { kind: 'layer', top, bottom: top + 0.045, echo: 1.1 },
  { kind: 'layer', top: top + 0.045, bottom: top + t - 0.045, echo: 0.4, texture: 'fine' },
  { kind: 'layer', top: top + t - 0.045, bottom: top + t, echo: 1.0 },
];

interface BreastOpts { glandTop?: number; glandBottom?: number; pec?: number; ribs?: boolean; fascia?: boolean; sd?: 'L' | 'R' }
/** Standard breast wall: fat lobules + Cooper's ligaments, gland, retromammary fat, pectoralis, ribs. */
export function breast(o: BreastOpts = {}): Shape[] {
  const gt = o.glandTop ?? 0.85, gb = o.glandBottom ?? 2.05, pec = o.pec ?? 2.4;
  const s: Shape[] = [
    ...skin(),
    // fibroglandular tissue with a wavy top edge
    {
      kind: 'layer', echo: 0.72, texture: 'coarse',
      top: [[-3, gt + 0.1], [-2, gt - 0.05], [-1, gt + 0.15], [0, gt - 0.05], [1, gt + 0.12], [2, gt - 0.05], [3, gt + 0.1]],
      bottom: [[-3, gb], [-1.5, gb + 0.1], [0, gb - 0.05], [1.5, gb + 0.08], [3, gb]],
    },
    // fat lobules in the subcutaneous layer
    ...[-2.0, -1.0, 0.0, 1.0, 2.0].map((x): Shape => ({ kind: 'ellipse', c: [x + 0.5, (0.18 + gt) / 2 + 0.03], r: [0.38, (gt - 0.18) / 2 - 0.08], echo: 0.17, texture: 'coarse' })),
    // Cooper's ligaments: thin bright curved lines from the skin into the gland
    ...[-2.0, -1.0, 0.0, 1.0, 2.0].map((x): Shape => ({ kind: 'tube', pts: [[x - 0.05, 0.2], [x + 0.05, (0.2 + gt) / 2], [x - 0.02, gt + 0.05]], radius: 0.025, echo: 1.0 })),
    // retromammary fat, pectoral fascia, pectoralis major
    { kind: 'layer', top: pec, bottom: pec + 0.6, echo: 0.3, texture: 'striated', grain: 0 },
    { kind: 'layer', top: pec + 0.6, bottom: pec + 0.64, echo: 0.9 },
  ];
  if (o.fascia !== false) s.push({ kind: 'layer', top: pec - 0.04, bottom: pec, echo: 0.95 });
  if (o.ribs !== false) {
    const ry = pec + 0.95;
    s.push(
      { kind: 'layer', top: pec + 0.64, bottom: ry + 0.35, echo: 0.28, texture: 'striated', grain: 0 },
      { kind: 'layer', top: ry + 0.3, bottom: ry + 0.36, echo: 1.15 },  // pleura
      { kind: 'ellipse', c: [-1.25, ry], r: [0.65, 0.12], echo: 1.3, shadow: 0.95 },
      { kind: 'ellipse', c: [1.45, ry], r: [0.65, 0.12], echo: 1.3, shadow: 0.95 },
    );
  }
  return s.map((x) => side(x, o.sd));
}

const BR_SETTINGS = [
  'Breast or small parts preset; linear probe at 12–15 MHz (lower only if you cannot reach the chest wall).',
  'Depth so the pectoralis muscle shows at the bottom of the image.',
  'Focus at the level of the finding; plenty of gel and light, even pressure.',
];
const ANNOT_NOTE = 'Label side, clock position, distance from the nipple (cm) and probe orientation, e.g. "RT BR 10:00 4 CM FN RAD".';
const BASIS = 'ACR BI-RADS Atlas, ultrasound lexicon (5th ed.) and the ACR practice parameter for breast ultrasound. Follow your department\'s protocol.';

/** Oval, parallel, circumscribed hypoechoic mass (used in several views). */
const mass = (c: Pt, r: Pt, sd?: 'L' | 'R', extra: Partial<Shape> = {}): Shape =>
  side({ kind: 'ellipse', c, r, echo: 0.13, texture: 'fine', enhance: 1.15, ...extra }, sd);

export const BREAST_ULTRASOUND_GUIDES: Record<string, ImageGuide> = {
  'breast-ultrasound-1': {
    view: 'Each mass in radial and anti-radial planes, with three measurements',
    annotate: 'RT BR 10:00 4 CM FN RAD / ARAD',
    onScreen: [
      'Radial: the mass at its longest, with length and AP calipers.',
      'Anti-radial (90° to radial): the mass at its widest, with the width caliper.',
      'One image of each plane without calipers so the margins can be judged.',
      ANNOT_NOTE,
    ],
    settings: [...BR_SETTINGS, 'Turn compound imaging and harmonics on or off as your lab prefers, but keep them the same at follow-up.'],
    measure: [
      'Radial: longest dimension, then AP (depth) at right angles to it.',
      'Anti-radial: widest dimension at right angles to the radial plane.',
      'Outer edge to outer edge, including any echogenic rim.',
    ],
    normal: [
      'Not applicable. Describe shape, orientation, margin, echo pattern and posterior features in BI-RADS terms.',
      'Orientation is judged against the skin line: "parallel" means the long axis runs along the skin.',
    ],
    mistakes: [
      'Only one plane, or two measurements instead of three.',
      'Missing the clock position or distance from the nipple, so nobody can find the mass again.',
      'Pressing so hard that a tall mass looks wide (changes orientation).',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.6, width: 4, annotation: 'RT BR 10:00 4 CM FN', layout: 'dual', dualLabels: ['Radial (RAD)', 'Anti-radial (ARAD)'],
      shapes: [...breast({ pec: 2.3 }), mass([0.2, 1.45], [0.78, 0.42], 'L'), mass([0.1, 1.45], [0.56, 0.42], 'R')],
      calipers: [
        { a: [-0.58, 1.45], b: [0.98, 1.45], side: 'L' },
        { a: [0.2, 1.03], b: [0.2, 1.87], side: 'L' },
        { a: [-0.46, 1.45], b: [0.66, 1.45], side: 'R' },
      ],
      readouts: ['RAD 1.6 × AP 0.8 cm', 'ARAD 1.1 cm'],
      callouts: [
        { at: [-0.58, 1.45], text: 'Length: longest edge to edge', tone: 'amber', side: 'L' },
        { at: [0.2, 1.87], text: 'AP at right angles on the same image', tone: 'amber', side: 'L' },
        { at: [-1.5, 0.5], text: 'Subcutaneous fat with Cooper\'s ligaments', side: 'L' },
        { at: [0.66, 1.45], text: 'Width in the anti-radial plane', tone: 'amber', side: 'R' },
        { at: [-1.3, 2.6], text: 'Pectoralis muscle (chest wall)', side: 'R' },
      ],
    },
    basis: BASIS,
  },
  'breast-ultrasound-2': {
    view: 'The mass with color or power Doppler, in the plane that shows it best',
    annotate: 'RT BR 10:00 4 CM FN RAD CDI',
    onScreen: ['The whole mass and some tissue around it inside the color box.', ANNOT_NOTE],
    settings: [
      'Power Doppler, or color with a low scale (PRF) and low wall filter: breast flow is slow.',
      'Lift the probe until it barely touches the skin, on a thick layer of gel. Pressure squeezes small vessels shut.',
      'Box just bigger than the mass.',
    ],
    normal: ['Not applicable. Describe the vascularity as absent, internal, or rim (peripheral) only.'],
    mistakes: [
      'Pressing too hard and calling the mass avascular.',
      'Scale too high for slow flow.',
      'Judging a mass by its flow alone. Flow is only one feature; shape and margin come first.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.6, width: 4, annotation: 'RT BR 10:00 4 CM FN RAD',
      shapes: [
        ...breast({ pec: 2.3 }),
        mass([0.1, 1.45], [0.85, 0.44]),
        { kind: 'tube', pts: arc([0.1, 1.45], [0.93, 0.52], 195, 330, 15), radius: 0.03, echo: 0.02, flow: { dir: 1, power: true } },
        { kind: 'tube', pts: [[1.2, 2.0], [0.85, 1.75], [0.5, 1.62], [0.1, 1.55]], radius: 0.035, echo: 0.02, flow: { dir: 1, power: true } },
      ],
      color: { box: [-1.1, 0.75, 1.3, 2.2], power: true },
      readouts: ['Power Doppler · low scale'],
      callouts: [
        { at: [-0.75, 1.0], text: 'Vessel running along the edge (rim flow)' },
        { at: [1.15, 1.98], text: 'Vessel entering the mass = internal flow: describe it', tone: 'amber' },
        { at: [-1.1, 2.2], text: 'Box covers the mass and the tissue around it' },
        { at: [-1.6, 2.6], text: 'Pectoralis muscle' },
      ],
    },
    basis: BASIS,
  },
  'breast-ultrasound-3': {
    view: 'The cyst at its largest, in the plane that shows all simple cyst features',
    annotate: 'LT BR 2:00 3 CM FN RAD',
    onScreen: [
      'One image that shows all four features: anechoic, circumscribed, thin wall, posterior enhancement.',
      'Measurements, and a color image showing no internal flow.',
      ANNOT_NOTE,
    ],
    settings: [
      ...BR_SETTINGS.slice(0, 1),
      'Focus at or just below the cyst.',
      'Gain high enough that true solid echoes would show; turn harmonics on to clear artifact echoes if your lab uses them.',
    ],
    measure: ['Same as any mass: longest and AP on one plane, width at right angles.'],
    normal: [
      'Simple cyst: anechoic (no echoes inside), circumscribed (sharp edge), thin wall, posterior enhancement. All four must be present.',
      'No flow inside on color.',
    ],
    mistakes: [
      'Calling a cyst simple when one feature is missing. Internal echoes, a thick wall or a solid part make it complicated or complex: describe what you see.',
      'Gain so low that real internal echoes disappear.',
      'Focus far above the cyst, which hides posterior enhancement.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.6, width: 4, annotation: 'LT BR 2:00 3 CM FN RAD',
      shapes: [
        ...breast({ pec: 2.4 }),
        { kind: 'ellipse', c: [0, 1.4], r: [0.72, 0.42], echo: 0.0, texture: 'fluid', wall: { echo: 1.0, width: 0.035 }, enhance: 1.65 },
      ],
      calipers: [{ a: [-0.72, 1.4], b: [0.72, 1.4] }, { a: [0, 0.98], b: [0, 1.82] }],
      readouts: ['1.4 × 0.8 cm'],
      callouts: [
        { at: [-0.3, 1.25], text: 'Anechoic: no echoes inside' },
        { at: [0.62, 1.2], text: 'Circumscribed with a thin, sharp wall' },
        { at: [0, 2.15], text: 'Posterior enhancement: brighter band behind', tone: 'amber' },
        { at: [-0.72, 1.4], text: 'Calipers on the outer edges', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'breast-ultrasound-4': {
    view: 'Radial plane through the nipple, angled under it',
    annotate: 'RT BR RETROAREOLAR RAD',
    onScreen: [
      'The tissue directly behind the nipple, where the main ducts meet.',
      'Ducts shown running toward the nipple.',
    ],
    settings: [
      ...BR_SETTINGS.slice(0, 1),
      'Shallow focus; plenty of gel over the nipple.',
      'Put the probe beside the nipple and angle under it, or press the nipple to one side, to get past the nipple shadow.',
    ],
    normal: ['Ducts are thin, dark tubes that taper as they reach the nipple, with no echoes inside.', 'The nipple itself casts a shadow: that alone is normal.'],
    mistakes: [
      'Scanning straight down on the nipple and calling the shadow "no finding".',
      'Missing a dilated duct with something inside it. Follow any widened duct and image its contents.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.2, width: 4, annotation: 'RT BR RETROAREOLAR RAD',
      shapes: [
        ...breast({ glandTop: 0.7, pec: 2.4, ribs: false }),
        { kind: 'ellipse', c: [0, 0.05], r: [0.55, 0.4], echo: 0.35, texture: 'fine', shadow: 0.6 },
        { kind: 'tube', pts: [[-1.95, 1.2], [-1.4, 1.05], [-0.8, 0.82], [-0.25, 0.55]], radius: [0.06, 0.055, 0.045, 0.025], echo: 0.02 },
        { kind: 'tube', pts: [[-1.8, 1.75], [-1.1, 1.45], [-0.55, 1.0], [-0.1, 0.58]], radius: [0.05, 0.045, 0.035, 0.02], echo: 0.02 },
        { kind: 'tube', pts: [[1.95, 1.15], [1.35, 1.0], [0.75, 0.8], [0.22, 0.55]], radius: [0.06, 0.055, 0.045, 0.025], echo: 0.02 },
        { kind: 'tube', pts: [[1.7, 1.8], [1.05, 1.45], [0.5, 1.0], [0.08, 0.58]], radius: [0.05, 0.045, 0.035, 0.02], echo: 0.02 },
      ],
      callouts: [
        { at: [0, 0.2], text: 'Nipple: casts a shadow (normal)', tone: 'amber' },
        { at: [-1.4, 1.05], text: 'Duct: thin dark tube running to the nipple' },
        { at: [1.05, 1.22], text: 'Ducts converge behind the nipple' },
        { at: [0, 1.5], text: 'Behind the shadow: angle in from the side to see here', tone: 'amber' },
        { at: [1.4, 2.65], text: 'Pectoralis muscle' },
      ],
    },
    basis: BASIS,
  },
  'breast-ultrasound-5': {
    view: 'Long axis of the largest or most abnormal axillary node',
    annotate: 'RT AXILLA',
    onScreen: ['The node in its long axis showing cortex and hilum.', 'Calipers on the cortex at its thickest point; long axis if your lab measures it.'],
    settings: [
      'Arm raised above the head; scan the whole axilla, including the axillary tail.',
      'Depth to include the node and the chest wall below it.',
      'Low-scale color or power Doppler to show the hilar vessel.',
    ],
    measure: ['Cortex: outer edge of the node to the edge of the bright hilum, at the thickest point.', 'Long and short axis, as your lab requires.'],
    normal: [
      'Oval (kidney-bean) node with a thin, even dark cortex and a bright fatty hilum.',
      'Blood flow enters at the hilum. The protocol in this app treats a cortex up to 3 mm as normal; follow your department\'s cut-off.',
    ],
    mistakes: [
      'Measuring the whole node instead of the cortex.',
      'Missing focal thickening on one side of the cortex. Sweep through the whole node.',
      'Not reporting a node with no hilum, a round shape, or flow entering through the cortex.',
    ],
    scene: {
      probe: 'linear', background: { echo: 0.3, texture: 'coarse' }, depth: 3.6, width: 4, annotation: 'RT AXILLA',
      shapes: [
        ...skin(),
        { kind: 'ellipse', c: [0, 1.4], r: [1.25, 0.46], rot: -4, echo: 0.12, texture: 'fine' },
        { kind: 'ellipse', c: [0.32, 1.42], r: [1.0, 0.23], rot: -4, echo: 0.85, texture: 'coarse' },
        { kind: 'layer', top: 2.5, bottom: 2.54, echo: 0.95 },
        { kind: 'layer', top: 2.54, bottom: 3.3, echo: 0.3, texture: 'striated', grain: 0 },
      ],
      calipers: [{ a: [-0.3, 0.96], b: [-0.3, 1.21] }, { a: [-1.24, 1.49], b: [1.24, 1.31] }],
      readouts: ['Cortex 2.5 mm', 'Node 2.5 cm long'],
      callouts: [
        { at: [0.5, 1.42], text: 'Bright fatty hilum' },
        { at: [-0.3, 0.96], text: 'Cortex caliper: outer edge to hilum', tone: 'amber' },
        { at: [-0.9, 1.72], text: 'Thin, even dark cortex' },
        { at: [1.24, 1.31], text: 'Hilum opens to one side (kidney-bean)' },
        { at: [-1.4, 2.9], text: 'Chest wall muscle' },
      ],
    },
    basis: BASIS,
  },
  'breast-ultrasound-6': {
    view: 'Perpendicular to the skin at the site of concern, zoomed to the skin',
    annotate: 'RT BR 6:00 5 CM FN SKIN',
    onScreen: ['The full skin thickness, from the outer bright line to the inner bright line.', 'The same site on the other breast if your lab compares.'],
    settings: [
      'Highest frequency; depth 2–3 cm and focus at the very top of the image.',
      'A thick layer of gel (or a standoff pad) so the skin is not in the near field.',
      'Probe exactly perpendicular to the skin: tilting makes the skin look thicker.',
    ],
    measure: ['Outer edge of the outer skin line to the inner edge of the inner skin line. Do not include the gel.'],
    normal: [
      'Skin is a thin bright double line, usually 2 mm or less.',
      'It is normally thicker at the areola and in the fold under the breast.',
    ],
    mistakes: [
      'Probe tilted, which adds false thickness.',
      'Measuring through gel or into the fat.',
      'Comparing with a different site. Compare the same clock position on the other breast.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 2, width: 4, annotation: 'RT BR 6:00 5 CM FN SKIN',
      shapes: [
        { kind: 'layer', top: 0, bottom: 0.25, echo: 0.0, texture: 'fluid' },
        ...skin(0.36, 0.25),
        ...[-1.4, -0.3, 0.8].map((x): Shape => ({ kind: 'ellipse', c: [x + 0.55, 1.05], r: [0.45, 0.36], echo: 0.16, texture: 'coarse' })),
        ...[-1.4, -0.3, 0.8, 1.9].map((x): Shape => ({ kind: 'tube', pts: [[x - 0.05, 0.61], [x + 0.05, 1.05], [x, 1.5]], radius: 0.025, echo: 1.0 })),
        { kind: 'layer', top: [[-2, 1.5], [0, 1.4], [2, 1.5]], bottom: 2.1, echo: 0.72, texture: 'coarse' },
      ],
      calipers: [{ a: [0.25, 0.25], b: [0.25, 0.61] }],
      readouts: ['Skin 3.6 mm'],
      callouts: [
        { at: [-1.6, 0.12], text: 'Gel layer (not skin)' },
        { at: [0.62, 0.27], text: 'Caliper on the outer skin line', tone: 'amber' },
        { at: [0.62, 0.6], text: 'Caliper on the inner skin line', tone: 'amber' },
        { at: [-0.85, 1.0], text: 'Subcutaneous fat' },
      ],
    },
    basis: BASIS,
  },
  'breast-ultrasound-7': {
    view: 'The abnormal skin or nipple area, compared with the same site on the other side',
    annotate: 'RT BR 6:00 SKIN / LT BR 6:00 SKIN (or RT NIPPLE)',
    onScreen: [
      'The thickened skin or the nipple abnormality, with what lies under it.',
      'A matching image of the other breast for comparison.',
    ],
    settings: [
      'Same settings on both sides so the comparison is fair.',
      'Thick gel layer; shallow focus.',
      'For the nipple: image it radially and angle under it to see the ducts behind it.',
    ],
    measure: ['Skin thickness at the worst point (see the skin measurement image).'],
    normal: ['Thin bright double skin line; fat lobules dark gray, separated by thin bright Cooper\'s ligaments.'],
    mistakes: [
      'No comparison image from the other side.',
      'Not looking for a mass under thickened skin or behind a pulled-in nipple.',
      'Thick skin with bright fat and dark fluid lines between the lobules can suggest edema. Describe it and report it.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 2.2, width: 3, annotation: 'RT / LT BR 6:00 SKIN', layout: 'dual', dualLabels: ['LT (comparison)', 'RT (affected)'],
      shapes: [
        // comparison side: normal skin and fat
        ...skin(0.18).map((s) => side(s, 'L')),
        ...[-1.6, -0.5, 0.6].map((x): Shape => ({ kind: 'ellipse', c: [x + 0.55, 0.75], r: [0.45, 0.4], echo: 0.16, texture: 'coarse', side: 'L' })),
        ...[-1.6, -0.5, 0.6, 1.7].map((x): Shape => ({ kind: 'tube', pts: [[x, 0.2], [x + 0.08, 0.75], [x, 1.3]], radius: 0.025, echo: 1.0, side: 'L' })),
        { kind: 'layer', top: 1.35, bottom: 3, echo: 0.72, texture: 'coarse', side: 'L' },
        // affected side: thick skin, brighter fat with dark fluid lines
        ...skin(0.42).map((s) => side(s, 'R')),
        { kind: 'layer', top: 0.42, bottom: 1.6, echo: 0.42, texture: 'coarse', side: 'R' },
        ...[-1.5, -0.6, 0.3, 1.2].map((x): Shape => ({ kind: 'tube', pts: [[x, 0.45], [x + 0.25, 0.95], [x + 0.05, 1.55]], radius: 0.028, echo: 0.02, side: 'R' })),
        ...[0.7, 1.15].map((y): Shape => ({ kind: 'tube', pts: [[-2, y], [-1, y + 0.08], [0, y - 0.05], [1, y + 0.06], [2, y]], radius: 0.025, echo: 0.02, side: 'R' })),
        { kind: 'layer', top: 1.6, bottom: 3, echo: 0.68, texture: 'coarse', side: 'R' },
      ],
      calipers: [{ a: [1.1, 0], b: [1.1, 0.42], side: 'R' }],
      readouts: ['RT skin 4.2 mm · LT 1.8 mm'],
      callouts: [
        { at: [-0.9, 0.1], text: 'Normal thin skin line', side: 'L' },
        { at: [-0.5, 0.75], text: 'Dark fat lobules + bright Cooper\'s ligaments', side: 'L' },
        { at: [0.75, 0.3], text: 'Thick skin: measure it', tone: 'amber', side: 'R' },
        { at: [-0.15, 0.95], text: 'Dark fluid lines between bright fat: report', tone: 'amber', side: 'R' },
      ],
    },
    basis: BASIS,
  },
  'breast-ultrasound-8': {
    view: 'The deep edge of the mass and the chest wall in one image',
    annotate: 'LT BR 4:00 6 CM FN RAD CHEST WALL',
    onScreen: [
      'The back edge of the mass, the retromammary fat, the pectoral fascia line and the pectoralis muscle.',
      'A rib with its shadow below, to prove you reached the chest wall.',
    ],
    settings: [
      'Lower the frequency or increase depth until the pectoralis and ribs are clearly seen.',
      'Focus at the back edge of the mass.',
      'Light pressure so the tissue planes are not squashed together.',
    ],
    measure: ['If there is a fat gap between the mass and the muscle, measure it. If not, say the mass touches the muscle.'],
    normal: ['A continuous bright fascia line on top of the pectoralis, with a strip of fat between the gland and the muscle.'],
    mistakes: [
      'Depth too shallow, so the chest wall is cut off.',
      'Not stating whether the bright fascia line is intact under the mass: that changes surgical planning.',
      'Calling a rib (or its cartilage) a mass. Ribs repeat at regular intervals and sit under the muscle.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 4, width: 4, annotation: 'LT BR 4:00 6 CM FN RAD',
      shapes: [
        ...breast({ glandTop: 0.8, glandBottom: 1.75, pec: 2.25, fascia: false }),
        { kind: 'tube', pts: [[-2.1, 2.23], [-0.75, 2.23]], radius: 0.025, echo: 1.0 },
        { kind: 'tube', pts: [[0.95, 2.23], [2.1, 2.23]], radius: 0.025, echo: 1.0 },
        {
          kind: 'poly', echo: 0.12, texture: 'fine', shadow: 0.35,
          poly: [[-0.7, 1.55], [-0.4, 1.25], [0.05, 1.32], [0.35, 1.15], [0.75, 1.4], [0.95, 1.8], [0.8, 2.2], [0.4, 2.38], [-0.1, 2.32], [-0.6, 2.15], [-0.85, 1.85]],
        },
      ],
      callouts: [
        { at: [0.05, 1.75], text: 'Mass' },
        { at: [-1.5, 2.23], text: 'Pectoral fascia: bright line, intact here' },
        { at: [0.2, 2.42], text: 'Fascia line lost where the mass touches: report', tone: 'amber' },
        { at: [1.6, 2.6], text: 'Pectoralis muscle' },
        { at: [-1.25, 3.2], text: 'Rib with shadow = chest wall reached' },
      ],
    },
    basis: BASIS,
  },
  'breast-ultrasound-9': {
    view: 'B-mode and elastogram side by side, through the suspicious mass',
    annotate: 'RT BR 10:00 4 CM FN RAD ELASTO',
    onScreen: [
      'Split screen: gray-scale on one side, elastography map on the other, same plane.',
      'The color scale bar (which color means stiff) and the system\'s quality indicator.',
      'For shear wave: the measurement box and the kPa (or m/s) value.',
    ],
    settings: [
      'Strain: very light, steady pressure (or just breathing/pulse motion) until the quality indicator is good.',
      'Shear wave: hold the probe still with no pressure for a few seconds before freezing.',
      'Box covers the mass plus normal tissue around it, down toward the muscle.',
    ],
    measure: ['Shear wave: place the small measurement circle on the stiffest part of the mass or just around it, as your system recommends.'],
    normal: ['Not applicable. Normal fat looks soft; a stiff area matching the mass is the finding.', 'Elastography adds information only. It does not change the BI-RADS category on its own.'],
    mistakes: [
      'Pushing on the probe: pressure makes all tissue look stiff.',
      'Reading colors without checking the scale bar. Colors differ between vendors.',
      'Saving a map with a poor quality indicator.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.2, width: 4, annotation: 'RT BR 10:00 4 CM FN', layout: 'dual', dualLabels: ['B-mode', 'Strain (blue = stiff here)'],
      shapes: [
        ...breast({ pec: 2.3, ribs: false }),
        side({
          kind: 'poly', echo: 0.12, texture: 'fine', shadow: 0.3,
          poly: [[-0.6, 1.4], [-0.3, 0.95], [0.1, 1.05], [0.45, 0.85], [0.75, 1.25], [0.7, 1.7], [0.3, 1.95], [-0.2, 1.9], [-0.55, 1.75]],
        }, 'L'),
        // elastogram: soft tissue shown in one color, the stiff mass in another
        { kind: 'layer', top: 0.25, bottom: 2.25, echo: 0.3, flow: { dir: 1 }, side: 'R' },
        {
          kind: 'poly', echo: 0.12, flow: { dir: -1 }, side: 'R',
          poly: [[-0.75, 1.4], [-0.4, 0.85], [0.1, 0.95], [0.5, 0.75], [0.9, 1.2], [0.85, 1.8], [0.35, 2.05], [-0.25, 2.0], [-0.7, 1.8]],
        },
      ],
      color: { box: [-1.95, 0.25, 1.95, 2.25] },
      callouts: [
        { at: [0.05, 1.4], text: 'Hypoechoic mass on B-mode', side: 'L' },
        { at: [0.05, 1.4], text: 'Mass shows as stiff on the map', side: 'R', tone: 'amber' },
        { at: [-1.5, 0.7], text: 'Surrounding fat shows as soft', side: 'R' },
        { at: [-1.6, 2.6], text: 'Box reaches down toward the muscle', side: 'R' },
      ],
    },
    basis: BASIS + ' Elastography: follow your vendor\'s and department\'s guidance.',
  },
};
