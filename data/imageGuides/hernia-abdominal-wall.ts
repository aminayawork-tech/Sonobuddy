import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Abdominal wall and groin hernia ultrasound. High-frequency linear probe.
 * Transverse = patient's right on screen left; sagittal = head on screen left.
 * In the RIGHT groin (transverse) lateral is screen left and medial is screen
 * right; the LEFT groin is the mirror image.
 */

const side = (s: Shape, sd?: 'L' | 'R'): Shape => (sd ? { ...s, side: sd } : s);
const sides = (arr: Shape[], sd?: 'L' | 'R') => arr.map((s) => side(s, sd));
const mx = (p: Pt): Pt => [-p[0], p[1]];
function mirror(s: Shape): Shape {
  const m: Shape = { ...s };
  if (s.c) m.c = mx(s.c);
  if (s.pts) m.pts = s.pts.map(mx);
  if (s.poly) m.poly = s.poly.map(mx);
  if (Array.isArray(s.top)) m.top = s.top.map(mx).reverse();
  if (Array.isArray(s.bottom)) m.bottom = s.bottom.map(mx).reverse();
  if (s.rot) m.rot = -s.rot;
  if (s.grain) m.grain = -s.grain;
  return m;
}
const BG = { echo: 0.3, texture: 'coarse' as const };

const skinFat = (fat = 1.15): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.12, echo: 1.0 },
  { kind: 'layer', top: 0.12, bottom: fat, echo: 0.24, texture: 'coarse' },
  { kind: 'tube', pts: [[-3, 0.6], [-1.5, 0.66], [0, 0.58], [1.5, 0.65], [3, 0.6]], radius: 0.02, echo: 0.7 },
];
/** Bright fascial line as a tube (so it can stop at a defect). */
const fascia = (pts: Pt[], sd?: 'L' | 'R'): Shape => side({ kind: 'tube', pts, radius: 0.04, echo: 1.05 }, sd);
/** Bowel loop with a gas line and dirty shadow. */
const bowel = (c: Pt, r: Pt, sd?: 'L' | 'R'): Shape[] => sides([
  { kind: 'ellipse', c, r, echo: 0.2, texture: 'fine' },
  { kind: 'ellipse', c: [c[0], c[1] - r[1] * 0.25], r: [r[0] * 0.7, r[1] * 0.35], echo: 0.75, texture: 'coarse' },
  { kind: 'tube', pts: [[c[0] - r[0] * 0.5, c[1] - r[1] * 0.1], [c[0] + r[0] * 0.5, c[1] - r[1] * 0.15]], radius: 0.05, echo: 1.3, shadow: 0.6 },
], sd);

/** Midline (umbilical / linea alba) transverse wall. `gap` = half-width of a fascial defect, 0 = intact. */
function midlineTrv(gap = 0, sd?: 'L' | 'R'): Shape[] {
  const g = Math.max(gap, 0.3);
  const s: Shape[] = [
    ...skinFat(1.15),
    { kind: 'ellipse', c: [-g - 1.25, 1.66], r: [1.3, 0.4], echo: 0.24, texture: 'striated', grain: 0 },
    { kind: 'ellipse', c: [g + 1.25, 1.66], r: [1.3, 0.4], echo: 0.24, texture: 'striated', grain: 0 },
    fascia([[-3, 1.22], [-g, 1.22]]), fascia([[g, 1.22], [3, 1.22]]),
    fascia([[-3, 2.1], [-g, 2.1]]), fascia([[g, 2.1], [3, 2.1]]),
    { kind: 'layer', top: 2.14, bottom: 2.45, echo: 0.45, texture: 'coarse' },
    { kind: 'tube', pts: [[-3, 2.48], [3, 2.48]], radius: 0.03, echo: 1.0 },
    ...bowel([0.9, 3.15], [1.0, 0.45]),
  ];
  if (gap === 0) s.push({ kind: 'poly', poly: [[-0.3, 1.2], [0.3, 1.2], [0.3, 2.12], [-0.3, 2.12]], echo: 0.85, texture: 'fine' });
  return sides(s, sd);
}

