import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Dialysis access surveillance, shown on a left upper-arm (brachiocephalic)
 * fistula. Long-axis views with the heart toward screen left: the inflow
 * artery flows left to right into the anastomosis, and the fistula vein flows
 * back right to left. Colour shows direction relative to the beam, so the
 * same vessel can be red in one view and blue in another.
 */

const skin = (fat = 0.3): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.08, echo: 1.0 },
  { kind: 'layer', top: 0.08, bottom: fat, echo: 0.26, texture: 'coarse' },
];
const muscle = (top: number | Pt[], bottom: number | Pt[], grain = 6, side?: 'L' | 'R'): Shape => ({ kind: 'layer', top, bottom, echo: 0.36, texture: 'striated', grain, side });
const artery = (pts: Pt[], radius: number | number[], dir: 1 | -1 = 1, side?: 'L' | 'R'): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 1.0, width: 0.07 }, flow: { dir }, side });
const vein = (pts: Pt[], radius: number | number[], dir: 1 | -1 = 1, side?: 'L' | 'R'): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 0.7, width: 0.05 }, flow: { dir }, side });

const ACCESS_SETTINGS = [
  'Lots of gel and very light probe pressure: the fistula vein is superficial and easy to squash.',
  'Colour scale high (often 50–80 cm/s or more): access flow is fast and aliases at low scales.',
  'Gate mid-lumen; angle 60° or less with the cursor parallel to the flow.',
];
const BASIS = 'Follows common dialysis access duplex practice (IAC vascular testing standards; KDOQI vascular access guideline). Criteria vary between labs. Follow your department\'s protocol.';
const RATIO_NOTE = 'A PSV ratio of 2 or more compared with 2 cm upstream is commonly used to suggest a 50% or greater narrowing; many labs use 3 or more at the arterial anastomosis. Follow your department\'s criteria.';

