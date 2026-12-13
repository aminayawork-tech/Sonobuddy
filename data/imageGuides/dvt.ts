import type { ImageGuide } from './types';
import type { Shape } from '@/components/imageGuide/engine';

/*
 * Lower extremity venous duplex. Linear probe. Transverse views of the right
 * leg: patient's right on screen left, so medial is screen right.
 */

const skin = (fat = 0.9): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.12, echo: 1.0 },
  { kind: 'layer', top: 0.12, bottom: fat, echo: 0.26, texture: 'coarse' },
];
const fascia = (y: number): Shape => ({ kind: 'layer', top: y, bottom: y + 0.07, echo: 1.0 });
const artery = (x: number, y: number, r = 0.42, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r], echo: 0.02, wall: { echo: 1.0, width: 0.09 }, flow: { dir: 1 }, side });
const vein = (x: number, y: number, rx: number, ry: number, side?: 'L' | 'R', extra: Partial<Shape> = {}): Shape => ({ kind: 'ellipse', c: [x, y], r: [rx, ry], echo: 0.02, wall: { echo: 0.75, width: 0.05 }, flow: { dir: -1 }, side, ...extra });
const flat = (x: number, y: number, w: number, side: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [w, 0.05], echo: 0.9, side });

const COMPRESS_SETTINGS = [
  'Venous preset, linear probe; depth so the vein sits in the middle of the image.',
  'Transverse view: compression is judged in cross-section, not long axis.',
  'Gray-scale gain high enough to see low-level echoes inside the vein.',
  'Press straight down with the probe until the artery just starts to deform.',
];
const COMPRESS_NORMAL = ['The vein walls touch completely (coapt) with gentle pressure; the artery stays round.', 'No echoes inside the vein.'];
const COMPRESS_MISTAKES = [
  'Pressing at an angle, which slides off the vein instead of compressing it.',
  'Judging compression in long axis, where the vein can slip out of plane.',
  'Using color instead of compression to rule out clot. Compression is the main test.',
];
const BASIS = 'Follows common venous duplex practice (SRU 2018 consensus on DVT imaging). Follow your department\'s protocol.';

