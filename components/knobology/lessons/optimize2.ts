import type { SceneSpec, Shape, Texture } from '@/components/imageGuide/engine';
import { ECHO_TTE_GUIDES } from '@/data/imageGuides/echo-tte';
import type { QuizLessonData } from '../quiz';

const wall = (fat = 1.1, muscle = 0.6): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.18, echo: 1.0 },
  { kind: 'layer', top: 0.18, bottom: fat, echo: 0.28, texture: 'coarse' },
  { kind: 'layer', top: fat, bottom: fat + muscle, echo: 0.36, texture: 'striated' },
];

// ── Bladder (harmonics) ───────────────────────────────────────────────────────
const bladder = (clutter: boolean): Shape[] => [
  ...wall(0.9),
  { kind: 'ellipse', c: [0, 5.2], r: [4.0, 2.9], echo: 0.015, texture: 'fluid', wall: { echo: 0.9, width: 0.1 }, enhance: 1.3 },
  ...(clutter ? [
    { kind: 'layer', top: 2.75, bottom: 2.87, echo: 0.55 } as Shape,
    { kind: 'layer', top: 3.3, bottom: 3.4, echo: 0.4 } as Shape,
    { kind: 'layer', top: 3.85, bottom: 3.93, echo: 0.28 } as Shape,
  ] : []),
];

// ── Gallbladder with a small stone (compounding) ─────────────────────────────
const gbStone = (compound: boolean): SceneSpec => {
  const tex: Texture = compound ? 'smooth' : 'tissue';
  return {
    probe: 'curved', depth: 12, annotation: 'GB LONG',
    background: { echo: 0.42, texture: tex },
    shapes: [
      ...wall(),
      { kind: 'ellipse', c: [0.3, 5.6], r: [3.4, 1.35], rot: -12, echo: 0.015, texture: 'fluid', wall: { echo: 0.95, width: compound ? 0.16 : 0.12 }, enhance: compound ? 1.12 : 1.3 },
      { kind: 'ellipse', c: [-0.4, 6.55], r: [0.28, 0.22], echo: 1.35, shadow: compound ? 0.22 : 0.9 },
    ],
    readouts: [compound ? 'Compounding ON' : 'Compounding OFF'],
  };
};

// ── Liver / right kidney (dynamic range) ─────────────────────────────────────
/** k < 1 squeezes every echo toward mid-grey, like a dynamic range set too high */
const squeeze = (e: number, k: number) => 0.42 + (e - 0.42) * k;
function ruq(k: number): SceneSpec {
  const flat = k < 1;
  const tex = (t?: Texture): Texture | undefined => (flat && t !== 'fluid' ? 'smooth' : t);
  const a = (12 * Math.PI) / 180, c: [number, number] = [1.2, 8.6], len = 10.6;
  const along = (d: number, off: number): [number, number] => [c[0] + d * Math.cos(a) - off * Math.sin(a), c[1] + d * Math.sin(a) + off * Math.cos(a)];
  const raw: Shape[] = [
    ...wall(1.1, 0.6),
    { kind: 'layer', top: 1.7, bottom: 1.85, echo: 0.9 },
    { kind: 'ellipse', c, r: [len / 2, 2.25], rot: 12, echo: 0.3, wall: { echo: 1.0, width: 0.15 } },
    ...[-0.55, -0.2, 0.2, 0.55].flatMap((f) => [
      { kind: 'ellipse', c: along(f * len * 0.5, -1.05), r: [0.45, 0.32], rot: 12, echo: 0.12 } as Shape,
      { kind: 'ellipse', c: along(f * len * 0.5, 1.05), r: [0.45, 0.32], rot: 12, echo: 0.12 } as Shape,
    ]),
    { kind: 'ellipse', c, r: [len / 2 - 1.3, 0.75], rot: 12, echo: 0.95, texture: 'coarse' },
    { kind: 'ellipse', c: [-3.2, 4.4], r: [0.75, 0.65], echo: 0.015, texture: 'fluid', wall: { echo: 0.8, width: 0.06 }, enhance: flat ? 1.1 : 1.4 },
  ];
  return {
    probe: 'curved', depth: 14, annotation: 'RK SAG / LIVER',
    background: { echo: 0.45, texture: tex('tissue') },
    shapes: raw.map((s) => ({
      ...s, echo: squeeze(s.echo, k), texture: tex(s.texture),
      ...(s.wall ? { wall: { ...s.wall, echo: squeeze(s.wall.echo, k) } } : {}),
    })),
  };
}