export const AV_FISTULA_GRAFT_GUIDES: Record<string, ImageGuide> = {
  'av-fistula-graft-1': {
    view: 'Long axis of the feeding (inflow) artery a few cm before the anastomosis, with spectral Doppler',
    annotate: 'LT BRACH A INFLOW',
    onScreen: ['Inflow artery in long axis with colour.', 'Spectral trace with PSV and EDV measured.'],
    settings: [
      'Arm resting on a pillow, slightly abducted, palm up.',
      'Spectral scale high enough that the peak is not cut off.',
      ...ACCESS_SETTINGS.slice(2),
    ],
    measure: ['PSV and EDV in the inflow artery, 2–5 cm before the anastomosis.'],
    normal: [
      'Low-resistance waveform: high flow all through diastole, no reverse flow. This is expected when the artery feeds a fistula.',
      'A high-resistance (triphasic) waveform in an inflow artery can suggest poor flow through the access. Report it.',
    ],
    mistakes: [
      'Calling the low-resistance waveform abnormal: in an artery feeding a working fistula it is normal.',
      'Measuring at the anastomosis instead of upstream: you need a "before" value for ratios.',
      'Not comparing with the prior study: a change over time matters more than one number.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'LT BRACH A INFLOW',
      shapes: [
        ...skin(0.45),
        muscle(0.45, [[-2, 1.0], [2, 0.8]]),
        vein([[-2, 1.12], [2, 0.88]], 0.1, -1),
        artery([[-2, 1.6], [2, 1.2]], 0.28),
        muscle([[-2, 2.0], [2, 1.65]], 3, 4),
      ],
      color: { box: [-0.7, 0.55, 1.0, 2.15], steer: -25 },
      gate: { at: [0.2, 1.38], vessel: -6, steer: -25 },
      spectral: { wave: 'lowres', peak: 150, low: 65, beats: 3, marks: [{ t: 1.12, label: 'PSV' }, { t: 1.95, label: 'EDV' }] },
      readouts: ['PSV 150', 'EDV 65', 'cm/s'],
      callouts: [
        { at: [-1.5, 1.55], text: 'Brachial artery feeding the fistula' },
        { at: [-1.5, 1.05], text: 'Brachial vein' },
        { spec: [1.12], text: 'PSV', tone: 'amber' },
        { spec: [1.95], text: 'EDV: high diastolic flow (low resistance) is expected', tone: 'amber' },
        { spec: [2.55, 0], text: 'No reverse flow, unlike a resting arm artery' },
      ],
    },
    basis: BASIS,
  },

  'av-fistula-graft-2': {
    view: 'Long axis through the anastomosis with colour, artery and vein both in view',
    annotate: 'LT AVF ANAST',
    onScreen: ['Inflow artery, the anastomosis and the first few cm of the fistula vein in one image.', 'Colour filling the whole connection.'],
    settings: [
      'Find the anastomosis in short axis first, then turn to long axis to show artery and vein together.',
      ...ACCESS_SETTINGS.slice(0, 2),
      'Colour box wide enough to include the first 5 cm of vein (the juxta-anastomotic segment).',
    ],
    measure: ['No measurement on this image; note anastomosis type (end-to-side or side-to-side).'],
    normal: [
      'Colour fills artery, anastomosis and vein; some turbulence (mosaic) right at the anastomosis is expected.',
      'Vein lumen even in width just past the anastomosis.',
    ],
    mistakes: [
      'Only showing the anastomosis: the first 5 cm of vein past it is the most common place for narrowing in a native fistula.',
      'Calling the expected mosaic at the anastomosis a narrowing without a PSV ratio.',
      'Assuming red = artery: colour shows direction relative to the beam.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'LT AVF ANAST',
      shapes: [
        ...skin(0.3),
        muscle([[-2, 1.4], [2, 1.5]], [[-2, 1.62], [2, 1.85]], 4),
        muscle([[-2, 2.45], [2, 2.75]], 3, 4),
        artery([[-2, 1.85], [2, 2.25]], 0.24, -1),
        vein([[0.75, 1.98], [0.35, 1.45], [-0.3, 0.95], [-1.1, 0.72], [-2, 0.66]], [0.2, 0.28, 0.33, 0.35, 0.35], 1),
        { kind: 'ellipse', c: [0.6, 1.88], r: [0.32, 0.2], rot: 40, echo: 0.02, flow: { dir: 1, mosaic: true } },
      ],
      color: { box: [-2, 0.35, 2, 2.6] },
      callouts: [
        { at: [-1.6, 1.88], text: 'Brachial artery (blue here: flowing away from the beam)' },
        { at: [0.75, 1.55], text: 'Anastomosis: some mosaic turbulence is expected', tone: 'amber' },
        { at: [-0.4, 0.95], text: 'Juxta-anastomotic vein: first 5 cm, check it closely', tone: 'amber' },
        { at: [-1.6, 0.68], text: 'Fistula (cephalic) vein heading toward the shoulder' },
      ],
    },
    basis: BASIS,
  },

  'av-fistula-graft-3': {
    view: 'Long axis through the anastomosis with the gate at the highest velocity',
    annotate: 'LT AVF ANAST',
    onScreen: ['Gate in the anastomosis with the angle cursor along the flow.', 'Spectral trace with PSV measured.'],
    settings: [
      'Walk the gate through the anastomosis to find the highest PSV.',
      'Spectral scale high (often 300–500 cm/s); baseline low.',
      ...ACCESS_SETTINGS.slice(2),
    ],
    measure: ['PSV at the anastomosis, and PSV in the inflow artery 2 cm upstream for the ratio.'],
    normal: [
      'High-velocity, low-resistance, turbulent flow with spectral broadening. This is expected here.',
      RATIO_NOTE,
    ],
    mistakes: [
      'Gate in the artery before the anastomosis, missing the peak.',
      'Angle cursor along the artery instead of along the jet into the vein.',
      'Scale too low: the peak wraps around (aliases) and cannot be measured.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'LT AVF ANAST',
      shapes: [
        ...skin(0.3),
        muscle([[-2, 1.4], [2, 1.5]], [[-2, 1.62], [2, 1.85]], 4),
        muscle([[-2, 2.45], [2, 2.75]], 3, 4),
        artery([[-2, 1.85], [2, 2.25]], 0.24, -1),
        vein([[0.75, 1.98], [0.35, 1.45], [-0.3, 0.95], [-1.1, 0.72], [-2, 0.66]], [0.2, 0.28, 0.33, 0.35, 0.35], 1),
        { kind: 'ellipse', c: [0.6, 1.88], r: [0.32, 0.2], rot: 40, echo: 0.02, flow: { dir: 1, mosaic: true } },
      ],
      color: { box: [-1.0, 0.35, 1.6, 2.6] },
      gate: { at: [0.45, 1.6], vessel: 50 },
      spectral: { wave: 'fistula', peak: 320, low: 150, beats: 3, fill: 'broad', marks: [{ t: 1.12, label: 'PSV' }] },
      readouts: ['PSV 320', 'cm/s', '∠ 40°'],
      callouts: [
        { at: [0.95, 1.4], text: 'Gate at the anastomosis; cursor along the jet', tone: 'amber' },
        { at: [-1.6, 1.88], text: 'Inflow artery: measure PSV 2 cm upstream too' },
        { spec: [1.12], text: 'PSV at the anastomosis', tone: 'amber' },
        { spec: [1.7], text: 'High flow through diastole, broadened spectrum: expected' },
      ],
    },
    basis: BASIS,
  },

  'av-fistula-graft-4': {
    view: 'Long axis of the fistula vein, sampled every 5–10 cm along its length',
    annotate: 'LT AVF BODY 5 CM / 10 CM / 15 CM',
    onScreen: [
      'Fistula vein in long axis with colour at each level, labelled by distance from the anastomosis.',
      'Spectral trace with PSV at each level.',
      'Diameter and depth from skin (for maturity checks).',
    ],
    settings: [
      ...ACCESS_SETTINGS,
      'Sweep the whole length in colour first; image any spot that aliases or changes calibre.',
    ],
    measure: [
      'PSV every 5–10 cm.',
      'Inner diameter, and depth from skin to the top wall of the vein.',
    ],
    normal: [
      'Colour fills the vein evenly; PSVs similar from level to level.',
      'Maturity "rule of 6s" (KDOQI): diameter about 6 mm or more, depth about 6 mm or less, flow about 600 mL/min or more.',
    ],
    mistakes: [
      'Pressing too hard, which narrows the vein and raises the PSV.',
      'Not labelling the distance from the anastomosis, so a narrowing cannot be found again.',
      'Missing a side branch that steals flow from the main vein: report large branches.',
    ],
    scene: {
      probe: 'linear', depth: 2.5, width: 4, annotation: 'LT AVF BODY 10 CM',
      shapes: [
        ...skin(0.22),
        vein([[-2, 0.52], [2, 0.92]], 0.36, 1),
        muscle([[-2, 1.15], [2, 1.5]], 2.5, 6),
      ],
      color: { box: [-1.0, 0.1, 0.7, 1.4], steer: 25 },
      gate: { at: [-0.2, 0.7], vessel: 6, steer: 25 },
      calipers: [
        { a: [-1.5, 0], b: [-1.5, 0.21], label: 'Depth' },
        { a: [1.2, 0.48], b: [1.2, 1.16], label: 'D' },
      ],
      spectral: { wave: 'fistula', peak: 190, low: 95, beats: 3, fill: 'broad', marks: [{ t: 1.12, label: 'PSV' }] },
      readouts: ['5 cm 205', '10 cm 190', '15 cm 180', 'D 6.8 mm', 'Dep 2 mm'],
      callouts: [
        { at: [-1.75, 0.1], text: 'Depth: skin to top wall of the vein', tone: 'amber' },
        { at: [1.55, 0.8], text: 'Diameter: inner wall to inner wall', tone: 'amber' },
        { at: [-1.4, 0.75], text: 'Fistula vein: colour fills it evenly' },
        { spec: [1.12], text: 'PSV at this level', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'av-fistula-graft-5': {
    view: 'Long axis through the narrowing: grayscale, colour and spectral Doppler',
    annotate: 'LT AVF STEN __ CM FROM ANAST',
    onScreen: [
      'The narrowed segment in grayscale, with residual lumen diameter.',
      'Colour aliasing at the jet.',
      'Spectral at the jet and 2 cm upstream; the location in cm from the anastomosis.',
    ],
    settings: [
      'Raise the colour scale until only the jet aliases.',
      'Walk the gate through the narrowing to the highest PSV.',
      ...ACCESS_SETTINGS.slice(2),
    ],
    measure: [
      'PSV in the jet and PSV 2 cm upstream; ratio = jet ÷ upstream.',
      'Residual lumen diameter at the tightest point, and the normal diameter beside it.',
    ],
    normal: ['Not applicable.', RATIO_NOTE],
    mistakes: [
      'Probe pressure creating a fake narrowing: lift off and look again.',
      'Measuring the jet PSV without the upstream PSV.',
      'Not giving the location in cm from the anastomosis (or from a landmark like the elbow crease).',
    ],
    scene: {
      probe: 'linear', depth: 2.5, width: 4, annotation: 'LT AVF STEN 4 CM',
      shapes: [
        ...skin(0.22),
        { kind: 'ellipse', c: [0.05, 0.47], r: [0.6, 0.16], rot: 6, echo: 0.7, texture: 'coarse' },
        { kind: 'ellipse', c: [0.0, 1.12], r: [0.6, 0.15], rot: 6, echo: 0.65, texture: 'coarse' },
        vein([[-2, 0.6], [-0.6, 0.74], [0, 0.8], [0.6, 0.86], [2, 1.0]], [0.36, 0.36, 0.11, 0.34, 0.34], 1),
        { kind: 'tube', pts: [[0.05, 0.8], [-1.0, 0.7]], radius: [0.08, 0.26], echo: 0.02, flow: { dir: 1, mosaic: true } },
        muscle([[-2, 1.35], [2, 1.6]], 2.5, 6),
      ],
      color: { box: [-1.1, 0.12, 0.9, 1.4], steer: 25 },
      gate: { at: [-0.05, 0.78], vessel: 6, steer: 25 },
      calipers: [{ a: [0.02, 0.68], b: [0.02, 0.9], label: 'Res' }],
      spectral: { wave: 'stenosis', peak: 620, low: 290, beats: 3, fill: 'broad', marks: [{ t: 1.12, label: 'PSV' }] },
      readouts: ['UP 180', 'JET 620', 'cm/s', 'Ratio 3.4', 'Res 2.2 mm'],
      callouts: [
        { at: [1.6, 0.95], text: 'Upstream vein: measure PSV here (2 cm before)', tone: 'amber' },
        { at: [0.3, 0.42], text: 'Thickened wall narrowing the lumen' },
        { at: [-0.75, 1.0], text: 'Mosaic jet just past the narrowing' },
        { spec: [1.12], text: 'Highest PSV in the jet', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'av-fistula-graft-6': {
    view: 'Long axis of the widened segment, in grayscale and with colour',
    annotate: 'LT AVF ANEURYSM __ CM FROM ANAST',
    onScreen: [
      'The widened segment in grayscale with its largest diameter measured.',
      'The same segment with colour, showing how much of it fills with flow.',
      'Skin thickness over the top of it.',
    ],
    settings: [
      'Very light probe pressure and lots of gel: do not flatten it.',
      'Depth to include the whole back wall.',
      'Colour scale lowered a little so slow flow at the edges fills.',
    ],
    measure: [
      'Largest diameter (outer wall to outer wall), length, and a normal segment for comparison.',
      'Skin thickness over the top, and any clot along the wall.',
    ],
    normal: [
      'Not applicable. Report size, location, clot along the wall, and how thin the skin is over it.',
      'A sac outside the vein wall with a neck and yin-yang colour can suggest a pseudoaneurysm (often at a needle site). Report it separately.',
    ],
    mistakes: [
      'Measuring only in colour: colour bleeds past the wall and hides clot. Measure in grayscale.',
      'Not measuring the skin over it: thin, shiny skin over an aneurysm is a bleeding risk and needs reporting.',
      'Pressing down, which changes its shape and size.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'LT AVF ANEURYSM', layout: 'dual', dualLabels: ['Grayscale', 'Colour'],
      shapes: [
        ...skin(0.25),
        muscle([[-2, 1.5], [2, 1.55]], 3, 6),
        // grayscale side
        { kind: 'tube', pts: [[-2, 0.72], [2, 0.78]], radius: 0.32, echo: 0.02, wall: { echo: 0.7, width: 0.05 }, side: 'L' },
        { kind: 'ellipse', c: [0, 1.32], r: [1.25, 1.05], echo: 0.02, wall: { echo: 0.7, width: 0.05 }, side: 'L' },
        { kind: 'ellipse', c: [0.15, 2.12], r: [0.85, 0.28], echo: 0.3, texture: 'fine', side: 'L' },
        // colour side
        vein([[-2, 0.72], [2, 0.78]], 0.32, -1, 'R'),
        { kind: 'ellipse', c: [0, 1.32], r: [1.25, 1.05], echo: 0.02, wall: { echo: 0.7, width: 0.05 }, flow: { dir: 1, swirl: true }, side: 'R' },
        { kind: 'ellipse', c: [0.15, 2.12], r: [0.85, 0.28], echo: 0.3, texture: 'fine', side: 'R' },
      ],
      color: { box: [-1.8, 0.2, 1.8, 2.6] },
      calipers: [
        { a: [-0.25, 0.27], b: [-0.25, 2.37], label: 'Max D', side: 'L' },
        { a: [0.7, 0], b: [0.7, 0.42], label: 'Skin', side: 'L' },
      ],
      readouts: ['Max D 2.1 cm · Normal segment 0.7 cm · Skin 4 mm'],
      callouts: [
        { at: [-0.6, 1.3], text: 'Largest diameter, outer wall to outer wall', tone: 'amber', side: 'L' },
        { at: [1.05, 0.2], text: 'Skin thickness over the top', tone: 'amber', side: 'L' },
        { at: [0.15, 2.12], text: 'Clot along the back wall: gray, no colour', side: 'L' },
        { at: [-1.6, 0.74], text: 'Normal-width fistula vein', side: 'R' },
        { at: [0.5, 1.2], text: 'Swirling flow fills the open part only', side: 'R' },
      ],
    },
    basis: BASIS,
  },

  'av-fistula-graft-7': {
    view: 'Outflow vein through the cephalic arch where it dives to join the axillary vein, with spectral Doppler',
    annotate: 'LT CEPH ARCH',
    onScreen: [
      'The cephalic vein curving down through the arch into the axillary vein.',
      'Colour through the whole curve.',
      'Spectral in the arch, and in the vein just before it for comparison.',
    ],
    settings: [
      'Probe below the clavicle at the shoulder (deltopectoral groove); rock and angle to follow the curve.',
      'Depth 4–5 cm to include the axillary vein.',
      'Angle cursor parallel to the vein at the gate; it changes along the curve, so reset it each time.',
    ],
    measure: ['PSV in the arch and PSV 2 cm before it; ratio = arch ÷ before.'],
    normal: [
      'Colour fills the curve; pulsatile, high-velocity flow without a focal jump in PSV.',
      'Also check the subclavian vein for phasic flow; flat flow there can suggest a central narrowing. Report it.',
    ],
    mistakes: [
      'Leaving the angle cursor set from the straight part of the vein: on the curve this gives false velocities.',
      'Stopping at the arch: follow the outflow into the axillary and subclavian veins.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 4, annotation: 'LT CEPH ARCH',
      shapes: [
        ...skin(0.4),
        muscle(0.4, 2.3, 10),
        { kind: 'layer', top: 2.3, bottom: 2.38, echo: 0.9 },
        muscle(2.38, 99, 4),
        vein([[2, 0.62], [0.9, 0.68], [0.2, 0.92], [-0.35, 1.38], [-0.75, 2.05], [-1.05, 2.75]], [0.27, 0.27, 0.26, 0.25, 0.25, 0.3], -1),
        vein([[-2, 2.95], [-1.0, 3.0], [2, 3.2]], 0.36, -1),
      ],
      color: { box: [-1.8, 0.3, 1.6, 3.6] },
      gate: { at: [-0.4, 1.45], vessel: -59 },
      spectral: { wave: 'fistula', peak: 140, low: 70, beats: 3, invert: true, fill: 'broad', marks: [{ t: 1.12, label: 'PSV' }] },
      readouts: ['PSV 140', 'cm/s', '∠ 30°'],
      callouts: [
        { at: [1.5, 0.62], text: 'Cephalic vein in the deltopectoral groove' },
        { at: [-0.15, 1.2], text: 'Cephalic arch: tight curve, common place for narrowing', tone: 'amber' },
        { at: [0.9, 3.12], text: 'Axillary vein' },
        { spec: [1.12], text: 'Below baseline: flow away from the probe. Measure PSV here', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'av-fistula-graft-8': {
    view: 'Long axis of a straight brachial artery segment: diameter, then spectral for time-averaged mean velocity',
    annotate: 'LT BRACH A VOL FLOW',
    onScreen: [
      'Brachial artery in long axis with the diameter measured inner wall to inner wall.',
      'Spectral trace with the gate covering the whole lumen and TAMEAN traced over several beats.',
      'Volume flow (mL/min) on the image.',
    ],
    settings: [
      'Straight, non-branching segment a few cm above the elbow, where flow is laminar (not at the anastomosis).',
      'Gate opened to cover the whole lumen, wall to wall.',
      'Angle 60° or less, cursor parallel to the wall.',
      'Trace 3–5 beats and use the time-averaged MEAN velocity (TAMEAN), not the time-averaged peak.',
    ],
    measure: [
      'Diameter, inner wall to inner wall, perpendicular to the artery.',
      'Volume flow = π × (D/2)² × TAMEAN × 60 (mL/min). Most machines calculate it for you.',
    ],
    normal: [
      'About 600 mL/min or more is commonly used for a mature fistula (KDOQI "rule of 6s").',
      'Very high flow (often quoted as above 1.5–2 L/min) can raise concern for heart strain or hand steal. Report it.',
    ],
    mistakes: [
      'Small gate in the middle of the lumen: it samples only the fastest flow and over-reads volume.',
      'Using TAMAX in place of TAMEAN, which over-reads volume.',
      'Measuring diameter in an oblique cut: the error is squared.',
    ],
    scene: {
      probe: 'linear', depth: 3, width: 4, annotation: 'LT BRACH A VOL FLOW',
      shapes: [
        ...skin(0.45),
        muscle(0.45, [[-2, 1.08], [2, 0.88]]),
        artery([[-2, 1.6], [2, 1.2]], 0.275),
        muscle([[-2, 2.05], [2, 1.7]], 3, 4),
      ],
      color: { box: [-0.6, 0.6, 1.1, 2.15], steer: -25 },
      gate: { at: [0.35, 1.37], vessel: -6, steer: -25 },
      calipers: [{ a: [-1.3, 1.255], b: [-1.3, 1.805], label: 'D' }],
      spectral: { wave: 'lowres', peak: 145, low: 65, beats: 3, fill: 'broad', vti: { t0: 1.0, t1: 2.0 } },
      readouts: ['D 5.5 mm', 'TAMEAN', ' 60 cm/s', 'VF 855', ' mL/min'],
      callouts: [
        { at: [-1.65, 1.53], text: 'Diameter: inner wall to inner wall, straight segment', tone: 'amber' },
        { at: [0.8, 1.32], text: 'Gate opened to cover the whole lumen', tone: 'amber' },
        { spec: [1.5], text: 'Trace the whole cycle for the time-averaged mean' },
        { spec: [2.6], text: 'Low-resistance flow feeding the fistula' },
      ],
    },
    basis: 'Volume flow method and "rule of 6s" maturity criteria per KDOQI vascular access guideline and common access duplex practice. Thresholds vary between labs. Follow your department\'s protocol.',
  },
};
