import type { SceneSpec, Shape } from '@/components/imageGuide/engine';
import type { QuizLessonData } from '../quiz';

// Linear-probe sketches of leg and neck vessels in long axis (4 cm wide, 4 cm deep).
const skin = (fat = 0.8): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.12, echo: 1.0 },
  { kind: 'layer', top: 0.12, bottom: fat, echo: 0.26, texture: 'coarse' },
  { kind: 'layer', top: fat, bottom: fat + 0.07, echo: 0.95 },
];
/** femoral / popliteal vein in long axis; flow toward the heart (screen left) */
const legVein = (flow = true, r = 0.45): Shape => ({ kind: 'tube', pts: [[-3, 1.75], [3, 1.6]], radius: r, echo: 0.02, wall: { echo: 0.75, width: 0.05 }, ...(flow ? { flow: { dir: -1 as const } } : {}) });
const legArtery: Shape = { kind: 'tube', pts: [[-3, 2.75], [3, 2.6]], radius: 0.3, echo: 0.02, wall: { echo: 1.0, width: 0.08 } };
/** common carotid artery in long axis */
const cca = (flow = true, dir: 1 | -1 = 1): Shape => ({ kind: 'tube', pts: [[-3, 2.25], [3, 2.05]], radius: 0.33, echo: 0.02, wall: { echo: 1.0, width: 0.08 }, ...(flow ? { flow: { dir } } : {}) });
const ij = (dir: 1 | -1 = -1): Shape => ({ kind: 'tube', pts: [[-3, 1.2], [3, 1.05]], radius: 0.32, echo: 0.02, wall: { echo: 0.7, width: 0.04 }, flow: { dir } });
const neckBase = (): Shape[] => [...skin(0.45), { kind: 'layer', top: 0.52, bottom: 0.75, echo: 0.36, texture: 'striated' }];

const VEIN_BOX: [number, number, number, number] = [-1.1, 0.95, 1.1, 2.4];
const veinScene = (extra: Partial<SceneSpec> = {}): SceneSpec => ({
  probe: 'linear', depth: 4, width: 4, annotation: 'RT FV LONG',
  shapes: [...skin(), legVein(), legArtery],
  color: { box: VEIN_BOX, steer: -20 },
  ...extra,
});

