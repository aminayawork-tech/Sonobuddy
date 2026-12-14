import type { Pt, SceneSpec, Shape } from '@/components/imageGuide/engine';
import type { QuizLessonData } from '../quiz';

/*
 * "Measure it right": the learner places two calipers on simulated images.
 * Every target point is computed from the same numbers that draw the shape,
 * so the calipers sit exactly on the drawn edges.
 */

/** Point along a tilted axis: d along it, off across it (+ = down-right of the axis). */
function axisFrame(c: Pt, rot: number) {
  const a = (rot * Math.PI) / 180;
  return (d: number, off = 0): Pt => [c[0] + d * Math.cos(a) - off * Math.sin(a), c[1] + d * Math.sin(a) + off * Math.cos(a)];
}
const r2 = (p: Pt): Pt => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000];

/** Skin, subcutaneous fat and abdominal wall muscle (curved probe views). */
const wall = (fat = 1.2, muscle = 0.7): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.18, echo: 1.0 },
  { kind: 'layer', top: 0.18, bottom: fat, echo: 0.28, texture: 'coarse' },
  { kind: 'layer', top: fat, bottom: fat + muscle, echo: 0.36, texture: 'striated' },
];
const BG = { echo: 0.38, texture: 'tissue' as const };

// ── AAA (transverse) ─────────────────────────────────────────────────────────
const vertebra = (c: Pt, half = 2.3): Shape => ({
  kind: 'tube', radius: 0.17, echo: 1.3, shadow: 0.93,
  pts: [[c[0] - half, c[1] + 0.75], [c[0] - half * 0.55, c[1] + 0.16], [c[0], c[1]], [c[0] + half * 0.55, c[1] + 0.16], [c[0] + half, c[1] + 0.75]],
});
const psoas = (c: Pt): Shape => ({ kind: 'ellipse', c, r: [1.1, 1.35], echo: 0.24, texture: 'coarse' });
const AAA_C: Pt = [0.6, 6.4];
const AAA_R = 2.0;          // sac radius to the inner edge of the wall
const AAA_WALL = 0.14;
const AAA_O = AAA_R + AAA_WALL; // outer edge
const AAA_SCENE: SceneSpec = {
  probe: 'curved', depth: 11, annotation: 'AO MID TRV', background: BG,
  shapes: [
    ...wall(1.1, 0.7),
    vertebra([0.3, 9.4]), psoas([4.1, 9.3]), psoas([-3.5, 9.4]),
    { kind: 'ellipse', c: [-2.9, 7.2], r: [1.0, 0.55], echo: 0.02 },
    // aneurysm sac: bright outer wall, crescent of mural thrombus, eccentric open lumen
    { kind: 'ellipse', c: AAA_C, r: [AAA_R, AAA_R], echo: 0.22, texture: 'fine', wall: { echo: 0.95, width: AAA_WALL } },
    { kind: 'ellipse', c: [AAA_C[0] - 0.25, AAA_C[1] - 0.35], r: [1.35, 1.3], echo: 0.02, texture: 'fluid' },
  ],
  callouts: [
    { at: [AAA_C[0] + 0.7, AAA_C[1] - AAA_O - 0.1], text: 'Front caliper on the OUTER edge of the wall', tone: 'amber' },
    { at: [AAA_C[0] + 0.7, AAA_C[1] + AAA_O + 0.1], text: 'Back caliper on the outer edge too', tone: 'amber' },
    { at: [AAA_C[0] + 1.3, AAA_C[1] + 1.2], text: 'Mural thrombus: part of the aneurysm, so it is included' },
    { at: [AAA_C[0] - 0.4, AAA_C[1] - 0.5], text: 'Open (flowing) lumen: never measure only this' },
    { at: [-2.9, 7.2], text: 'IVC' },
    { at: [-1.4, 10.2], text: 'Spine' },
  ],
};

