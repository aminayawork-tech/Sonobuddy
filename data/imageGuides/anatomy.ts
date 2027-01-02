import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Leg artery and calf vein views for the Anatomy Trainer (no protocol covers
 * them yet). Long-axis views: toward the heart on screen left. The colour box
 * is steered left and the artery rises to the right, so arterial flow is red.
 */

export const skin = (fat: number): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.08, echo: 1.0 },
  { kind: 'layer', top: 0.08, bottom: fat, echo: 0.26, texture: 'coarse' },
];
export const muscle = (top: number | Pt[], bottom: number | Pt[], grain = 6): Shape => ({ kind: 'layer', top, bottom, echo: 0.36, texture: 'striated', grain });
export const artery = (pts: Pt[], radius: number | number[]): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 1.0, width: 0.07 }, flow: { dir: 1 } });
export const vein = (pts: Pt[], radius: number | number[]): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 0.6, width: 0.04 }, flow: { dir: -1 } });
export const bone = (top: Pt[]): Shape => ({ kind: 'layer', top, bottom: top.map(([x, y]) => [x, y + 0.14] as Pt), echo: 1.25, shadow: 0.92 });
export const round = (x: number, y: number, r: number, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r], echo: 0.02, wall: { echo: 1.0, width: 0.05 }, side });
const pair = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'ellipse', c: [x, y], r: [rx, ry], echo: 0.02, wall: { echo: 0.7, width: 0.04 }, side: 'L' });
const fibula = (y: number, side: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [0.6, y], r: [0.5, 0.14], echo: 1.25, shadow: 0.94, side });
const flat = (x: number, y: number, w: number): Shape => ({ kind: 'ellipse', c: [x, y], r: [w, 0.035], echo: 0.9, side: 'R' });

const SETTINGS = [
  'Arterial preset; depth so the artery sits in the middle of the image.',
  'Color box steered with the artery; scale set so the lumen fills without aliasing.',
  'Small gate in the center of the lumen; angle cursor parallel to the wall, 60° or less.',
];
const TRIPHASIC = 'At rest: sharp upstroke, a quick dip below the baseline, then a small forward wave (triphasic or multiphasic).';
const ONSCREEN = ['The artery in long axis with color filling it.', 'The waveform with PSV marked.'];
export const BASIS = 'Follows common lower extremity arterial duplex practice (IAC vascular testing standards). Follow your department\'s protocol.';
const PSV = { spec: [1.1] as [number], text: 'PSV: caliper at the top of the peak', tone: 'amber' as const };
const spectral = (peak: number) => ({ wave: 'triphasic' as const, peak, beats: 3, marks: [{ t: 1.1, label: 'PSV' }] });

