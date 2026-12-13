import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Lower extremity venous reflux study. Patient standing (or steep reverse
 * Trendelenburg). Linear probe. Long-axis views: head on screen left.
 * Transverse views of the right leg: medial on screen right.
 * Spectral: flow toward the heart above the baseline, reflux below it; the
 * time axis is drawn in seconds and the bracket marks the reflux duration.
 */

const vein = (x: number, y: number, rx: number, ry: number, side?: 'L' | 'R', flow = false): Shape => ({ kind: 'ellipse', c: [x, y], r: [rx, ry], echo: 0.02, wall: { echo: 0.8, width: 0.05 }, flow: flow ? { dir: -1 } : undefined, side });
const artery = (x: number, y: number, r: number, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r], echo: 0.02, wall: { echo: 1.0, width: 0.08 }, flow: { dir: 1 }, side });
const flat = (x: number, y: number, w: number, side: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [w, 0.06], echo: 1.0, side });
const tube = (pts: Pt[], radius: number | number[], dir?: 1 | -1, side?: 'L' | 'R'): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 0.8, width: 0.05 }, flow: dir ? { dir } : undefined, side });
const line = (pts: Pt[], radius = 0.04, echo = 1.0, side?: 'L' | 'R'): Shape => ({ kind: 'tube', pts, radius, echo, side });
const skinFat = (fat: number): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.1, echo: 1.0 },
  { kind: 'layer', top: 0.1, bottom: fat, echo: 0.26, texture: 'coarse' },
];

/** "Egyptian eye": saphenous fascia (upper lid) over the GSV, muscular fascia (lower lid) under it. */
function eye(up = 0.82, low = 1.58, h = 1.3): Shape[] {
  const edge = low - 0.1;
  return [
    ...skinFat(9),
    { kind: 'layer', top: [[-3, low - 0.04], [0, low + 0.02], [3, low - 0.04]], bottom: 9, echo: 0.36, texture: 'striated' },
    line([[-3, low - 0.06], [-h, low - 0.02], [0, low], [h, low - 0.02], [3, low - 0.06]], 0.045, 1.1),
    line([[-3, edge], [-h, edge - 0.07], [-h * 0.45, up + 0.1], [0, up], [h * 0.45, up + 0.1], [h, edge - 0.07], [3, edge]]),
  ];
}

/** SFJ in long axis: CFV deep, GSV arching down from the thigh (screen right) to join it. */
const sfjLong = (gsvFlow?: 1 | -1, cfvFlow?: 1 | -1): Shape[] => [
  ...skinFat(1.5),
  { kind: 'layer', top: [[-3, 3.1], [3, 3.2]], bottom: 9, echo: 0.36, texture: 'striated' },
  tube([[-2.6, 2.35], [2.6, 2.5]], 0.5, cfvFlow),
  tube([[2.6, 1.0], [1.3, 1.05], [0.45, 1.3], [-0.15, 1.9]], [0.28, 0.28, 0.33, 0.42], gsvFlow),
];

const REFLUX_SETTINGS = [
  'Patient standing with weight on the other leg (or tilted at least 30–45° feet down). Lying flat can hide reflux.',
  'Low color scale (about 10–15 cm/s) and low wall filter: reflux is slow.',
  'Spectral gate in the vein, angle 60° or less, slow sweep so the whole squeeze and release fit on the screen.',
  'Squeeze the calf firmly for a moment and let go quickly (or use Valsalva at the SFJ, or a rapid-deflation cuff).',
];
const DIAM_SETTINGS = [
  'Patient standing: diameters measured lying down come out smaller.',
  'Plenty of gel and almost no probe pressure.',
  'Shallow depth so the vein fills a good part of the image.',
];
const MEASURE_DIAM = 'Transverse, inner wall to inner wall, front to back, with no probe pressure.';
const BASIS = 'Reflux cut-offs follow SVS/AVF 2011 and SVS/AVF/AVLS 2022 guidelines (superficial and perforator >0.5 s; femoral and popliteal >1.0 s). Follow your department\'s protocol.';