// Oblique cut: a normal-size aorta sliced at an angle looks oval.
const OBL_C: Pt = [0.7, 7.6];
const obliqueScene = (oblique: boolean): SceneSpec => {
  const rx = oblique ? 1.55 : 1.0, ry = 1.0, o = 0.12, ox = o * rx / ry;
  return {
    probe: 'curved', depth: 12, annotation: 'AO DIST TRV', background: BG,
    shapes: [
      ...wall(1.2, 0.8),
      vertebra([0.3, 10.2]), psoas([4.2, 10.0]), psoas([-3.5, 10.1]),
      { kind: 'ellipse', c: [-2.6, 8.0], r: [0.95, 0.55], echo: 0.02 },
      { kind: 'ellipse', c: OBL_C, r: [rx, ry], echo: 0.02, wall: { echo: 0.95, width: o } },
    ],
    calipers: [
      { a: [OBL_C[0], OBL_C[1] - ry - o], b: [OBL_C[0], OBL_C[1] + ry + o] },
      { a: [OBL_C[0] - rx - ox, OBL_C[1]], b: [OBL_C[0] + rx + ox, OBL_C[1]] },
    ],
    readouts: [`AP ${(2 * (ry + o)).toFixed(1)} cm`, `TRV ${(2 * (rx + ox)).toFixed(1)} cm`],
    callouts: oblique
      ? [{ at: [OBL_C[0] + 1.0, OBL_C[1] + 1.5], text: 'Oval shape: a sign the cut is oblique', tone: 'amber' }]
      : [{ at: [OBL_C[0] + 0.9, OBL_C[1] + 1.4], text: 'Perpendicular to the long axis: round, AP and TRV match', tone: 'amber' }, { at: [-2.6, 8.0], text: 'IVC' }],
  };
};

// ── Kidney (long axis) ───────────────────────────────────────────────────────
function kidney(c: Pt, len: number, rot: number): Shape[] {
  const at = axisFrame(c, rot);
  const pyr: Shape[] = [-0.55, -0.2, 0.2, 0.55].flatMap((f) => [
    { kind: 'ellipse', c: at(f * len * 0.5, -1.05), r: [0.45, 0.32], rot, echo: 0.12 } as Shape,
    { kind: 'ellipse', c: at(f * len * 0.5, 1.05), r: [0.45, 0.32], rot, echo: 0.12 } as Shape,
  ]);
  return [
    // bright capsule as an even-width rim: a slightly larger bright ellipse under the cortex
    { kind: 'ellipse', c, r: [len / 2 + RK_CAP, 2.25 + RK_CAP], rot, echo: 1.0 },
    { kind: 'ellipse', c, r: [len / 2, 2.25], rot, echo: 0.3 },
    ...pyr,
    { kind: 'ellipse', c, r: [len / 2 - 1.3, 0.75], rot, echo: 0.95, texture: 'coarse' },
  ];
}
const RK_CAP = 0.08;
const RK_C: Pt = [1.0, 8.2];
const RK_ROT = 10;
const RK_LEN = 10.8;
const RK = axisFrame(RK_C, RK_ROT);
const RK_HALF = RK_LEN / 2 + RK_CAP; // outer edge of the bright capsule at each pole
const RK_SCENE: SceneSpec = {
  probe: 'curved', depth: 14, annotation: 'RK LONG', background: { echo: 0.45, texture: 'coarse' },
  shapes: [
    ...wall(1.1, 0.6),
    { kind: 'poly', poly: [[-12, 1.7], [3.5, 1.7], [1.5, 3.8], [-2.0, 5.2], [-5.5, 5.4], [-12, 6.0]], echo: 0.5, texture: 'fine' },
    ...kidney(RK_C, RK_LEN, RK_ROT),
  ],
  callouts: [
    { at: RK(-RK_HALF + 0.3, -1.4), text: 'Upper pole: caliper on the outer capsule', tone: 'amber' },
    { at: RK(RK_HALF - 0.3, 1.4), text: 'Lower pole: caliper on the outer capsule', tone: 'amber' },
    { at: RK(0), text: 'Central sinus fat' },
    { at: [-3.5, 3.4], text: 'Liver' },
  ],
};

