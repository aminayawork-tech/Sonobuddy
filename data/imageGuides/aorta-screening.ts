import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Abdominal aorta screening (AAA). Curved probe.
 * Transverse = patient's right on screen left (aorta just left of midline,
 * so slightly screen right; IVC on screen left). Sagittal = head on screen left.
 */

/** Skin, subcutaneous fat and abdominal wall muscle. */
const wall = (fat = 1.2, muscle = 0.7): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.18, echo: 1.0 },
  { kind: 'layer', top: 0.18, bottom: fat, echo: 0.28, texture: 'coarse' },
  { kind: 'layer', top: fat, bottom: fat + muscle, echo: 0.36, texture: 'striated' },
];

const WALL_W = 0.14;
/** Round artery with a bright wall; r = lumen radius. */
const artery = (c: Pt, r: number): Shape => ({ kind: 'ellipse', c, r: [r, r], echo: 0.02, wall: { echo: 0.95, width: WALL_W } });
/** Vertebral body: bright curved front edge with a black shadow behind. c = front of the body. */
const vertebra = (c: Pt, half = 2.3): Shape => ({
  kind: 'tube', radius: 0.17, echo: 1.3, shadow: 0.93,
  pts: [[c[0] - half, c[1] + 0.75], [c[0] - half * 0.55, c[1] + 0.16], [c[0], c[1]], [c[0] + half * 0.55, c[1] + 0.16], [c[0] + half, c[1] + 0.75]],
});
const psoas = (c: Pt): Shape => ({ kind: 'ellipse', c, r: [1.1, 1.35], echo: 0.24, texture: 'coarse' });
const BG = { echo: 0.38, texture: 'tissue' as const };
const LIVER = { echo: 0.55, texture: 'fine' as const };

/** Callout spots just beside the calipers so the crosshairs stay visible. */
const apSpot = (c: Pt, o: number): Pt => [c[0] + 0.6, c[1] - o - 0.15];
const trvSpot = (c: Pt, o: number): Pt => [c[0] + o + 0.15, c[1] + 0.6];

/** Outer-to-outer AP and transverse calipers for a round vessel. */
function outerCalipers(c: Pt, r: number) {
  const o = r + WALL_W;
  return {
    ap: { a: [c[0], c[1] - o] as Pt, b: [c[0], c[1] + o] as Pt },
    trv: { a: [c[0] - o, c[1]] as Pt, b: [c[0] + o, c[1]] as Pt },
    cm: (2 * o).toFixed(1),
    o,
  };
}

const SETTINGS = [
  'Abdominal preset, curved probe; depth so the spine is just in view below the aorta.',
  'Focus at the level of the aorta.',
  'Gain so the lumen is black and the walls are crisp.',
  'Firm, gradual pressure to push bowel gas aside; try a left-side-down or coronal (flank) view if gas blocks the midline.',
];

const TRV_MEASURE = [
  'AP: outer wall to outer wall, front to back (leading edge to leading edge if that is your lab\'s method).',
  'Transverse: outer wall to outer wall, side to side, on the same image.',
  'Measure perpendicular to the aorta\'s long axis, not straight down if the aorta is tortuous.',
];

const BASIS = 'SVS 2018 AAA guideline and ACR–AIUM–SRU aorta ultrasound practice parameter: outer-to-outer diameter perpendicular to the long axis; AAA is 3.0 cm or more. Follow your department\'s protocol.';

const AO1: Pt = [0.8, 8.6];
const C1 = outerCalipers(AO1, 1.0);
const AO2: Pt = [0.8, 9.0];
const C2 = outerCalipers(AO2, 0.98);
const AO3: Pt = [0.7, 8.9];
const C3 = outerCalipers(AO3, 0.86);
const RCIA: Pt = [-1.0, 8.6];
const LCIA: Pt = [1.7, 8.8];
const CR = outerCalipers(RCIA, 0.48);
const CL = outerCalipers(LCIA, 0.48);

// Sagittal: aorta gently tapering, head on screen left.
const sagY = (x: number) => 8.4 + 0.02 * x;
const SAG_X = 1.2;
const SAG_R = 0.97;