/** Right groin, transverse at the deep ring: lateral = screen left. */
function groinRt(sd?: 'L' | 'R', o: { hernia?: boolean } = {}): Shape[] {
  const s: Shape[] = [
    ...skinFat(1.0),
    fascia([[-3, 1.04], [3, 1.0]]),  // external oblique aponeurosis
    { kind: 'poly', poly: [[-3, 1.1], [0.3, 1.08], [0.3, 1.72], [-3, 1.75]], echo: 0.24, texture: 'striated', grain: 3 },
    { kind: 'ellipse', c: [1.6, 1.45], r: [1.0, 0.36], echo: 0.24, texture: 'striated', grain: 0 },
    { kind: 'ellipse', c: [-1.1, 1.45], r: [0.5, 0.26], echo: 0.55, texture: 'coarse' },  // cord / round ligament
    fascia([[-3, 1.8], [3, 1.86]]),  // transversalis fascia
    { kind: 'layer', top: 1.9, bottom: 2.2, echo: 0.45, texture: 'coarse' },
    { kind: 'tube', pts: [[-3, 2.22], [3, 2.24]], radius: 0.03, echo: 1.0 },
    ...bowel([-0.4, 2.85], [1.0, 0.4]),
    // inferior epigastric artery between its two veins
    { kind: 'ellipse', c: [0.45, 1.64], r: [0.12, 0.12], echo: 0.02, wall: { echo: 0.9, width: 0.03 }, flow: { dir: 1 } },
    { kind: 'ellipse', c: [0.2, 1.66], r: [0.09, 0.09], echo: 0.02, flow: { dir: -1 } },
    { kind: 'ellipse', c: [0.7, 1.66], r: [0.09, 0.09], echo: 0.02, flow: { dir: -1 } },
  ];
  if (o.hernia) s.push({ kind: 'ellipse', c: [-1.05, 1.5], r: [0.7, 0.4], echo: 0.62, texture: 'coarse', wall: { echo: 0.9, width: 0.03 } });
  return sides(s, sd);
}

const BASE_SETTINGS = [
  'Small parts or MSK preset, linear probe; switch to curved for a large patient or a deep incisional defect.',
  'Depth to include all wall layers and the bowel just under the peritoneum.',
  'Focus at the fascia (muscle layer), where the defect is.',
];
const BASIS = 'Follows common hernia ultrasound practice (AIUM/ACR practice parameters for MSK and abdominal ultrasound). Follow your department\'s protocol.';