// ── Endometrium (TV sagittal, zoomed) ────────────────────────────────────────
const EZ_C: Pt = [-0.6, 3.0];
const EZ = axisFrame(EZ_C, -30);
const ET_HALF = 0.42;  // half-thickness to the outer edge of the bright endometrial border
const ET_SCENE: SceneSpec = {
  probe: 'endo', depth: 5.5, fov: 80, annotation: 'ET SAG TV', background: { echo: 0.3, texture: 'coarse' },
  shapes: [
    { kind: 'ellipse', c: EZ_C, r: [2.8, 1.9], rot: -30, echo: 0.45, texture: 'smooth' },
    { kind: 'tube', pts: [EZ(1.6), EZ(5)], radius: [1.05, 0.9], echo: 0.48, texture: 'smooth' },
    // thin dark halo (inner myometrium), then the endometrium with a bright border
    { kind: 'ellipse', c: EZ(0), r: [2.2, 0.68], rot: -30, echo: 0.26, texture: 'smooth' },
    { kind: 'ellipse', c: EZ(0), r: [2.05, ET_HALF], rot: -30, echo: 1.0, texture: 'smooth' },
    { kind: 'ellipse', c: EZ(0), r: [1.97, ET_HALF - 0.08], rot: -30, echo: 0.4, texture: 'smooth' },
    { kind: 'tube', pts: [EZ(-1.9), EZ(2.4), EZ(4.5)], radius: 0.035, echo: 1.1 },
  ],
  callouts: [
    { at: EZ(0, -1.05), text: 'Outer edge of the bright border (front)', tone: 'amber' },
    { at: EZ(0, 1.05), text: 'Outer edge of the bright border (back)', tone: 'amber' },
    { at: EZ(1.5), text: 'Central cavity line: proof you are in midline' },
    { at: EZ(-1.4, 0.55), text: 'Dark halo: myometrium, not included' },
  ],
};

// ── CRL (embryo, zoomed) ─────────────────────────────────────────────────────
// The trunk is a tube from the head (crown end) to the rump; CRL = longest straight line.
const EMB: Pt[] = [[-0.75, 3.55], [-0.2, 3.75], [0.35, 3.82], [0.65, 3.72]];
const EMB_R = [0.33, 0.3, 0.25, 0.18];
const crlAxis = (() => {
  const [x0, y0] = EMB[0], [x1, y1] = EMB[3];
  const L = Math.hypot(x1 - x0, y1 - y0);
  return [(x1 - x0) / L, (y1 - y0) / L] as Pt;
})();
const CROWN: Pt = r2([EMB[0][0] - EMB_R[0] * crlAxis[0], EMB[0][1] - EMB_R[0] * crlAxis[1]]);
const RUMP: Pt = r2([EMB[3][0] + EMB_R[3] * crlAxis[0], EMB[3][1] + EMB_R[3] * crlAxis[1]]);
const YOLK: Pt = [1.4, 3.25];
const CRL_SCENE: SceneSpec = {
  probe: 'endo', depth: 5.5, fov: 80, annotation: 'CRL', background: { echo: 0.3, texture: 'coarse' },
  shapes: [
    { kind: 'ellipse', c: [0, 3.3], r: [3.4, 2.3], rot: -10, echo: 0.45, texture: 'smooth' },
    { kind: 'ellipse', c: [0, 3.2], r: [2.0, 1.5], rot: -10, echo: 0.68, texture: 'smooth' },
    { kind: 'ellipse', c: [0, 3.2], r: [1.75, 1.28], rot: -10, echo: 0.07, texture: 'fluid', enhance: 1.15 },
    { kind: 'ellipse', c: [-0.1, 3.62], r: [1.15, 0.6], rot: 6, echo: 0.015, texture: 'fluid', wall: { echo: 0.85, width: 0.035 } },
    { kind: 'tube', pts: EMB, radius: EMB_R, echo: 0.78, texture: 'smooth' },
    // limb buds
    { kind: 'tube', pts: [[-0.1, 4.0], [0.0, 4.2]], radius: 0.07, echo: 0.72, texture: 'smooth' },
    { kind: 'tube', pts: [[0.45, 3.95], [0.62, 4.13]], radius: 0.07, echo: 0.72, texture: 'smooth' },
    { kind: 'ellipse', c: [-0.8, 3.5], r: [0.12, 0.09], echo: 0.15 },
    { kind: 'ellipse', c: YOLK, r: [0.19, 0.19], echo: 0.02, wall: { echo: 1.1, width: 0.06 } },
  ],
  callouts: [
    { at: [CROWN[0] - 0.1, CROWN[1] - 0.4], text: 'Crown: top of the head', tone: 'amber' },
    { at: [RUMP[0] + 0.05, RUMP[1] + 0.45], text: 'Rump: bottom of the trunk', tone: 'amber' },
    { at: YOLK, text: 'Yolk sac: never part of the CRL' },
    { at: [0.05, 4.2], text: 'Limb buds: leave them out' },
    { at: [0.2, 3.05], text: 'Amnion' },
  ],
};