export const COLOR2_LESSON: QuizLessonData = {
  id: 'color2',
  title: 'Color Doppler troubleshooting',
  summary: 'Most color problems come down to gain, scale, angle and box size. Fill the lumen without bleeding, match the scale to the flow you expect, give the beam an angle to the vessel, keep the box small, and always read the color bar before you call a direction.',
  steps: [
    {
      kind: 'choice', id: 'gain-low', title: 'Gaps',
      prompt: 'Scale is already low for this vein, but color only shows as a thin stripe in the middle and doesn\'t reach the walls. What do you change first?',
      hint: 'The scale is fine. Which control sets how sensitive the color is?',
      why: 'Raise the color gain until a few speckles appear in the tissue, then back it off just until they go. Too little gain can make an open vein look narrowed or even clotted.',
      options: [
        { id: 'gain-up', label: 'Raise the color gain' },
        { id: 'scale-up', label: 'Raise the scale' },
        { id: 'bgain-up', label: 'Raise the B-mode gain' },
        { id: 'box', label: 'Make the color box bigger' },
      ],
      answer: 'gain-up',
      wrong: {
        'scale-up': 'A higher scale makes color less sensitive to slow flow, so the gaps would get worse.',
        'bgain-up': 'B-mode gain brightens the grey image. It doesn\'t change how much color you see.',
        box: 'A bigger box only slows the frame rate. It doesn\'t make the color more sensitive.',
      },
      scene: veinScene({ color: { box: VEIN_BOX, steer: -20, fill: 0.3 }, readouts: ['Scale ±10 cm/s'] }),
      reveal: veinScene({
        readouts: ['Scale ±10 cm/s', 'Color gain raised'],
        callouts: [{ at: [0.3, 1.66], text: 'Color now fills wall to wall' }, { at: [-1.6, 2.7], text: 'Artery (outside the box, no color)' }],
      }),
    },
    {
      kind: 'choice', id: 'gain-high', title: 'Bleeding',
      prompt: 'Color spills over the vein walls and speckles of red and blue show up in the tissue around it. What\'s wrong?',
      hint: 'Is there real flow in the muscle and fat?',
      why: 'Color gain is too high. Lower it until the speckles in the tissue disappear and the color stops at the walls. Bleeding over the wall can hide a small clot or plaque.',
      options: [
        { id: 'gain-down', label: 'Color gain too high: lower it' },
        { id: 'scale-down', label: 'Scale too high: lower it' },
        { id: 'steer', label: 'Steer the box the other way' },
        { id: 'flow', label: 'Real flow in the tissue' },
      ],
      answer: 'gain-down',
      wrong: {
        'scale-down': 'Lowering the scale makes color more sensitive, so the noise would get worse.',
        steer: 'Steering changes the angle to the vessel. It won\'t clear random speckles in the tissue.',
        flow: 'Muscle and fat don\'t have flow like this. Random red and blue dots in tissue are noise.',
      },
      scene: veinScene({
        shapes: [...skin(), legVein(), legArtery, { kind: 'tube', pts: [[-3, 1.75], [3, 1.6]], radius: 0.56, echo: 0.02, flow: { dir: -1 } }],
        color: { box: [-1.1, 0.88, 1.1, 2.4], steer: -20, noise: 0.9 },
        readouts: ['Scale ±10 cm/s'],
      }),
      reveal: veinScene({
        readouts: ['Scale ±10 cm/s', 'Color gain lowered'],
        callouts: [{ at: [0.3, 1.66], text: 'Color stops at the walls' }, { at: [0.6, 1.08], text: 'Tissue clear of speckles', tone: 'amber' }],
      }),
    },
    {
      kind: 'choice', id: 'alias', title: 'Aliasing',
      prompt: 'This is a normal common carotid artery, yet the middle of the lumen is a mosaic of red, yellow and blue. What is the best fix?',
      hint: 'Look at the scale. Normal carotid flow is much faster than 10 cm/s.',
      why: 'This is aliasing: the flow is faster than the color scale can show, so the color wraps around. Raise the scale (or shift the baseline) until the lumen is one color. If it still aliases at a sensible scale, look for a real stenosis.',
      options: [
        { id: 'scale-up', label: 'Raise the scale (PRF)' },
        { id: 'gain-up', label: 'Raise the color gain' },
        { id: 'wf-up', label: 'Raise the wall filter' },
        { id: 'stenosis', label: 'Report a stenosis' },
      ],
      answer: 'scale-up',
      wrong: {
        'gain-up': 'Gain changes how much color you see, not the speed it can show. The mosaic stays.',
        'wf-up': 'The wall filter removes slow signals near the walls. It doesn\'t stop fast flow wrapping around.',
        stenosis: 'Not yet. A scale this low will make any normal artery alias. Fix the scale first, then judge.',
      },
      scene: {
        probe: 'linear', depth: 4, width: 4, annotation: 'RT CCA LONG',
        shapes: [...neckBase(), cca(), { kind: 'tube', pts: [[-3, 2.25], [3, 2.05]], radius: 0.2, echo: 0.02, flow: { dir: 1, mosaic: true } }],
        color: { box: [-1.2, 1.5, 1.2, 2.8], steer: 20 },
        readouts: ['Scale ±10 cm/s'],
      },
      reveal: {
        probe: 'linear', depth: 4, width: 4, annotation: 'RT CCA LONG',
        shapes: [...neckBase(), cca()],
        color: { box: [-1.2, 1.5, 1.2, 2.8], steer: 20 },
        readouts: ['Scale ±40 cm/s'],
        callouts: [{ at: [0.5, 2.15], text: 'Smooth, single-color flow' }],
      },
    },
    {
      kind: 'choice', id: 'slow', title: 'Slow flow',
      prompt: 'You are checking this vein for flow. Color gain is fine, but there is no color in the vein at all. Look at the scale. What do you change?',
      hint: 'Venous flow is slow. Can a scale of ±50 cm/s show it?',
      why: 'The scale is set for arteries, so slow venous flow is filtered out. Lower the scale (and keep the wall filter low). If flow is still hard to see, try power Doppler or augment with a calf squeeze before calling it absent.',
      options: [
        { id: 'scale-down', label: 'Lower the scale' },
        { id: 'scale-up', label: 'Raise the scale' },
        { id: 'clot', label: 'Report no flow (thrombosis)' },
        { id: 'dr', label: 'Lower the dynamic range' },
      ],
      answer: 'scale-down',
      wrong: {
        'scale-up': 'A higher scale makes color even less sensitive to slow flow.',
        clot: 'Not yet. The vein is anechoic and the scale is far too high. Optimize first, then compress and check again.',
        dr: 'Dynamic range changes the grey-scale contrast, not the color.',
      },
      scene: veinScene({
        annotation: 'RT POP V LONG',
        shapes: [...skin(0.7), legVein(false, 0.42), legArtery],
        readouts: ['Scale ±50 cm/s'],
      }),
      reveal: veinScene({
        annotation: 'RT POP V LONG',
        shapes: [...skin(0.7), legVein(true, 0.42), legArtery],
        readouts: ['Scale ±8 cm/s'],
        callouts: [{ at: [0.3, 1.66], text: 'Slow venous flow now fills the vein' }],
      }),
    },
    {
      kind: 'choice', id: 'angle', title: 'Angle',
      prompt: 'The vessel dips in the middle of the image. The two ends show color (blue on one side, red on the other), but the flat middle part shows none. Why?',
      hint: 'Doppler needs part of the flow to be moving toward or away from the probe.',
      why: 'Where the vessel runs at 90° to the beam there is almost no Doppler shift, so no color. Steer the box and heel-toe the probe so the beam meets the vessel at an angle. The red/blue change here is just the vessel turning, not reversed flow.',
      options: [
        { id: 'angle', label: 'The beam is at 90° to the flow: steer / heel-toe' },
        { id: 'clot', label: 'A clot in the middle' },
        { id: 'gain-up', label: 'Color gain too low' },
        { id: 'reverse', label: 'Flow reverses in the middle' },
      ],
      answer: 'angle',
      wrong: {
        clot: 'The lumen is clear and the gap sits exactly where the vessel is flat. That points to angle, not clot.',
        'gain-up': 'Gain is fine: both ends fill to the walls. Only the flat part is empty.',
        reverse: 'The flow goes the same way all along. The color changes because the vessel turns relative to the beam.',
      },
      scene: {
        probe: 'linear', depth: 4, width: 4, annotation: 'LT SFA LONG',
        shapes: [
          ...skin(0.7),
          { kind: 'tube', pts: [[-3, 1.4], [-0.9, 2.05], [0.9, 2.05], [3, 1.4]], radius: 0.3, echo: 0.02, wall: { echo: 1.0, width: 0.08 } },
          // color fades out as the vessel turns flat (90° to the beam)
          { kind: 'tube', pts: [[-3, 1.4], [-1.3, 1.93], [-0.55, 2.05]], radius: [0.3, 0.27, 0.04], echo: 0.02, flow: { dir: -1 } },
          { kind: 'tube', pts: [[0.55, 2.05], [1.3, 1.93], [3, 1.4]], radius: [0.04, 0.27, 0.3], echo: 0.02, flow: { dir: 1 } },
        ],
        color: { box: [-1.9, 1.0, 1.9, 2.6] },
      },
      reveal: {
        probe: 'linear', depth: 4, width: 4, annotation: 'LT SFA LONG',
        shapes: [...skin(0.7), { kind: 'tube', pts: [[-3, 1.45], [3, 2.35]], radius: 0.3, echo: 0.02, wall: { echo: 1.0, width: 0.08 }, flow: { dir: -1 } }],
        color: { box: [-1.6, 1.0, 1.0, 2.8], steer: 20 },
        readouts: ['Box steered, probe heel-toed'],
        callouts: [{ at: [0.0, 1.9], text: 'Color fills the whole segment' }],
      },
    },
    {
      kind: 'choice', id: 'box', title: 'Big box',
      prompt: 'The color looks OK, but the image is jerky and the frame rate has dropped to 8 Hz. What should you change?',
      hint: 'The machine has to send many color pulses for every line inside the box.',
      why: 'A wide, deep box needs many more color lines, so the frame rate falls. Shrink the box to just cover the vessel (and avoid extra depth). Smooth, fast frames help you catch short flow events.',
      options: [
        { id: 'shrink', label: 'Shrink the color box to the vessel' },
        { id: 'gain-down', label: 'Lower the color gain' },
        { id: 'depth-up', label: 'Increase the depth' },
        { id: 'persist', label: 'Turn persistence up' },
      ],
      answer: 'shrink',
      wrong: {
        'gain-down': 'Gain changes how much color shows, not how fast the frames come.',
        'depth-up': 'More depth makes each pulse take longer, so frame rate drops further.',
        persist: 'More persistence smooths by averaging frames. It makes motion laggier, not faster.',
      },
      scene: {
        probe: 'linear', depth: 4, width: 4, annotation: 'RT CCA LONG',
        shapes: [...neckBase(), ij(), cca()],
        color: { box: [-1.95, 0.3, 0.6, 3.8], steer: 20 },
        readouts: ['FR 8 Hz'],
      },
      reveal: {
        probe: 'linear', depth: 4, width: 4, annotation: 'RT CCA LONG',
        shapes: [...neckBase(), ij(), cca()],
        color: { box: [-1.0, 1.65, 1.0, 2.6], steer: 20 },
        readouts: ['FR 22 Hz'],
        callouts: [{ at: [0.6, 2.15], text: 'Box just covers the artery' }],
      },
    },
    {
      kind: 'choice', id: 'direction', title: 'Color bar',
      prompt: 'On this neck view the carotid artery (deeper) is blue and the jugular vein (closer to the skin) is red. A classmate says the carotid flow is reversed. What do you check first?',
      hint: 'Does red always mean artery?',
      why: 'Read the color bar: the color above its baseline is flow toward the probe. Here the bar is inverted, so blue means toward. Color shows direction relative to the beam (it also flips when you steer the other way), not artery or vein. Confirm with spectral Doppler before calling reversed flow.',
      options: [
        { id: 'bar', label: 'Check the color bar and steering' },
        { id: 'reverse', label: 'Report reversed carotid flow' },
        { id: 'scale', label: 'Raise the scale' },
        { id: 'swap', label: 'The vessels are mislabeled' },
      ],
      answer: 'bar',
      wrong: {
        reverse: 'Not before checking the bar. Red and blue mean toward or away from the probe, not artery and vein.',
        scale: 'Scale changes the speed range shown, not which color means which direction.',
        swap: 'The deeper, thick-walled tube is the carotid. The colors are the problem, not the labels.',
      },
      scene: {
        probe: 'linear', depth: 4, width: 4, annotation: 'RT CCA / IJV LONG',
        shapes: [...neckBase(), ij(1), cca(true, -1)],
        color: { box: [-1.1, 0.7, 1.1, 2.6], steer: 20 },
        readouts: ['Color bar: BLUE above baseline'],
      },
      reveal: {
        probe: 'linear', depth: 4, width: 4, annotation: 'RT CCA / IJV LONG',
        shapes: [...neckBase(), ij(-1), cca(true, 1)],
        color: { box: [-1.1, 0.7, 1.1, 2.6], steer: 20 },
        readouts: ['Color bar: RED above baseline'],
        callouts: [{ at: [0.6, 2.15], text: 'CCA: toward the probe = red' }, { at: [0.6, 1.12], text: 'IJV: away from the probe = blue' }],
      },
    },
  ],
};
