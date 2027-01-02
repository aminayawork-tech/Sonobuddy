import type { ImageGuide } from './types';
import type { Callout, Pt, SceneSpec, Shape } from '@/components/imageGuide/engine';
import { artery, bone, muscle, round, skin, vein } from './anatomy';
import { breast } from './breast-ultrasound';
import { DVT_GUIDES } from './dvt';
import { RUQ_GUIDES } from './ruq';
import { PELVIC_US_GUIDES } from './pelvic-us';
import { ECHO_TTE_GUIDES } from './echo-tte';

/*
 * The second plane for every Anatomy Trainer spot, so each one can be seen
 * across (transverse) and lengthwise (sagittal). Right side of the body.
 * Transverse: patient's right on screen left. Sagittal: head on screen left.
 */

const VENOUS = ['Venous preset; depth so the vein sits in the middle of the image.', 'Very light pressure: veins flatten easily.'];
const ARTERIAL = ['Arterial preset; depth so the artery sits in the middle of the image.', 'Gain low enough that the inside of the artery is black.'];
const ABD = ['Abdominal preset, curved probe.', 'Depth so the whole area fits with a little room below it.'];
const VASC_BASIS = 'Follows common vascular duplex practice (IAC vascular testing standards). Follow your department\'s protocol.';
const ABD_BASIS = 'Follows the AIUM practice parameter for abdominal ultrasound. Follow your department\'s protocol.';

const guide = (view: string, settings: string[], normal: string[], mistake: string, scene: SceneSpec, basis: string): ImageGuide =>
  ({ view, annotate: scene.annotation, onScreen: [view], settings, normal, mistakes: [mistake], scene, basis });
const at = (x: number, y: number, text: string, tone?: 'amber'): Callout => ({ at: [x, y], text, ...(tone && { tone }) });

/** Open vein in cross-section. */
const oval = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'ellipse', c: [x, y], r: [rx, ry], echo: 0.02, wall: { echo: 0.65, width: 0.04 } });
const nerve = (x: number, y: number, r: number): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r * 0.8], echo: 0.55, texture: 'coarse', wall: { echo: 1.0, width: 0.04 } });
const tendon = (x: number, y: number, rx: number, ry: number): Shape => ({ kind: 'ellipse', c: [x, y], r: [rx, ry], echo: 0.85, texture: 'coarse' });
const fat = (top: number, bottom: number): Shape => ({ kind: 'layer', top, bottom, echo: 0.42, texture: 'coarse' });
/** Bright line of fascia, curved or straight. */
const fascia = (pts: Pt[], radius = 0.035): Shape => ({ kind: 'tube', pts, radius, echo: 1.05 });
const shadowBone = (pts: Pt[], radius = 0.07): Shape => ({ kind: 'tube', pts, radius, echo: 1.35, shadow: 0.94 });

/** Skin, fat and belly wall muscle for a curved probe. */
const wall: Shape[] = [
  { kind: 'layer', top: 0, bottom: 0.18, echo: 1.0 },
  { kind: 'layer', top: 0.18, bottom: 1.2, echo: 0.28, texture: 'coarse' },
  { kind: 'layer', top: 1.2, bottom: 1.9, echo: 0.36, texture: 'striated' },
];
const BG = { echo: 0.38, texture: 'tissue' as const };
const LIVER = { echo: 0.55, texture: 'fine' as const };
const bigArtery = (pts: Pt[], radius: number | number[]): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 0.95, width: 0.12 } });
const bigVein = (pts: Pt[], radius: number | number[]): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 0.6, width: 0.05 } });
const dot = (x: number, y: number, r: number, wallEcho = 0.95, width = 0.1): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r], echo: 0.02, wall: { echo: wallEcho, width } });
const spine = (x: number, y: number): Shape => ({ kind: 'tube', radius: 0.17, echo: 1.3, shadow: 0.93, pts: [[x - 2.3, y + 0.75], [x - 1.25, y + 0.16], [x, y], [x + 1.25, y + 0.16], [x + 2.3, y + 0.75]] });
/** Opens the walls where two vessels meet. */
const join = (pts: Pt[], radius: number | number[]): Shape => ({ kind: 'tube', pts, radius, echo: 0.02 });
/** Front of the spine seen lengthwise: short bright lines with discs between. */
const spineLong = (y: number): Shape[] => [-9.4, -5.4, -1.4, 2.6, 6.6].map((x) => ({ kind: 'tube', pts: [[x, y], [x + 3, y]], radius: 0.14, echo: 1.3, shadow: 0.93 }));

/** One half of a side-by-side picture, as its own full picture. */
function half(src: ImageGuide, side: 'L' | 'R', view: string, annotation: string, extra: Callout[] = []): ImageGuide {
  const s = src.scene!;
  const mine = <T extends { side?: 'L' | 'R' }>(list: T[] = []) => list.filter((x) => !x.side || x.side === side).map((x) => ({ ...x, side: undefined }));
  return {
    ...src, view, annotate: annotation,
    scene: { ...s, layout: 'full', dualLabels: undefined, annotation, readouts: undefined, shapes: mine(s.shapes), callouts: [...mine(s.callouts), ...extra], calipers: mine(s.calipers) },
  };
}

/** Kidney cut across: round, with the bright centre opening toward the middle of the body (dir 1 = screen right). */
function kidneyAcross(c: Pt, dir: 1 | -1): Shape[] {
  const [x, y] = c;
  return [
    { kind: 'ellipse', c, r: [2.5, 2.25], echo: 0.3, wall: { echo: 1.0, width: 0.14 } },
    ...([[-0.95, -1.2], [-1.6, 0.1], [-0.95, 1.3], [0.35, -1.5], [0.35, 1.55]] as Pt[]).map(([dx, dy]): Shape => ({ kind: 'ellipse', c: [x + dx * dir, y + dy], r: [0.38, 0.34], echo: 0.12 })),
    { kind: 'ellipse', c: [x + 0.15 * dir, y], r: [1.25, 0.85], echo: 0.95, texture: 'coarse' },
    { kind: 'poly', poly: ([[0.3, -0.8], [1.3, -0.62], [2.7, -0.95], [2.7, 1.05], [1.3, 0.72], [0.3, 0.8]] as Pt[]).map(([dx, dy]): Pt => [x + dx * dir, y + dy]), echo: 0.95, texture: 'coarse' },
    { kind: 'tube', pts: [[x + 0.8 * dir, y + 0.05], [x + 2.4 * dir, y + 0.05], [x + 3.6 * dir, y + 0.15], [x + 4.8 * dir, y + 0.45]], radius: [0.16, 0.26, 0.3, 0.32], echo: 0.02, wall: { echo: 0.6, width: 0.05 } },
  ];
}

const VEIN_NORMAL = ['Thin, smooth walls and a black inside.', 'The width changes a little with breathing.'];
const CAPSULE: Shape = { kind: 'layer', top: 1.9, bottom: 2.05, echo: 0.9 };