export const ANATOMY_GUIDES: Record<string, ImageGuide> = {
  'anat-cfa': {
    view: 'Long axis at the groin, where the common femoral artery divides',
    annotate: 'RT CFA',
    onScreen: ['CFA dividing into the femoral artery (closer to the skin) and the deep femoral artery.', 'CFA waveform with PSV.'],
    settings: SETTINGS,
    normal: [TRIPHASIC, 'Smooth, bright walls with color filling the whole lumen.'],
    mistakes: ['Calling the deep femoral artery the femoral artery. The deep one dives away from the probe and gives off branches.'],
    scene: {
      probe: 'linear', depth: 4, width: 5, annotation: 'RT CFA LONG',
      shapes: [
        ...skin(0.8), { kind: 'layer', top: 0.8, bottom: 4, echo: 0.4, texture: 'coarse' },
        artery([[0.5, 2.0], [1.3, 2.45], [2.6, 3.25]], [0.34, 0.27, 0.25]),
        artery([[-2.6, 2.25], [0.5, 1.88], [2.6, 1.5]], [0.42, 0.4, 0.3]),
      ],
      color: { box: [-1.5, 1.1, 1.6, 3.1], steer: -25 },
      gate: { at: [-0.6, 2.0], vessel: -7, steer: -25 },
      spectral: spectral(105), readouts: ['PSV 105', 'cm/s'],
      callouts: [
        { at: [-2.1, 2.2], text: 'Common femoral artery' },
        { at: [2.1, 1.58], text: 'Femoral artery: stays close to the skin' },
        { at: [2.1, 2.95], text: 'Deep femoral artery: dives down' },
        PSV,
      ],
    },
    basis: BASIS,
  },
  'anat-fa': {
    view: 'Long axis of the femoral artery, mid thigh',
    annotate: 'RT FA PROX / MID / DIST',
    onScreen: ONSCREEN, settings: SETTINGS,
    normal: [TRIPHASIC, 'PSV stays similar, or drops a little, as you move down the thigh.'],
    mistakes: ['Stopping too early. The lower thigh, where the artery passes through the adductor canal, is a common place for narrowing.'],
    scene: {
      probe: 'linear', depth: 4.5, width: 4.5, annotation: 'RT FA MID',
      shapes: [
        ...skin(0.7), muscle(0.7, [[-2.3, 1.75], [2.3, 1.35]]),
        artery([[-2.3, 2.3], [2.3, 1.85]], 0.3), vein([[-2.3, 3.15], [2.3, 2.7]], 0.36), muscle([[-2.3, 3.7], [2.3, 3.25]], 4.5, 4),
      ],
      color: { box: [-0.9, 1.2, 1.1, 3.5], steer: -25 },
      gate: { at: [0.1, 2.06], vessel: -6, steer: -25 },
      spectral: spectral(90), readouts: ['PSV 90', 'cm/s'],
      callouts: [
        { at: [-1.7, 1.15], text: 'Sartorius muscle' }, { at: [-1.8, 2.25], text: 'Femoral artery' },
        { at: [-1.8, 3.1], text: 'Femoral vein: deeper here, flows the other way' }, PSV,
      ],
    },
    basis: BASIS,
  },
  'anat-pop': {
    view: 'Long axis of the popliteal artery, from behind the knee',
    annotate: 'RT POP A',
    onScreen: ONSCREEN, settings: SETTINGS,
    normal: [TRIPHASIC, 'The artery keeps an even width behind the knee.'],
    mistakes: ['Mixing it up with the popliteal vein, which lies closer to the probe from behind and closes with light pressure.'],
    scene: {
      probe: 'linear', depth: 4, width: 4.5, annotation: 'RT POP A LONG',
      shapes: [
        ...skin(0.6), { kind: 'layer', top: 0.6, bottom: 4, echo: 0.42, texture: 'coarse' },
        vein([[-2.3, 1.6], [2.3, 1.15]], 0.32), artery([[-2.3, 2.45], [2.3, 2.0]], 0.3),
        bone([[-2.3, 3.3], [-0.5, 3.1], [0.2, 3.35], [2.3, 3.2]]),
      ],
      color: { box: [-0.9, 0.8, 1.1, 2.9], steer: -25 },
      gate: { at: [0.1, 2.22], vessel: -6, steer: -25 },
      spectral: spectral(68), readouts: ['PSV 68', 'cm/s'],
      callouts: [
        { at: [-1.8, 1.53], text: 'Popliteal vein: closer to the probe' }, { at: [-1.8, 2.4], text: 'Popliteal artery: deeper' },
        { at: [-1.3, 3.2], text: 'Back of the knee joint: bright line with shadow' }, PSV,
      ],
    },
    basis: BASIS,
  },
  'anat-ata': {
    view: 'Long axis of the anterior tibial artery, front outer shin',
    annotate: 'RT ATA',
    onScreen: ONSCREEN, settings: SETTINGS,
    normal: [TRIPHASIC, 'A small artery with two small veins beside it.'],
    mistakes: ['Looking too shallow. In the upper shin the artery is deep, on the membrane between the two bones.'],
    scene: {
      probe: 'linear', depth: 3.5, width: 4, annotation: 'RT ATA MID',
      shapes: [
        ...skin(0.35), muscle(0.35, [[-2, 1.95], [2, 1.6]]),
        vein([[-2, 2.08], [2, 1.72]], 0.08), artery([[-2, 2.34], [2, 1.96]], 0.13),
        { kind: 'layer', top: [[-2, 2.62], [2, 2.24]], bottom: [[-2, 2.7], [2, 2.32]], echo: 1.1 },
        muscle([[-2, 2.7], [2, 2.32]], 3.5, 4),
      ],
      color: { box: [-0.8, 1.3, 1.0, 2.6], steer: -25 },
      gate: { at: [0.1, 2.14], vessel: -5, steer: -25, size: 0.13 },
      spectral: spectral(58), readouts: ['PSV 58', 'cm/s'],
      callouts: [
        { at: [-1.5, 1.0], text: 'Tibialis anterior muscle' }, { at: [-1.5, 2.29], text: 'Anterior tibial artery' },
        { at: [1.6, 2.31], text: 'Interosseous membrane: bright line under the artery' }, PSV,
      ],
    },
    basis: BASIS,
  },
  'anat-pta': {
    view: 'Long axis of the posterior tibial artery, behind the inner ankle bone',
    annotate: 'RT PTA',
    onScreen: ONSCREEN, settings: SETTINGS,
    normal: [TRIPHASIC, 'Easy to see: it is shallow at the ankle.'],
    mistakes: ['Pressing too hard. At the ankle the artery is shallow and can be squeezed closed.'],
    scene: {
      probe: 'linear', depth: 2.5, width: 3.5, annotation: 'RT PTA ANKLE',
      shapes: [
        ...skin(0.35), { kind: 'layer', top: 0.35, bottom: 2.5, echo: 0.44, texture: 'coarse' },
        vein([[-1.8, 0.78], [1.8, 0.48]], 0.08), artery([[-1.8, 1.08], [1.8, 0.78]], 0.14), vein([[-1.8, 1.4], [1.8, 1.1]], 0.08),
        bone([[-1.8, 1.95], [0, 1.8], [1.8, 1.9]]),
      ],
      color: { box: [-0.7, 0.35, 0.9, 1.5], steer: -25 },
      gate: { at: [0.1, 0.92], vessel: -5, steer: -25, size: 0.13 },
      spectral: spectral(60), readouts: ['PSV 60', 'cm/s'],
      callouts: [
        { at: [-1.35, 1.04], text: 'Posterior tibial artery' }, { at: [-1.35, 1.36], text: 'Paired posterior tibial veins: one on each side' },
        { at: [1.3, 1.9], text: 'Bone: bright line with shadow' }, PSV,
      ],
    },
    basis: BASIS,
  },
  'anat-pero': {
    view: 'Long axis of the peroneal artery, lower calf',
    annotate: 'RT PERO A',
    onScreen: ONSCREEN, settings: SETTINGS,
    normal: [TRIPHASIC, 'A small artery running right along the fibula.'],
    mistakes: ['Giving up when it looks deep. Try from the inner calf or from the outer calf, and use the fibula as your guide.'],
    scene: {
      probe: 'linear', depth: 4.5, width: 4.5, annotation: 'RT PERO A',
      shapes: [
        ...skin(0.45), muscle(0.45, [[-2.3, 2.75], [2.3, 2.4]]),
        vein([[-2.3, 2.9], [2.3, 2.52]], 0.09), artery([[-2.3, 3.2], [2.3, 2.8]], 0.14), vein([[-2.3, 3.5], [2.3, 3.08]], 0.09),
        bone([[-2.3, 3.95], [2.3, 3.5]]),
      ],
      color: { box: [-0.9, 2.1, 1.1, 3.55], steer: -25 },
      gate: { at: [0.1, 3.0], vessel: -5, steer: -25, size: 0.14 },
      spectral: spectral(52), readouts: ['PSV 52', 'cm/s'],
      callouts: [
        { at: [-1.7, 1.6], text: 'Calf muscle' }, { at: [-1.75, 3.15], text: 'Peroneal artery, with a small vein on each side' },
        { at: [1.7, 3.58], text: 'Fibula: bright line with shadow, just deep to the artery' }, PSV,
      ],
    },
    basis: BASIS,
  },
  'anat-dpa': {
    view: 'Long axis of the dorsalis pedis artery, top of the foot',
    annotate: 'RT DPA',
    onScreen: ONSCREEN, settings: SETTINGS,
    normal: [TRIPHASIC, 'Very shallow, lying right on the foot bones.'],
    mistakes: ['Pressing too hard, which closes this shallow artery. Use plenty of gel and rest your hand on the foot.'],
    scene: {
      probe: 'linear', depth: 2, width: 3.2, annotation: 'RT DPA',
      shapes: [
        ...skin(0.25), { kind: 'layer', top: 0.25, bottom: 2, echo: 0.42, texture: 'coarse' },
        artery([[-1.7, 0.72], [1.7, 0.48]], 0.11),
        bone([[-1.7, 1.15], [-0.4, 1.0], [-0.2, 1.15], [0.1, 0.98], [1.7, 0.95]]),
      ],
      color: { box: [-0.65, 0.25, 0.8, 1.0], steer: -25 },
      gate: { at: [0.1, 0.59], vessel: -4, steer: -25, size: 0.1 },
      spectral: spectral(50), readouts: ['PSV 50', 'cm/s'],
      callouts: [
        { at: [-1.25, 0.69], text: 'Dorsalis pedis artery: just under the skin' },
        { at: [1.25, 1.0], text: 'Foot bones: bright line with shadow' }, PSV,
      ],
    },
    basis: BASIS,
  },
  'anat-calfv': {
    view: 'Transverse mid calf from the inner side, without and with compression',
    annotate: 'RT PTV / PERO V TRV COMP',
    onScreen: ['Both posterior tibial veins and both peroneal veins, each pair beside its artery.', 'The same view with the veins squeezed closed.'],
    settings: ['Venous preset; depth so the fibula is at the bottom of the image.', 'Press gently. Color with a calf or foot squeeze helps you find the pairs.'],
    normal: ['All four veins close completely with pressure; the arteries stay round.', 'No echoes inside the veins.'],
    mistakes: ['Checking only one vein of a pair. Clot can be in one and not the other.'],
    scene: {
      probe: 'linear', depth: 4.5, width: 4, annotation: 'RT CALF VEINS TRV', layout: 'dual', dualLabels: ['No compression', 'Compressed'],
      shapes: [
        ...skin(0.5), muscle(0.5, 4.5, 4),
        { kind: 'layer', top: [[-3, 1.35], [3, 1.45]], bottom: [[-3, 1.41], [3, 1.51]], echo: 0.95 },
        round(-0.35, 1.95, 0.15, 'L'), pair(-0.78, 1.95, 0.22, 0.16), pair(0.08, 1.98, 0.22, 0.16),
        round(0.35, 3.1, 0.15, 'L'), pair(-0.08, 3.05, 0.21, 0.16), pair(0.78, 3.1, 0.21, 0.16),
        round(-0.35, 1.8, 0.15, 'R'), flat(-0.78, 1.8, 0.2), flat(0.08, 1.82, 0.2),
        round(0.35, 2.85, 0.15, 'R'), flat(-0.08, 2.82, 0.2), flat(0.78, 2.85, 0.2),
        fibula(3.85, 'L'), fibula(3.6, 'R'),
      ],
      callouts: [
        { at: [-1.3, 1.95], side: 'L', text: 'Posterior tibial veins: a pair, with the artery between them' },
        { at: [-0.65, 3.05], side: 'L', text: 'Peroneal veins: deeper pair, near the fibula' },
        { at: [1.35, 3.8], side: 'L', text: 'Fibula: bright line with shadow' },
        { at: [0.6, 1.82], side: 'R', text: 'Veins fully closed; the arteries stay round', tone: 'amber' },
      ],
    },
    basis: 'Follows common venous duplex practice (SRU 2018 consensus on DVT imaging). Follow your department\'s protocol.',
  },
};