export const VENOUS_REFLUX_GUIDES: Record<string, ImageGuide> = {
  'venous-reflux-1': {
    view: 'Long axis of the saphenofemoral junction with color and spectral Doppler',
    annotate: 'RT SFJ LONG REFLUX',
    onScreen: [
      'The GSV joining the CFV in long axis, with color.',
      'Spectral trace from the GSV just below the junction, showing the squeeze, the release and any flow going backward.',
      'Reflux duration measured on the trace.',
    ],
    settings: REFLUX_SETTINGS,
    measure: ['Reflux time: from the start of backward flow after release to where it ends. More than 0.5 s in the GSV is abnormal.'],
    normal: [
      'A short burst of flow toward the heart with the squeeze or Valsalva, then the valve closes: backward flow lasts 0.5 s or less.',
    ],
    mistakes: [
      'Scanning lying flat: veins are not filled and reflux can be missed.',
      'Gate in the CFV instead of the GSV: CFV backflow is judged with the deep cut-off (more than 1.0 s).',
      'Color scale too high, so slow reflux does not show.',
    ],
    scene: {
      probe: 'linear', depth: 3.5, width: 5, annotation: 'RT SFJ LONG',
      shapes: sfjLong(1, -1),
      color: { box: [-1.0, 0.6, 2.0, 2.9], steer: -20 },
      gate: { at: [1.5, 1.04], vessel: -2, steer: -20 },
      spectral: { wave: 'reflux', peak: 30, low: 25, beats: 3, fill: 'broad', bracket: { t0: 1.0, t1: 2.5, label: '1.5 s' } },
      readouts: ['Reflux 1.5 s'],
      callouts: [
        { at: [-1.9, 2.4], text: 'Common femoral vein' },
        { at: [-0.15, 1.9], text: 'SFJ: the GSV joins the CFV' },
        { at: [2.25, 1.0], text: 'GSV: gate just below the junction' },
        { spec: [0.8], text: 'Squeeze: flow toward the heart (above baseline)' },
        { spec: [1.8], text: 'Release: flow goes backward (below baseline) for more than 0.5 s = reflux', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'venous-reflux-2': {
    view: 'Long axis of the saphenofemoral junction with GSV diameter calipers',
    annotate: 'RT GSV PROX DIAM',
    onScreen: ['The GSV joining the CFV in long axis, with calipers across the GSV just below the junction.', 'The diameter value on the image.'],
    settings: DIAM_SETTINGS,
    measure: [
      'Inner wall to inner wall, straight across the vein (90° to its walls).',
      'Measure past the bulge where the GSV widens into the CFV; many labs use a set distance below the SFJ. Follow your department\'s protocol.',
    ],
    normal: ['Not applicable: the size is reported for treatment planning, not as normal or abnormal.'],
    mistakes: [
      'Measuring inside the junction bulge, which overstates the size.',
      'Calipers at an angle across the vein, which overstates the size.',
      'Measuring lying down or with probe pressure, which understates it.',
    ],
    scene: {
      probe: 'linear', depth: 3.5, width: 5, annotation: 'RT SFJ LONG',
      shapes: sfjLong(),
      calipers: [{ a: [1.8, 0.75], b: [1.8, 1.31] }],
      readouts: ['GSV 5.6 mm'],
      callouts: [
        { at: [-1.9, 2.4], text: 'Common femoral vein' },
        { at: [-0.15, 1.9], text: 'SFJ: the GSV joins the CFV' },
        { at: [2.3, 1.03], text: 'Calipers inner wall to inner wall, below the bulge', tone: 'amber' },
        { at: [-1.5, 0.5], text: 'Standing; very light probe pressure', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'venous-reflux-3': {
    view: 'Transverse GSV in the thigh showing the fascial "Egyptian eye"',
    annotate: 'RT GSV PROX THIGH TRV',
    onScreen: [
      'The saphenous fascia arching over the GSV and the muscular fascia under it, together forming an eye shape.',
      'The GSV as the pupil, in the middle of the eye.',
    ],
    settings: DIAM_SETTINGS,
    normal: [
      'One vein inside the eye: that is the GSV.',
      'Veins above the saphenous fascia are tributaries; an accessory saphenous vein runs alongside in its own fascial layer.',
    ],
    mistakes: [
      'Following a large tributary down the leg and calling it the GSV.',
      'Too much depth, so the fascia lines are too thin to see.',
    ],
    scene: {
      probe: 'linear', depth: 2.5, width: 3.5, annotation: 'RT GSV PROX THIGH',
      shapes: [...eye(), vein(0, 1.2, 0.28, 0.22), vein(-1.35, 0.5, 0.16, 0.13)],
      callouts: [
        { at: [-0.75, 1.01], text: 'Saphenous fascia: upper lid' },
        { at: [0, 1.2], text: 'GSV: the pupil of the eye' },
        { at: [0.95, 1.6], text: 'Muscular fascia: lower lid' },
        { at: [-1.35, 0.5], text: 'Vein above the fascia = tributary, not the GSV', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'venous-reflux-4': {
    view: 'Transverse GSV at mid and distal thigh, with diameter calipers',
    annotate: 'RT GSV MID THIGH / DIST THIGH',
    onScreen: ['The GSV inside its fascial eye at each level, with calipers.', 'Each image labeled with its level.'],
    settings: DIAM_SETTINGS,
    measure: [MEASURE_DIAM, 'Also note the depth from the skin and any segment that is twisting or narrowed.'],
    normal: ['Not applicable: sizes are reported for treatment planning. Note any change in size along the thigh.'],
    mistakes: [
      'Calipers on the outer walls.',
      'Measuring a tributary just outside the eye.',
      'Measuring a twisted segment obliquely, which overstates the size.',
    ],
    scene: {
      probe: 'linear', depth: 3.8, width: 3, annotation: 'RT GSV THIGH', layout: 'dual', dualLabels: ['Mid thigh', 'Distal thigh'],
      shapes: [...eye(), vein(0, 1.2, 0.3, 0.255, 'L'), vein(0, 1.2, 0.27, 0.23, 'R')],
      calipers: [{ a: [0, 0.945], b: [0, 1.455], side: 'L' }, { a: [0, 0.97], b: [0, 1.43], side: 'R' }],
      readouts: ['MID THIGH 5.1 mm', 'DIST THIGH 4.6 mm'],
      callouts: [
        { at: [-0.95, 1.17], text: 'Saphenous fascia', side: 'L' },
        { at: [0.55, 1.2], text: 'Calipers inner wall to inner wall', side: 'L', tone: 'amber' },
        { at: [0.95, 1.6], text: 'Muscular fascia', side: 'L' },
        { at: [0.55, 1.2], text: 'Same eye lower down; measure the same way', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'venous-reflux-5': {
    view: 'Transverse GSV below the knee, proximal and distal calf, with calipers',
    annotate: 'RT GSV PROX CALF / DIST CALF',
    onScreen: ['The GSV in its fascial compartment on the medial calf, with calipers.', 'Each image labeled with its level.'],
    settings: DIAM_SETTINGS,
    measure: [MEASURE_DIAM],
    normal: [
      'The GSV is smaller below the knee and gets smaller toward the ankle.',
      'The saphenous nerve runs right beside it below the knee.',
    ],
    mistakes: [
      'Measuring a large calf tributary instead of the GSV: below the knee the GSV still sits under the saphenous fascia.',
      'Pressing over the tibia: the vein flattens easily against bone.',
    ],
    scene: {
      probe: 'linear', depth: 3.2, width: 2.4, annotation: 'RT GSV CALF', layout: 'dual', dualLabels: ['Proximal calf', 'Distal calf'],
      shapes: [
        ...eye(0.6, 1.24, 0.9),
        { kind: 'tube', pts: [[-3, 1.5], [0, 1.4], [3, 1.5]], radius: 0.07, echo: 1.35, shadow: 0.95, side: 'R' },
        vein(-0.1, 0.92, 0.22, 0.2, 'L'),
        vein(-0.1, 0.9, 0.18, 0.16, 'R'),
        { kind: 'ellipse', c: [0.3, 0.95], r: [0.065, 0.055], echo: 0.3, wall: { echo: 1.0, width: 0.03 } },
      ],
      calipers: [{ a: [-0.1, 0.72], b: [-0.1, 1.12], side: 'L' }, { a: [-0.1, 0.74], b: [-0.1, 1.06], side: 'R' }],
      readouts: ['PROX CALF 4.0 mm', 'DIST CALF 3.2 mm'],
      callouts: [
        { at: [-0.6, 0.92], text: 'Calipers inner wall to inner wall', side: 'L', tone: 'amber' },
        { at: [0.42, 1.08], text: 'Saphenous nerve right beside the GSV', side: 'L' },
        { at: [-0.55, 0.9], text: 'Smaller lower down; measure the same way', side: 'R', tone: 'amber' },
        { at: [0.8, 1.45], text: 'Tibia: bright line with shadow below', side: 'R' },
      ],
    },
    basis: BASIS,
  },
  'venous-reflux-6': {
    view: 'Long axis behind the knee at the saphenopopliteal junction',
    annotate: 'RT SPJ LONG + cm above crease',
    onScreen: [
      'The SSV diving down to join the popliteal vein, in long axis.',
      'The junction level written on the image (cm above the popliteal crease), measured on the skin.',
    ],
    settings: [
      'Patient standing facing away, weight on the other leg, knee slightly bent.',
      'Low color scale to confirm the junction and the direction of flow.',
      'Mark the skin over the junction, then measure from the mark to the popliteal crease with a tape.',
    ],
    measure: ['Distance from the popliteal crease to the junction (on the skin). Also measure the SSV diameter just below the junction.'],
    normal: [
      'The junction level varies a lot: it can be at the crease or several cm above it.',
      'Sometimes the SSV does not join the popliteal vein at all and continues up the thigh (thigh extension or Giacomini vein). Report it.',
    ],
    mistakes: [
      'Assuming the junction is at the crease without finding it.',
      'Mistaking a gastrocnemius vein (which runs in the muscle) for the SSV (which runs in its fascial compartment above the muscle).',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 5, annotation: 'RT SPJ LONG',
      shapes: [
        ...skinFat(1.3),
        { kind: 'ellipse', c: [1.7, 1.95], r: [1.5, 0.6], echo: 0.38, texture: 'striated', wall: { echo: 1.0, width: 0.05 } },
        tube([[-2.6, 2.5], [2.6, 2.6]], 0.45, -1),
        { kind: 'tube', pts: [[-2.6, 3.3], [2.6, 3.4]], radius: 0.3, echo: 0.02, wall: { echo: 1.0, width: 0.08 }, flow: { dir: 1 } },
        tube([[2.6, 0.9], [1.2, 0.95], [0.3, 1.4], [-0.2, 2.1]], [0.22, 0.22, 0.25, 0.3], -1),
      ],
      color: { box: [-1.6, 0.6, 2.0, 3.0], steer: -20 },
      readouts: ['SPJ 3 cm above crease'],
      callouts: [
        { at: [-2.0, 2.52], text: 'Popliteal vein' },
        { at: [2.3, 0.92], text: 'SSV coming up the calf' },
        { at: [-0.2, 2.05], text: 'SPJ: mark the skin here, then measure to the crease', tone: 'amber' },
        { at: [2.0, 2.0], text: 'Gastrocnemius muscle' },
        { at: [-2.0, 3.32], text: 'Popliteal artery (deeper)' },
      ],
    },
    basis: BASIS,
  },
  'venous-reflux-7': {
    view: 'Long axis of the SSV with diameter and spectral reflux trace',
    annotate: 'RT SSV PROX REFLUX',
    onScreen: [
      'The SSV in long axis between its fascia layers, with calipers across it.',
      'Spectral trace from the SSV with the squeeze, the release and the reflux duration.',
    ],
    settings: REFLUX_SETTINGS,
    measure: [MEASURE_DIAM.replace('Transverse, ', ''), 'Reflux time after release; more than 0.5 s is abnormal.'],
    normal: ['Brief flow toward the heart with the squeeze, then the valves close: backward flow lasts 0.5 s or less.'],
    mistakes: [
      'Sampling a gastrocnemius vein or the popliteal vein instead of the SSV.',
      'Squeezing above the gate instead of below it (squeeze the lower calf or foot).',
      'Releasing slowly: the valve test needs a quick release.',
    ],
    scene: {
      probe: 'linear', depth: 2.5, width: 5, annotation: 'RT SSV PROX',
      shapes: [
        ...skinFat(1.1),
        { kind: 'layer', top: 1.12, bottom: 9, echo: 0.38, texture: 'striated' },
        line([[-2.6, 0.42], [2.6, 0.46]], 0.035),
        line([[-2.6, 1.08], [2.6, 1.12]], 0.045, 1.1),
        tube([[-2.6, 0.74], [2.6, 0.79]], 0.23, 1),
      ],
      calipers: [{ a: [-1.4, 0.52], b: [-1.4, 0.98] }],
      color: { box: [-0.6, 0.3, 1.6, 1.4], steer: -20 },
      gate: { at: [0.5, 0.77], vessel: 1, steer: -20 },
      spectral: { wave: 'reflux', peak: 25, low: 20, beats: 3, fill: 'broad', bracket: { t0: 1.0, t1: 2.5, label: '1.5 s' } },
      readouts: ['SSV 4.6 mm', 'Reflux 1.5 s'],
      callouts: [
        { at: [-1.95, 0.76], text: 'Calipers inner wall to inner wall', tone: 'amber' },
        { at: [2.0, 0.45], text: 'Saphenous fascia above the SSV' },
        { at: [-1.6, 1.7], text: 'Gastrocnemius' },
        { spec: [0.8], text: 'Squeeze: flow toward the heart' },
        { spec: [1.8], text: 'Release: reflux longer than 0.5 s', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'venous-reflux-8': {
    view: 'Perforator crossing the deep fascia, with color and diameter calipers',
    annotate: 'RT PERF MED CALF + cm above malleolus',
    onScreen: [
      'The perforator passing through a gap in the deep fascia, linking a superficial vein to the deep veins.',
      'Calipers at the fascia, and the location (cm above the medial malleolus) on the image.',
      'Color or spectral showing the direction and length of flow after release.',
    ],
    settings: [
      'Standing or legs dependent; low color scale.',
      'Sweep slowly up the medial calf in transverse and look for vessels crossing the fascia.',
      'Squeeze above or below the perforator and release; use spectral Doppler to time any outward flow.',
    ],
    measure: [
      'Diameter where the perforator passes through the fascia, inner wall to inner wall.',
      'Commonly used criteria for a pathologic perforator: outward flow longer than 0.5 s and diameter 3.5 mm or more (with the location near an open or healed ulcer).',
    ],
    normal: ['Small perforators are normal. Flow in a normal perforator goes inward (superficial to deep) only.'],
    mistakes: [
      'Measuring the perforator above the fascia, where it often widens.',
      'Not recording the location: mark it on the skin and measure from the medial malleolus.',
    ],
    scene: {
      probe: 'linear', depth: 3.6, width: 4, annotation: 'RT PERF MED CALF',
      shapes: [
        ...skinFat(1.3),
        { kind: 'layer', top: 1.34, bottom: 9, echo: 0.36, texture: 'striated' },
        line([[-2.5, 1.3], [-0.42, 1.3]], 0.045, 1.1),
        line([[0.24, 1.3], [2.5, 1.3]], 0.045, 1.1),
        vein(-0.6, 0.62, 0.32, 0.24),
        { ...tube([[-0.45, 0.75], [0.65, 2.45]], 0.2), flow: { dir: 1 } },
        vein(0.5, 2.62, 0.2, 0.15), vein(1.3, 2.62, 0.2, 0.15),
        artery(0.9, 2.64, 0.16),
      ],
      color: { box: [-0.9, 0.95, 1.0, 2.25] },
      calipers: [{ a: [0.074, 1.191], b: [-0.262, 1.409] }],
      readouts: ['PERF 4.0 mm', '12 cm above med malleolus'],
      callouts: [
        { at: [-1.15, 0.62], text: 'Superficial vein' },
        { at: [-1.4, 1.3], text: 'Deep fascia: the perforator goes through a gap' },
        { at: [0.5, 1.05], text: 'Diameter at the fascia', tone: 'amber' },
        { at: [0.33, 1.95], text: 'Outward flow (deep to superficial) after release: time it', tone: 'amber' },
        { at: [0.9, 3.0], text: 'Posterior tibial veins and artery' },
      ],
    },
    basis: BASIS,
  },
  'venous-reflux-9': {
    view: 'Transverse deep veins without and with compression (CFV, FV, popliteal)',
    annotate: 'RT CFV / FV / POP V TRV COMP',
    onScreen: [
      'A compression pair at the CFV, femoral vein and popliteal vein.',
      'Done before any squeeze maneuvers.',
    ],
    settings: [
      'Do this first: rule out acute DVT before squeezing the calf.',
      'Transverse view; press straight down until the vein walls touch.',
      'Standing makes compression harder; tilt the patient back a little if you cannot close the vein.',
    ],
    normal: ['The vein walls touch completely with pressure; the artery stays round.', 'No echoes inside; thin, smooth walls.'],
    mistakes: [
      'Skipping the DVT check because the request is for varicose veins.',
      'Calling a vein that only partly closes "normal". Bright, thick walls with partial closing can suggest old (post-thrombotic) change. Report it.',
    ],
    scene: {
      probe: 'linear', depth: 4.4, width: 3.4, annotation: 'RT CFV TRV', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skinFat(0.9),
        { kind: 'layer', top: 1.0, bottom: 1.07, echo: 1.0 },
        { kind: 'layer', top: [[-3, 3.2], [3, 3.0]], bottom: 9, echo: 0.36, texture: 'striated' },
        artery(-0.8, 2.0, 0.42, 'L'), vein(0.55, 2.15, 0.62, 0.5, 'L'),
        artery(-0.8, 1.85, 0.4, 'R'), flat(0.55, 1.95, 0.6, 'R'),
      ],
      callouts: [
        { at: [-0.8, 2.0], text: 'CFA: round, lateral', side: 'L' },
        { at: [0.55, 2.15], text: 'CFV: medial, larger, no echoes inside', side: 'L' },
        { at: [1.25, 1.95], text: 'Vein walls touch completely', side: 'R', tone: 'amber' },
        { at: [-0.8, 1.85], text: 'Artery stays round', side: 'R' },
      ],
    },
    basis: BASIS,
  },
  'venous-reflux-10': {
    view: 'Spectral trace with the reflux duration measured',
    annotate: 'Vein + level, e.g. RT GSV MID THIGH REFLUX',
    onScreen: [
      'The full squeeze-and-release on one trace, with the backward flow below the baseline.',
      'Calipers or a bracket from the start to the end of backward flow, with the time in seconds.',
    ],
    settings: [
      'Low scale and low wall filter so slow reflux is not cut off.',
      'Slow sweep so the release and the whole reflux fit on the screen.',
      'Gate inside the vein, angle 60° or less; quick, firm squeeze and quick release.',
    ],
    measure: [
      'From where flow crosses below the baseline after release to where it returns to baseline.',
      'Abnormal: more than 0.5 s in superficial veins (GSV, SSV, accessory) and perforators; more than 1.0 s in the femoral and popliteal veins.',
    ],
    normal: ['A short flick below the baseline as the valve closes (0.5 s or less), then no flow.'],
    mistakes: [
      'Counting the forward squeeze flow as part of the reflux time.',
      'Using the superficial cut-off (0.5 s) for the femoral or popliteal vein.',
      'Sweep too fast, so the end of the reflux runs off the screen.',
    ],
    scene: {
      probe: 'linear', depth: 4, annotation: 'RT GSV MID THIGH REFLUX', layout: 'spectral', shapes: [],
      spectral: { wave: 'reflux', peak: 30, low: 25, beats: 3, fill: 'broad', bracket: { t0: 1.0, t1: 2.5, label: '1.5 s' } },
      readouts: ['Reflux 1.5 s (abnormal: > 0.5 s)'],
      callouts: [
        { spec: [0.3], text: 'Before the squeeze: little or no flow while standing' },
        { spec: [0.8], text: 'Squeeze: flow toward the heart (above baseline)' },
        { spec: [1.3], text: 'Release: start timing where flow crosses below the baseline', tone: 'amber' },
        { spec: [2.45], text: 'Stop timing where backward flow ends', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
};