export const HERNIA_ABDOMINAL_WALL_GUIDES: Record<string, ImageGuide> = {
  'hernia-abdominal-wall-1': {
    view: 'Transverse and sagittal over the area the patient points to, at rest',
    annotate: 'AOI TRV / SAG (add site, e.g. "PERIUMBILICAL" or "RT GROIN")',
    onScreen: [
      'All wall layers: skin, fat, fascia, muscle, preperitoneal fat, peritoneum, bowel.',
      'Two planes at 90° to each other, centred on the spot the patient pointed to.',
    ],
    settings: [...BASE_SETTINGS, 'Patient relaxed and breathing quietly for the rest images.'],
    normal: ['Continuous bright fascial lines with no gap.', 'In the midline, the linea alba is a narrow bright band between the two rectus muscles.'],
    mistakes: [
      'Stopping after a normal rest image. Many hernias only show with Valsalva or standing.',
      'Scanning away from the spot the patient pointed to.',
      'Pressing hard, which can push a hernia back in.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.6, width: 4.5, annotation: 'PERIUMBILICAL TRV | SAG', layout: 'dual', dualLabels: ['Transverse', 'Sagittal'],
      shapes: [
        ...midlineTrv(0, 'L'),
        // sagittal along the linea alba: continuous bright band
        ...sides([
          ...skinFat(1.15),
          { kind: 'layer', top: [[-3, 1.18], [3, 1.24]], bottom: [[-3, 1.42], [3, 1.48]], echo: 0.85, texture: 'fine' },
          { kind: 'layer', top: [[-3, 1.42], [3, 1.48]], bottom: [[-3, 2.0], [3, 2.05]], echo: 0.45, texture: 'coarse' },
          { kind: 'tube', pts: [[-3, 2.03], [3, 2.08]], radius: 0.03, echo: 1.0 },
          ...bowel([-0.6, 2.75], [1.1, 0.42]),
        ], 'R'),
      ],
      callouts: [
        { at: [-1.4, 0.6], text: 'Subcutaneous fat', side: 'L' },
        { at: [-1.55, 1.66], text: 'Rectus muscle', side: 'L' },
        { at: [0, 1.66], text: 'Linea alba: narrow bright band, no gap', side: 'L' },
        { at: [1.2, 2.3], text: 'Preperitoneal fat over the peritoneum', side: 'L' },
        { at: [0.8, 1.33], text: 'Linea alba in long axis: continuous', tone: 'amber', side: 'R' },
        { at: [-0.6, 2.75], text: 'Bowel under the peritoneum', side: 'R' },
      ],
    },
    basis: BASIS,
  },
  'hernia-abdominal-wall-2': {
    view: 'The same spot at rest and during Valsalva (cine clip plus a still at maximum bulge)',
    annotate: 'PERIUMBILICAL TRV REST / VALSALVA',
    onScreen: [
      'Rest and Valsalva images at the same spot and depth.',
      'Contents (fat or bowel) moving forward through the gap in the fascia.',
      'A cine clip through the whole manoeuvre: the movement is the finding.',
    ],
    settings: [
      ...BASE_SETTINGS.slice(0, 2),
      'Hold the probe still and light; the patient bears down or coughs. Repeat standing if supine is negative and the history is convincing.',
      'Start the cine clip before the patient strains.',
    ],
    normal: ['The fascia stays continuous and nothing moves through it during Valsalva.'],
    mistakes: [
      'Pressing hard during Valsalva, which stops the hernia from coming out.',
      'Only saving a still. Save the clip.',
      'Losing the spot when the patient strains: re-centre and repeat.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.6, width: 4.5, annotation: 'PERIUMBILICAL TRV', layout: 'dual', dualLabels: ['Rest', 'Valsalva'],
      shapes: [
        ...midlineTrv(0.5),
        // rest: fat just sitting in the gap
        { kind: 'poly', poly: [[-0.5, 2.15], [-0.45, 1.9], [0, 1.72], [0.45, 1.9], [0.5, 2.15]], echo: 0.6, texture: 'coarse', side: 'L' },
        // Valsalva: fat pushed through the neck into the subcutaneous fat
        { kind: 'poly', poly: [[-0.48, 2.15], [-0.45, 1.25], [-1.0, 1.05], [-1.15, 0.7], [-0.6, 0.42], [0.6, 0.42], [1.15, 0.7], [1.0, 1.05], [0.45, 1.25], [0.48, 2.15]], echo: 0.62, texture: 'coarse', wall: { echo: 0.9, width: 0.03 }, side: 'R' },
      ],
      callouts: [
        { at: [-0.5, 1.22], text: 'Fascial edge: gap in the linea alba', tone: 'amber', side: 'L' },
        { at: [0, 1.9], text: 'Fat sits in the gap at rest', side: 'L' },
        { at: [0, 0.8], text: 'Fat pushed through the gap with Valsalva', tone: 'amber', side: 'R' },
        { at: [0.48, 1.6], text: 'Neck: where it passes the fascia', side: 'R' },
        { at: [1.6, 1.66], text: 'Rectus muscle', side: 'R' },
      ],
    },
    basis: BASIS,
  },
  'hernia-abdominal-wall-3': {
    view: 'Transverse (or oblique along the inguinal canal) at the deep inguinal ring, with color',
    annotate: 'RT GROIN IEA',
    onScreen: [
      'The inferior epigastric artery (and its paired veins) with color.',
      'The spermatic cord or round ligament lateral to it, at the deep ring.',
      'The rectus muscle medial to it.',
    ],
    settings: [
      ...BASE_SETTINGS.slice(0, 1),
      'Find the external iliac artery above the groin crease, then follow its first branch (the inferior epigastric) up and medially.',
      'Low color scale; small box over the vessels.',
    ],
    normal: ['A small artery with a vein on each side, just behind the outer edge of the rectus muscle.', 'Nothing moves past the vessels with Valsalva.'],
    mistakes: [
      'Not identifying the vessels, so direct and indirect cannot be told apart.',
      'Getting lateral and medial wrong. In the RIGHT groin transverse, lateral is screen left; on the LEFT it is screen right.',
      'Hernia sac starting lateral to the vessels (along the cord) suggests indirect; medial to them suggests direct. Describe where it starts.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.4, width: 4.5, annotation: 'RT GROIN IEA',
      shapes: groinRt(),
      color: { box: [-0.3, 1.2, 1.2, 2.1] },
      callouts: [
        { at: [0.45, 1.64], text: 'Inferior epigastric artery (red) between its veins (blue)' },
        { at: [-1.1, 1.45], text: 'Spermatic cord / round ligament at the deep ring' },
        { at: [1.75, 1.45], text: 'Rectus muscle (medial)' },
        { at: [-1.6, 1.95], text: 'Lateral to the vessels: indirect hernia path', tone: 'amber' },
        { at: [1.3, 2.05], text: 'Medial to the vessels: direct (Hesselbach\'s triangle)', tone: 'amber' },
        { at: [-1.7, 1.0], text: 'External oblique aponeurosis' },
      ],
    },
    basis: BASIS,
  },
  'hernia-abdominal-wall-4': {
    view: 'Through the hernia neck, at maximum Valsalva, in the plane where the gap is widest',
    annotate: 'PERIUMBILICAL TRV NECK',
    onScreen: ['Both fascial edges of the defect clearly seen, with the contents passing between them.', 'A caliper from one edge to the other.'],
    settings: [...BASE_SETTINGS, 'Freeze at the moment of greatest bulge; check both planes and use the wider one.'],
    measure: ['Neck: from one fascial edge to the other, across the gap. Measure the sac separately if your lab asks.'],
    normal: ['Not applicable. With no hernia there is no gap to measure.'],
    mistakes: [
      'Measuring the bulge in the fat (the sac) instead of the gap in the fascia (the neck).',
      'Measuring at rest when the neck only opens with Valsalva.',
      'Only one plane: the gap is often oval.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.6, width: 4.5, annotation: 'PERIUMBILICAL TRV NECK',
      shapes: [
        ...midlineTrv(0.5),
        { kind: 'poly', poly: [[-0.48, 2.15], [-0.45, 1.25], [-1.0, 1.05], [-1.15, 0.7], [-0.6, 0.42], [0.6, 0.42], [1.15, 0.7], [1.0, 1.05], [0.45, 1.25], [0.48, 2.15]], echo: 0.62, texture: 'coarse', wall: { echo: 0.9, width: 0.03 } },
      ],
      calipers: [{ a: [-0.5, 1.4], b: [0.5, 1.4] }],
      readouts: ['Neck 1.0 cm'],
      callouts: [
        { at: [-0.5, 1.4], text: 'Caliper on one fascial edge', tone: 'amber' },
        { at: [0.5, 1.4], text: 'Caliper on the other edge', tone: 'amber' },
        { at: [0, 0.75], text: 'Sac (wider than the neck): not the neck measurement' },
        { at: [-1.6, 1.66], text: 'Rectus muscle' },
      ],
    },
    basis: BASIS,
  },
  'hernia-abdominal-wall-5': {
    view: 'The hernia sac in gray-scale and with color Doppler',
    annotate: 'RT GROIN HERNIA CONTENTS / CDI',
    onScreen: [
      'What is in the sac: fat only, or bowel (wall layers, gas, fluid, peristalsis).',
      'Color over the contents and the sac wall.',
      'Any fluid in the sac.',
    ],
    settings: [
      'Low color scale and wall filter for small bowel-wall vessels.',
      'Light pressure: pressure stops flow and can push contents back.',
      'Watch for a few seconds (or save a clip) to show peristalsis.',
    ],
    normal: ['Not applicable. Reassuring: flow in the bowel wall, peristalsis, contents that slide back with gentle pressure.'],
    mistakes: [
      'Not checking whether the contents go back (reducibility).',
      'Pressing hard, then calling the flow absent.',
      'A thick bowel wall, fluid in the sac, no peristalsis or no flow can suggest strangulation. Tell the ordering provider right away.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.2, width: 4, annotation: 'RT GROIN HERNIA CDI',
      shapes: [
        ...skinFat(0.3),
        fascia([[-3, 2.15], [-0.55, 2.15]]), fascia([[0.55, 2.15], [3, 2.15]]),
        { kind: 'layer', top: 2.2, bottom: 2.7, echo: 0.24, texture: 'striated', grain: 0 },
        // sac with a crescent of fluid and a bowel loop inside
        { kind: 'ellipse', c: [0, 1.25], r: [1.35, 0.85], echo: 0.03, texture: 'fluid', wall: { echo: 0.9, width: 0.03 } },
        { kind: 'ellipse', c: [0, 1.38], r: [1.12, 0.62], echo: 0.22, texture: 'fine' },
        { kind: 'ellipse', c: [0, 1.32], r: [0.8, 0.32], echo: 0.75, texture: 'coarse' },
        { kind: 'tube', pts: [[-0.5, 1.25], [0.5, 1.22]], radius: 0.05, echo: 1.3, shadow: 0.55 },
        { kind: 'poly', poly: [[-0.5, 2.2], [-0.45, 1.85], [0.45, 1.85], [0.5, 2.2]], echo: 0.55, texture: 'coarse' },
        // bowel-wall vessels (seen on the color side)
        { kind: 'tube', pts: [[-0.95, 1.2], [-0.8, 0.95], [-0.5, 0.82]], radius: 0.035, echo: 0.22, flow: { dir: 1 } },
        { kind: 'tube', pts: [[0.5, 0.8], [0.85, 0.95], [1.0, 1.25]], radius: 0.035, echo: 0.22, flow: { dir: -1 } },
        { kind: 'tube', pts: [[-0.3, 1.95], [0, 1.82], [0.3, 1.95]], radius: 0.035, echo: 0.55, flow: { dir: 1 } },
      ],
      color: { box: [-1.5, 0.35, 1.5, 2.2] },
      callouts: [
        { at: [-1.0, 1.45], text: 'Bowel wall: dark muscle ring' },
        { at: [0.3, 1.32], text: 'Bright gas and mucosa inside the loop' },
        { at: [-0.3, 0.55], text: 'Fluid in the sac: report it', tone: 'amber' },
        { at: [-0.8, 0.95], text: 'Color in the bowel wall = blood flow present' },
        { at: [0, 1.95], text: 'Vessels running through the neck' },
        { at: [-1.1, 2.15], text: 'Fascia: the neck is the gap in this line' },
      ],
    },
    basis: BASIS,
  },
  'hernia-abdominal-wall-6': {
    view: 'The same view on the other side, same level and settings',
    annotate: 'RT GROIN TRV / LT GROIN TRV (with REST / VALSALVA)',
    onScreen: [
      'Matching images of both sides: same landmark (inferior epigastric vessels), same depth and gain.',
      'Valsalva on the other side too: hernias are often on both sides.',
    ],
    settings: ['Do not change depth, gain or color settings between sides.', 'Mirror your probe position exactly.'],
    normal: ['Both sides look the same, and nothing moves through the wall with Valsalva.'],
    mistakes: [
      'Skipping Valsalva on the "normal" side.',
      'Forgetting that lateral and medial swap sides on the screen between the right and left groin.',
      'Mislabelling which side is which.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.2, width: 4, annotation: 'RT / LT GROIN TRV VALSALVA', layout: 'dual', dualLabels: ['RT (symptomatic)', 'LT (comparison)'],
      shapes: [...groinRt('L', { hernia: true }), ...groinRt('R').map(mirror)],
      color: { box: [-0.9, 1.35, 0.9, 1.95] },
      callouts: [
        { at: [-1.05, 1.5], text: 'Fat bulging lateral to the vessels with Valsalva', tone: 'amber', side: 'L' },
        { at: [0.45, 1.64], text: 'IE vessels', side: 'L' },
        { at: [-0.45, 1.64], text: 'IE vessels (mirror image: lateral is screen right)', side: 'R' },
        { at: [1.1, 1.45], text: 'Cord only: no bulge with Valsalva', side: 'R' },
      ],
    },
    basis: BASIS,
  },
  'hernia-abdominal-wall-7': {
    view: 'Across the incision, showing the mesh, its edge, and any defect',
    annotate: 'MIDLINE INCISION TRV MESH',
    onScreen: [
      'The mesh as a bright line (often with shadowing or reverberation), and which layer it lies in.',
      'Its edge, and whether any defect is at the mesh edge or at a separate site.',
      'Valsalva over any defect.',
    ],
    settings: [
      ...BASE_SETTINGS,
      'Scan along the whole length of the scar, then across it every few centimetres: there can be more than one defect.',
    ],
    measure: ['Defect width (fascial edge to fascial edge), and how far it is from the mesh edge if your lab asks.'],
    normal: ['A flat, continuous bright mesh line with intact fascia over its whole width.'],
    mistakes: [
      'Mistaking the mesh shadow for bowel gas.',
      'Only scanning the point of maximal bulge; survey the whole scar.',
      'Not stating the mesh layer: on top of the muscle (onlay), behind it (sublay / retrorectus) or inside the abdomen (intraperitoneal).',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.6, width: 5, annotation: 'MIDLINE INCISION TRV',
      shapes: [
        ...skinFat(1.15),
        { kind: 'ellipse', c: [-1.25, 1.66], r: [1.4, 0.4], echo: 0.24, texture: 'striated', grain: 0 },
        { kind: 'ellipse', c: [2.4, 1.66], r: [0.85, 0.4], echo: 0.24, texture: 'striated', grain: 0 },
        fascia([[-3, 1.22], [0.95, 1.22]]), fascia([[1.75, 1.22], [3, 1.22]]),
        { kind: 'layer', top: 2.14, bottom: 2.45, echo: 0.45, texture: 'coarse' },
        { kind: 'tube', pts: [[-3, 2.48], [3, 2.48]], radius: 0.03, echo: 1.0 },
        ...bowel([-0.9, 3.15], [1.0, 0.4]),
        // mesh: bright line behind the rectus (sublay), ending at x = 0.8, with shadowing
        { kind: 'tube', pts: [[-2.6, 2.1], [-1, 2.08], [0.8, 2.1]], radius: 0.05, echo: 1.3, shadow: 0.55 },
        // fat herniating through a defect just beyond the mesh edge
        { kind: 'poly', poly: [[1.0, 2.45], [1.0, 1.3], [0.7, 1.05], [0.8, 0.6], [1.35, 0.45], [1.9, 0.6], [2.0, 1.05], [1.7, 1.3], [1.7, 2.45]], echo: 0.62, texture: 'coarse', wall: { echo: 0.9, width: 0.03 } },
      ],
      calipers: [{ a: [0.98, 1.4], b: [1.72, 1.4] }],
      readouts: ['Defect 0.7 cm, at mesh edge'],
      callouts: [
        { at: [-1.5, 2.1], text: 'Mesh: bright line behind the rectus (sublay)' },
        { at: [0.8, 2.1], text: 'Mesh edge', tone: 'amber' },
        { at: [1.35, 0.8], text: 'Fat herniating through a gap beside the mesh edge', tone: 'amber' },
        { at: [1.72, 1.4], text: 'Defect width: fascial edge to edge', tone: 'amber' },
        { at: [-1.3, 2.75], text: 'Shadow under the mesh: not bowel gas' },
      ],
    },
    basis: BASIS,
  },
};
