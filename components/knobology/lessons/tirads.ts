import type { Pt, SceneSpec, Shape } from '@/components/imageGuide/engine';
import type { QuizLessonData } from '../quiz';

/*
 * ACR TI-RADS 2017 (Tessler et al., JACR 2017), walked through one nodule.
 * Points: composition + echogenicity + shape + margin + echogenic foci.
 * TR1 0 · TR2 2 · TR3 3 · TR4 4–6 · TR5 ≥7.
 *
 * Nodule A: solid (2) + hypoechoic (2) + taller-than-wide (3) + smooth (0)
 *           + punctate echogenic foci (3) = 10 points → TR5; largest 1.1 cm → FNA (TR5 ≥1.0 cm).
 * Nodule B: spongiform (0, no further points) → TR1.
 */

// Right lobe, transverse: patient's right on screen left, so the CCA is lateral (screen left)
// and the trachea medial (screen right).
const skin: Shape[] = [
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

function lobeScene(nodule: Shape[], extra: Partial<SceneSpec> = {}): SceneSpec {
  return {
    probe: 'linear', depth: 3.2, width: 4.2, annotation: 'RT LOBE MID TRV', background: { echo: 0.26, texture: 'coarse' },
    shapes: [
      ...skin,
      // SCM (anterolateral) and strap muscles (right over the lobe)
      { kind: 'ellipse', c: [-1.55, 0.72], r: [1.05, 0.34], rot: 10, echo: 0.3, texture: 'striated', grain: 10 },
      { kind: 'ellipse', c: [0.55, 0.6], r: [1.45, 0.2], rot: -4, echo: 0.3, texture: 'striated', grain: -4 },
      { kind: 'poly', poly: RT_LOBE, echo: 0.66, texture: 'fine' },
      ...nodule,
      { kind: 'ellipse', c: [-1.05, 2.0], r: [0.38, 0.38], echo: 0.02, wall: { echo: 1.0, width: 0.07 } },
      { kind: 'ellipse', c: [-1.9, 1.5], r: [0.48, 0.32], echo: 0.02, wall: { echo: 0.7, width: 0.04 } },
      { kind: 'ellipse', c: [0.55, 3.0], r: [1.0, 0.33], echo: 0.3, texture: 'striated' },
      ...trachea(2.35, 1.95),
    ],
    ...extra,
  };
}

// ── Nodule A: solid, hypoechoic, taller-than-wide, smooth, punctate echogenic foci ──
const A_C: Pt = [0.5, 1.64];
const A_R: Pt = [0.42, 0.56]; // width 0.84 cm, AP 1.12 cm
const FOCI: Pt[] = [[0.38, 1.42], [0.62, 1.55], [0.45, 1.8], [0.68, 1.86], [0.33, 1.66], [0.55, 2.0]];
const NODULE_A: Shape[] = [
  { kind: 'ellipse', c: A_C, r: A_R, echo: 0.4, texture: 'smooth' },
  ...FOCI.map((c): Shape => ({ kind: 'ellipse', c, r: [0.03, 0.03], echo: 1.45 })),
];
const SCENE_A = lobeScene(NODULE_A);
const SCENE_A_SIZE = lobeScene(NODULE_A, {
  calipers: [
    { a: [A_C[0] - A_R[0], A_C[1]], b: [A_C[0] + A_R[0], A_C[1]] },
    { a: [A_C[0], A_C[1] - A_R[1]], b: [A_C[0], A_C[1] + A_R[1]] },
  ],
  readouts: ['W 0.8 cm', 'AP 1.1 cm', 'SAG L 1.0 cm'],
});
const callA = (extra: { at: Pt; text: string; tone?: 'amber' | 'blue' }[]): SceneSpec => ({ ...SCENE_A, callouts: extra });

// ── Nodule B: spongiform (many tiny cysts making up most of the nodule) ──────
const B_C: Pt = [0.45, 1.64];
const B_R: Pt = [0.66, 0.46];
const MICROCYSTS: Shape[] = (() => {
  const out: Shape[] = [];
  let i = 0;
  const step = 0.085;
  for (let iy = -5; iy <= 5; iy++) {
    for (let ix = -8; ix <= 8; ix++) {
      i++;
      const x = ix * step + (iy % 2 ? step / 2 : 0), y = iy * step;
      if ((x / (B_R[0] - 0.06)) ** 2 + (y / (B_R[1] - 0.06)) ** 2 > 1) continue;
      const jx = (((i * 37) % 7) - 3) * 0.005, jy = (((i * 53) % 5) - 2) * 0.005;
      const r = 0.03 + ((i * 29) % 4) * 0.005;
      out.push({ kind: 'ellipse', c: [B_C[0] + x + jx, B_C[1] + y + jy], r: [r, r * 0.85], echo: 0.02 });
    }
  }
  return out;
})();
const SCENE_B = lobeScene([
  { kind: 'ellipse', c: B_C, r: B_R, echo: 0.72, texture: 'smooth', wall: { echo: 0.3, width: 0.04 } },
  ...MICROCYSTS,
], {
  callouts: [
    { at: [B_C[0] + 0.25, B_C[1] - 0.15], text: 'Many tiny cysts through most of the nodule: spongiform', tone: 'amber' },
    { at: [-1.05, 2.0], text: 'CCA' },
  ],
});

export const TIRADS_LESSON: QuizLessonData = {
  id: 'tirads',
  title: 'TI-RADS scoring',
  summary: 'ACR TI-RADS adds points from five features: composition, echogenicity, shape, margin and echogenic foci. The total gives the TR level, and the TR level plus the largest size decides FNA or follow-up. Score every nodule the same way, feature by feature.',
  steps: [
    {
      kind: 'choice', id: 'composition', title: 'Composition',
      prompt: 'Score this nodule with ACR TI-RADS, one feature at a time. First: what is its composition?',
      hint: 'Look for any black fluid spaces inside the nodule.',
      why: 'No fluid spaces: solid (or almost completely solid) scores 2 points. Composition is about how much of the nodule is fluid versus tissue.',
      options: [
        { id: 'cystic', label: 'Cystic or almost completely cystic (0 points)' },
        { id: 'spongiform', label: 'Spongiform (0 points)' },
        { id: 'mixed', label: 'Mixed cystic and solid (1 point)' },
        { id: 'solid', label: 'Solid or almost completely solid (2 points)' },
      ],
      answer: 'solid',
      wrong: {
        cystic: 'A cyst is black (anechoic). This nodule is gray tissue all the way through.',
        spongiform: 'Spongiform means many tiny cysts through most of the nodule. There are no cysts here.',
        mixed: 'Mixed needs a real fluid part. The bright dots are not fluid.',
      },
      scene: callA([
        { at: [A_C[0] - 0.15, A_C[1] + 0.25], text: 'Solid: tissue throughout, no fluid spaces', tone: 'amber' },
        { at: [-0.3, 1.3], text: 'Normal thyroid' },
      ]),
    },
    {
      kind: 'choice', id: 'echo', title: 'Echogenicity',
      prompt: 'Echogenicity: compare the solid part of the nodule with the thyroid around it, and with the strap muscles in front.',
      hint: 'It\'s darker than the thyroid. Is it darker than the strap muscles too?',
      why: 'Darker than the thyroid but not darker than the strap muscles is hypoechoic: 2 points. "Very hypoechoic" (3 points) is reserved for nodules darker than the strap muscles.',
      options: [
        { id: 'an', label: 'Anechoic (0 points)' },
        { id: 'iso', label: 'Hyperechoic or isoechoic (1 point)' },
        { id: 'hypo', label: 'Hypoechoic (2 points)' },
        { id: 'very', label: 'Very hypoechoic (3 points)' },
      ],
      answer: 'hypo',
      wrong: {
        an: 'Anechoic is black, like fluid. This is gray tissue.',
        iso: 'Isoechoic would match the thyroid. This nodule is clearly darker.',
        very: 'Very hypoechoic means darker than the strap muscles. Compare it with the muscle band in front of the lobe.',
      },
      scene: callA([
        { at: [A_C[0] + 0.15, A_C[1] + 0.3], text: 'Darker than the thyroid', tone: 'amber' },
        { at: [1.2, 0.58], text: 'Strap muscles: the nodule is not darker than these' },
        { at: [-0.3, 1.3], text: 'Normal thyroid' },
      ]),
    },
    {
      kind: 'choice', id: 'shape', title: 'Shape',
      prompt: 'Shape: on this transverse image, compare the nodule\'s height (front to back) with its width (side to side).',
      hint: 'Is it taller than it is wide? Height is measured straight down the screen.',
      why: 'Taller-than-wide scores 3 points: the AP height is greater than the width. Judge it on the transverse image only; on sagittal, nodules can look falsely tall.',
      options: [
        { id: 'wide', label: 'Wider-than-tall (0 points)' },
        { id: 'tall', label: 'Taller-than-wide (3 points)' },
      ],
      answer: 'tall',
      wrong: { wide: 'Compare again: the nodule is about 1.1 cm front to back but only about 0.8 cm side to side.' },
      scene: { ...SCENE_A_SIZE, readouts: ['W 0.8 cm', 'AP 1.1 cm'], callouts: [{ at: [A_C[0] + 0.3, A_C[1] - A_R[1] + 0.1], text: 'AP (height) is greater than the width', tone: 'amber' }] },
    },
    {
      kind: 'choice', id: 'margin', title: 'Margin',
      prompt: 'Margin: how does the edge of the nodule look where it meets the thyroid?',
      hint: 'Follow the edge all the way around. Any bumps, spikes or breaks through the thyroid capsule?',
      why: 'A smooth, clear edge scores 0 points. Note that an ill-defined margin also scores 0; lobulated or irregular scores 2, and extension outside the thyroid scores 3.',
      options: [
        { id: 'smooth', label: 'Smooth (0 points)' },
        { id: 'ill', label: 'Ill-defined (0 points)' },
        { id: 'irreg', label: 'Lobulated or irregular (2 points)' },
        { id: 'ete', label: 'Extra-thyroidal extension (3 points)' },
      ],
      answer: 'smooth',
      wrong: {
        ill: 'The edge is easy to trace all the way around, so it is well defined.',
        irreg: 'Lobulated or irregular edges have bumps or spikes. This edge is a smooth curve.',
        ete: 'Extension means the nodule breaks through the thyroid capsule. This one stays well inside the lobe.',
      },
      scene: callA([{ at: [A_C[0] - A_R[0] - 0.05, A_C[1] + 0.1], text: 'Smooth, clear edge', tone: 'amber' }]),
    },
    {
      kind: 'choice', id: 'foci', title: 'Bright dots',
      prompt: 'Echogenic foci: what are the tiny bright dots inside the nodule?',
      hint: 'They are very small, have no shadow behind them, and no tail.',
      why: 'Tiny bright dots with no shadow or tail are punctate echogenic foci: 3 points. Echogenic foci points add up, so a nodule with more than one type scores each type.',
      options: [
        { id: 'none', label: 'None or large comet-tail artifacts (0 points)' },
        { id: 'macro', label: 'Macrocalcifications (1 point)' },
        { id: 'rim', label: 'Peripheral (rim) calcifications (2 points)' },
        { id: 'punct', label: 'Punctate echogenic foci (3 points)' },
      ],
      answer: 'punct',
      wrong: {
        none: 'Large comet tails have a V-shaped tail behind them, usually in a cystic part. These dots have no tail.',
        macro: 'Macrocalcifications are big enough to cast an acoustic shadow. These dots are tiny with no shadow.',
        rim: 'Rim calcification runs along the edge of the nodule. These dots are inside it.',
      },
      scene: callA(FOCI.slice(0, 2).map((at) => ({ at, text: 'Punctate echogenic focus: tiny, no shadow, no tail', tone: 'amber' as const }))),
    },
    {
      kind: 'choice', id: 'total', title: 'Total',
      prompt: 'Add it up: solid 2 + hypoechoic 2 + taller-than-wide 3 + smooth 0 + punctate foci 3. What is the total and TR level?',
      hint: 'TR3 is 3 points, TR4 is 4 to 6, TR5 is 7 or more.',
      why: '10 points is TR5 (7 or more points), the highest suspicion level. The points, not your overall impression, set the TR level.',
      options: [
        { id: 'tr4', label: '7 points: TR4' },
        { id: 'tr5-8', label: '8 points: TR5' },
        { id: 'tr5', label: '10 points: TR5' },
        { id: 'tr4b', label: '10 points: TR4' },
      ],
      answer: 'tr5',
      wrong: {
        tr4: 'Check the sum: 2 + 2 + 3 + 0 + 3. And 7 points is already TR5.',
        'tr5-8': 'Right level, wrong sum. Add the five scores again.',
        tr4b: 'The sum is right, but TR4 stops at 6 points. 7 or more is TR5.',
      },
      scene: SCENE_A,
    },
    {
      kind: 'choice', id: 'fna', title: 'FNA?',
      prompt: 'The largest dimension is 1.1 cm (AP). What does ACR TI-RADS suggest for a TR5 nodule of this size?',
      hint: 'TR5: FNA at 1.0 cm or more; follow-up at 0.5 to 0.9 cm.',
      why: 'TR5 meets the FNA size at 1.0 cm or more (follow-up at 0.5 cm or more). For comparison: TR4 FNA 1.5 cm or more, follow-up 1.0 cm; TR3 FNA 2.5 cm or more, follow-up 1.5 cm. The interpreting physician makes the final recommendation.',
      options: [
        { id: 'fna', label: 'Meets the FNA size threshold' },
        { id: 'follow', label: 'Follow-up ultrasound only' },
        { id: 'none', label: 'No FNA or follow-up needed' },
      ],
      answer: 'fna',
      wrong: {
        follow: 'Follow-up alone is for TR5 nodules 0.5 to 0.9 cm. This one is 1.1 cm.',
        none: 'Under ACR TI-RADS, a TR5 nodule of 0.5 cm or more gets at least follow-up.',
      },
      scene: SCENE_A_SIZE,
    },
    {
      kind: 'choice', id: 'spongiform', title: 'Spongiform',
      prompt: 'A different nodule: it is made up mostly of many tiny cysts, like a sponge. What TR level is it?',
      hint: 'Spongiform has a special rule: once it is spongiform, you don\'t add points for the other features.',
      why: 'Spongiform scores 0 and no further points are added, so it is TR1 (benign): no FNA. Tiny bright dots in a spongiform nodule are usually the back walls of the little cysts, not punctate foci.',
      options: [
        { id: 'tr1', label: 'TR1: no FNA' },
        { id: 'tr3', label: 'TR3: follow-up' },
        { id: 'tr4', label: 'TR4: FNA at 1.5 cm' },
      ],
      answer: 'tr1',
      wrong: {
        tr3: 'Don\'t add points for echogenicity or anything else once a nodule is spongiform. It stays at 0.',
        tr4: 'Spongiform nodules score 0 points. They are TR1.',
      },
      scene: SCENE_B,
    },
  ],
};
