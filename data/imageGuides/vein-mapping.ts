import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Vein mapping (pre-CABG / pre-bypass / pre-dialysis access). Linear probe,
 * transverse views. Diameters are inner wall to inner wall, front to back;
 * depth is skin to the top (anterior) wall of the vein.
 */

const vein = (x: number, y: number, rx: number, ry: number, side?: 'L' | 'R', flow = false): Shape => ({ kind: 'ellipse', c: [x, y], r: [rx, ry], echo: 0.02, wall: { echo: 0.8, width: 0.05 }, flow: flow ? { dir: -1 } : undefined, side });
const artery = (x: number, y: number, r: number, side?: 'L' | 'R'): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r], echo: 0.02, wall: { echo: 1.0, width: 0.08 }, flow: { dir: 1 }, side });
const nerve = (x: number, y: number, r: number): Shape => ({ kind: 'ellipse', c: [x, y], r: [r, r * 0.8], echo: 0.55, texture: 'coarse', wall: { echo: 1.0, width: 0.04 } });
const bone = (pts: Pt[]): Shape => ({ kind: 'tube', pts, radius: 0.07, echo: 1.35, shadow: 0.95 });

/**
 * Thigh "Egyptian eye": saphenous fascia (upper lid) arching over the GSV and
 * muscular fascia (lower lid) below it, the two meeting at the corners.
 * Eye centre is at depth (up + low) / 2.
 */
function eye(up = 0.82, low = 1.58, h = 1.3): Shape[] {
  const edge = low - 0.1;
  return [
    { kind: 'layer', top: 0, bottom: 0.1, echo: 1.0 },
    { kind: 'layer', top: 0.1, bottom: 9, echo: 0.26, texture: 'coarse' },
    { kind: 'layer', top: [[-3, low - 0.04], [0, low + 0.02], [3, low - 0.04]], bottom: 9, echo: 0.36, texture: 'striated' },
    { kind: 'tube', pts: [[-3, low - 0.06], [-h, low - 0.02], [0, low], [h, low - 0.02], [3, low - 0.06]], radius: 0.045, echo: 1.1 },
    { kind: 'tube', pts: [[-3, edge], [-h, edge - 0.07], [-h * 0.45, up + 0.1], [0, up], [h * 0.45, up + 0.1], [h, edge - 0.07], [3, edge]], radius: 0.04, echo: 1.0 },
  ];
}

const MAP_SETTINGS = [
  'Highest-frequency linear probe; shallow depth so the vein fills a good part of the image.',
  'Lots of gel and almost no probe pressure: pressing makes the vein smaller and shallower.',
  'Warm room and patient; legs dependent for leg veins, tourniquet above the segment for arm veins.',
];
const MEASURE_DIAM = 'Transverse, inner wall to inner wall, front to back, with no probe pressure. Repeat at each level your protocol lists.';
const BASIS = 'Size cut-offs are commonly used values, not a universal standard. Follow your surgeon\'s and department\'s criteria.';