export const AORTA_SCREENING_GUIDES: Record<string, ImageGuide> = {
  'aorta-screening-1': {
    view: 'Transverse, proximal (upper) abdominal aorta just below the xiphoid',
    annotate: 'AO PROX TRV',
    onScreen: [
      'Round aorta just left of midline (screen right), in front of the spine.',
      'IVC on the patient\'s right (screen left).',
      'SMA or celiac nearby as the level marker, with AP and transverse calipers.',
    ],
    settings: SETTINGS,
    measure: TRV_MEASURE,
    normal: ['Under 3.0 cm in AP and transverse.', 'Round shape, smooth walls, pulsatile.'],
    mistakes: [
      'Measuring an oblique cut, which looks oval and oversized.',
      'Measuring inner wall to inner wall, which undersizes the aorta.',
      'Mixing up the IVC and aorta: the aorta has a thick bright wall and pulsates.',
    ],
    scene: {
      probe: 'curved', depth: 13, annotation: 'AO PROX TRV', background: BG,
      shapes: [
        ...wall(1.2, 0.8),
        { kind: 'poly', poly: [[-11, 2.0], [2.5, 2.0], [1.0, 4.3], [-3.0, 5.8], [-11, 6.6]], ...LIVER },
        vertebra([0.3, 10.9]), psoas([4.0, 10.6]), psoas([-3.5, 10.7]),
        { kind: 'ellipse', c: [-2.6, 8.3], r: [1.15, 0.7], echo: 0.02 },
        artery(AO1, 1.0),
        { kind: 'ellipse', c: [0.8, 6.25], r: [0.33, 0.33], echo: 0.02, wall: { echo: 1.1, width: 0.3 } },
      ],
      calipers: [C1.ap, C1.trv],
      readouts: [`AP ${C1.cm} cm`, `TRV ${C1.cm} cm`],
      callouts: [
        { at: [-4.5, 4.2], text: 'Left lobe of the liver as a window' },
        { at: [0.8, 6.25], text: 'SMA with bright fat collar (level marker)' },
        { at: apSpot(AO1, C1.o), text: 'AP calipers: outer wall to outer wall', tone: 'amber' },
        { at: trvSpot(AO1, C1.o), text: 'Transverse calipers: outer to outer', tone: 'amber' },
        { at: [-2.8, 8.3], text: 'IVC on the patient\'s right' },
        { at: [-1.6, 11.0], text: 'Vertebral body: bright curve with a shadow behind' },
      ],
    },
    basis: BASIS,
  },

  'aorta-screening-2': {
    view: 'Transverse, mid aorta at the renal level, at the widest point',
    annotate: 'AO MID TRV',
    onScreen: [
      'Aorta at the level of the left renal vein crossing between the SMA and aorta.',
      'The widest part of the mid aorta, with AP and transverse calipers.',
    ],
    settings: [...SETTINGS.slice(0, 3), 'Sweep slowly from the renal arteries down; freeze where the aorta is widest.'],
    measure: [...TRV_MEASURE.slice(0, 2), 'If there is thrombus, measure the outer wall, not the open lumen.'],
    normal: ['Under 3.0 cm; 3.0 cm or more is an aneurysm. Report the size and its relation to the renal arteries.'],
    mistakes: [
      'Including the left renal vein in the AP caliper.',
      'Measuring only the open lumen inside a thrombus.',
      'Skipping the widest point because it was not at a landmark.',
    ],
    scene: {
      probe: 'curved', depth: 13, annotation: 'AO MID TRV', background: BG,
      shapes: [
        ...wall(1.2, 0.8),
        vertebra([0.4, 11.2]), psoas([4.3, 10.9]), psoas([-3.6, 11.0]),
        { kind: 'ellipse', c: [-2.5, 8.5], r: [1.15, 0.7], echo: 0.02 },
        artery(AO2, 0.98),
        { kind: 'tube', pts: [[6.5, 8.6], [4.5, 7.7], [2.2, 7.5], [0.8, 7.55], [-1.5, 8.2]], radius: 0.24, echo: 0.02 },
        { kind: 'ellipse', c: [0.8, 6.3], r: [0.32, 0.32], echo: 0.02, wall: { echo: 1.1, width: 0.3 } },
      ],
      calipers: [C2.ap, C2.trv],
      readouts: [`AP ${C2.cm} cm`, `TRV ${C2.cm} cm`],
      callouts: [
        { at: [0.8, 6.3], text: 'SMA' },
        { at: [3.4, 7.6], text: 'Left renal vein crossing between SMA and aorta: renal level' },
        { at: [AO2[0] + 0.65, AO2[1] - C2.o + 0.3], text: 'AP caliper on the aortic wall, below the renal vein', tone: 'amber' },
        { at: trvSpot(AO2, C2.o), text: 'Transverse calipers: outer to outer', tone: 'amber' },
        { at: [-2.9, 8.5], text: 'IVC' },
      ],
    },
    basis: BASIS,
  },

  'aorta-screening-3': {
    view: 'Transverse, distal aorta just above the bifurcation',
    annotate: 'AO DIST TRV',
    onScreen: ['Distal aorta near the umbilicus, above where it divides.', 'AP and transverse calipers.'],
    settings: SETTINGS,
    measure: TRV_MEASURE.slice(0, 2),
    normal: ['Under 3.0 cm; usually a little smaller than the proximal aorta.', 'Most aneurysms are below the renal arteries, so look hard here.'],
    mistakes: [
      'Giving up because of bowel gas: press gradually, or use a left-side-down coronal view.',
      'Stopping above the bifurcation without imaging the iliacs.',
    ],
    scene: {
      probe: 'curved', depth: 13, annotation: 'AO DIST TRV', background: BG,
      shapes: [
        ...wall(1.2, 0.8),
        { kind: 'ellipse', c: [-4.6, 4.4], r: [1.4, 0.5], echo: 1.3, shadow: 0.85 },
        vertebra([0.3, 11.0]), psoas([4.0, 10.6]), psoas([-3.4, 10.7]),
        { kind: 'ellipse', c: [-2.2, 8.9], r: [1.0, 0.6], echo: 0.02 },
        artery(AO3, 0.86),
      ],
      calipers: [C3.ap, C3.trv],
      readouts: [`AP ${C3.cm} cm`, `TRV ${C3.cm} cm`],
      callouts: [
        { at: [-4.6, 4.4], text: 'Bowel gas with shadow: press gently or move the probe' },
        { at: apSpot(AO3, C3.o), text: 'AP calipers: outer to outer', tone: 'amber' },
        { at: trvSpot(AO3, C3.o), text: 'Transverse calipers', tone: 'amber' },
        { at: [-2.4, 8.9], text: 'IVC' },
        { at: [4.0, 10.6], text: 'Psoas muscle' },
      ],
    },
    basis: BASIS,
  },

  'aorta-screening-4': {
    view: 'Transverse at the bifurcation: both common iliac arteries',
    annotate: 'AO BIF / RT CIA / LT CIA',
    onScreen: ['Right and left common iliac arteries side by side, just below the bifurcation (about the level of the umbilicus, L4).', 'Calipers on each iliac.'],
    settings: [...SETTINGS.slice(0, 3), 'Angle the probe slightly toward the feet to follow the iliacs.'],
    measure: ['Each common iliac artery, outer wall to outer wall, AP.'],
    normal: ['Common iliac arteries usually under about 1.5 cm. Report any larger iliac; follow your department\'s criteria for iliac aneurysm.'],
    mistakes: [
      'Imaging only one iliac.',
      'Calling the iliac veins arteries: the veins lie deeper and do not have the bright, thick wall.',
    ],
    scene: {
      probe: 'curved', depth: 12, annotation: 'AO BIF TRV', background: BG,
      shapes: [
        ...wall(1.2, 0.8),
        vertebra([0.3, 10.9]), psoas([4.2, 10.3]), psoas([-3.7, 10.4]),
        { kind: 'ellipse', c: [-1.0, 9.75], r: [1.4, 0.45], echo: 0.02 },
        artery(RCIA, 0.48),
        artery(LCIA, 0.48),
      ],
      calipers: [CR.ap, CL.ap],
      readouts: [`RT CIA ${CR.cm} cm`, `LT CIA ${CL.cm} cm`],
      callouts: [
        { at: [RCIA[0] - 1.05, RCIA[1]], text: 'Right common iliac artery' },
        { at: [LCIA[0] + 1.05, LCIA[1]], text: 'Left common iliac artery' },
        { at: apSpot(LCIA, CL.o), text: 'Outer-to-outer caliper on each iliac', tone: 'amber' },
        { at: [-2.6, 9.85], text: 'Iliac vein confluence (start of the IVC), deeper' },
        { at: [1.6, 11.0], text: 'Vertebral body (about L4)' },
      ],
    },
    basis: BASIS,
  },

  'aorta-screening-5': {
    view: 'Sagittal (long axis) aorta',
    annotate: 'AO SAG',
    onScreen: [
      'Aorta in long axis with the celiac trunk and SMA coming off the front.',
      'As much length as possible, from the diaphragm toward the bifurcation (it may take more than one image).',
    ],
    settings: [...SETTINGS.slice(0, 3), 'Rock the probe until the aorta is long and straight across the screen.'],
    measure: ['AP outer to outer, perpendicular to the long axis, at the widest part.', 'If there is an aneurysm: its length and its distance below the renal arteries.'],
    normal: ['Smooth, parallel walls that taper gently toward the feet.', 'Under 3.0 cm along its whole length.'],
    mistakes: [
      'Measuring off-centre (a tangential cut), which undersizes the aorta: find the widest long-axis view.',
      'Calipers straight down instead of perpendicular when the aorta curves.',
      'Using the sagittal measurement alone: always confirm in transverse.',
    ],
    scene: {
      probe: 'curved', depth: 13, annotation: 'AO SAG', background: BG,
      shapes: [
        ...wall(1.2, 0.8),
        { kind: 'poly', poly: [[-11, 2.0], [0.0, 2.0], [-2.0, 4.3], [-5.5, 5.6], [-11, 6.2]], ...LIVER },
        ...[-9.4, -5.4, -1.4, 2.6, 6.6].map((x): Shape => ({ kind: 'tube', pts: [[x, 10.5], [x + 3.0, 10.5]], radius: 0.14, echo: 1.3, shadow: 0.93 })),
        { kind: 'tube', pts: [[-10, sagY(-10)], [-3, sagY(-3)], [3, sagY(3)], [10, sagY(10)]], radius: [1.05, 1.0, 0.95, 0.88], echo: 0.02, wall: { echo: 0.95, width: WALL_W } },
        { kind: 'tube', pts: [[-3.6, sagY(-3.6) - 0.9], [-3.8, 6.5], [-4.3, 5.8]], radius: 0.28, echo: 0.02, wall: { echo: 0.9, width: 0.07 } },
        { kind: 'tube', pts: [[-2.2, sagY(-2.2) - 0.9], [-1.9, 6.65], [-0.5, 6.25], [4, 6.3], [9, 6.6]], radius: 0.3, echo: 0.02, wall: { echo: 0.9, width: 0.07 } },
      ],
      calipers: [{ a: [SAG_X, sagY(SAG_X) - SAG_R - WALL_W], b: [SAG_X, sagY(SAG_X) + SAG_R + WALL_W] }],
      readouts: [`AP ${(2 * (SAG_R + WALL_W)).toFixed(1)} cm`],
      callouts: [
        { at: [-4.5, 5.4], text: 'Celiac trunk: first branch off the front' },
        { at: [4.2, 6.3], text: 'SMA runs down parallel to the aorta' },
        { at: [SAG_X + 0.6, sagY(SAG_X) - SAG_R - WALL_W - 0.15], text: 'AP caliper perpendicular to the long axis, outer to outer', tone: 'amber' },
        { at: [-3.4, 3.6], text: 'Left lobe of the liver' },
        { at: [-3.9, 11.4], text: 'Vertebral bodies (bright lines, shadow behind) with discs between' },
      ],
    },
    basis: BASIS,
  },
};
