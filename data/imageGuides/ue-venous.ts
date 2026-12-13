import type { ImageGuide } from './types';
import type { Shape } from '@/components/imageGuide/engine';

/*
 * Upper extremity venous duplex. Linear probe. Transverse views of the right
 * side: patient's right on screen left, so in the arm medial is screen right
 * and in the neck lateral is screen left. Long-axis views: head on screen left.
 */

const skin = (fat = 0.6): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.1, echo: 1.0 },
  { kind: 'layer', top: 0.1, bottom: fat, echo: 0.26, texture: 'coarse' },
];
const fascia = (y: number): Shape => ({ kind: 'layer', top: y, bottom: y + 0.06, echo: 1.0 });
const muscle = (top: number, bottom = 9): Shape => ({ kind: 'layer', top, bottom, echo: 0.36, texture: 'striated' });
const artery = (x: number, y: number, r = 0.35, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r], echo: 0.02, wall: { echo: 1.0, width: 0.08 }, flow: { dir: 1 }, side });
const vein = (x: number, y: number, rx: number, ry: number, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [rx, ry], echo: 0.02, wall: { echo: 0.75, width: 0.05 }, flow: { dir: -1 }, side });
const flat = (x: number, y: number, w: number, side: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [w, 0.04], echo: 0.9, side });
/** Nerve in cross-section: dark fascicles inside a bright rim ("honeycomb"). */
const nerve = (x: number, y: number, r: number, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r * 0.8], echo: 0.55, texture: 'coarse', wall: { echo: 1.0, width: 0.04 }, side });

const COMPRESS_SETTINGS = [
  'Venous preset, linear probe; depth so the vein sits in the middle of the image.',
  'Transverse view: compression is judged in cross-section, not long axis.',
  'Gray-scale gain high enough to see low-level echoes inside the vein.',
  'Press straight down until the vein walls touch; stop there.',
];
const COMPRESS_NORMAL = [
  'The vein walls touch completely (coapt) with gentle pressure; the artery stays round.',
  'No echoes inside the vein before compression.',
];
const COMPRESS_MISTAKES = [
  'Pressing at an angle, which slides off the vein instead of compressing it.',
  'Showing only the compressed image: the pair must show the vein open first, then closed.',
];
const SUPERFICIAL_SETTINGS = [
  'Venous preset, highest-frequency linear probe; shallow depth (about 2–3 cm) so the vein looks big.',
  'Lots of gel and a very light touch: these veins sit just under the skin and flatten easily.',
  'Focus near the top of the image.',
];
const BASIS = 'Follows common upper extremity venous duplex practice. Follow your department\'s protocol.';