// ── Thyroid nodule (transverse, right lobe) ──────────────────────────────────
const skinNeck: Shape[] = [
  { kind: 'layer', top: 0, bottom: 0.1, echo: 1.0 },
  { kind: 'layer', top: 0.1, bottom: 0.32, echo: 0.3, texture: 'coarse' },
];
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
  ];
}
const RT_LOBE: Pt[] = [[-0.55, 1.15], [-0.2, 0.9], [0.5, 0.82], [1.15, 0.92], [1.45, 1.25], [1.42, 1.9], [1.15, 2.3], [0.5, 2.45], [-0.15, 2.3], [-0.5, 1.85]];
const NOD_C: Pt = [0.45, 1.64];
const NOD_ROT = -12;
const NOD_R: Pt = [0.6, 0.38];
const NOD_HALO = 0.06;
const NOD = axisFrame(NOD_C, NOD_ROT);
const NOD_HALF = NOD_R[0] + NOD_HALO * (NOD_R[0] / NOD_R[1]); // halo is drawn wider at the tips
const NODULE_SCENE: SceneSpec = {
  probe: 'linear', depth: 3.2, width: 4.2, annotation: 'RT LOBE MID NODULE TRV', background: { echo: 0.26, texture: 'coarse' },
  shapes: [
    ...skinNeck,
    { kind: 'ellipse', c: [-1.55, 0.72], r: [1.05, 0.34], rot: 10, echo: 0.3, texture: 'striated', grain: 10 },
    { kind: 'ellipse', c: [0.55, 0.6], r: [1.45, 0.2], rot: -4, echo: 0.3, texture: 'striated', grain: -4 },
    { kind: 'poly', poly: RT_LOBE, echo: 0.66, texture: 'fine' },
    { kind: 'ellipse', c: NOD_C, r: NOD_R, rot: NOD_ROT, echo: 0.5, texture: 'smooth', wall: { echo: 0.14, width: NOD_HALO } },
    { kind: 'ellipse', c: [-1.05, 2.0], r: [0.38, 0.38], echo: 0.02, wall: { echo: 1.0, width: 0.07 } },
    { kind: 'ellipse', c: [-1.9, 1.5], r: [0.48, 0.32], echo: 0.02, wall: { echo: 0.7, width: 0.04 } },
    { kind: 'ellipse', c: [0.55, 3.0], r: [1.0, 0.33], echo: 0.3, texture: 'striated' },
    ...trachea(2.35, 1.95),
  ],
  callouts: [
    { at: NOD(-NOD_HALF - 0.05, -0.35), text: 'Longest dimension: outer edge of the halo', tone: 'amber' },
    { at: NOD(0, NOD_R[1] + 0.25), text: 'Next: AP at right angles to this line' },
    { at: [-1.05, 2.0], text: 'CCA' },
    { at: [1.95, 1.4], text: 'Trachea' },
  ],
};

// ── CBD (zoomed) ─────────────────────────────────────────────────────────────
// Zoomed box at the porta hepatis: liver at the top, duct over the portal vein.
const CBD_C: Pt = [-0.6, 1.05];
const CBD = axisFrame(CBD_C, -6);
const CBD_LUMEN = 0.27;   // inner radius at the widest point
const CBD_WALL = 0.13;
const CBD_SCENE: SceneSpec = {
  probe: 'linear', depth: 3, width: 4, annotation: 'CBD (ZOOM)', background: { echo: 0.36, texture: 'fine' },
  shapes: [
    { kind: 'tube', pts: [CBD(-1.8), CBD(0), CBD(3.0)], radius: [0.17, CBD_LUMEN, 0.16], echo: 0.02, texture: 'fluid', wall: { echo: 1.25, width: CBD_WALL } },
    { kind: 'ellipse', c: [0.85, 1.6], r: [0.13, 0.13], echo: 0.02, wall: { echo: 1.1, width: 0.05 } },
    { kind: 'tube', pts: [[-2.4, 2.7], [2.4, 2.3]], radius: 0.45, echo: 0.02, texture: 'fluid', wall: { echo: 1.2, width: 0.1 } },
  ],
  callouts: [
    { at: CBD(0.25, -0.5), text: 'Inner edge to inner edge: the bright walls are left out', tone: 'amber' },
    { at: [0.85, 1.6], text: 'Hepatic artery crossing between' },
    { at: [-1.3, 2.6], text: 'Main portal vein' },
  ],
};