// ── Apical 4-chamber (persistence) ───────────────────────────────────────────
const A4C = ECHO_TTE_GUIDES['echo-tte-6'].scene!;
const ghost = (pts: [number, number][], echo: number): Shape => ({ kind: 'tube', pts, radius: 0.08, echo });
/** faint copies of the mitral and tricuspid leaflets from earlier frames, fanned between open and closed */
const smear: Shape[] = [
  ghost([[0.6, 10.9], [1.55, 9.45]], 0.75), ghost([[0.6, 10.9], [1.85, 9.85]], 0.6), ghost([[0.6, 10.9], [2.0, 10.25]], 0.45),
  ghost([[4.4, 10.7], [3.45, 9.65]], 0.75), ghost([[4.4, 10.7], [3.15, 10.0]], 0.6), ghost([[4.4, 10.7], [3.0, 10.35]], 0.45),
  ghost([[-0.7, 10.4], [-1.55, 9.25]], 0.7), ghost([[-0.7, 10.4], [-1.85, 9.75]], 0.5),
  ghost([[-3.3, 10.3], [-2.65, 9.1]], 0.7), ghost([[-3.3, 10.3], [-2.25, 9.6]], 0.5),
];

// ── Thyroid nodule (zoom) ────────────────────────────────────────────────────
const thyroid = (live: boolean): SceneSpec => ({
  probe: 'linear', depth: 2.4, width: 2.4, annotation: 'RT THY TRV',
  background: { echo: 0.55, texture: live ? 'fine' : 'coarse' },
  shapes: [
    { kind: 'layer', top: 0, bottom: 0.08, echo: 1.0 },
    { kind: 'layer', top: 0.08, bottom: 0.4, echo: 0.3, texture: live ? 'tissue' : 'coarse' },
    { kind: 'layer', top: 0.4, bottom: 0.65, echo: 0.36, texture: 'striated' },
    { kind: 'ellipse', c: [0.1, 1.35], r: [0.45, 0.38], echo: live ? 0.2 : 0.24, texture: live ? 'tissue' : 'coarse', wall: live ? { echo: 0.95, width: 0.03 } : { echo: 0.6, width: 0.09 } },
    { kind: 'ellipse', c: [0.22, 1.25], r: [0.17, 0.13], echo: live ? 0.02 : 0.12, texture: live ? 'fluid' : 'coarse' },
  ],
  readouts: [live ? 'Write zoom (live), depth 2.4 cm' : 'Read zoom ×3 (frozen image)'],
});

// ── Liver lesion (focal zone) ────────────────────────────────────────────────
const focus = (at: number): SceneSpec => {
  const deep = at > 6;
  return {
    probe: 'curved', depth: 14, annotation: 'LIVER RT LOBE',
    background: { echo: 0.45, texture: 'coarse' },
    shapes: [
      ...wall(1.1, 0.6),
      { kind: 'layer', top: 1.7, bottom: 1.85, echo: 0.9 },
      // the focal zone: finer, sharper detail
      { kind: 'layer', top: at - 1.4, bottom: at + 1.4, echo: 0.45, texture: 'fine' },
      { kind: 'tube', pts: [[-5, 5.0], [-1.5, 5.6]], radius: 0.35, echo: 0.02, wall: { echo: 1.0, width: deep ? 0.18 : 0.1 } },
      { kind: 'ellipse', c: [1.4, 9.2], r: [1.0, 0.85], echo: deep ? 0.2 : 0.28, texture: deep ? 'fine' : 'coarse', wall: deep ? { echo: 0.85, width: 0.08 } : { echo: 0.5, width: 0.25 } },
    ],
    readouts: [`Focus at ${at} cm`],
  };
};

// ── Gallbladder (overall gain) ───────────────────────────────────────────────
const gb = (gain: number, haze: number): SceneSpec => ({
  probe: 'curved', depth: 12, annotation: 'GB LONG', gain, haze,
  shapes: [
    ...wall(),
    { kind: 'ellipse', c: [0.3, 5.6], r: [3.4, 1.35], rot: -12, echo: 0.015, texture: 'fluid', wall: { echo: 0.95, width: 0.12 }, enhance: 1.3 },
    { kind: 'tube', pts: [[2.6, 8.4], [6, 8.0]], radius: 0.45, echo: 0.02, wall: { echo: 1.0, width: 0.1 } },
  ],
});