const PORTA: SceneSpec = {
  probe: 'curved', depth: 9, annotation: 'PORTA HEPATIS TRV', background: { echo: 0.46, texture: 'fine' },
  shapes: [
    ...wall, CAPSULE,
    dot(0, 6.2, 0.85, 1.0, 0.13), dot(-0.95, 5.02, 0.33, 0.95, 0.08), dot(0.9, 5.0, 0.29, 1.0, 0.1),
  ],
  callouts: [at(0, 6.2, 'Main portal vein: the face'), at(-1.65, 4.85, 'Common bile duct: the ear on the patient\'s right'), at(1.55, 4.85, 'Hepatic artery: the other ear'), at(-2.6, 3.6, 'Liver')],
};
const PANC_SAG: SceneSpec = {
  probe: 'curved', depth: 13, annotation: 'PANC SAG', background: BG,
  shapes: [
    ...wall,
    { kind: 'poly', poly: [[-11, 2.0], [1.2, 2.0], [-0.6, 4.4], [-4.5, 6.1], [-11, 7.0]], ...LIVER },
    ...spineLong(11.3),
    bigArtery([[-10, 9.2], [0, 9.35], [10, 9.5]], [1.0, 0.95, 0.88]),
    bigArtery([[-4.6, 8.4], [-4.9, 7.5], [-5.6, 6.9]], 0.26),
    bigArtery([[-2.9, 8.45], [-2.3, 7.75], [-0.9, 7.45], [4, 7.6], [9, 7.9]], 0.28),
    { kind: 'ellipse', c: [-0.6, 5.35], r: [1.5, 0.85], rot: 12, echo: 0.8, texture: 'fine' },
    dot(-0.3, 6.62, 0.36, 0.5, 0.04),
  ],
  callouts: [
    at(-0.9, 5.2, 'Pancreas cut across: an oval'), at(0.5, 6.65, 'Splenic vein: a small black circle behind it', 'amber'),
    at(4.2, 7.6, 'SMA'), at(3, 9.4, 'Aorta'), at(-4, 3.7, 'Left lobe of the liver'),
  ],
};
/** The echo lab shows the heart on screen right; flip it so the head is on screen left here. */
const IVC_SAG: SceneSpec = (() => {
  const s = ECHO_TTE_GUIDES['echo-tte-15'].scene!;
  const flip = ([x, y]: Pt): Pt => [-x, y];
  const line = (v?: number | Pt[]) => (Array.isArray(v) ? v.map(flip).reverse() : v);
  return {
    ...s, annotation: 'IVC SAG', layout: 'full', mmode: undefined, readouts: undefined,
    shapes: s.shapes.map((h) => ({ ...h, c: h.c && flip(h.c), rot: h.rot && -h.rot, pts: h.pts?.map(flip), poly: h.poly?.map(flip), top: line(h.top), bottom: line(h.bottom) })),
    callouts: [at(3.5, 8.1, 'IVC'), at(-0.9, 5.1, 'Hepatic vein joining it'), at(-5.4, 7.1, 'Right atrium of the heart')],
  };
})();
const SUBCLAV: SceneSpec = {
  probe: 'linear', depth: 4, width: 4, annotation: 'RT SUBCLAV SHORT AXIS',
  shapes: [
    ...skin(0.5), muscle(0.5, 1.25), fat(1.25, 4),
    { kind: 'ellipse', c: [-1.45, 1.05], r: [0.5, 0.2], echo: 1.3, shadow: 0.95 },
    round(-0.3, 2.35, 0.32), oval(0.65, 1.95, 0.46, 0.36),
    { kind: 'layer', top: [[-2, 3.3], [2, 3.2]], bottom: [[-2, 3.37], [2, 3.27]], echo: 1.25 },
  ],
  callouts: [
    at(-1.45, 1.05, 'Collarbone: bright line with a shadow'), at(-0.3, 2.35, 'Subclavian artery: round, thick walls, deeper'),
    at(0.65, 1.95, 'Subclavian vein: larger, in front and toward the feet'), at(1.4, 3.25, 'Pleura: bright line that slides with breathing', 'amber'),
  ],
};
const AFTER_SPLIT: SceneSpec = {
  probe: 'linear', depth: 4, width: 4, annotation: 'RT ICA / ECA TRV',
  shapes: [
    ...skin(0.45), muscle([[-2, 0.45], [2, 0.45]], [[-2, 1.15], [0.4, 1.0], [2, 0.6]]), fat(1.15, 4),
    oval(-1.2, 1.7, 0.5, 0.34), round(-0.2, 2.2, 0.32), round(0.65, 1.65, 0.22),
    shadowBone([[-2, 3.5], [-0.5, 3.35], [0.9, 3.5]], 0.06),
  ],
  callouts: [
    at(-0.2, 2.2, 'Internal carotid: larger, deeper, toward the back'), at(0.65, 1.65, 'External carotid: smaller, closer to the front'),
    at(-1.2, 1.7, 'Internal jugular vein'), at(-1.3, 0.8, 'Neck muscle (sternocleidomastoid)'),
  ],
};
const PAIR_TIP = 'An artery with a vein on each side is normal below the elbow and knee. Press lightly: the veins close and the artery stays round.';

/** Saphenous vein lengthwise, between its two bright lines of fascia. */
const saphenous = (annotation: string, name: string, r: number, y: number, depth = 2.5): SceneSpec => ({
  probe: 'linear', depth, width: 4, annotation,
  shapes: [
    { kind: 'layer', top: 0, bottom: 0.1, echo: 1.0 }, { kind: 'layer', top: 0.1, bottom: depth, echo: 0.26, texture: 'coarse' },
    muscle(y + r + 0.16, depth, 4),
    fascia([[-2.2, y - r - 0.16], [2.2, y - r - 0.2]]), fascia([[-2.2, y + r + 0.16], [2.2, y + r + 0.13]], 0.045),
    vein([[-2.2, y + 0.02], [2.2, y - 0.03]], r),
  ],
  callouts: [
    at(0, y, name), at(-1.5, y - r - 0.17, 'Upper fascia line'), at(1.5, y + r + 0.15, 'Lower fascia line, on the muscle'), ...(y - r > 0.75 ? [at(1.4, 0.45, 'Fat under the skin')] : []),
  ],
});
/** Arm surface vein lengthwise, alone in the fat above the muscle. */
const armVein = (annotation: string, name: string, y: number, r: number): SceneSpec => ({
  probe: 'linear', depth: 2.2, width: 3.6, annotation,
  shapes: [...skin(1.2), fascia([[-2, 1.2], [2, 1.16]], 0.04), muscle(1.24, 2.2, 4), vein([[-2, y + 0.03], [2, y - 0.03]], r)],
  callouts: [at(0, y, name), at(-1.3, 1.19, 'Fascia: the vein stays above it'), at(1.2, 1.7, 'Muscle')],
});