// ── Contracted gallbladder ───────────────────────────────────────────────────
const GB_C: Pt = [0.2, 4.4];
const GB_SMALL: SceneSpec = {
  probe: 'curved', depth: 8, annotation: 'GB LONG',
  shapes: [
    ...wall(0.9, 0.5),
    { kind: 'layer', top: 1.4, bottom: 10, echo: 0.5, texture: 'fine' },
    // contracted GB: bright outer layer, dark middle layer, bright mucosa, small lumen
    { kind: 'ellipse', c: GB_C, r: [2.3, 1.05], echo: 0.9, texture: 'smooth' },
    { kind: 'ellipse', c: GB_C, r: [2.12, 0.88], echo: 0.14, texture: 'smooth' },
    { kind: 'ellipse', c: GB_C, r: [1.98, 0.66], echo: 0.75, texture: 'smooth' },
    { kind: 'ellipse', c: GB_C, r: [1.86, 0.55], echo: 0.02, texture: 'fluid' },
  ],
  calipers: [{ a: [GB_C[0], GB_C[1] - 1.05], b: [GB_C[0], GB_C[1] - 0.55] }],
  readouts: ['GB wall 5 mm'],
  callouts: [
    { at: [GB_C[0] - 0.9, GB_C[1]], text: 'Small, contracted lumen' },
    { at: [GB_C[0] + 1.2, GB_C[1] - 0.82], text: 'Layered wall that looks thick because the GB is contracted', tone: 'amber' },
  ],
};