export const OPTIMIZE2_LESSON: QuizLessonData = {
  id: 'optimize2',
  title: 'Image optimization 2',
  summary: 'Harmonics clean up fluid, compounding smooths but can hide shadows, dynamic range sets contrast, persistence trades smoothness for lag, write zoom adds real detail, focus belongs at your target, and too much gain fills in anything that should be black.',
  steps: [
    {
      kind: 'choice', id: 'harmonics', title: 'Harmonics',
      prompt: 'The bladder should be black, but a grey haze and faint lines fill the front of it. The tissue around it looks fine. What helps most?',
      hint: 'Only the fluid looks wrong. Which setting is known for cleaning up clutter and reverberation?',
      why: 'Turn on tissue harmonic imaging. It builds the image from echoes made inside the tissue, so near-field clutter and reverberation drop out and fluid looks cleaner. Trade-off: a little less penetration in deep or large patients.',
      options: [
        { id: 'thi', label: 'Turn on tissue harmonics' },
        { id: 'gain-up', label: 'Raise the overall gain' },
        { id: 'depth', label: 'Increase the depth' },
        { id: 'persist', label: 'Raise persistence' },
      ],
      answer: 'thi',
      wrong: {
        'gain-up': 'More gain makes the haze brighter, not cleaner.',
        depth: 'Depth changes how far you see. The clutter stays.',
        persist: 'Persistence averages frames. It smooths noise a little but doesn\'t remove clutter.',
      },
      scene: { probe: 'curved', depth: 12, annotation: 'BLADDER TRV', shapes: bladder(true), haze: 1, readouts: ['THI off'] },
      reveal: {
        probe: 'curved', depth: 12, annotation: 'BLADDER TRV', shapes: bladder(false), readouts: ['THI on'],
        callouts: [{ at: [0, 4.2], text: 'Clean, black bladder' }],
      },
    },
    {
      kind: 'choice', id: 'compound', title: 'Compounding',
      prompt: 'There\'s a small bright focus in the gallbladder, but the shadow behind it is faint. Spatial compounding is on. What could help show the shadow?',
      hint: 'Compounding mixes beams from several angles.',
      why: 'Turn compounding off. Mixing beams from several angles smooths speckle and sharpens edges, which is why it is usually on, but beams from other angles also fill in shadows and enhancement. With it off the shadow shows, which helps call a stone (also put the focus at the stone).',
      options: [
        { id: 'off', label: 'Turn compounding off' },
        { id: 'gain-up', label: 'Raise the overall gain' },
        { id: 'thi-off', label: 'Turn harmonics off' },
        { id: 'dr-up', label: 'Raise the dynamic range' },
      ],
      answer: 'off',
      wrong: {
        'gain-up': 'More gain fills the shadow in even more.',
        'thi-off': 'Harmonics usually make shadows clearer, so leave them on.',
        'dr-up': 'A higher dynamic range lowers contrast, which makes a faint shadow even harder to see.',
      },
      scene: gbStone(true),
      reveal: { ...gbStone(false), callouts: [{ at: [-0.4, 6.55], text: 'Small stone' }, { at: [-0.6, 9.5], text: 'Shadow now clear', tone: 'amber' }] },
    },
    {
      kind: 'choice', id: 'dr', title: 'Dynamic range',
      prompt: 'Gain is fine, but the whole image looks flat and washed-out grey. The liver cyst isn\'t black and the kidney is hard to tell from the liver. What do you change?',
      hint: 'Which control sets how many shades of grey are shown, from soft to harsh?',
      why: 'Dynamic range is set too high, so the image is spread over too many greys and looks soft and low in contrast. Lower it for more contrast. Too low swings the other way: harsh black and white, and subtle differences get lost.',
      options: [
        { id: 'dr-down', label: 'Lower the dynamic range' },
        { id: 'dr-up', label: 'Raise the dynamic range' },
        { id: 'gain-down', label: 'Lower the overall gain' },
        { id: 'freq', label: 'Lower the frequency' },
      ],
      answer: 'dr-down',
      wrong: {
        'dr-up': 'That spreads the image over even more greys, so it gets flatter.',
        'gain-down': 'Lowering gain darkens everything, but the contrast between tissues stays poor.',
        freq: 'Frequency trades detail for depth. It isn\'t what makes an image look flat grey.',
      },
      scene: ruq(0.45),
      reveal: {
        ...ruq(1),
        callouts: [{ at: [-3.2, 4.4], text: 'Cyst black again' }, { at: [-2.5, 7.3], text: 'Cortex and liver easy to compare' }, { at: [1.2, 8.6], text: 'Bright sinus fat' }],
      },
    },
    {
      kind: 'choice', id: 'persist', title: 'Persistence',
      prompt: 'In this apical four-chamber view the image looks smooth, but the valve leaflets smear into faint ghost copies and motion seems to lag behind the real heart. What do you change?',
      hint: 'Something is blending each frame with the frames before it.',
      why: 'Persistence (frame averaging) is too high. It blends frames, which smooths still organs but blurs anything that moves fast. Lower it for the heart, valves and vessels; higher persistence is fine for still organs like the liver.',
      options: [
        { id: 'persist-down', label: 'Lower persistence' },
        { id: 'persist-up', label: 'Raise persistence' },
        { id: 'dr-down', label: 'Lower the dynamic range' },
        { id: 'compound', label: 'Turn on compounding' },
      ],
      answer: 'persist-down',
      wrong: {
        'persist-up': 'More averaging means even more ghosting and lag.',
        'dr-down': 'Dynamic range changes contrast. It doesn\'t cause ghost copies of moving parts.',
        compound: 'Compounding also combines several frames, so it can add to the blur on moving structures.',
      },
      scene: { ...A4C, callouts: undefined, shapes: [...A4C.shapes.map((x) => (x.texture === 'fine' ? { ...x, texture: 'smooth' as const } : x)), ...smear] },
      reveal: {
        ...A4C, readouts: ['Persistence low'],
        callouts: [{ at: [1.0, 9.6], text: 'Crisp mitral leaflet' }, { at: [-1.0, 9.6], text: 'Crisp tricuspid leaflet' }],
      },
    },
    {
      kind: 'choice', id: 'zoom', title: 'Zoom',
      prompt: 'You froze the image, then zoomed in on this small thyroid nodule to measure it. It looks blocky and blurry, and the edges are soft. What should you have done?',
      hint: 'One kind of zoom rescans the area; the other only enlarges the saved picture.',
      why: 'Use write (live) zoom, or less depth, before you freeze. Write zoom spends all the scan lines on the small area, so you get real extra detail. Read zoom on a frozen image only makes the same pixels bigger.',
      options: [
        { id: 'write', label: 'Use write (live) zoom before freezing' },
        { id: 'read-more', label: 'Zoom in further on the frozen image' },
        { id: 'gain-up', label: 'Raise the gain' },
        { id: 'freq-down', label: 'Lower the frequency' },
      ],
      answer: 'write',
      wrong: {
        'read-more': 'More read zoom only makes the pixels bigger. No new detail appears.',
        'gain-up': 'Gain makes it brighter, not sharper.',
        'freq-down': 'Lower frequency reduces detail. Keep a high frequency for the thyroid.',
      },
      scene: thyroid(false),
      reveal: { ...thyroid(true), callouts: [{ at: [0.1, 1.73], text: 'Sharp margin to measure on', tone: 'amber' }, { at: [0.22, 1.25], text: 'Small cystic part now visible' }] },
    },
    {
      kind: 'choice', id: 'focus', title: 'Focus',
      prompt: 'You want to look at the small lesion deep in the liver at about 9 cm. Its edges look soft and blurry. Look at the focus setting. What do you change?',
      hint: 'The beam is narrowest, and the image sharpest, at the focal zone.',
      why: 'Move the focal zone to the level of the lesion (or just below its middle). The beam is narrowest there, so detail and edges are sharpest. Extra focal zones can help, but they slow the frame rate.',
      options: [
        { id: 'focus', label: 'Move the focus down to the lesion' },
        { id: 'gain-up', label: 'Raise the overall gain' },
        { id: 'depth-up', label: 'Increase the depth' },
        { id: 'persist', label: 'Raise persistence' },
      ],
      answer: 'focus',
      wrong: {
        'gain-up': 'Gain makes it brighter, not sharper. The edges stay soft.',
        'depth-up': 'The lesion is already in view. More depth makes it smaller and doesn\'t sharpen it.',
        persist: 'Persistence smooths the image over time. It won\'t sharpen the edges.',
      },
      scene: focus(3),
      reveal: { ...focus(9), callouts: [{ at: [1.4, 9.2], text: 'Lesion margins now sharp' }] },
    },
    {
      kind: 'choice', id: 'gain', title: 'Too bright',
      prompt: 'Everything looks bright, and the gallbladder and portal vein are filled in with grey. What do you change first?',
      hint: 'The whole image is too bright, top to bottom.',
      why: 'Overall gain is too high. Lower it until fluid is black and the liver is mid-grey. Too much gain can fake sludge or debris and hide shadows; then fine-tune with TGC.',
      options: [
        { id: 'gain-down', label: 'Lower the overall gain' },
        { id: 'thi', label: 'Turn on harmonics' },
        { id: 'tgc', label: 'Raise the deep TGC' },
        { id: 'dr-up', label: 'Raise the dynamic range' },
      ],
      answer: 'gain-down',
      wrong: {
        thi: 'Harmonics help with clutter, but here everything, tissue included, is too bright. That\'s gain.',
        tgc: 'Raising TGC makes it brighter still.',
        'dr-up': 'A higher dynamic range makes the image greyer, not darker.',
      },
      scene: gb(1.7, 0.6),
      reveal: { ...gb(1, 0), callouts: [{ at: [0.3, 5.6], text: 'Bile black again' }, { at: [4.2, 8.2], text: 'Portal vein clear' }] },
    },
  ],
};
