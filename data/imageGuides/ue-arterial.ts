import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Upper extremity arterial duplex. Long-axis views: proximal (toward the
 * heart) on screen left, so arterial flow runs left to right. The colour box
 * and gate are steered left (−25°) and the artery is heel-toed so it rises to
 * the right; that keeps the angle at 60° or less and shows arterial flow red.
 */

const skin = (fat = 0.5): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.08, echo: 1.0 },
  { kind: 'layer', top: 0.08, bottom: fat, echo: 0.26, texture: 'coarse' },
];
const muscle = (top: number | Pt[], bottom: number | Pt[], grain = 8): Shape => ({ kind: 'layer', top, bottom, echo: 0.36, texture: 'striated', grain });
const artery = (pts: Pt[], radius: number | number[], side?: 'L' | 'R'): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 1.0, width: 0.07 }, flow: { dir: 1 }, side });
const vein = (pts: Pt[], radius: number | number[], side?: 'L' | 'R'): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 0.6, width: 0.04 }, flow: { dir: -1 }, side });
/** Bone cortex: a bright line with a shadow behind it. */
const bone = (top: Pt[]): Shape => ({ kind: 'layer', top, bottom: top.map(([x, y]) => [x, y + 0.14] as Pt), echo: 1.25, shadow: 0.92 });

const DUPLEX_SETTINGS = [
  'Arterial preset; depth so the artery sits in the upper half of the image.',
  'Colour box steered with the artery; scale set so the lumen fills without aliasing.',
  'Small gate in the centre of the lumen; angle cursor parallel to the wall, 60° or less.',
  'Sweep speed showing 3–4 beats; baseline low so the reverse component is not cut off.',
];
const BASIS = 'Follows common upper extremity arterial duplex practice (IAC vascular testing standards). Follow your department\'s protocol.';