export const DVT_GUIDES: Record<string, ImageGuide> = {
  'dvt-cfv-compress': {
    view: 'Transverse at the groin crease, without and with compression',
    annotate: 'RT CFV TRV / COMP',
    onScreen: ['CFV and CFA together in cross-section.', 'A side-by-side (or two-image) pair: no pressure, then full compression.'],
    settings: COMPRESS_SETTINGS,
    normal: COMPRESS_NORMAL,
    mistakes: COMPRESS_MISTAKES,
    scene: {
      probe: 'linear', depth: 4, width: 4, annotation: 'RT CFV TRV', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skin(0.9), fascia(1.0),
        artery(-0.75, 2.0, 0.42, 'L'), vein(0.55, 2.1, 0.62, 0.5, 'L'),
        artery(-0.75, 1.7, 0.4, 'R'), flat(0.55, 1.95, 0.6, 'R'),
      ],
      callouts: [
        { at: [-0.75, 2.0], text: 'CFA: round, pulsatile (lateral)', side: 'L' },
        { at: [0.55, 2.1], text: 'CFV: medial, larger, no echoes inside', side: 'L' },
        { at: [0.55, 1.95], text: 'Vein walls touch completely = compressible', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'dvt-sfj': {
    view: 'Transverse at the saphenofemoral junction',
    annotate: 'RT SFJ TRV',
    onScreen: ['CFV with the great saphenous vein joining it from the medial side, next to the CFA ("Mickey Mouse" view).'],
    settings: [...COMPRESS_SETTINGS.slice(0, 3), 'Compress here too: clot can extend from the GSV into the CFV.'],
    normal: ['GSV and CFV both compress fully.', 'No echoes in the junction.'],
    mistakes: ['Skipping the junction: superficial clot close to it changes treatment.', 'Mistaking the GSV for the CFV: the GSV is superficial, inside its own fascial compartment.'],
    scene: {
      probe: 'linear', depth: 4, width: 4, annotation: 'RT SFJ TRV',
      shapes: [
        ...skin(0.9), fascia(1.05),
        artery(-1.1, 2.0, 0.42), vein(0.35, 2.25, 0.62, 0.52),
        { kind: 'tube', pts: [[0.85, 1.9], [1.45, 1.35]], radius: 0.24, echo: 0.02, wall: { echo: 0.75, width: 0.05 } },
      ],
      callouts: [
        { at: [0.35, 2.3], text: 'CFV ("head")' },
        { at: [-1.1, 2.0], text: 'CFA (lateral "ear")' },
        { at: [1.45, 1.35], text: 'GSV joining from medial (other "ear")', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'dvt-fv': {
    view: 'Transverse along the medial thigh, without and with compression',
    annotate: 'RT FV PROX / MID / DIST',
    onScreen: ['Femoral vein and artery in cross-section at each level, with a compression pair.', 'Label each level.'],
    settings: [...COMPRESS_SETTINGS, 'Compress every 1–2 cm down the thigh; image at least proximal, mid and distal.'],
    normal: COMPRESS_NORMAL,
    mistakes: [...COMPRESS_MISTAKES, 'Losing the vein in the adductor canal (distal thigh): push harder, or compress from behind with your other hand.'],
    scene: {
      probe: 'linear', depth: 5, width: 4, annotation: 'RT FV MID', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skin(0.8),
        { kind: 'ellipse', c: [0, 1.6], r: [2.4, 0.75], echo: 0.34, texture: 'striated' },
        fascia(2.4),
        artery(-0.15, 3.0, 0.34, 'L'), vein(0.05, 3.75, 0.5, 0.38, 'L'),
        artery(-0.15, 2.85, 0.33, 'R'), flat(0.05, 3.45, 0.5, 'R'),
      ],
      callouts: [
        { at: [0, 1.6], text: 'Sartorius muscle', side: 'L' },
        { at: [-0.15, 3.0], text: 'Femoral artery', side: 'L' },
        { at: [0.05, 3.75], text: 'Femoral vein (usually deep to the artery here)', side: 'L' },
        { at: [0.05, 3.45], text: 'Fully compressed', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'dvt-pop': {
    view: 'Transverse in the popliteal fossa, without and with compression',
    annotate: 'RT POP V TRV / COMP',
    onScreen: ['Popliteal vein and artery in cross-section, with a compression pair.'],
    settings: [...COMPRESS_SETTINGS, 'Knee slightly bent, or patient prone or seated with the leg hanging.'],
    normal: COMPRESS_NORMAL,
    mistakes: [...COMPRESS_MISTAKES, 'Calling a Baker\'s cyst the vein: the cyst sits medially, between the muscles, and has no artery beside it.'],
    scene: {
      probe: 'linear', depth: 4, width: 4, annotation: 'RT POP TRV', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skin(0.7),
        { kind: 'layer', top: 0.7, bottom: 3.6, echo: 0.42, texture: 'coarse' },
        vein(0.1, 1.75, 0.5, 0.4, 'L'), artery(0.05, 2.55, 0.35, 'L'),
        flat(0.1, 1.6, 0.5, 'R'), artery(0.05, 2.2, 0.34, 'R'),
        { kind: 'layer', top: [[-3, 3.5], [3, 3.3]], bottom: 4.5, echo: 1.2, shadow: 0.9 },
      ],
      callouts: [
        { at: [0.1, 1.75], text: 'Popliteal vein: closer to the probe from behind', side: 'L' },
        { at: [0.05, 2.55], text: 'Popliteal artery', side: 'L' },
        { at: [0.1, 1.6], text: 'Vein fully compressed', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'dvt-cfv-spectral': {
    view: 'Long axis of the CFV with spectral Doppler',
    annotate: 'RT CFV',
    onScreen: ['CFV in long axis with the gate in the middle of the vein.', 'Spectral trace long enough to show several breaths.'],
    settings: [
      'Low Doppler scale (venous flow is slow); low wall filter.',
      'Gate in the middle of the vein; angle 60° or less.',
      'Slow sweep speed so the breathing pattern shows.',
      'Patient breathing quietly; do not augment for this image.',
    ],
    normal: ['Spontaneous flow toward the heart that rises and falls with breathing (phasic).', 'Compare with the other side if one looks flat.'],
    mistakes: [
      'Sweep too fast, so you cannot see the breathing pattern.',
      'Calling flat (continuous) flow normal. Flat flow in both CFVs can point to a blockage higher up (iliac veins or IVC). Report it.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 4, annotation: 'RT CFV LONG',
      shapes: [
        ...skin(0.9), fascia(1.0),
        { kind: 'tube', pts: [[-3, 2.3], [3, 2.0]], radius: 0.5, echo: 0.02, wall: { echo: 0.75, width: 0.05 }, flow: { dir: -1 } },
      ],
      color: { box: [-1.0, 1.2, 1.0, 3.0], steer: -20 },
      gate: { at: [0, 2.15], vessel: -3, steer: -20 },
      spectral: { wave: 'venous', peak: 25, beats: 6, fill: 'broad' },
      readouts: ['Phasic'],
      callouts: [
        { at: [-1.8, 2.25], text: 'CFV in long axis' },
        { spec: [1.0], text: 'Flow rises and falls with each breath (phasic)' },
        { spec: [3.0, 3], text: 'Steady flow toward the heart between breaths', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'dvt-pop-augment': {
    view: 'Long axis of the popliteal vein with spectral Doppler and calf squeeze',
    annotate: 'RT POP V AUG',
    onScreen: ['Popliteal vein in long axis with the gate in the vein.', 'Spectral trace showing baseline flow, then the surge from a calf squeeze.'],
    settings: ['Low scale, slow sweep.', 'Gate mid-vein; angle 60° or less.', 'Freeze after the surge has returned to baseline.'],
    normal: ['A brisk surge of flow toward the heart when the calf is squeezed, then a return to baseline.'],
    mistakes: [
      'Squeezing too gently or too long: the surge should be quick and clear.',
      'A weak or absent surge suggests a blockage between the squeeze and the gate. Report it rather than repeat until it looks normal.',
    ],
    scene: {
      probe: 'linear', depth: 4, width: 4, annotation: 'RT POP V AUG',
      shapes: [
        ...skin(0.7),
        { kind: 'tube', pts: [[-3, 1.7], [3, 1.5]], radius: 0.42, echo: 0.02, wall: { echo: 0.75, width: 0.05 }, flow: { dir: -1 } },
        { kind: 'tube', pts: [[-3, 2.6], [3, 2.4]], radius: 0.3, echo: 0.02, wall: { echo: 1.0, width: 0.08 }, flow: { dir: 1 } },
      ],
      color: { box: [-1.0, 0.9, 1.0, 2.9], steer: -20 },
      gate: { at: [0, 1.6], vessel: -2, steer: -20 },
      spectral: { wave: 'augment', peak: 40, beats: 3, fill: 'broad' },
      callouts: [
        { at: [-1.8, 1.65], text: 'Popliteal vein' },
        { at: [-1.8, 2.55], text: 'Popliteal artery' },
        { spec: [1.5], text: 'Surge with calf squeeze = augmentation', tone: 'amber' },
        { spec: [0.4], text: 'Baseline venous flow' },
      ],
    },
    basis: BASIS,
  },
  'dvt-thrombus': {
    view: 'Transverse (and long axis) through the clot',
    annotate: 'Vein + level, e.g. RT FV MID THROMBUS',
    onScreen: [
      'The vein not compressing, shown as a compression pair.',
      'The clot\'s upper end (where it stops), and its extent in long axis.',
      'Color showing absent or partial flow.',
    ],
    settings: [...COMPRESS_SETTINGS.slice(0, 3), 'Gentle pressure only once clot is seen.'],
    measure: ['Note where the clot starts and ends (veins involved); measure the vein if your protocol asks.'],
    normal: ['Not applicable. Acute clot: vein distended, low-level echoes, soft. Chronic: vein small, bright, thick irregular walls, often with partial flow.'],
    mistakes: [
      'Pressing hard once clot is seen.',
      'Not documenting where the clot ends (its upper extent changes management).',
      'Calling acute vs chronic with certainty. Describe what you see and let the interpreting physician decide.',
    ],
    scene: {
      probe: 'linear', depth: 5, width: 4, annotation: 'RT FV MID', layout: 'dual', dualLabels: ['No compression', 'With compression'],
      shapes: [
        ...skin(0.8),
        { kind: 'ellipse', c: [0, 1.6], r: [2.4, 0.75], echo: 0.34, texture: 'striated' },
        fascia(2.4),
        artery(-0.2, 2.95, 0.33, 'L'),
        { kind: 'ellipse', c: [0.1, 3.8], r: [0.68, 0.55], echo: 0.17, texture: 'fine', wall: { echo: 0.75, width: 0.05 }, side: 'L' },
        artery(-0.2, 2.85, 0.32, 'R'),
        { kind: 'ellipse', c: [0.1, 3.7], r: [0.7, 0.5], echo: 0.17, texture: 'fine', wall: { echo: 0.75, width: 0.05 }, side: 'R' },
      ],
      callouts: [
        { at: [0.1, 3.8], text: 'Vein distended, filled with low-level echoes', side: 'L' },
        { at: [0.1, 3.7], text: 'Vein does not compress = clot', side: 'R', tone: 'amber' },
        { at: [-0.2, 2.85], text: 'Artery starts to deform: pressure is adequate', side: 'R' },
      ],
    },
    basis: BASIS,
  },
};