export const UE_VENOUS_GUIDES: Record<string, ImageGuide> = {
  'ue-venous-1': {
    view: 'Transverse in the mid neck, without and with compression',
    annotate: 'RT IJV TRV / COMP',
    onScreen: [
      'IJV and common carotid artery together in cross-section, under the sternocleidomastoid.',
      'A side-by-side (or two-image) pair: no pressure, then compressed.',
    ],
    settings: [...COMPRESS_SETTINGS.slice(0, 3), 'Head turned slightly away; the IJV is very compressible, so start with almost no pressure.'],
    normal: [
      'The IJV is lateral and slightly in front of the carotid, and closes completely with light pressure.',
      'It changes size with breathing and gets bigger with a Valsalva.',
    ],
    mistakes: [
      'Pressing too hard before the first image, so the IJV is already flat and you "miss" it.',
      'Calling the carotid the vein: the carotid is round, has a thicker bright wall and does not compress.',
    ],
    scene: {
      probe: 'linear', depth: 4.2, width: 3.2, annotation: 'RT IJV TRV', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skin(0.45),
        { kind: 'ellipse', c: [-0.6, 0.85], r: [1.5, 0.38], echo: 0.36, texture: 'striated', wall: { echo: 0.9, width: 0.04 } },
        { kind: 'layer', top: [[-3, 2.9], [3, 2.7]], bottom: 9, echo: 0.34, texture: 'striated' },
        { kind: 'ellipse', c: [1.6, 1.35], r: [0.75, 0.7], echo: 0.62, texture: 'fine', wall: { echo: 0.85, width: 0.04 } },
        vein(-0.6, 1.75, 0.75, 0.5, 'L'), artery(0.6, 2.05, 0.37, 'L'),
        flat(-0.6, 1.45, 0.72, 'R'), artery(0.6, 1.9, 0.36, 'R'),
      ],
      callouts: [
        { at: [-1.25, 0.85], text: 'Sternocleidomastoid muscle', side: 'L' },
        { at: [-0.6, 1.75], text: 'IJV: lateral, larger, oval', side: 'L' },
        { at: [0.6, 2.05], text: 'Common carotid artery: round, thick wall', side: 'L' },
        { at: [0.1, 1.45], text: 'IJV walls touch completely = compressible', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'ue-venous-2': {
    view: 'Long axis of the subclavian vein with color and spectral Doppler',
    annotate: 'RT SUBCLAV V',
    onScreen: [
      'Subclavian vein in long axis, filled with color from wall to wall.',
      'Spectral trace from the middle of the vein, long enough to show several breaths.',
    ],
    settings: [
      'Low color scale and low wall filter: venous flow is slow.',
      'Gate in the middle of the vein; angle 60° or less.',
      'Slow sweep speed so the breathing pattern shows.',
      'Scan from below the clavicle, or from above it angling down. You cannot compress here, so color and spectral do the work.',
    ],
    normal: [
      'Color fills the vein completely.',
      'Flow changes with breathing (phasic) and also pulses with the heartbeat, because this vein is close to the heart.',
    ],
    mistakes: [
      'Calling it patent without color fill: the subclavian cannot be compressed (the clavicle is in the way).',
      'Missing flat, continuous flow. A waveform without phasicity or pulsatility can suggest a blockage closer to the heart. Compare with the other side and report it.',
      'Color scale too high, so slow flow does not fill the vein and looks like clot.',
    ],
    scene: {
      probe: 'linear', depth: 3.5, width: 5, annotation: 'RT SUBCLAV V LONG',
      shapes: [
        ...skin(0.35),
        muscle(0.35),
        { kind: 'ellipse', c: [-2.1, 0.55], r: [0.75, 0.22], echo: 1.4, shadow: 0.97 },
        { kind: 'tube', pts: [[-2.6, 1.85], [2.6, 1.55]], radius: 0.4, echo: 0.02, wall: { echo: 0.75, width: 0.05 }, flow: { dir: -1 } },
        { kind: 'tube', pts: [[-2.6, 2.7], [2.6, 2.45]], radius: 0.28, echo: 0.02, wall: { echo: 1.0, width: 0.08 }, flow: { dir: 1 } },
      ],
      color: { box: [-1.0, 1.0, 1.0, 3.1], steer: -20 },
      gate: { at: [0.2, 1.7], vessel: -3, steer: -20 },
      spectral: { wave: 'venous', peak: 30, beats: 6, fill: 'broad' },
      readouts: ['Phasic', 'Pulsatile'],
      callouts: [
        { at: [-2.1, 1.3], text: 'Clavicle shadow: angle under it or scan from above', tone: 'amber' },
        { at: [1.8, 1.6], text: 'Subclavian vein: color wall to wall' },
        { at: [1.8, 2.5], text: 'Subclavian artery (deeper)' },
        { spec: [1.0], text: 'Flow rises and falls with breathing (phasic)' },
        { spec: [4.0, 4], text: 'Flow never goes flat; small pulses with each heartbeat are normal here', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'ue-venous-3': {
    view: 'Transverse in the axilla, without and with compression',
    annotate: 'RT AX V TRV / COMP',
    onScreen: [
      'Axillary vein and artery in cross-section, with a compression pair.',
      'Arm out to the side (abducted) and turned out so the probe sits in the armpit.',
    ],
    settings: [...COMPRESS_SETTINGS, 'Depth about 4 cm: the axillary vessels sit deeper than you expect in a large arm.'],
    normal: COMPRESS_NORMAL,
    mistakes: [
      ...COMPRESS_MISTAKES,
      'Skipping compression because the vein is deep: the axillary vein can be compressed, and compression is the main test here.',
    ],
    scene: {
      probe: 'linear', depth: 4.2, width: 3.2, annotation: 'RT AX V TRV', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skin(1.0),
        { kind: 'layer', top: 2.9, bottom: 9, echo: 0.36, texture: 'striated' },
        nerve(-0.95, 1.6, 0.2), nerve(0.05, 2.65, 0.18), nerve(-1.0, 2.5, 0.17),
        artery(-0.45, 2.05, 0.36, 'L'), vein(0.65, 1.8, 0.62, 0.45, 'L'),
        artery(-0.45, 1.95, 0.35, 'R'), flat(0.65, 1.6, 0.6, 'R'),
      ],
      callouts: [
        { at: [-0.45, 2.05], text: 'Axillary artery', side: 'L' },
        { at: [0.65, 1.8], text: 'Axillary vein: larger, oval, medial', side: 'L' },
        { at: [-0.95, 1.6], text: 'Brachial plexus nerves (bright rim, speckled inside)', side: 'L' },
        { at: [1.2, 1.6], text: 'Vein walls touch completely', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'ue-venous-4': {
    view: 'Transverse along the medial upper arm, without and with compression',
    annotate: 'RT BRACH V TRV / COMP',
    onScreen: [
      'The brachial artery with a brachial vein on each side of it.',
      'A compression pair at each level, from the axilla down to the elbow.',
    ],
    settings: [...COMPRESS_SETTINGS.slice(0, 3), 'These veins are small: zoom in (depth 2.5–3 cm) and press gently.'],
    normal: [
      'Both brachial veins close completely; the artery between them stays round.',
      'No echoes in either vein.',
    ],
    mistakes: [
      'Checking only one of the pair: one vein can be clotted while the other is open.',
      'Using too much depth, so the veins are too small to judge.',
      'Mistaking the basilic vein (alone, in the fat) for a brachial vein (in pairs, beside the artery).',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 3, annotation: 'RT BRACH V MID', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skin(0.55), fascia(0.55),
        muscle(0.62),
        { kind: 'ellipse', c: [0, 1.4], r: [1.1, 0.5], echo: 0.3, texture: 'coarse' },
        nerve(0.05, 0.98, 0.14),
        { kind: 'tube', pts: [[-1.6, 2.55], [0, 2.4], [1.6, 2.55]], radius: 0.07, echo: 1.35, shadow: 0.95 },
        artery(0.05, 1.45, 0.22, 'L'), vein(-0.55, 1.45, 0.24, 0.18, 'L'), vein(0.65, 1.47, 0.24, 0.18, 'L'),
        artery(0.05, 1.35, 0.21, 'R'), flat(-0.55, 1.33, 0.22, 'R'), flat(0.65, 1.35, 0.22, 'R'),
      ],
      callouts: [
        { at: [0.05, 0.98], text: 'Median nerve', side: 'L' },
        { at: [0.05, 1.45], text: 'Brachial artery in the middle', side: 'L' },
        { at: [-0.55, 1.45], text: 'Brachial vein 1', side: 'L' },
        { at: [0.65, 1.47], text: 'Brachial vein 2: check both of the pair', side: 'L', tone: 'amber' },
        { at: [0.95, 1.35], text: 'Both veins flatten; the artery stays round', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'ue-venous-5': {
    view: 'Transverse along the medial arm, without and with compression',
    annotate: 'RT BASILIC TRV / COMP',
    onScreen: [
      'The basilic vein on its own in the fat of the medial arm, with a compression pair.',
      'Diameter on the uncompressed image if your protocol asks for it.',
    ],
    settings: SUPERFICIAL_SETTINGS,
    measure: ['Diameter: inner wall to inner wall, front to back, on the uncompressed image.'],
    normal: ['The vein closes completely with very light pressure.', 'No echoes inside; thin, smooth walls.'],
    mistakes: [
      'Pressing while you scan, so the vein is already flat and seems to "disappear".',
      'Measuring with the probe pressing: the diameter comes out too small.',
      'Not following the basilic up to where it joins the brachial/axillary veins.',
    ],
    scene: {
      probe: 'linear', depth: 3.3, width: 2.5, annotation: 'RT BASILIC MID ARM', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skin(1.05), fascia(1.05), muscle(1.11),
        { kind: 'tube', pts: [[-1.4, 2.95], [0, 2.75], [1.4, 2.9]], radius: 0.07, echo: 1.35, shadow: 0.95 },
        vein(0.2, 0.6, 0.23, 0.17, 'L'),
        flat(0.2, 0.52, 0.22, 'R'),
      ],
      calipers: [{ a: [0.2, 0.43], b: [0.2, 0.77], side: 'L' }],
      readouts: ['BAS 3.4 mm'],
      callouts: [
        { at: [-0.4, 0.6], text: 'Basilic vein in the fat, no artery beside it', side: 'L' },
        { at: [0.75, 0.6], text: 'Diameter: inner wall to inner wall', side: 'L', tone: 'amber' },
        { at: [-0.75, 1.08], text: 'Muscular fascia', side: 'L' },
        { at: [0.6, 0.52], text: 'Walls touch with light pressure', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'ue-venous-6': {
    view: 'Transverse along the lateral arm, without and with compression',
    annotate: 'RT CEPH TRV / COMP',
    onScreen: [
      'The cephalic vein just under the skin over the biceps (upper arm) or the radial side (forearm), with a compression pair.',
      'Diameter on the uncompressed image if your protocol asks for it.',
    ],
    settings: SUPERFICIAL_SETTINGS,
    measure: ['Diameter: inner wall to inner wall, front to back, on the uncompressed image.'],
    normal: ['The vein closes completely with very light pressure.', 'No echoes inside; thin, smooth walls.'],
    mistakes: [
      'Too much pressure: the cephalic is the most superficial vein and vanishes with a heavy hand.',
      'Not following it up to the cephalic arch (where it dives to join the axillary vein): this tight curve is a common problem spot.',
    ],
    scene: {
      probe: 'linear', depth: 3.3, width: 2.5, annotation: 'RT CEPH UPPER ARM', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skin(0.8), fascia(0.8), muscle(0.86),
        { kind: 'tube', pts: [[-1.4, 2.7], [0, 2.55], [1.4, 2.7]], radius: 0.07, echo: 1.35, shadow: 0.95 },
        vein(-0.1, 0.42, 0.2, 0.15, 'L'),
        flat(-0.1, 0.36, 0.19, 'R'),
      ],
      calipers: [{ a: [-0.1, 0.27], b: [-0.1, 0.57], side: 'L' }],
      readouts: ['CEPH 3.0 mm'],
      callouts: [
        { at: [-0.65, 0.42], text: 'Cephalic vein, very close to the skin', side: 'L' },
        { at: [0.45, 0.42], text: 'Diameter: inner wall to inner wall', side: 'L', tone: 'amber' },
        { at: [0.5, 1.6], text: 'Biceps muscle under the fascia', side: 'L' },
        { at: [0.25, 0.36], text: 'Walls touch with light pressure', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'ue-venous-7': {
    view: 'Transverse with compression and long axis through the clot',
    annotate: 'Vein + level, e.g. RT AX V THROMBUS / PICC',
    onScreen: [
      'The vein not compressing (transverse), with the artery deforming to show you pressed enough.',
      'Long axis showing where the clot ends, with color in the open lumen beyond it.',
      'Any catheter (PICC or port line) inside the vein.',
    ],
    settings: [...COMPRESS_SETTINGS.slice(0, 3), 'Gentle pressure only once clot is seen.', 'Low color scale to show flow around a partly blocking clot.'],
    measure: ['Note which veins are involved and where the clot starts and ends; measure its length if your protocol asks.'],
    normal: [
      'Not applicable. Acute clot: vein distended, low-level echoes, soft. Chronic: vein small, bright, thick irregular walls, often with partial flow.',
      'A catheter shows as two bright parallel lines in long axis and a small bright ring in cross-section.',
    ],
    mistakes: [
      'Calling the bright catheter lines a clot, or missing clot wrapped around the catheter.',
      'Not documenting the upper end of the clot and whether it reaches the subclavian or IJV.',
      'Calling acute vs chronic with certainty. Describe what you see and let the interpreting physician decide.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 3.2, annotation: 'RT AX V PICC', layout: 'dual', dualLabels: ['TRV, with compression', 'LONG: clot end'],
      color: { box: [-1.9, 0.8, 1.9, 2.4] },
      shapes: [
        ...skin(0.75), muscle(2.6),
        { kind: 'ellipse', c: [-0.7, 1.75], r: [0.36, 0.27], echo: 0.02, wall: { echo: 1.0, width: 0.08 }, flow: { dir: 1 }, side: 'L' },
        { kind: 'ellipse', c: [0.55, 1.5], r: [0.62, 0.5], echo: 0.24, texture: 'fine', wall: { echo: 0.75, width: 0.05 }, side: 'L' },
        { kind: 'ellipse', c: [0.4, 1.35], r: [0.08, 0.08], echo: 0.05, wall: { echo: 1.35, width: 0.05 }, side: 'L' },
        { kind: 'tube', pts: [[-2.2, 1.45], [2.2, 1.55]], radius: 0.45, echo: 0.02, wall: { echo: 0.75, width: 0.05 }, flow: { dir: -1 }, side: 'R' },
        { kind: 'tube', pts: [[-0.3, 1.49], [2.2, 1.55]], radius: 0.43, echo: 0.24, texture: 'fine', side: 'R' },
        { kind: 'tube', pts: [[-2.2, 1.37], [2.2, 1.43]], radius: 0.025, echo: 1.35, side: 'R' },
        { kind: 'tube', pts: [[-2.2, 1.53], [2.2, 1.59]], radius: 0.025, echo: 1.35, side: 'R' },
      ],
      callouts: [
        { at: [0.85, 1.75], text: 'Vein filled with echoes, does not compress', side: 'L', tone: 'amber' },
        { at: [0.4, 1.12], text: 'Catheter: small bright ring', side: 'L' },
        { at: [-0.7, 1.75], text: 'Artery deforms: pressure is adequate', side: 'L' },
        { at: [-0.3, 1.9], text: 'Upper end of the clot: document where it stops', side: 'R', tone: 'amber' },
        { at: [-1.1, 1.1], text: 'Catheter: two bright parallel lines', side: 'R' },
      ],
    },
    basis: BASIS,
  },
};