export const UE_ARTERIAL_GUIDES: Record<string, ImageGuide> = {
  'ue-arterial-1': {
    view: 'Worksheet: systolic pressure in both arms',
    annotate: 'RT BRACH ___ / LT BRACH ___ mmHg',
    onScreen: [
      'Right and left brachial systolic pressures, taken the same way.',
      'The difference between the arms, and which side is lower.',
      'Waveform shape at each brachial artery, if your lab records it.',
    ],
    settings: [
      'Patient supine and rested for 5–10 minutes.',
      'Cuff sized to the arm; Doppler probe over the brachial (or radial) artery at 45–60°.',
      'Pressure = first return of the Doppler signal as the cuff deflates slowly.',
    ],
    measure: ['Systolic pressure in each arm; subtract the lower from the higher.'],
    normal: [
      'Both arms within a few mmHg of each other.',
      'A difference over 15 mmHg can suggest subclavian or innominate narrowing on the lower side. Report it and image that subclavian and vertebral carefully.',
    ],
    mistakes: [
      'Measuring only one arm: the difference is the finding.',
      'Deflating too fast, which under-reads the pressure.',
      'Wrong cuff size: too small reads falsely high.',
    ],
    scene: {
      probe: 'linear', depth: 4, annotation: 'BRACHIAL PRESSURES', layout: 'table', shapes: [],
      table: {
        title: 'Brachial systolic pressures (example)',
        header: ['', 'Right', 'Left'],
        rows: [
          ['Brachial (mmHg)', '136', '112'],
          ['Difference', '24 mmHg', ''],
          ['Lower side', '', 'Left'],
          ['Brachial waveform', 'Triphasic', 'Monophasic'],
        ],
      },
      callouts: [
        { row: 0, text: 'Both arms, same cuff and method' },
        { row: 1, text: 'Difference >15 mmHg: report it', tone: 'amber' },
        { row: 3, text: 'Damped waveform on the low side fits a proximal narrowing: scan that subclavian and vertebral', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'ue-arterial-2': {
    view: 'Long axis of the subclavian artery, below the clavicle, with colour and spectral Doppler',
    annotate: 'RT SUBCLAV',
    onScreen: [
      'Subclavian artery in long axis, filling with colour.',
      'Gate in the lumen with the angle cursor parallel to the wall.',
      'Spectral trace showing 3–4 beats with PSV measured.',
    ],
    settings: [
      'Curved probe for depth below the clavicle (or linear above the clavicle in thin patients).',
      ...DUPLEX_SETTINGS.slice(1),
      'Head turned away from the side you are scanning.',
    ],
    measure: ['PSV at the proximal and mid subclavian. Note the waveform shape.'],
    normal: [
      'Triphasic waveform: sharp systolic peak, brief reverse flow, small forward wave.',
      'Colour fills the lumen wall to wall.',
    ],
    mistakes: [
      'Mistaking the subclavian vein for the artery: the vein is beside it, flows the other way and has a phasic, non-pulsatile signal.',
      'Angle over 60°: the PSV reads falsely high.',
      'Skipping the origin: proximal subclavian is where narrowing is most common. Look from above the clavicle too.',
    ],
    scene: {
      probe: 'curved', depth: 7, annotation: 'RT SUBCLAV',
      shapes: [
        ...skin(0.7),
        muscle(0.7, 1.9, 6),
        { kind: 'layer', top: 1.9, bottom: 1.98, echo: 0.9 },
        muscle(1.98, 2.6, 6),
        vein([[-7, 3.45], [7, 1.75]], 0.42),
        artery([[-7, 4.45], [7, 2.65]], 0.38),
        { kind: 'layer', top: [[-7, 6.0], [7, 5.1]], bottom: [[-7, 6.15], [7, 5.25]], echo: 1.1 },
        { kind: 'layer', top: [[-7, 6.15], [7, 5.25]], bottom: 99, echo: 0.22, texture: 'coarse' },
      ],
      color: { box: [-4.4, 2.4, 0.4, 5.0] },
      gate: { at: [-3.5, 3.95], vessel: -7 },
      spectral: { wave: 'triphasic', peak: 105, beats: 3, marks: [{ t: 1.1, label: 'PSV' }] },
      readouts: ['PSV 105', 'cm/s', '∠ 60°'],
      callouts: [
        { at: [-0.8, 1.3], text: 'Pectoralis muscles' },
        { at: [3.6, 2.2], text: 'Subclavian vein: beside the artery, flows the other way' },
        { at: [1.6, 3.4], text: 'Subclavian artery' },
        { at: [-1.2, 5.75], text: 'Pleura: bright line deep to the vessels' },
        { spec: [1.1], text: 'Measure PSV at the peak', tone: 'amber' },
        { spec: [1.33, -16], text: 'Brief reverse flow = triphasic (normal)' },
      ],
    },
    basis: BASIS,
  },

  'ue-arterial-3': {
    view: 'Long axis of the axillary artery in the axilla, with spectral Doppler',
    annotate: 'RT AXILLARY A',
    onScreen: ['Axillary artery in long axis with colour.', 'Gate mid-lumen, angle cursor parallel to the wall.', 'Spectral trace with PSV measured.'],
    settings: ['Arm abducted about 90°, palm up; probe high in the axilla.', ...DUPLEX_SETTINGS.slice(1)],
    measure: ['PSV in the axillary artery. Note the waveform shape.'],
    normal: ['Triphasic (sometimes biphasic) waveform with a sharp upstroke.', 'Colour fills the lumen; no focal aliasing.'],
    mistakes: [
      'Gate in the axillary vein, which sits beside the artery.',
      'Not tracking continuously from the subclavian, so a short narrowing is skipped.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'RT AXILLARY A',
      shapes: [
        ...skin(0.55),
        muscle(0.55, [[-2, 1.15], [2, 0.95]], 10),
        vein([[-2, 1.35], [2, 1.0]], 0.22),
        artery([[-2, 2.05], [2, 1.6]], 0.26),
        { kind: 'tube', pts: [[-2, 2.6], [2, 2.25]], radius: 0.12, echo: 0.55, texture: 'fibrillar', grain: -6 },
      ],
      color: { box: [-0.7, 0.75, 1.0, 2.5], steer: -25 },
      gate: { at: [0.2, 1.84], vessel: -6, steer: -25 },
      spectral: { wave: 'triphasic', peak: 85, beats: 3, marks: [{ t: 1.1, label: 'PSV' }] },
      readouts: ['PSV 85', 'cm/s', '∠ 60°'],
      callouts: [
        { at: [-1.5, 1.28], text: 'Axillary vein' },
        { at: [-1.5, 2.0], text: 'Axillary artery' },
        { at: [-1.4, 2.58], text: 'Brachial plexus cord: bright, fibrillar' },
        { at: [0.65, 1.8], text: 'Gate mid-lumen, cursor parallel to the wall', tone: 'amber' },
        { spec: [1.1], text: 'PSV at the peak', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'ue-arterial-4': {
    view: 'Long axis of the brachial artery at proximal, mid and distal upper arm',
    annotate: 'RT BRACH PROX / MID / DIST',
    onScreen: [
      'Brachial artery in long axis with colour at each level.',
      'One spectral image per level, each labelled, with PSV measured.',
    ],
    settings: ['Probe on the medial upper arm, in the groove between biceps and triceps.', ...DUPLEX_SETTINGS.slice(1)],
    measure: ['PSV at proximal, mid and distal brachial.'],
    normal: [
      'Triphasic waveform at every level, with similar PSVs down the arm.',
      'A sudden jump in PSV at one level, or a change to monophasic, is a finding to report.',
    ],
    mistakes: [
      'Putting the gate in a paired brachial vein, which runs right beside the artery.',
      'Missing a high brachial bifurcation: if you see two arteries in the upper arm, follow both and report it.',
      'After a catheter through the brachial artery: not checking the puncture site for a pseudoaneurysm or AV fistula.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'RT BRACH MID',
      shapes: [
        ...skin(0.45),
        muscle(0.45, [[-2, 0.95], [2, 0.75]], 6),
        vein([[-2, 1.08], [2, 0.82]], 0.1),
        artery([[-2, 1.55], [2, 1.1]], 0.22),
        vein([[-2, 1.98], [2, 1.55]], 0.11),
        muscle([[-2, 2.2], [2, 1.85]], 3, 4),
        bone([[-2, 2.75], [2, 2.6]]),
      ],
      color: { box: [-0.7, 0.5, 1.0, 2.1], steer: -25 },
      gate: { at: [0.2, 1.31], vessel: -6, steer: -25 },
      spectral: { wave: 'triphasic', peak: 72, beats: 3, marks: [{ t: 1.1, label: 'PSV' }] },
      readouts: ['PROX 78', 'MID 72', 'DIST 66', 'cm/s'],
      callouts: [
        { at: [-1.5, 0.65], text: 'Biceps muscle' },
        { at: [-1.5, 1.5], text: 'Brachial artery' },
        { at: [-1.5, 1.95], text: 'Paired brachial veins on either side: keep the gate out of them' },
        { at: [-1.0, 2.75], text: 'Humerus: bright line with shadow' },
        { spec: [1.1], text: 'Measure PSV at each level; similar values down the arm', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'ue-arterial-5': {
    view: 'Long axis of the radial artery at the proximal forearm and at the wrist',
    annotate: 'RT RADIAL PROX / WRIST',
    onScreen: [
      'Radial artery in long axis with colour, at the proximal forearm and at the wrist.',
      'Spectral trace with PSV at each level.',
    ],
    settings: [
      'Small-parts or arterial preset; shallow depth (2–3 cm) and plenty of gel at the wrist.',
      'Light probe pressure: the radial is easy to squash flat.',
      ...DUPLEX_SETTINGS.slice(1, 3),
    ],
    measure: ['PSV at proximal radial and at the wrist.'],
    normal: ['Triphasic or biphasic waveform with a sharp upstroke at both levels.', 'Colour fills the artery down to the wrist.'],
    mistakes: [
      'Pressing too hard, which compresses the artery and changes the waveform.',
      'Depth too deep, so the tiny artery is a few pixels high.',
      'Calling the radial occluded without checking with low scale and power Doppler. If truly absent, report it: it matters for dialysis access and bypass planning.',
    ],
    scene: {
      probe: 'linear', depth: 2, width: 3, annotation: 'RT RADIAL WRIST',
      shapes: [
        ...skin(0.3),
        artery([[-1.5, 0.7], [1.5, 0.42]], 0.11),
        { kind: 'layer', top: [[-1.5, 0.82], [1.5, 0.66]], bottom: [[-1.5, 1.2], [1.5, 1.04]], echo: 0.36, texture: 'striated', grain: 4 },
        bone([[-1.5, 1.3], [-0.5, 1.22], [1.5, 1.12]]),
      ],
      color: { box: [-0.5, 0.25, 0.7, 0.95], steer: -25 },
      gate: { at: [0.1, 0.55], vessel: -5, steer: -25 },
      spectral: { wave: 'triphasic', peak: 55, beats: 3, marks: [{ t: 1.1, label: 'PSV' }] },
      readouts: ['PROX 62', 'WRIST 55', 'cm/s'],
      callouts: [
        { at: [-1.1, 0.62], text: 'Radial artery: just under the skin' },
        { at: [-1.1, 1.0], text: 'Pronator quadratus muscle' },
        { at: [-0.9, 1.4], text: 'Radius: bright line with shadow' },
        { spec: [1.1], text: 'PSV with a sharp upstroke', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'ue-arterial-6': {
    view: 'Long axis of the ulnar artery at the proximal forearm and at the wrist',
    annotate: 'RT ULNAR PROX / WRIST',
    onScreen: [
      'Ulnar artery in long axis with colour, at the proximal forearm and at the wrist.',
      'Spectral trace with PSV at each level.',
    ],
    settings: [
      'Proximal forearm: the ulnar runs deep under the flexor muscles; increase depth to about 3 cm.',
      'At the wrist it is superficial, next to the ulnar nerve on its medial side.',
      ...DUPLEX_SETTINGS.slice(1, 3),
    ],
    measure: ['PSV at proximal ulnar and at the wrist.'],
    normal: ['Triphasic or biphasic waveform with a sharp upstroke at both levels.', 'PSVs similar to the radial on the same arm.'],
    mistakes: [
      'Losing the ulnar where it dives deep just below the elbow: follow it in short axis first, then turn to long axis.',
      'Mistaking the ulnar nerve for a clotted artery: the nerve has a fibrillar pattern and no flow.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'RT ULNAR PROX',
      shapes: [
        ...skin(0.4),
        muscle(0.4, [[-2, 1.15], [2, 1.0]], 8),
        { kind: 'layer', top: [[-2, 1.15], [2, 1.0]], bottom: [[-2, 1.22], [2, 1.07]], echo: 0.9 },
        muscle([[-2, 1.22], [2, 1.07]], 3, 6),
        vein([[-2, 1.45], [2, 1.2]], 0.08),
        artery([[-2, 1.85], [2, 1.45]], 0.16),
        bone([[-2, 2.7], [2, 2.5]]),
      ],
      color: { box: [-0.7, 0.9, 1.0, 2.25], steer: -25 },
      gate: { at: [0.2, 1.63], vessel: -6, steer: -25 },
      spectral: { wave: 'triphasic', peak: 58, beats: 3, marks: [{ t: 1.1, label: 'PSV' }] },
      readouts: ['PROX 58', 'WRIST 52', 'cm/s'],
      callouts: [
        { at: [-1.4, 0.7], text: 'Superficial flexor muscles' },
        { at: [-1.5, 1.82], text: 'Ulnar artery: deep at this level' },
        { at: [-0.9, 2.62], text: 'Ulna: bright line with shadow' },
        { at: [0.75, 1.55], text: 'Gate mid-lumen, angle 60° or less', tone: 'amber' },
        { spec: [1.1], text: 'PSV at the peak', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'ue-arterial-7': {
    view: 'Long axis through the narrowing: grayscale, colour and spectral Doppler',
    annotate: 'Artery + level, e.g. LT SUBCLAV STEN',
    onScreen: [
      'The plaque or narrowing in grayscale.',
      'Colour showing aliasing (mosaic) at the jet.',
      'Spectral at the highest velocity in the jet, plus a spectral 2–4 cm upstream in normal artery.',
      'A waveform just past the narrowing.',
    ],
    settings: [
      'Raise the colour scale until only the jet aliases; this points you to the peak.',
      'Walk the gate through the narrowing to find the highest PSV.',
      'Keep the angle 60° or less and the cursor parallel to the jet.',
      'Raise the spectral scale so the peak is not cut off.',
    ],
    measure: [
      'PSV in the jet and PSV in normal artery just upstream.',
      'Ratio = PSV in the jet ÷ PSV upstream.',
    ],
    normal: [
      'Not applicable. A PSV ratio of 2 or more is commonly used to suggest a 50% or greater narrowing. Follow your department\'s criteria.',
      'Past a significant narrowing the waveform turns monophasic with a slow upstroke.',
    ],
    mistakes: [
      'Measuring only the jet: without the upstream PSV there is no ratio.',
      'Taking the PSV at the first aliasing instead of the highest point.',
      'Angle over 60°, which inflates the velocity.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'LT SUBCLAV STEN',
      shapes: [
        ...skin(0.4),
        muscle(0.4, [[-2, 1.0], [2, 0.8]], 6),
        { kind: 'ellipse', c: [-0.05, 1.0], r: [0.55, 0.2], rot: -6, echo: 0.75, texture: 'coarse' },
        { kind: 'ellipse', c: [0.05, 1.53], r: [0.6, 0.15], rot: -6, echo: 0.65, texture: 'coarse', shadow: 0.35 },
        artery([[-2, 1.48], [-0.55, 1.32], [0, 1.27], [0.55, 1.2], [2, 1.05]], [0.27, 0.27, 0.1, 0.27, 0.3]),
        { kind: 'tube', pts: [[-0.1, 1.27], [0.9, 1.15]], radius: [0.08, 0.22], echo: 0.02, flow: { dir: 1, mosaic: true } },
      ],
      color: { box: [-0.9, 0.6, 1.0, 2.0], steer: -25 },
      gate: { at: [0.1, 1.26], vessel: -6, steer: -25 },
      spectral: { wave: 'stenosis', peak: 290, low: 45, beats: 3, fill: 'broad', marks: [{ t: 1.12, label: 'PSV' }] },
      readouts: ['UP 95', 'JET 290', 'cm/s', 'Ratio 3.1'],
      callouts: [
        { at: [-1.6, 1.46], text: 'Normal artery upstream: measure PSV here too', tone: 'amber' },
        { at: [-0.25, 0.92], text: 'Plaque narrowing the lumen' },
        { at: [0.6, 1.62], text: 'Colour aliasing (mosaic) at the jet' },
        { spec: [1.12], text: 'Highest PSV in the jet', tone: 'amber' },
        { spec: [2.2, 110], text: 'Spectral broadening fills the window' },
      ],
    },
    basis: 'PSV ratio ≥2 is a commonly used threshold for ≥50% arterial narrowing; criteria vary by lab. Follow your department\'s protocol.',
  },

  'ue-arterial-8': {
    view: 'Sac next to the artery with colour Doppler, plus the neck',
    annotate: 'RT BRACH PSA',
    onScreen: [
      'The sac in grayscale and with colour showing swirling red-blue flow ("yin-yang").',
      'The neck connecting the sac to the artery.',
      'Spectral at the neck (to-and-fro flow), on a separate image.',
    ],
    settings: [
      'Colour scale lowered enough to fill the sac.',
      'Colour box covering the artery, neck and the whole sac.',
      'Sweep the whole puncture site in two planes.',
    ],
    measure: ['Sac in two dimensions (largest), neck length and width.', 'Distance from the skin to the sac, if your lab asks.'],
    normal: [
      'Not applicable. Yin-yang colour in a sac with a neck to the artery can suggest a pseudoaneurysm. Report size, neck and location.',
      'At the neck: flow into the sac in systole and out in diastole (to-and-fro).',
    ],
    mistakes: [
      'Calling a haematoma a pseudoaneurysm: a haematoma has no colour flow inside.',
      'Not finding the neck: its length and width matter for treatment.',
      'Missing an AV fistula next to the puncture: look for a vein with pulsatile, high-velocity flow.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 4, annotation: 'RT BRACH PSA',
      shapes: [
        ...skin(0.5),
        { kind: 'ellipse', c: [0.2, 1.5], r: [1.25, 0.95], echo: 0.22, texture: 'fine' },
        { kind: 'ellipse', c: [0.2, 1.45], r: [0.95, 0.75], echo: 0.02, flow: { dir: 1, swirl: true } },
        { kind: 'tube', pts: [[0.15, 2.18], [0.05, 2.75]], radius: 0.09, echo: 0.02, flow: { dir: 1, mosaic: true } },
        artery([[-2, 3.05], [2, 2.85]], 0.26),
      ],
      color: { box: [-1.3, 0.4, 1.6, 3.35] },
      calipers: [
        { a: [-0.75, 1.45], b: [1.15, 1.45], label: 'L' },
        { a: [0.2, 0.7], b: [0.2, 2.2], label: 'AP' },
      ],
      readouts: ['SAC 1.9 × 1.5 cm', 'NECK 0.6 cm long'],
      callouts: [
        { at: [-0.4, 1.15], text: 'Swirling red and blue flow in the sac ("yin-yang")', tone: 'amber' },
        { at: [0.45, 2.48], text: 'Neck: narrow channel from artery to sac', tone: 'amber' },
        { at: [-1.5, 3.02], text: 'Brachial artery' },
        { at: [1.1, 0.88], text: 'Clot around the sac edge (no colour)' },
      ],
    },
    basis: 'Follows common practice for post-catheterization pseudoaneurysm imaging. Follow your department\'s protocol.',
  },
};