export const ANATOMY_PLANE_GUIDES: Record<string, ImageGuide> = {
  // ── Arteries, across ──────────────────────────────────────────────────────
  'anat-bulb-t': guide('Transverse through the carotid bulb', ARTERIAL, ['One wide, round artery just before it splits in two.', 'Smooth walls with nothing sticking into the black center.'],
    'Sliding too fast. Go up slowly and watch one circle become two.', {
      probe: 'linear', depth: 4, width: 4, annotation: 'RT BULB TRV',
      shapes: [
        ...skin(0.45), muscle([[-2, 0.45], [2, 0.45]], [[-2, 1.15], [0.4, 1.0], [2, 0.6]]), fat(1.15, 4),
        oval(-1.05, 1.65, 0.55, 0.38), { kind: 'ellipse', c: [0.3, 2.0], r: [0.5, 0.42], echo: 0.02, wall: { echo: 1.0, width: 0.07 } },
        shadowBone([[-2, 3.5], [-0.5, 3.35], [0.9, 3.5]], 0.06),
      ],
      callouts: [at(0.3, 2.0, 'Carotid bulb: wider than the artery below it'), at(-1.05, 1.65, 'Internal jugular vein: closes with light pressure'), at(-1.3, 0.8, 'Neck muscle (sternocleidomastoid)')],
    }, VASC_BASIS),
  'anat-ica-t': guide('Transverse just above the bulb', ARTERIAL, ['The internal carotid is usually the larger one, toward the back and side.', 'Smooth walls and a black center.'],
    'Deciding by size alone. Check the waveform to be sure which one is which.', AFTER_SPLIT, VASC_BASIS),
  'anat-eca-t': guide('Transverse just above the bulb', ARTERIAL, ['The external carotid is usually the smaller one, toward the front and middle.', 'Small branches leave it as you slide up.'],
    'Deciding by size alone. Look for branches, then check the waveform.', AFTER_SPLIT, VASC_BASIS),
  'anat-vert-t': guide('Transverse, low neck, angled to the side', ARTERIAL, ['A small round artery, deeper than the carotid.', 'It hides behind bone at some levels. That is normal.'],
    'Stopping at the bone shadow. Slide up or down a little to reach the gap between bones.', {
      probe: 'linear', depth: 4.5, width: 4, annotation: 'RT VERT TRV',
      shapes: [
        ...skin(0.45), muscle(0.45, [[-2, 1.15], [2, 0.8]]), fat(1.15, 2.5), muscle(2.5, 4.5, 4),
        oval(-0.55, 1.65, 0.55, 0.38), round(0.65, 1.85, 0.34), round(-0.35, 3.1, 0.17),
        shadowBone([[-1.9, 3.75], [-1.1, 3.55], [-0.35, 3.65], [0.5, 3.5]], 0.07),
      ],
      callouts: [at(-0.85, 3.1, 'Vertebral artery: small and deep', 'amber'), at(0.65, 1.85, 'Common carotid artery'), at(-0.55, 1.65, 'Internal jugular vein'), at(0.2, 3.52, 'Neck bone with a shadow')],
    }, VASC_BASIS),
  'anat-subclav-t': guide('Short axis below the collarbone', ARTERIAL, ['The artery is round and pulses.', 'The vein is larger and changes with breathing.'],
    'Mixing up the two. The vein is in front of the artery and closer to the feet.', SUBCLAV, VASC_BASIS),
  'anat-ax-t': guide('Transverse in the armpit', ARTERIAL, ['The artery stays round when you press.', 'Nerves sit around it as small bright circles.'],
    'Calling the larger vein the artery. Press lightly: the vein closes.', {
      probe: 'linear', depth: 4, width: 4, annotation: 'RT AXILLARY A TRV',
      shapes: [
        ...skin(0.9), fat(0.9, 2.9), muscle(2.9, 4),
        nerve(-1.15, 1.55, 0.2), nerve(-0.95, 2.5, 0.18), nerve(0.05, 2.6, 0.17), round(-0.5, 2.0, 0.33), oval(0.7, 1.75, 0.6, 0.42),
      ],
      callouts: [at(-0.5, 2.0, 'Axillary artery: round, thick walls'), at(0.7, 1.75, 'Axillary vein: larger and oval'), at(-1.15, 1.55, 'Nerves: bright rim, speckled inside')],
    }, VASC_BASIS),
  'anat-brach-t': guide('Transverse, inner upper arm', ARTERIAL, ['One round artery with a small vein on each side.', 'Smooth, bright walls.'],
    'Pressing so hard that both veins vanish and you miss them.', {
      probe: 'linear', depth: 3.2, width: 3.6, annotation: 'RT BRACHIAL A TRV',
      shapes: [
        ...skin(0.5), muscle([[-2, 0.5], [2, 0.5]], 3.2), { kind: 'ellipse', c: [0, 1.3], r: [1.15, 0.55], echo: 0.44, texture: 'coarse' },
        nerve(0.05, 0.9, 0.14), round(0, 1.38, 0.23), oval(-0.55, 1.4, 0.2, 0.15), oval(0.55, 1.42, 0.2, 0.15),
        shadowBone([[-1.3, 2.6], [-0.5, 2.38], [0.3, 2.42], [1, 2.65]]),
      ],
      callouts: [at(0, 1.38, 'Brachial artery'), at(-0.95, 1.45, 'Brachial vein, one on each side'), at(0.45, 0.85, 'Median nerve'), at(-1.3, 0.95, 'Biceps side'), at(0.9, 2.62, 'Upper arm bone with a shadow')],
    }, VASC_BASIS),
  'anat-radial-t': guide('Transverse at the wrist, thumb side', ARTERIAL, ['A small round artery just under the skin.', PAIR_TIP],
    'Pressing too hard, which closes this shallow artery.', {
      probe: 'linear', depth: 2, width: 3, annotation: 'RT RADIAL WRIST TRV',
      shapes: [
        ...skin(0.3), fat(0.3, 2), tendon(0.75, 0.55, 0.3, 0.16), round(-0.2, 0.55, 0.13), oval(-0.45, 0.6, 0.06, 0.05), oval(0.04, 0.62, 0.06, 0.05),
        muscle(0.85, 1.25, 3), shadowBone([[-1.6, 1.15], [-0.8, 1.2], [0, 1.25], [1.6, 1.4]], 0.05),
      ],
      callouts: [at(-0.85, 0.5, 'Radial artery: small, round, shallow'), at(0.75, 0.55, 'Wrist tendon'), at(-0.9, 1.2, 'Radius bone with a shadow')],
    }, VASC_BASIS),
  'anat-ulnar-t': guide('Transverse at the wrist, little-finger side', ARTERIAL, ['A small round artery with the ulnar nerve right beside it.', PAIR_TIP],
    'Taking the nerve for the artery. The nerve is speckled and has no flow.', {
      probe: 'linear', depth: 2, width: 3, annotation: 'RT ULNAR WRIST TRV',
      shapes: [
        ...skin(0.3), fat(0.3, 2), tendon(0.95, 0.5, 0.28, 0.18), nerve(0.3, 0.72, 0.15), round(-0.15, 0.66, 0.12), oval(-0.38, 0.7, 0.06, 0.05),
        muscle(1.0, 1.4, 3), shadowBone([[-1.6, 1.5], [-0.5, 1.42], [0.5, 1.38], [1.6, 1.35]], 0.05),
      ],
      callouts: [at(-0.8, 0.6, 'Ulnar artery: small and round'), at(0.35, 0.95, 'Ulnar nerve: right beside it, toward the little finger'), at(0.95, 0.5, 'Wrist tendon'), at(-0.9, 1.45, 'Bone with a shadow')],
    }, VASC_BASIS),
  'anat-cfa-t': guide('Transverse at the groin crease, without and with pressure', ARTERIAL, ['Round, with thick bright walls. It pulses.', 'It stays open when you press. The vein beside it closes.'],
    'Mixing it up with the vein. The artery is on the outer side; the vein is on the inner side.', DVT_GUIDES['dvt-cfv-compress'].scene!, VASC_BASIS),
  'anat-popa-t': guide('Transverse behind the knee, without and with pressure', ARTERIAL, ['Round, and deeper than the vein when you scan from behind.', 'It stays open when you press. The vein closes.'],
    'Picking the first circle you see. From behind, that one is the vein.', DVT_GUIDES['dvt-pop'].scene!, VASC_BASIS),
  'anat-dfa-t': guide('Transverse just below the groin crease', ARTERIAL, ['Two round arteries: one near the skin, one deeper.', 'Both stay round when you press.'],
    'Following the deep one down the thigh by mistake. The femoral artery stays closer to the skin.', {
      probe: 'linear', depth: 4.5, width: 4, annotation: 'RT FA / DFA TRV',
      shapes: [
        ...skin(0.7), muscle([[-2, 0.7], [2, 0.7]], [[-2, 1.4], [0, 1.05], [2, 0.8]]), { kind: 'layer', top: 1.4, bottom: 4.5, echo: 0.4, texture: 'coarse' },
        round(-0.1, 1.75, 0.31), round(-0.6, 2.85, 0.26), oval(0.7, 2.2, 0.42, 0.34),
      ],
      callouts: [at(-0.6, 2.85, 'Deep femoral artery: deeper and toward the outer thigh', 'amber'), at(-0.1, 1.75, 'Femoral artery: closer to the skin'), at(0.7, 2.2, 'Femoral vein: inner side')],
    }, VASC_BASIS),
  'anat-fa-t': guide('Transverse, mid thigh', ARTERIAL, ['Round, with smooth bright walls.', 'The femoral vein is right behind it.'],
    'Losing it in the lower thigh. It gets deeper as it heads behind the knee.', {
      probe: 'linear', depth: 4.5, width: 4, annotation: 'RT FA MID TRV',
      shapes: [
        ...skin(0.7), muscle(0.7, 4.5, 4), { kind: 'poly', poly: [[-1.5, 0.85], [1.5, 0.85], [1.15, 1.55], [-1.1, 1.6]], echo: 0.3, texture: 'striated' },
        { kind: 'ellipse', c: [0, 2.45], r: [0.85, 0.85], echo: 0.44, texture: 'coarse' }, fascia([[-1.6, 1.68], [0, 1.66], [1.6, 1.6]]),
        round(-0.1, 2.1, 0.27), oval(0.05, 2.85, 0.4, 0.28),
      ],
      callouts: [at(-0.1, 2.1, 'Femoral artery'), at(0.05, 2.85, 'Femoral vein: deeper, closes with pressure'), at(-0.7, 1.2, 'Sartorius muscle: the roof over the vessels')],
    }, VASC_BASIS),
  'anat-ata-t': guide('Transverse, front outer shin', ARTERIAL, ['A small artery sitting on a bright line between the two leg bones.', PAIR_TIP],
    'Looking too shallow. Follow the bright line between the bones and look right on top of it.', {
      probe: 'linear', depth: 4, width: 4.4, annotation: 'RT ATA TRV',
      shapes: [
        ...skin(0.35), muscle(0.35, 4, 5), fascia([[-1.5, 2.75], [0, 2.68], [1.3, 2.55]], 0.045),
        shadowBone([[0.95, 1.1], [1.25, 1.9], [1.3, 2.6]], 0.08), shadowBone([[-2.1, 2.3], [-1.75, 2.35], [-1.5, 2.75]], 0.08),
        round(-0.1, 2.42, 0.15), oval(-0.42, 2.46, 0.12, 0.09), oval(0.22, 2.42, 0.12, 0.09),
      ],
      callouts: [at(-0.1, 2.02, 'Anterior tibial artery, with a small vein on each side'), at(0.75, 2.62, 'Interosseous membrane: bright line', 'amber'), at(1.35, 1.5, 'Shin bone (tibia)'), at(-1.85, 2.3, 'Fibula'), at(-0.6, 1.1, 'Tibialis anterior muscle')],
    }, VASC_BASIS),
  'anat-pta-t': guide('Transverse behind the inner ankle bone', ARTERIAL, ['Round and shallow, between the tendons and the nerve.', PAIR_TIP],
    'Calling a tendon a vessel. Rock the probe: tendons turn dark, and they have no flow.', {
      probe: 'linear', depth: 2.5, width: 3.6, annotation: 'RT PTA ANKLE TRV',
      shapes: [
        ...skin(0.3), fat(0.3, 2.5), tendon(-1.2, 0.65, 0.24, 0.18), tendon(-0.68, 0.82, 0.19, 0.15),
        round(0, 0.92, 0.14), oval(-0.27, 0.99, 0.09, 0.08), oval(0.28, 0.98, 0.09, 0.08), nerve(0.72, 1.08, 0.18),
        shadowBone([[-1.9, 0.95], [-1.3, 1.05], [-0.6, 1.3], [0.4, 1.65], [1.8, 1.8]], 0.06),
      ],
      callouts: [at(0, 0.55, 'Posterior tibial artery, with a small vein on each side'), at(0.72, 1.08, 'Tibial nerve: just behind'), at(-1.2, 0.65, 'Two ankle tendons: in front'), at(-0.2, 1.48, 'Ankle bone with a shadow')],
    }, VASC_BASIS),
  'anat-pero-t': guide('Transverse, lower calf', ARTERIAL, ['A small round artery right next to the fibula.', PAIR_TIP],
    'Stopping at the posterior tibial artery. The peroneal is deeper, near the fibula.', {
      probe: 'linear', depth: 4.5, width: 4, annotation: 'RT PERO A TRV',
      shapes: [
        ...skin(0.5), muscle(0.5, 4.5, 4), fascia([[-2, 1.4], [2, 1.48]]),
        round(-0.7, 1.95, 0.14), oval(-1.02, 1.95, 0.13, 0.1), oval(-0.38, 1.98, 0.13, 0.1),
        round(0.4, 3.05, 0.16), oval(0.05, 3.02, 0.15, 0.11), oval(0.76, 3.06, 0.15, 0.11),
        { kind: 'ellipse', c: [0.6, 3.8], r: [0.5, 0.14], echo: 1.25, shadow: 0.94 },
      ],
      callouts: [at(0.4, 2.65, 'Peroneal artery, with a small vein on each side'), at(0.6, 3.8, 'Fibula: bright line with a shadow', 'amber'), at(-1.45, 1.95, 'Posterior tibial vessels: not as deep')],
    }, VASC_BASIS),
  'anat-dpa-t': guide('Transverse on top of the foot', ARTERIAL, ['A tiny round artery on top of the foot bones.', 'It should keep pulsing under a light touch.'],
    'Too much pressure. Use a thick layer of gel so the probe barely touches the skin.', {
      probe: 'linear', depth: 1.8, width: 3, annotation: 'RT DPA TRV',
      shapes: [
        ...skin(0.25), fat(0.25, 1.8), tendon(0.75, 0.42, 0.26, 0.13), round(-0.1, 0.58, 0.11), oval(-0.3, 0.61, 0.055, 0.045), oval(0.1, 0.61, 0.055, 0.045),
        shadowBone([[-1.6, 1.0], [-0.9, 0.9], [0, 0.95], [0.9, 0.88], [1.6, 1.0]], 0.05),
      ],
      callouts: [at(-0.75, 0.52, 'Dorsalis pedis artery: tiny and shallow'), at(0.75, 0.42, 'Big toe tendon'), at(0.5, 0.92, 'Foot bones with a shadow')],
    }, VASC_BASIS),
  'anat-celiac-t': guide('Transverse at the celiac trunk', ABD, ['The celiac trunk splits into two arms, like a seagull with its wings open.', 'The SMA is the next branch, just below.'],
    'Going past it. The celiac is short, so sweep slowly down from the breastbone.', {
      probe: 'curved', depth: 13, annotation: 'CELIAC TRV', background: BG,
      shapes: [
        ...wall, { kind: 'poly', poly: [[-11, 2.0], [2.5, 2.0], [1.0, 4.2], [-3.0, 5.4], [-11, 6.4]], ...LIVER },
        spine(0.3, 11), dot(-2.6, 8.5, 0.95, 0.5, 0.05), dot(0.8, 8.9, 0.98, 0.95, 0.14),
        bigArtery([[0.8, 7.9], [0.75, 7.2], [0.7, 6.75]], 0.28),
        bigArtery([[-3.6, 6.9], [-2.2, 6.15], [-0.6, 6.3], [0.7, 6.7]], 0.22),
        bigArtery([[0.7, 6.7], [2.0, 6.2], [3.6, 6.1], [5.2, 6.8]], 0.22),
        join([[0.1, 6.5], [0.7, 6.72], [1.25, 6.48]], 0.21), join([[0.71, 6.75], [0.77, 7.4], [0.8, 8.3]], 0.27),
      ],
      callouts: [at(1.35, 7.35, 'Celiac trunk, coming off the front of the aorta', 'amber'), at(-2.4, 5.7, 'Hepatic artery: toward the liver'), at(3.6, 5.6, 'Splenic artery: toward the spleen'), at(0.8, 8.9, 'Aorta'), at(-2.6, 8.5, 'IVC')],
    }, ABD_BASIS),

  // ── Arteries, lengthwise ──────────────────────────────────────────────────
  'anat-aodist-s': guide('Sagittal, lower aorta down to where it splits', ABD, ['Smooth, even walls that get slightly narrower toward the feet.', 'Under 3.0 cm along the whole length.'],
    'Drifting off to one side, which makes the aorta look smaller than it is.', {
      probe: 'curved', depth: 13, annotation: 'AO DIST SAG', background: BG,
      shapes: [
        ...wall, ...spineLong(10.3),
        bigArtery([[1.8, 8.45], [5, 8.9], [9, 9.3]], [0.62, 0.5, 0.48]),
        bigArtery([[-10, 8.1], [-3, 8.15], [2.0, 8.3]], [0.98, 0.92, 0.78]), join([[1.6, 8.33], [2.6, 8.5], [3.4, 8.66]], [0.62, 0.58, 0.5]),
      ],
      callouts: [at(-2.6, 8.15, 'Lower abdominal aorta'), at(5, 8.9, 'Common iliac artery: the aorta has split here', 'amber'), at(-3.4, 11.4, 'Spine: bright lines with shadows')],
    }, ABD_BASIS),
  'anat-iliac-s': guide('Long axis of the common iliac artery', ABD, ['Usually under about 1.5 cm across.', 'It ends by splitting in two: one branch dives deep, one keeps going to the leg.'],
    'Losing it in bowel gas. Press slowly, or come in from the side.', {
      probe: 'curved', depth: 11, annotation: 'RT CIA LONG', background: BG,
      shapes: [
        ...wall, bigVein([[-8, 7.5], [-2, 8.0], [3, 8.6]], 0.62),
        bigArtery([[1.1, 6.7], [2.3, 7.6], [3.4, 9.0]], 0.34),
        bigArtery([[-8, 5.9], [-2, 6.3], [1.2, 6.55]], 0.5), bigArtery([[1.0, 6.53], [4, 6.2], [7.5, 5.4]], 0.38), join([[0.4, 6.5], [1.8, 6.46]], [0.46, 0.38]), join([[1.1, 6.7], [1.9, 7.25]], 0.32),
      ],
      callouts: [at(-2, 6.3, 'Common iliac artery'), at(3.6, 6.25, 'External iliac: keeps going to the leg'), at(2.5, 7.8, 'Internal iliac: dives into the pelvis', 'amber'), at(-2.2, 7.95, 'Common iliac vein: deeper')],
    }, ABD_BASIS),
  'anat-renal-s': guide('Sagittal over the IVC', ABD, ['The right renal artery is a small circle behind the IVC.', 'The IVC stays smooth as it passes over it.'],
    'Taking the circle for a lymph node. Turn on color: an artery fills in and pulses.', {
      probe: 'curved', depth: 13, annotation: 'RT RA / IVC SAG', background: BG,
      shapes: [
        ...wall, { kind: 'poly', poly: [[-11, 2.0], [5, 2.0], [3.2, 5.0], [0.5, 6.1], [-11, 6.5]], ...LIVER }, ...spineLong(10.9),
        bigVein([[-10, 7.5], [-1, 7.55], [0.4, 7.3], [1.8, 7.55], [10, 7.7]], [0.95, 0.85, 0.66, 0.8, 0.8]), dot(0.4, 8.55, 0.32, 1.0, 0.11),
      ],
      callouts: [at(1.15, 8.95, 'Right renal artery: a small circle behind the IVC', 'amber'), at(-3.6, 7.5, 'IVC, lengthwise'), at(-2.5, 4.2, 'Liver as the window')],
    }, ABD_BASIS),

  // ── Veins, lengthwise ─────────────────────────────────────────────────────
  'anat-ijv-s': guide('Long axis of the internal jugular vein', VENOUS, ['A wide black tube under the neck muscle.', 'It gets wider and narrower with breathing.'],
    'Pressing. Even light pressure flattens this vein and it disappears.', {
      probe: 'linear', depth: 3.5, width: 4, annotation: 'RT IJV LONG',
      shapes: [...skin(0.4), muscle(0.4, [[-2.1, 0.95], [2.1, 1.05]]), fat(1.05, 3.5), vein([[-2.2, 1.5], [0, 1.58], [2.2, 1.68]], [0.38, 0.44, 0.52]), muscle(2.5, 3.5, 4)],
      callouts: [at(0, 1.58, 'Internal jugular vein'), at(-1.3, 0.7, 'Neck muscle (sternocleidomastoid)'), at(1.4, 2.28, 'The wall below is thin and smooth')],
    }, VASC_BASIS),
  'anat-axv-s': guide('Long axis of the axillary vein with color', VENOUS, VEIN_NORMAL.concat('Color fills it from wall to wall.'), 'Using only this view to look for clot. Always press it closed in the transverse view too.', {
    probe: 'linear', depth: 4, width: 4.4, annotation: 'RT AX V LONG',
    shapes: [...skin(0.9), fat(0.9, 3.2), muscle(3.2, 4), vein([[-2.3, 1.8], [2.3, 1.5]], 0.38), artery([[-2.3, 2.7], [2.3, 2.4]], 0.27)],
    color: { box: [-1.0, 1.0, 1.2, 3.0], steer: -20 },
    callouts: [at(-1.85, 1.77, 'Axillary vein: flow toward the heart'), at(-1.85, 2.67, 'Axillary artery: flow the other way'), at(1.7, 0.6, 'Fat under the skin')],
  }, VASC_BASIS),
  'anat-brachv-s': guide('Long axis of a brachial vein with color', VENOUS, VEIN_NORMAL.concat('Small, and right next to the artery.'), 'Checking only one. There are usually two, so slide to the other side of the artery.', {
    probe: 'linear', depth: 3, width: 4, annotation: 'RT BRACH V LONG',
    shapes: [...skin(0.5), muscle(0.5, 3, 4), vein([[-2.1, 1.25], [2.1, 0.98]], 0.15), artery([[-2.1, 1.68], [2.1, 1.41]], 0.21), shadowBone([[-2.1, 2.5], [2.1, 2.4]])],
    color: { box: [-0.9, 0.65, 1.1, 1.95], steer: -20 },
    callouts: [at(-1.65, 1.22, 'Brachial vein'), at(-1.65, 1.66, 'Brachial artery'), at(1.5, 2.42, 'Upper arm bone with a shadow')],
  }, VASC_BASIS),
  'anat-basilic-s': guide('Long axis of the basilic vein', VENOUS, ['A thin-walled black tube, alone in the fat.', 'No artery runs beside it.'],
    'Pressing too hard. A light touch is enough to flatten it.', armVein('RT BASILIC LONG', 'Basilic vein', 0.72, 0.2), VASC_BASIS),
  'anat-ceph-s': guide('Long axis of the cephalic vein', VENOUS, ['A thin-walled black tube, just under the skin.', 'No artery runs beside it.'],
    'Pressing too hard. Float the probe on a thick layer of gel.', armVein('RT CEPH LONG', 'Cephalic vein: very close to the skin', 0.52, 0.15), VASC_BASIS),
  'anat-fv-s': guide('Long axis of the femoral vein with color', VENOUS, VEIN_NORMAL.concat('Color fills it from wall to wall.'), 'Using only this view to look for clot. Always press it closed in the transverse view too.', {
    probe: 'linear', depth: 4.5, width: 4.6, annotation: 'RT FV MID LONG',
    shapes: [...skin(0.7), muscle(0.7, [[-2.4, 1.65], [2.4, 1.3]]), muscle(1.65, 4.5, 4), artery([[-2.4, 2.15], [2.4, 1.75]], 0.27), vein([[-2.4, 3.0], [2.4, 2.6]], 0.38)],
    color: { box: [-1.0, 1.4, 1.2, 3.6], steer: -20 },
    callouts: [at(-1.9, 2.97, 'Femoral vein: flow toward the heart'), at(-1.9, 2.12, 'Femoral artery: flow the other way'), at(1.5, 1.05, 'Sartorius muscle')],
  }, VASC_BASIS),
  'anat-gsv-s': guide('Long axis of the great saphenous vein, thigh', VENOUS, ['A straight black tube between two bright lines.', 'Thin, smooth walls.'],
    'Following a branch. If it leaves the space between the two bright lines, go back.', saphenous('RT GSV THIGH LONG', 'Great saphenous vein', 0.22, 1.15), VASC_BASIS),
  'anat-gsvc-s': guide('Long axis of the great saphenous vein, calf', VENOUS, ['Smaller than in the thigh, still between two bright lines.', 'Thin, smooth walls.'],
    'Pressing too hard. This small vein closes easily.', saphenous('RT GSV CALF LONG', 'Great saphenous vein', 0.15, 0.85, 2), VASC_BASIS),
  'anat-calfv-s': guide('Long axis of the calf veins with color', ['Venous preset; low color scale for slow flow.', 'Squeeze the foot or lower calf gently to fill the veins with color.'],
    ['Each artery has a vein above and below it.', 'The veins fill with color when you squeeze the foot.'], 'Thinking a vein is blocked because it shows no color at rest. Squeeze the foot first.', {
      probe: 'linear', depth: 4.5, width: 4.6, annotation: 'RT CALF VEINS LONG',
      shapes: [
        ...skin(0.5), muscle(0.5, 4.5, 4),
        vein([[-2.4, 1.72], [2.4, 1.42]], 0.11), artery([[-2.4, 2.02], [2.4, 1.72]], 0.11), vein([[-2.4, 2.32], [2.4, 2.02]], 0.11),
        vein([[-2.4, 2.98], [2.4, 2.68]], 0.11), artery([[-2.4, 3.28], [2.4, 2.98]], 0.11), vein([[-2.4, 3.58], [2.4, 3.28]], 0.11),
        bone([[-2.4, 4.0], [2.4, 3.7]]),
      ],
      color: { box: [-0.9, 1.1, 1.2, 3.75], steer: -20 },
      callouts: [at(-1.9, 1.68, 'Posterior tibial veins, with the artery between them'), at(-1.9, 2.94, 'Peroneal veins: deeper'), at(1.7, 3.83, 'Fibula: bright line with a shadow')],
    }, VASC_BASIS),
  'anat-ssv-s': guide('Long axis of the small saphenous vein', VENOUS, ['A black tube between two bright lines, on top of the calf muscle.', 'Thin, smooth walls.'],
    'Following a vein inside the muscle. The small saphenous stays above it.', saphenous('RT SSV CALF LONG', 'Small saphenous vein', 0.16, 0.8, 2.2), VASC_BASIS),
  'anat-lrv-s': guide('Sagittal over the aorta at the SMA', ABD, ['The left renal vein is a small oval between the SMA and the aorta.', 'It lies just below where the SMA begins.'],
    'Missing it because it is squeezed thin. Move slightly to the patient\'s left, where it is wider.', {
      probe: 'curved', depth: 13, annotation: 'LRV / AO SAG', background: BG,
      shapes: [
        ...wall, { kind: 'poly', poly: [[-11, 2.0], [0.0, 2.0], [-2.0, 4.3], [-5.5, 5.6], [-11, 6.2]], ...LIVER }, ...spineLong(11),
        bigArtery([[-10, 8.9], [0, 9.0], [10, 9.15]], [1.0, 0.95, 0.88]), bigArtery([[-4.2, 8.1], [-4.4, 7.1], [-5.1, 6.4]], 0.26),
        bigArtery([[-2.7, 8.15], [-2.0, 6.95], [-0.2, 6.35], [4, 6.5], [9, 7.0]], 0.29),
        { kind: 'ellipse', c: [-0.35, 7.42], r: [0.55, 0.3], echo: 0.02, wall: { echo: 0.6, width: 0.05 } },
      ],
      callouts: [at(0.75, 7.45, 'Left renal vein cut across: a small oval', 'amber'), at(4, 6.5, 'SMA: in front'), at(2.5, 9.05, 'Aorta: behind'), at(-3.6, 3.6, 'Left lobe of the liver')],
    }, ABD_BASIS),
  'anat-hepv-s': guide('Sagittal: a hepatic vein joining the IVC', ABD, ['Thin, almost invisible walls.', 'It joins the IVC just before the heart.'],
    'Calling it a portal vein. Portal veins have bright walls and do not run to the IVC.', { ...IVC_SAG, annotation: 'HEP V / IVC SAG' }, ABD_BASIS),
  'anat-ivc-s': guide('Sagittal over the IVC, just below the breastbone', ABD, ['A long black tube with thin walls that opens into the heart.', 'It gets narrower when the patient sniffs.'],
    'Following the aorta instead. The aorta has thick walls and does not open into the right atrium.', IVC_SAG, ABD_BASIS),

  'anat-splenv-s': guide('Sagittal, upper belly: the splenic vein cut across', ABD, ['A small black circle right behind the pancreas.', 'The SMA is just behind it.'],
    'Calling it the pancreatic duct. The duct is inside the gland; the vein is behind it.', { ...PANC_SAG, annotation: 'SPLENIC V SAG' }, ABD_BASIS),

  // ── Veins, across ─────────────────────────────────────────────────────────
  'anat-subclavv-t': guide('Short axis below the collarbone', VENOUS, ['Thin walls, and a black inside.', 'It gets narrower with a quick sniff.'],
    'Expecting it to close with pressure. The collarbone is in the way, so use a sniff and color.', SUBCLAV, VASC_BASIS),
  'anat-portal-t': guide('Transverse at the liver hilum', ABD, ['A round black circle with bright walls.', 'The duct and the artery sit in front of it. Together they look like Mickey Mouse.'],
    'Mixing it up with the IVC, which lies deeper and has thin walls.', PORTA, ABD_BASIS),
  'anat-ivc-t': (() => {
    const s = RUQ_GUIDES['ruo-aorta'].scene!;
    return guide('Transverse, upper belly', ABD, ['An oval on the patient\'s right, with thin walls.', 'It gets flatter when the patient sniffs.'],
      'Mixing it up with the aorta, which is round, has thick walls and is on the patient\'s left.', {
        ...s, annotation: 'IVC TRV', calipers: undefined, readouts: undefined,
        callouts: [at(-2.6, 8.5, 'IVC: oval, thin walls, on the patient\'s right', 'amber'), at(0.8, 8.6, 'Aorta: round, thick walls'), at(0.2, 11.5, 'Spine with a shadow')],
      }, ABD_BASIS);
  })(),
  'anat-spj-t': guide('Transverse behind the knee, where the two veins meet', VENOUS, ['The surface vein dips down and opens into the popliteal vein.', 'Both veins close with pressure.'],
    'Expecting it at the same height in everyone. It can be at the crease or several centimeters above it.', {
      probe: 'linear', depth: 4, width: 4, annotation: 'RT SPJ TRV',
      shapes: [
        ...skin(0.9), fat(0.9, 4), { kind: 'ellipse', c: [-1.45, 1.75], r: [0.85, 0.65], echo: 0.34, texture: 'striated' }, { kind: 'ellipse', c: [1.45, 1.75], r: [0.85, 0.65], echo: 0.34, texture: 'striated' },
        round(0.1, 2.95, 0.27), oval(0, 2.15, 0.42, 0.33),
        { kind: 'tube', pts: [[0.02, 1.15], [0, 1.6], [0, 1.95]], radius: [0.2, 0.17, 0.2], echo: 0.02, wall: { echo: 0.65, width: 0.035 } },
        { kind: 'ellipse', c: [0, 2.12], r: [0.38, 0.29], echo: 0.02 },
        shadowBone([[-2, 3.6], [-0.9, 3.5], [0, 3.65], [1, 3.5], [2, 3.6]]),
      ],
      callouts: [at(0.02, 1.2, 'Small saphenous vein coming down'), at(0, 2.15, 'Popliteal vein'), at(0.1, 2.95, 'Popliteal artery: deepest'), at(-1.45, 1.75, 'Calf muscle, one on each side')],
    }, VASC_BASIS),

  // ── Organs ────────────────────────────────────────────────────────────────
  'anat-liver-t': half(RUQ_GUIDES['ruo-liver'], 'R', 'Transverse through the liver, angled up', 'LIVER TRV'),
  'anat-liver-s': half(RUQ_GUIDES['ruo-liver'], 'L', 'Sagittal through the right lobe', 'LIVER SAG'),
  'anat-duct-t': guide('Transverse at the liver hilum', ABD, ['Two small circles in front of one big one. Together they look like Mickey Mouse.', 'The duct has no color. The artery and portal vein do.'],
    'Measuring here. Measure the duct in the long view instead.', PORTA, ABD_BASIS),
  'anat-panc-s': guide('Sagittal, upper belly', ABD, ['An oval with the same gray as the liver, or brighter.', 'The splenic vein is a black circle right behind it.'],
    'Taking the stomach or a loop of bowel for the pancreas. Bowel moves and has layers.', PANC_SAG, ABD_BASIS),
  'anat-spleen-t': guide('Transverse through the spleen, left side between the ribs', ABD, ['A smooth crescent with even gray.', 'The splenic vein leaves from the inner curve.'],
    'Rib shadows cutting across it. Turn the probe to fit between the ribs.', {
      probe: 'curved', depth: 13, annotation: 'SPLEEN TRV', background: { echo: 0.33, texture: 'coarse' },
      shapes: [
        ...wall,
        { kind: 'poly', poly: [[-4.9, 6.2], [-4.3, 5.0], [-3.4, 4.05], [-2.3, 3.35], [-1.0, 2.95], [0.3, 2.8], [1.6, 2.92], [2.9, 3.38], [4.1, 4.2], [5.0, 5.2], [5.6, 6.5], [5.4, 7.6], [4.0, 7.0], [2.2, 6.6], [0.3, 6.9], [-1.8, 6.5], [-3.6, 6.7]], echo: 0.52, texture: 'smooth' },
        { kind: 'tube', pts: [[-6.4, 6.3], [-5.3, 4.9], [-4.2, 3.9], [-2.9, 3.15], [-1.5, 2.72], [0.1, 2.56], [1.7, 2.66], [3.1, 3.1], [4.5, 3.9], [5.6, 5.0], [6.5, 6.3]], radius: 0.1, echo: 1.3 },
        bigVein([[0.6, 6.5], [0, 7.8], [-1.6, 9.0]], 0.26),
      ],
      callouts: [at(0.3, 4.7, 'Spleen: even gray'), at(-0.5, 7.9, 'Splenic vein leaving the inner curve', 'amber'), at(4.6, 3.75, 'Diaphragm: bright curved line')],
    }, ABD_BASIS),
  'anat-rk-t': guide('Transverse through the middle of the right kidney', ABD, ['Round, with a gray edge and a bright center.', 'The bright center opens toward the middle of the body, where the vessels enter.'],
    'Scanning only the middle. Sweep from the top of the kidney to the bottom.', {
      probe: 'curved', depth: 13, annotation: 'RK TRV', background: { echo: 0.45, texture: 'fine' },
      shapes: [...wall, CAPSULE, ...kidneyAcross([-0.5, 7.9], 1)],
      callouts: [at(-2.3, 6.9, 'Gray outer edge (cortex)'), at(-0.9, 7.6, 'Bright center (sinus fat)'), at(3.6, 7.95, 'Renal vein leaving toward the middle', 'amber'), at(-2, 4, 'Liver as the window')],
    }, ABD_BASIS),
  'anat-lk-t': guide('Transverse through the middle of the left kidney', ABD, ['Round, with a gray edge and a bright center.', 'The bright center opens toward the middle of the body, where the vessels enter.'],
    'Scanning from too far forward, where bowel gas is in the way. Come from the side and back.', {
      probe: 'curved', depth: 13, annotation: 'LK TRV', background: { echo: 0.36, texture: 'coarse' },
      shapes: [...wall, { kind: 'poly', poly: [[-1.5, 1.95], [7, 1.95], [7, 6.2], [3.8, 5.4], [1.2, 4.6]], echo: 0.52, texture: 'smooth' }, ...kidneyAcross([0.5, 7.9], -1)],
      callouts: [at(2.3, 6.9, 'Gray outer edge (cortex)'), at(0.9, 7.6, 'Bright center (sinus fat)'), at(-3.6, 7.95, 'Renal vein leaving toward the middle', 'amber'), at(3.2, 3.8, 'Spleen as the window')],
    }, ABD_BASIS),
  'anat-ovary-t': half(PELVIC_US_GUIDES['pelvic-us-5'], 'R', 'Transverse right ovary, endovaginal', 'RT OV TRV', [at(1.95, 3.6, 'Iliac vessels: right beside the ovary')]),
  'anat-ovary-s': half(PELVIC_US_GUIDES['pelvic-us-5'], 'L', 'Sagittal right ovary, endovaginal', 'RT OV SAG'),
  'anat-breast-a': guide('Anti-radial: turned across the line from the nipple', ['High-frequency linear probe.', 'Light, even pressure.'], ['Ducts look like small dark dots, because you are cutting across them.', 'Fat, then bright glandular tissue, then muscle.'],
    'Scanning in one direction only. Turn the probe a quarter turn on anything you find.', {
      probe: 'linear', background: { echo: 0.22, texture: 'coarse' }, depth: 3.2, width: 4, annotation: 'RT BR 10:00 ARAD',
      shapes: [
        ...breast({ glandTop: 0.8, pec: 2.4, ribs: false }),
        ...([[-1.3, 1.25, 0.06], [-0.55, 1.05, 0.055], [-0.1, 1.55, 0.065], [0.6, 1.2, 0.06], [1.25, 1.5, 0.06]] as [number, number, number][]).map(([x, y, r]): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r], echo: 0.02 })),
      ],
      callouts: [at(0.85, 1.0, 'Ducts cut across: small dark dots'), at(-1.3, 0.5, 'Fat: dark gray'), at(-0.9, 1.75, 'Glandular tissue: bright'), at(1.3, 2.65, 'Chest muscle')],
    }, 'ACR BI-RADS ultrasound lexicon. Follow your department\'s protocol.'),
  'anat-node-t': guide('Short axis of an armpit lymph node', ['High-frequency linear probe.', 'Arm up; scan the whole armpit.'], ['A thin, even dark edge with a bright center.', 'Wider than it is tall.'],
    'Calling a blood vessel a node. Turn the probe: a vessel becomes a tube, a node stays an oval.', {
      probe: 'linear', background: { echo: 0.3, texture: 'coarse' }, depth: 3.6, width: 4, annotation: 'RT AXILLA NODE SHORT AXIS',
      shapes: [
        ...skin(0.25), { kind: 'ellipse', c: [0, 1.4], r: [0.66, 0.44], echo: 0.12, texture: 'fine' }, { kind: 'ellipse', c: [0.06, 1.44], r: [0.42, 0.22], echo: 0.85, texture: 'coarse' },
        { kind: 'layer', top: 2.5, bottom: 2.54, echo: 0.95 }, muscle(2.54, 3.6, 3),
      ],
      callouts: [at(0.06, 1.44, 'Bright fatty center'), at(-0.95, 1.5, 'Thin, even dark edge'), at(1.2, 2.9, 'Chest wall muscle')],
    }, 'ACR BI-RADS ultrasound lexicon. Follow your department\'s protocol.'),
};