export const MEASURE2_LESSON: QuizLessonData = {
  id: 'measure2',
  title: 'Measure it right',
  summary: 'Know your landmarks before you freeze: AAA outer wall to outer wall, kidney pole to pole, endometrium outer edge to outer edge, CRL crown to rump, nodules at their longest, and the CBD inner wall to inner wall. Check the plane first, because a perfect caliper on an oblique cut is still wrong.',
  steps: [
    {
      kind: 'measure', id: 'aaa', title: 'AAA AP',
      prompt: 'Measure the AP diameter of this aorta in transverse. Place one caliper at the front and one at the back.',
      hint: 'Look for the bright outer wall, not the black flowing channel. The gray crescent inside the wall counts.',
      why: 'AP is measured from the outer edge of the front wall to the outer edge of the back wall, with any mural thrombus included. Measuring only the open lumen badly undersizes an aneurysm.',
      scene: AAA_SCENE,
      a: [AAA_C[0], AAA_C[1] - AAA_O], b: [AAA_C[0], AAA_C[1] + AAA_O], tol: 0.3,
      readout: ['AO AP', 'cm'],
    },
    {
      kind: 'choice', id: 'aaa-method', title: 'Which edge?',
      prompt: 'For an aortic diameter, which caliper placement is recommended?',
      hint: 'The aneurysm is the whole vessel, wall included.',
      why: 'The SVS 2018 guideline recommends outer wall to outer wall. Inner to inner leaves out both walls and reads a few millimetres small. Whatever your lab uses, use it the same way every time so follow-ups compare.',
      options: [
        { id: 'outer', label: 'Outer wall to outer wall' },
        { id: 'inner', label: 'Inner wall to inner wall' },
        { id: 'lumen', label: 'Edges of the flowing lumen' },
      ],
      answer: 'outer',
      wrong: {
        inner: 'Inner to inner leaves out both walls, so it reads a few millimetres small. Over time, that can change which surveillance group a patient falls in.',
        lumen: 'The flowing lumen can be much smaller than the aneurysm when there is mural thrombus. Measure the whole vessel.',
      },
      scene: AAA_SCENE,
    },
    {
      kind: 'choice', id: 'oblique', title: 'Oval aorta',
      prompt: 'This distal aorta looks oval: AP 2.2 cm but TRV 3.5 cm. What should you do before reporting the 3.5 cm?',
      hint: 'A round tube cut at an angle doesn\'t look round.',
      why: 'An oblique cut slices the round aorta at an angle, so it looks oval and one diameter is overstated. Find the long axis in sagittal, angle the probe perpendicular to it, and measure again.',
      options: [
        { id: 'plane', label: 'Check the plane: angle perpendicular to the aorta\'s long axis and remeasure' },
        { id: 'report', label: 'Report the 3.5 cm transverse as the maximum diameter' },
        { id: 'smaller', label: 'Report only the smaller AP number' },
        { id: 'depth', label: 'Increase the depth and measure again' },
      ],
      answer: 'plane',
      wrong: {
        report: 'An oblique cut can make a normal aorta look wide side to side. Fix the plane first.',
        smaller: 'Picking the smaller number doesn\'t fix the plane. Get a true transverse cut, then measure both.',
        depth: 'Depth changes how much you see, not the angle of the cut.',
      },
      scene: obliqueScene(true),
      reveal: obliqueScene(false),
    },
    {
      kind: 'measure', id: 'kidney', title: 'Kidney',
      prompt: 'Measure the length of this right kidney, pole to pole.',
      hint: 'Follow the kidney\'s long axis. The calipers go on the bright capsule at each tip, not on the sinus fat.',
      why: 'Kidney length is the longest pole-to-pole distance along the long axis. If the poles look rounded and the length short, rock the probe: a foreshortened kidney measures falsely small.',
      scene: RK_SCENE,
      a: r2(RK(-RK_HALF)), b: r2(RK(RK_HALF)), tol: 0.3,
      readout: ['RK', 'cm'],
    },
    {
      kind: 'measure', id: 'et', title: 'Endometrium',
      prompt: 'Measure the endometrial thickness on this midline sagittal image. Measure at the thickest part, straight across.',
      hint: 'The thickest part is the middle of the oval. Put each caliper where the bright border meets the dark halo.',
      why: 'Endometrial thickness is the double layer: outer bright edge to outer bright edge, at right angles to the cavity line. The dark halo around it is myometrium and is not included. Any fluid in the cavity is left out too.',
      scene: ET_SCENE,
      a: r2(EZ(0, -ET_HALF)), b: r2(EZ(0, ET_HALF)), tol: 0.14,
      readout: ['ET', 'mm'],
    },
    {
      kind: 'measure', id: 'crl', title: 'CRL',
      prompt: 'Measure the crown-rump length of this embryo.',
      hint: 'One caliper at the top of the head, the other at the bottom of the trunk. Look out for the round bubble near the rump.',
      why: 'CRL is a straight line from crown to rump in a neutral, mid-sagittal embryo. Leave out the yolk sac and the limb buds; they make the CRL too long. Most labs average three good measurements.',
      scene: CRL_SCENE,
      a: CROWN, b: RUMP, tol: 0.15,
      readout: ['CRL', 'cm'],
    },
    {
      kind: 'measure', id: 'nodule', title: 'Nodule',
      prompt: 'Measure this thyroid nodule\'s longest dimension on the transverse image.',
      hint: 'The nodule is tilted. Go tip to tip along its longest axis, on the outer edge of the thin dark halo.',
      why: 'Transverse: measure the longest dimension first, then the AP at right angles to it on the same image. Add the longest length on sagittal, so every nodule has three measurements. The halo is included.',
      scene: NODULE_SCENE,
      a: r2(NOD(-NOD_HALF)), b: r2(NOD(NOD_HALF)), tol: 0.12,
      readout: ['TRV', 'cm'],
    },
    {
      kind: 'measure', id: 'cbd', title: 'CBD',
      prompt: 'Measure the common bile duct at its widest point on this zoomed image.',
      hint: 'The duct is widest toward the left. Put each caliper on the inside of the bright wall, where it meets the black lumen.',
      why: 'The CBD is measured inner wall to inner wall, at right angles to the duct, at its widest point. Including the walls overstates it by a millimetre or more, which matters for a 6 mm cutoff. Zoom in first.',
      scene: CBD_SCENE,
      a: r2(CBD(0, -CBD_LUMEN)), b: r2(CBD(0, CBD_LUMEN)), tol: 0.11,
      readout: ['CBD', 'mm'],
    },
    {
      kind: 'choice', id: 'gb-wall', title: 'GB wall',
      prompt: 'The patient ate an hour ago. The gallbladder is small and its wall measures 5 mm. What should you do?',
      hint: 'How does a gallbladder look after it empties?',
      why: 'A contracted gallbladder\'s wall looks thick and layered even when it is normal. Note that the patient wasn\'t fasting and the GB is contracted; your lab may rescan after a fast. Wall thickness is judged on a distended GB.',
      options: [
        { id: 'note', label: 'Note it\'s contracted (not fasting): the wall can look falsely thick' },
        { id: 'thick', label: 'Report a thickened gallbladder wall' },
        { id: 'back', label: 'Measure the back wall instead' },
        { id: 'gain', label: 'Lower the gain until the wall looks thin' },
      ],
      answer: 'note',
      wrong: {
        thick: 'In a contracted GB, a normal wall looks thick. Reporting it as thickened can mislead the reader.',
        back: 'The back wall is blurred by enhancement in a full GB, and it is just as thick here. The problem is the contracted GB.',
        gain: 'Gain changes brightness, not the wall\'s real thickness.',
      },
      scene: GB_SMALL,
    },
  ],
};