export const VEIN_MAPPING_GUIDES: Record<string, ImageGuide> = {
  'vein-mapping-1': {
    view: 'Transverse GSV in its fascial "eye", with diameter calipers',
    annotate: 'RT GSV PROX THIGH / MID THIGH / AK / MID CALF',
    onScreen: [
      'The GSV in cross-section between the saphenous fascia (above) and muscular fascia (below).',
      'Calipers and the measurement on the image, labeled with the level.',
    ],
    settings: MAP_SETTINGS,
    measure: [MEASURE_DIAM, 'Commonly used minimum for bypass conduit is about 3 mm (some surgeons accept 2.5 mm).'],
    normal: [
      'Round or oval, anechoic, thin smooth walls, compresses fully.',
      'Fairly even size down the leg, slowly getting smaller toward the ankle.',
    ],
    mistakes: [
      'Calipers on the outer walls, which adds the wall thickness.',
      'Measuring a tributary or accessory vein outside the fascial eye instead of the GSV.',
      'Probe pressure squashing the vein, so it measures too small.',
    ],
    scene: {
      probe: 'linear', depth: 2.5, width: 3.5, annotation: 'RT GSV MID THIGH',
      shapes: [...eye(), vein(0, 1.2, 0.27, 0.21)],
      calipers: [{ a: [0, 0.99], b: [0, 1.41] }],
      readouts: ['GSV 4.2 mm'],
      callouts: [
        { at: [-0.95, 1.17], text: 'Saphenous fascia (upper lid of the eye)' },
        { at: [-0.45, 1.2], text: 'GSV inside the eye' },
        { at: [0.5, 1.2], text: 'Calipers inner wall to inner wall', tone: 'amber' },
        { at: [0.95, 1.6], text: 'Muscular fascia (lower lid)' },
        { at: [1.3, 0.4], text: 'Plenty of gel, no pressure', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'vein-mapping-2': {
    view: 'Transverse GSV with a depth caliper from the skin',
    annotate: 'RT GSV MID THIGH DEPTH',
    onScreen: ['The GSV in cross-section with one caliper on the skin and one on the top wall of the vein.', 'The depth value on the image, labeled with the level.'],
    settings: MAP_SETTINGS,
    measure: [
      'Depth: from the skin surface straight down to the top (anterior) wall of the vein.',
      'Measure at the same levels as the diameters. For arm veins planned for dialysis, depth matters for needling: report it at each level.',
    ],
    normal: ['Depth varies with body size: the vein simply needs to be found and labeled at each level.'],
    mistakes: [
      'Pressing with the probe: this pushes the vein up and makes it look shallower.',
      'Measuring to the middle or back wall of the vein instead of the top wall.',
    ],
    scene: {
      probe: 'linear', depth: 2.5, width: 3.5, annotation: 'RT GSV MID THIGH',
      shapes: [...eye(), vein(0, 1.2, 0.27, 0.21)],
      calipers: [{ a: [0, 0.02], b: [0, 0.94] }],
      readouts: ['Depth 9.4 mm'],
      callouts: [
        { at: [0.4, 0.5], text: 'Depth: skin to the top wall of the vein', tone: 'amber' },
        { at: [0.5, 1.2], text: 'GSV' },
        { at: [-0.95, 1.17], text: 'Saphenous fascia' },
        { at: [-1.2, 0.4], text: 'No pressure: pressing makes the vein look shallower', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'vein-mapping-3': {
    view: 'Transverse SSV on the back of the calf, with diameter calipers',
    annotate: 'RT SSV MID CALF',
    onScreen: [
      'The SSV in cross-section under the saphenous fascia, in the groove between the two heads of the gastrocnemius.',
      'Calipers and the measurement, labeled with the level.',
    ],
    settings: [...MAP_SETTINGS.slice(0, 2), 'Patient prone, or standing/sitting with the leg relaxed and knee slightly bent.'],
    measure: [MEASURE_DIAM, 'Also note where the SSV joins the popliteal vein (the junction level varies).'],
    normal: ['Round, anechoic, compressible, sitting in a small triangular compartment above the muscles.'],
    mistakes: [
      'Measuring a superficial tributary above the fascia instead of the SSV.',
      'Pressing hard on the back of the calf: the SSV is easy to flatten.',
    ],
    scene: {
      probe: 'linear', depth: 3.2, width: 3.5, annotation: 'RT SSV MID CALF',
      shapes: [
        { kind: 'layer', top: 0, bottom: 0.1, echo: 1.0 },
        { kind: 'layer', top: 0.1, bottom: 9, echo: 0.26, texture: 'coarse' },
        { kind: 'layer', top: [[-3, 1.05], [-0.6, 1.05], [-0.2, 1.3], [0, 1.42], [0.2, 1.3], [0.6, 1.05], [3, 1.05]], bottom: 9, echo: 0.38, texture: 'striated', grain: 4 },
        { kind: 'tube', pts: [[-3, 1.05], [-0.6, 1.05], [-0.2, 1.3], [0, 1.42], [0.2, 1.3], [0.6, 1.05], [3, 1.05]], radius: 0.04, echo: 1.05 },
        { kind: 'tube', pts: [[0, 1.42], [0.05, 2.0], [0, 2.65]], radius: 0.035, echo: 0.95 },
        { kind: 'layer', top: 2.65, bottom: 9, echo: 0.32, texture: 'striated', grain: -3 },
        { kind: 'tube', pts: [[-3, 2.65], [3, 2.62]], radius: 0.045, echo: 1.05 },
        { kind: 'tube', pts: [[-3, 0.98], [-0.9, 0.96], [-0.35, 0.8], [0, 0.76], [0.35, 0.8], [0.9, 0.96], [3, 0.98]], radius: 0.04, echo: 1.0 },
        vein(0, 1.12, 0.23, 0.18),
      ],
      calipers: [{ a: [0, 0.94], b: [0, 1.3] }],
      readouts: ['SSV 3.6 mm'],
      callouts: [
        { at: [-1.0, 0.96], text: 'Saphenous fascia over the SSV' },
        { at: [0.45, 1.05], text: 'Calipers inner wall to inner wall', tone: 'amber' },
        { at: [-1.0, 1.85], text: 'Gastrocnemius heads: the SSV sits in the groove between them' },
        { at: [1.0, 2.95], text: 'Soleus (deeper)' },
      ],
    },
    basis: BASIS,
  },
  'vein-mapping-4': {
    view: 'Transverse cephalic vein with diameter calipers, tourniquet on',
    annotate: 'LT CEPH WRIST / FOREARM / AC / UPPER ARM',
    onScreen: ['The cephalic vein in cross-section in the fat, above the muscular fascia.', 'Calipers and the measurement, labeled with the level.'],
    settings: [...MAP_SETTINGS.slice(0, 2), 'Tourniquet on above the segment being measured; warm the arm.'],
    measure: [MEASURE_DIAM, 'Commonly used minimum for a fistula vein is about 2.5–3 mm. Also record depth at each level.'],
    normal: ['Round, anechoic, compressible, continuous from the wrist up to the cephalic arch.'],
    mistakes: [
      'Measuring without the tourniquet, so the vein looks smaller than it will be at surgery.',
      'Missing narrow, thick-walled or clotted segments (often from old IVs): scan the whole length, not just the measuring points.',
      'Too much pressure: the cephalic sits just under the skin.',
    ],
    scene: {
      probe: 'linear', depth: 2.3, width: 2.5, annotation: 'LT CEPH FOREARM',
      shapes: [
        { kind: 'layer', top: 0, bottom: 0.1, echo: 1.0 },
        { kind: 'layer', top: 0.1, bottom: 0.85, echo: 0.26, texture: 'coarse' },
        { kind: 'layer', top: 0.85, bottom: 0.91, echo: 1.0 },
        { kind: 'layer', top: 0.91, bottom: 9, echo: 0.36, texture: 'striated' },
        bone([[-1.3, 1.95], [0, 1.8], [1.3, 1.9]]),
        vein(0.1, 0.45, 0.19, 0.15),
      ],
      calipers: [{ a: [0.1, 0.3], b: [0.1, 0.6] }],
      readouts: ['CEPH 3.0 mm'],
      callouts: [
        { at: [-0.4, 0.47], text: 'Cephalic vein in the fat' },
        { at: [0.6, 0.45], text: 'Calipers inner wall to inner wall', tone: 'amber' },
        { at: [-0.85, 0.88], text: 'Muscular fascia' },
        { at: [0.7, 1.84], text: 'Radius: bright line with shadow' },
        { at: [-0.95, 0.2], text: 'Tourniquet on; very light pressure', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'vein-mapping-5': {
    view: 'Transverse basilic vein in the medial arm, with diameter calipers',
    annotate: 'LT BASILIC FOREARM / AC / UPPER ARM',
    onScreen: [
      'The basilic vein in cross-section, on its own (no artery beside it).',
      'Calipers and the measurement, labeled with the level; note the depth too.',
    ],
    settings: [...MAP_SETTINGS.slice(0, 2), 'Tourniquet on above the segment; arm out to the side and turned out.'],
    measure: [MEASURE_DIAM, 'Record depth at each level: the upper-arm basilic is often deep and may need surgical transposition.'],
    normal: ['Round, anechoic, compressible; it runs to the axillary/brachial veins in the upper arm.'],
    mistakes: [
      'Mapping a brachial vein by mistake: brachial veins come in pairs beside the brachial artery.',
      'Not noting depth: surgeons need it to plan transposition.',
    ],
    scene: {
      probe: 'linear', depth: 3.2, width: 3.5, annotation: 'LT BASILIC UPPER ARM',
      shapes: [
        { kind: 'layer', top: 0, bottom: 0.1, echo: 1.0 },
        { kind: 'layer', top: 0.1, bottom: 1.25, echo: 0.26, texture: 'coarse' },
        { kind: 'layer', top: 1.25, bottom: 1.31, echo: 1.0 },
        { kind: 'layer', top: 1.31, bottom: 9, echo: 0.36, texture: 'striated' },
        { kind: 'ellipse', c: [0.75, 1.75], r: [0.75, 0.45], echo: 0.3, texture: 'coarse' },
        bone([[-1.75, 2.95], [0, 2.8], [1.75, 2.95]]),
        nerve(0.75, 1.47, 0.13),
        artery(0.75, 1.88, 0.2), vein(0.35, 1.9, 0.16, 0.12, undefined, true), vein(1.15, 1.9, 0.16, 0.12, undefined, true),
        vein(-0.9, 0.95, 0.22, 0.18),
      ],
      calipers: [{ a: [-0.9, 0.77], b: [-0.9, 1.13] }],
      readouts: ['BAS 3.6 mm'],
      callouts: [
        { at: [-1.4, 0.92], text: 'Basilic vein: alone, no artery beside it' },
        { at: [-0.42, 0.95], text: 'Calipers inner wall to inner wall', tone: 'amber' },
        { at: [-1.45, 1.28], text: 'Note depth: often deep in the upper arm', tone: 'amber' },
        { at: [0.75, 1.47], text: 'Median nerve' },
        { at: [0.75, 2.2], text: 'Brachial artery with paired brachial veins: not the basilic' },
      ],
    },
    basis: BASIS,
  },
  'vein-mapping-6': {
    view: 'Transverse at the saphenofemoral junction, color and compression',
    annotate: 'RT SFJ TRV',
    onScreen: [
      'CFV with the GSV joining it from the medial side, next to the CFA ("Mickey Mouse" view).',
      'Color filling the junction, and a compressed image showing both veins close.',
    ],
    settings: [
      'Venous preset, linear probe; depth so the CFV sits in the middle of the image.',
      'Low color scale so slow venous flow fills the veins.',
      'If competence is asked, add a Valsalva or calf squeeze with color or spectral Doppler and look for flow going backward.',
    ],
    normal: ['Color fills the CFV and GSV to the walls.', 'Both veins close fully with compression; the artery stays round.'],
    mistakes: [
      'Skipping the junction: clot or a large incompetent junction changes the surgical plan.',
      'Mistaking a tributary near the junction for the GSV: follow the vein down the thigh and check it stays in its fascial eye.',
    ],
    scene: {
      probe: 'linear', depth: 4.4, width: 3.4, annotation: 'RT SFJ TRV', layout: 'dual', dualLabels: ['Color', 'Compressed'],
      color: { box: [-1.7, 1.0, 1.7, 3.0] },
      shapes: [
        { kind: 'layer', top: 0, bottom: 0.12, echo: 1.0 },
        { kind: 'layer', top: 0.12, bottom: 0.9, echo: 0.26, texture: 'coarse' },
        { kind: 'layer', top: 1.0, bottom: 1.07, echo: 1.0 },
        { kind: 'layer', top: [[-3, 3.2], [3, 3.0]], bottom: 9, echo: 0.36, texture: 'striated' },
        artery(-1.0, 2.0, 0.42, 'L'), vein(0.4, 2.25, 0.62, 0.52, 'L', true),
        { kind: 'tube', pts: [[0.9, 1.9], [1.5, 1.35], [1.9, 1.2]], radius: 0.24, echo: 0.02, wall: { echo: 0.75, width: 0.05 }, flow: { dir: -1 }, side: 'L' },
        artery(-1.0, 1.85, 0.4, 'R'),
        { kind: 'ellipse', c: [0.4, 2.0], r: [0.6, 0.07], echo: 1.1, side: 'R' },
        { kind: 'tube', pts: [[0.95, 1.85], [1.5, 1.4], [1.9, 1.25]], radius: 0.06, echo: 1.1, side: 'R' },
      ],
      callouts: [
        { at: [0.4, 2.3], text: 'CFV ("head")', side: 'L' },
        { at: [-1.0, 2.0], text: 'CFA (lateral "ear")', side: 'L' },
        { at: [1.45, 1.4], text: 'GSV joining from medial (other "ear")', side: 'L' },
        { at: [-0.1, 2.0], text: 'CFV and GSV both close; the artery stays round', side: 'R', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'vein-mapping-7': {
    view: 'Transverse through the variant: duplicated GSV or varicose segment',
    annotate: 'Vein + level + finding, e.g. RT GSV MID THIGH DUPLICATED',
    onScreen: [
      'The variant in cross-section with the fascia layers visible, so the reader can see which compartment each vein is in.',
      'Diameters of each channel if the vein might be used.',
    ],
    settings: MAP_SETTINGS,
    measure: ['Measure each channel of a duplicated segment, and the length of any varicose, narrowed or clotted segment.'],
    normal: [
      'Not applicable. A true duplication has two veins inside the same fascial eye.',
      'A varicose tributary sits above the saphenous fascia and is enlarged and twisting.',
    ],
    mistakes: [
      'Calling a large tributary next to the eye a duplicated GSV: only veins inside the eye count.',
      'Not marking where the variant starts and ends on the skin map.',
    ],
    scene: {
      probe: 'linear', depth: 3.8, width: 3, annotation: 'RT GSV MID THIGH', layout: 'dual', dualLabels: ['Duplicated GSV', 'Varicose tributary'],
      shapes: [
        ...eye(),
        vein(-0.33, 1.2, 0.2, 0.17, 'L'), vein(0.33, 1.2, 0.2, 0.17, 'L'),
        vein(0.3, 1.2, 0.2, 0.16, 'R'),
        vein(-0.8, 0.45, 0.25, 0.18, 'R'), vein(-0.38, 0.6, 0.2, 0.2, 'R'), vein(-1.08, 0.74, 0.18, 0.14, 'R'),
      ],
      callouts: [
        { at: [0, 1.2], text: 'Two veins inside the same fascial eye = duplicated GSV', side: 'L', tone: 'amber' },
        { at: [-1.0, 1.2], text: 'Saphenous fascia', side: 'L' },
        { at: [-0.7, 0.62], text: 'Enlarged, twisting veins above the fascia = varicose tributary', side: 'R', tone: 'amber' },
        { at: [0.78, 1.2], text: 'GSV still inside its eye', side: 'R' },
      ],
    },
    basis: BASIS,
  },
};
