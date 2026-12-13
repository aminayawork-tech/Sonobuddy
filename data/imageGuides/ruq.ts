import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * RUQ / abdominal ultrasound. Curved probe; sagittal = head on screen left,
 * transverse = patient's right on screen left.
 */

/** Skin, subcutaneous fat and abdominal wall muscle. */
const wall = (fat = 1.2, muscle = 0.7): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.18, echo: 1.0 },
  { kind: 'layer', top: 0.18, bottom: fat, echo: 0.28, texture: 'coarse' },
  { kind: 'layer', top: fat, bottom: fat + muscle, echo: 0.36, texture: 'striated' },
];

/** Kidney in long axis: cortex, pyramids, echogenic sinus fat, bright capsule. */
function kidney(c: Pt, len: number, rot: number, side?: 'L' | 'R'): Shape[] {
  const a = (rot * Math.PI) / 180;
  const along = (d: number, off: number): Pt => [c[0] + d * Math.cos(a) - off * Math.sin(a), c[1] + d * Math.sin(a) + off * Math.cos(a)];
  const pyr: Shape[] = [-0.55, -0.2, 0.2, 0.55].flatMap((f) => [
    { kind: 'ellipse', c: along(f * len * 0.5, -1.05), r: [0.45, 0.32], rot, echo: 0.12, side } as Shape,
    { kind: 'ellipse', c: along(f * len * 0.5, 1.05), r: [0.45, 0.32], rot, echo: 0.12, side } as Shape,
  ]);
  return [
    { kind: 'ellipse', c, r: [len / 2, 2.25], rot, echo: 0.3, wall: { echo: 1.0, width: 0.15 }, side },
    ...pyr,
    { kind: 'ellipse', c, r: [len / 2 - 1.3, 0.75], rot, echo: 0.95, texture: 'coarse', side },
  ];
}

const ABD_SETTINGS = [
  'Abdominal preset, curved probe.',
  'Depth so the whole organ fits with a little room below it.',
  'Focus at the level of the structure you are imaging.',
  'Overall gain and TGC set so the liver is an even mid-gray from top to bottom.',
];

const portal = (pts: Pt[], radius: number, side?: 'L' | 'R'): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, wall: { echo: 1.0, width: 0.1 }, side });
const hepaticV = (pts: Pt[], radius: number, side?: 'L' | 'R'): Shape => ({ kind: 'tube', pts, radius, echo: 0.02, side });

export const RUQ_GUIDES: Record<string, ImageGuide> = {
  'ruo-liver': {
    view: 'Sagittal and transverse through the right lobe',
    annotate: 'LIVER SAG / LIVER TRV',
    onScreen: [
      'Sagittal: the right lobe from the diaphragm down, with the dome in view.',
      'Transverse: the hepatic veins draining into the IVC (the hepatic vein confluence).',
      'Liver capsule along the top of the liver.',
    ],
    settings: ABD_SETTINGS,
    normal: [
      'Smooth capsule and even, fine texture.',
      'Portal veins have bright walls; hepatic veins have thin, almost invisible walls and run toward the IVC.',
      'The diaphragm is a bright curved line at the back of the liver.',
    ],
    mistakes: [
      'Cutting off the dome: angle up under the ribs or ask for a deep breath in.',
      'Gain uneven from top to bottom, which can hide or mimic fatty change.',
    ],
    scene: {
      probe: 'curved', depth: 16, annotation: 'LIVER SAG | TRV', layout: 'dual', dualLabels: ['Sagittal', 'Transverse'],
      shapes: [
        ...wall(1.2, 0.7),
        { kind: 'layer', top: 1.9, bottom: 2.05, echo: 0.9 },  // capsule
        { kind: 'tube', pts: [[-9, 11.5], [-4, 13.4], [0, 14.1], [5, 14.4], [9, 14.6]], radius: 0.13, echo: 1.35, side: 'L' },
        { kind: 'layer', top: [[-9, 11.7], [-4, 13.6], [0, 14.3], [5, 14.6], [9, 14.8]], bottom: 20, echo: 0.32, side: 'L' },
        portal([[-3, 7.5], [1, 8.2], [4, 8.0]], 0.45, 'L'),
        portal([[-1, 10], [2, 11]], 0.3, 'L'),
        hepaticV([[-5, 5.5], [-2, 9.5]], 0.35, 'L'),
        // transverse: hepatic vein confluence into the IVC
        { kind: 'ellipse', c: [0.6, 10.2], r: [1.1, 0.75], echo: 0.02, side: 'R' },
        hepaticV([[0.6, 10.0], [-5.5, 4.5]], 0.38, 'R'),
        hepaticV([[0.6, 10.0], [0.2, 3.5]], 0.38, 'R'),
        hepaticV([[0.6, 10.0], [5.5, 5.0]], 0.38, 'R'),
        { kind: 'tube', pts: [[-9, 13.5], [0, 13.9], [9, 13.4]], radius: 0.12, echo: 1.3, side: 'R' },
      ],
      callouts: [
        { at: [-2.6, 5.2], text: 'Liver: even, fine texture', side: 'L' },
        { at: [0, 8.1], text: 'Portal vein: bright walls', side: 'L' },
        { at: [-1.5, 14.0], text: 'Diaphragm: bright curved line at the dome', side: 'L', tone: 'amber' },
        { at: [-2.8, 7.2], text: 'Hepatic veins run to the IVC; walls barely visible', side: 'R' },
        { at: [0.6, 10.2], text: 'IVC', side: 'R' },
      ],
    },
  },
  'ruo-liver-length': {
    view: 'Sagittal, right midclavicular line',
    annotate: 'LIVER LENGTH',
    onScreen: ['Whole right lobe from the dome to the inferior tip in one image.'],
    settings: [...ABD_SETTINGS, 'Increase depth (often 16–20 cm) so the dome and tip both fit.'],
    measure: ['From the top of the dome (under the diaphragm) to the inferior tip.'],
    normal: ['Usually under about 16 cm in adults; varies with body size. Follow your department\'s reference range.'],
    mistakes: [
      'Measuring off-axis (medial or lateral to the midclavicular line).',
      'Missing the tip because the depth or sector is too small.',
    ],
    scene: {
      probe: 'curved', depth: 18, annotation: 'LIVER LONG MCL', background: { echo: 0.3, texture: 'coarse' },
      shapes: [
        ...wall(1.1, 0.7),
        { kind: 'poly', poly: [[-11, 1.9], [6, 1.9], [4.6, 5.4], [1, 9.5], [-3, 13.4], [-11, 15.5]], echo: 0.45 },
        { kind: 'tube', pts: [[-11, 15.6], [-6.5, 14.4], [-3, 13.45]], radius: 0.13, echo: 1.35 },
        portal([[-4, 7.5], [0, 7.0]], 0.4),
        hepaticV([[-7, 4.5], [-4.5, 10]], 0.3),
      ],
      calipers: [{ a: [-6.2, 14.15], b: [3.9, 5.9], label: 'Liver' }],
      readouts: ['Liver 13.1 cm'],
      callouts: [
        { at: [-6.2, 14.15], text: 'Caliper at the dome, just under the diaphragm', tone: 'amber' },
        { at: [3.9, 5.9], text: 'Caliper at the inferior tip', tone: 'amber' },
      ],
    },
    basis: 'Follow your department\'s reference ranges.',
  },
  'ruo-rk-liver': {
    view: 'Sagittal, right kidney with liver in the same image',
    annotate: 'RK / LIVER',
    onScreen: ['Liver and upper or mid right kidney side by side at the same depth.'],
    settings: [...ABD_SETTINGS, 'Keep liver and kidney at the same depth so gain affects both equally.'],
    normal: ['Liver the same as or slightly brighter than the renal cortex.', 'Clear corticomedullary differentiation.'],
    mistakes: [
      'Comparing at different depths, where TGC makes one look brighter.',
      'A liver much brighter than the cortex suggests fatty change; a cortex brighter than the liver suggests renal disease. Report what you see; do not diagnose.',
    ],
    scene: {
      probe: 'curved', depth: 14, annotation: 'RK SAG / LIVER',
      shapes: [...wall(1.1, 0.6), { kind: 'layer', top: 1.7, bottom: 1.85, echo: 0.9 }, ...kidney([1.2, 8.6], 10.6, 12)],
      callouts: [
        { at: [-2.5, 4.5], text: 'Liver' },
        { at: [-2.6, 7.3], text: 'Renal cortex: same or slightly darker than liver' },
        { at: [1.2, 8.6], text: 'Sinus fat: bright centre' },
        { at: [2.6, 7.2], text: 'Pyramids: darker triangles', tone: 'amber' },
      ],
    },
  },
  'ruo-gb-long': {
    view: 'Long axis of the gallbladder',
    annotate: 'GB LONG',
    onScreen: ['Whole gallbladder from fundus to neck.', 'The dependent part of the lumen, where stones settle.'],
    settings: [...ABD_SETTINGS, 'Focus at the back wall, where stones and sludge lie.', 'Scan it again with the patient rolled (left side down or upright) to see if anything moves.'],
    normal: ['Black (anechoic) lumen.', 'Thin, smooth, bright wall.', 'Bright band behind it (posterior enhancement).'],
    mistakes: [
      'Missing a stone in the neck: sweep the neck carefully in two planes.',
      'Too much gain filling the lumen with echoes that mimic sludge.',
      'Calling a fold (Phrygian cap) a stone; folds do not shadow or move.',
    ],
    scene: {
      probe: 'curved', depth: 12, annotation: 'GB LONG',
      shapes: [
        ...wall(1.1, 0.6),
        { kind: 'ellipse', c: [0.3, 5.6], r: [3.6, 1.35], rot: -14, echo: 0.015, texture: 'fluid', wall: { echo: 0.95, width: 0.13 }, enhance: 1.35 },
        portal([[2.6, 8.4], [6, 8.0]], 0.45),
      ],
      callouts: [
        { at: [-2.6, 6.3], text: 'Fundus' },
        { at: [3.0, 4.6], text: 'Neck: check carefully for stones' },
        { at: [0.3, 5.6], text: 'Anechoic (black) lumen' },
        { at: [0.0, 9.2], text: 'Posterior enhancement', tone: 'amber' },
      ],
    },
  },
  'ruo-gb-short': {
    view: 'Short axis (transverse) of the gallbladder',
    annotate: 'GB TRV',
    onScreen: ['Gallbladder in cross-section, with the anterior wall perpendicular to the beam.'],
    settings: [...ABD_SETTINGS, 'Zoom in for the wall measurement.'],
    measure: ['Anterior wall thickness, outer to inner edge, perpendicular to the wall.'],
    normal: ['Wall 3 mm or less (in a gallbladder that is distended after fasting).'],
    mistakes: [
      'Measuring the back wall, where posterior enhancement blurs the edge.',
      'Measuring a contracted gallbladder (after eating): its wall looks falsely thick.',
      'Measuring obliquely, which overstates the thickness.',
    ],
    scene: {
      probe: 'curved', depth: 10, annotation: 'GB TRV',
      shapes: [
        ...wall(1.0, 0.6),
        { kind: 'ellipse', c: [0, 5.2], r: [1.7, 1.55], echo: 0.015, texture: 'fluid', wall: { echo: 0.95, width: 0.2 }, enhance: 1.35 },
      ],
      calipers: [{ a: [0, 3.45], b: [0, 3.65] }],
      readouts: ['GB wall 2 mm'],
      callouts: [
        { at: [0.45, 3.5], text: 'Measure the anterior wall, outer to inner edge', tone: 'amber' },
        { at: [0, 7.4], text: 'Back wall is blurred by enhancement: do not measure here' },
      ],
    },
    basis: 'Wall ≤3 mm is the commonly used upper limit; follow your department\'s protocol.',
  },
  'ruo-cbd': {
    view: 'Oblique long axis at the porta hepatis',
    annotate: 'CBD',
    onScreen: ['Common bile duct running anterior to the main portal vein.', 'Hepatic artery crossing between them, if seen.'],
    settings: [...ABD_SETTINGS, 'Zoom in on the duct.', 'Color Doppler helps tell the duct (no flow) from the artery and portal vein.'],
    measure: ['Inner wall to inner wall, at the widest point, perpendicular to the duct.'],
    normal: ['Up to about 6 mm in adults with a gallbladder; may be slightly larger with age or after cholecystectomy. Follow your department\'s protocol.'],
    mistakes: [
      'Measuring the hepatic artery or portal vein. Use color: the duct has no flow.',
      'Including the walls, which overstates the size.',
    ],
    scene: {
      probe: 'curved', depth: 10, annotation: 'CBD',
      shapes: [
        ...wall(1.0, 0.6),
        portal([[-6, 7.6], [0, 6.6], [6, 6.0]], 0.6),
        { kind: 'tube', pts: [[-5, 5.85], [0, 5.25], [5, 4.6]], radius: 0.22, echo: 0.02, wall: { echo: 0.95, width: 0.08 } },
        { kind: 'ellipse', c: [0.9, 5.82], r: [0.17, 0.17], echo: 0.02, wall: { echo: 0.9, width: 0.06 } },
      ],
      calipers: [{ a: [-1.5, 5.24], b: [-1.45, 5.66] }],
      readouts: ['CBD 4 mm'],
      callouts: [
        { at: [-3.5, 5.4], text: 'Common bile duct (in front of the portal vein)' },
        { at: [0.9, 5.82], text: 'Hepatic artery crossing between', tone: 'amber' },
        { at: [-3.5, 7.3], text: 'Main portal vein' },
        { at: [-1.1, 5.45], text: 'Calipers inner wall to inner wall', tone: 'amber' },
      ],
    },
  },
  'ruo-pancreas': {
    view: 'Transverse, epigastrium',
    annotate: 'PANC TRV',
    onScreen: [
      'Head, neck, body and, if possible, tail of the pancreas.',
      'Splenic vein running behind it, with the SMA and aorta below.',
    ],
    settings: [...ABD_SETTINGS, 'Gentle pressure to move bowel gas; scanning with the patient upright or drinking water can help.'],
    normal: ['Pancreas same as or brighter than the liver, with even texture.', 'Pancreatic duct, if seen, thin (about 3 mm or less).'],
    mistakes: [
      'Calling the splenic vein the pancreatic duct: the vein is behind the gland and connects to the portal confluence.',
      'Giving up on the tail; try a left-side intercostal view through the spleen.',
    ],
    scene: {
      probe: 'curved', depth: 14, annotation: 'PANC TRV',
      shapes: [
        ...wall(1.1, 0.7),
        { kind: 'poly', poly: [[-4.8, 5.2], [-1.5, 4.6], [2, 4.4], [5.5, 4.9], [6.5, 5.6], [5.5, 6.3], [2, 5.9], [-1.5, 6.4], [-3.5, 7.8], [-5.3, 7.2]], echo: 0.6, texture: 'fine' },
        { kind: 'tube', pts: [[-2.0, 6.9], [1.5, 6.55], [5.8, 6.7]], radius: 0.32, echo: 0.02 },
        { kind: 'ellipse', c: [0.6, 8.05], r: [0.35, 0.35], echo: 0.02, wall: { echo: 1.1, width: 0.35 } },
        { kind: 'ellipse', c: [0.9, 10.0], r: [0.95, 0.95], echo: 0.02, wall: { echo: 0.9, width: 0.1 } },
        { kind: 'ellipse', c: [-3.4, 9.6], r: [1.2, 0.7], echo: 0.02 },
        { kind: 'ellipse', c: [0.6, 12.8], r: [2.4, 1.1], echo: 1.25, shadow: 0.9 },
      ],
      callouts: [
        { at: [-3.9, 6.4], text: 'Pancreatic head' },
        { at: [3.5, 5.2], text: 'Body and tail' },
        { at: [3.5, 6.65], text: 'Splenic vein: runs behind the pancreas', tone: 'amber' },
        { at: [0.6, 8.05], text: 'SMA with bright fat collar' },
        { at: [0.9, 10.0], text: 'Aorta' },
        { at: [-3.4, 9.6], text: 'IVC' },
      ],
    },
  },
  'ruo-rk-long': {
    view: 'Long axis (sagittal or coronal) of the right kidney',
    annotate: 'RK LONG',
    onScreen: ['The whole kidney, pole to pole, in its longest plane.'],
    settings: [...ABD_SETTINGS, 'Use a coronal (flank) approach or breath hold if ribs block a pole.'],
    measure: ['Pole to pole along the longest axis.'],
    normal: ['About 10–12 cm in adults.', 'Smooth outline, cortex thicker than about 1 cm, no hydronephrosis.'],
    mistakes: ['Foreshortening: rock the probe until the length is longest.', 'Cutting off a pole.'],
    scene: {
      probe: 'curved', depth: 14, annotation: 'RK LONG',
      shapes: [...wall(1.1, 0.6), { kind: 'layer', top: 1.7, bottom: 1.85, echo: 0.9 }, ...kidney([1.0, 8.4], 10.8, 10)],
      calipers: [{ a: [-4.3, 7.45], b: [6.3, 9.35] }],
      readouts: ['RK 10.8 cm'],
      callouts: [
        { at: [-4.3, 7.45], text: 'Upper pole caliper', tone: 'amber' },
        { at: [6.3, 9.35], text: 'Lower pole caliper', tone: 'amber' },
        { at: [1.0, 8.4], text: 'Central sinus fat' },
      ],
    },
  },
  'ruo-lk-long': {
    view: 'Long axis (coronal) of the left kidney',
    annotate: 'LK LONG',
    onScreen: ['The whole left kidney, pole to pole; the spleen is the window at the upper pole.'],
    settings: [...ABD_SETTINGS, 'Right side down (decubitus) and a posterior-lateral approach; deep breath in.'],
    measure: ['Pole to pole along the longest axis.'],
    normal: ['About 10–12 cm; the left is often slightly longer than the right.', 'The two kidneys usually differ by less than about 2 cm.'],
    mistakes: ['Foreshortening.', 'Bowel gas hiding the lower pole: use a more posterior approach.'],
    scene: {
      probe: 'curved', depth: 14, annotation: 'LK LONG', background: { echo: 0.35, texture: 'coarse' },
      shapes: [
        ...wall(1.0, 0.8),
        { kind: 'poly', poly: [[-8, 1.8], [-1.5, 1.8], [-3.0, 4.6], [-8, 6.8]], echo: 0.5, texture: 'smooth' },
        ...kidney([0.8, 8.0], 11.2, 6),
      ],
      calipers: [{ a: [-4.75, 7.42], b: [6.35, 8.59] }],
      readouts: ['LK 11.2 cm'],
      callouts: [
        { at: [-4.5, 3.6], text: 'Spleen as the window to the upper pole' },
        { at: [-4.75, 7.42], text: 'Upper pole caliper', tone: 'amber' },
        { at: [6.35, 8.59], text: 'Lower pole caliper', tone: 'amber' },
      ],
    },
  },
  'ruo-spleen': {
    view: 'Long axis (coronal), left upper quadrant',
    annotate: 'SPLEEN LONG',
    onScreen: ['The whole spleen, tip to tip, with the diaphragm above and the left kidney below.'],
    settings: [...ABD_SETTINGS, 'Intercostal approach; angle between the ribs to avoid rib shadows.'],
    measure: ['Longest length, tip to tip, through the hilum.'],
    normal: ['Usually about 12–13 cm or less in adults; even texture, a little brighter than the liver.'],
    mistakes: ['Rib shadows cutting through the spleen: slide between ribs.', 'Measuring only part of a long spleen; use a wider view if needed.'],
    scene: {
      probe: 'curved', depth: 15, annotation: 'SPLEEN LONG', background: { echo: 0.33, texture: 'coarse' },
      shapes: [
        ...wall(0.9, 0.8),
        { kind: 'poly', poly: [[-6.8, 9.6], [-4, 5.2], [0, 3.4], [4.2, 3.6], [6.4, 5.4], [4, 6.6], [0.5, 7.4], [-2.6, 9.0], [-5.2, 11.1]], echo: 0.52, texture: 'smooth' },
        { kind: 'tube', pts: [[-9, 10.5], [-5.6, 6.3], [-1.5, 3.2], [3.5, 2.8], [8, 3.6]], radius: 0.12, echo: 1.3 },
        ...kidney([2.5, 11.0], 9.0, 12),
      ],
      calipers: [{ a: [-6.2, 10.0], b: [6.0, 5.2] }],
      readouts: ['Spleen 13.1 cm'],
      callouts: [
        { at: [0.5, 5.3], text: 'Spleen: even texture' },
        { at: [-1.6, 3.15], text: 'Diaphragm' },
        { at: [2.5, 11.0], text: 'Left kidney below' },
        { at: [-6.2, 10.0], text: 'Tip-to-tip calipers', tone: 'amber' },
      ],
    },
    basis: 'Follow your department\'s reference ranges.',
  },
  'ruo-aorta': {
    view: 'Transverse, upper abdomen',
    annotate: 'AO TRV',
    onScreen: ['Round aorta just left of midline (screen right), in front of the spine.', 'IVC on the patient\'s right (screen left).'],
    settings: [...ABD_SETTINGS, 'Firm, gradual pressure to move bowel gas.'],
    measure: ['If measured: outer wall to outer wall, anterior to posterior.'],
    normal: ['Under 3 cm.'],
    mistakes: ['Measuring an oblique cut, which looks oval and oversized.', 'Mixing up the IVC and aorta: the aorta pulsates and has a thick wall.'],
    scene: {
      probe: 'curved', depth: 14, annotation: 'AO TRV',
      shapes: [
        ...wall(1.2, 0.8),
        { kind: 'ellipse', c: [0.8, 8.6], r: [0.95, 0.95], echo: 0.02, wall: { echo: 0.95, width: 0.13 } },
        { kind: 'ellipse', c: [-2.6, 8.5], r: [1.1, 0.65], echo: 0.02 },
        { kind: 'ellipse', c: [0.2, 11.6], r: [2.6, 1.2], echo: 1.3, shadow: 0.92 },
        { kind: 'ellipse', c: [3.6, 10.4], r: [1.0, 1.4], echo: 0.3, texture: 'striated', grain: 80 },
      ],
      calipers: [{ a: [0.8, 7.52], b: [0.8, 9.68] }],
      readouts: ['AO AP 2.2 cm'],
      callouts: [
        { at: [1.35, 8.6], text: 'Aorta: round, thick bright wall' },
        { at: [-2.6, 8.5], text: 'IVC (patient\'s right)' },
        { at: [0.2, 11.0], text: 'Vertebral body with shadow', tone: 'amber' },
        { at: [0.8, 7.52], text: 'Outer-to-outer calipers', tone: 'amber' },
      ],
    },
  },
  'ruo-abnormal': {
    view: 'Two planes through any finding (example: gallstone)',
    annotate: 'Organ + finding, e.g. GB STONE',
    onScreen: [
      'The finding in two planes (long and transverse).',
      'Its relationship to the organ, with measurements.',
      'For a stone: the shadow behind it, and an image after moving the patient to show it is mobile.',
    ],
    settings: [...ABD_SETTINGS, 'Focus at the finding; a higher frequency or harmonics sharpens shadows.', 'Add color Doppler for any solid lesion.'],
    measure: ['Largest size of the finding; add the other dimensions in the second plane.'],
    normal: ['Not applicable: describe the finding, its location, size, and whether it shadows, moves, or has flow.'],
    mistakes: ['Only one plane.', 'No mobility check for a stone (a stuck stone or polyp behaves differently).', 'No color on a solid lesion.'],
    scene: {
      probe: 'curved', depth: 12, annotation: 'GB LONG STONE',
      shapes: [
        ...wall(1.1, 0.6),
        { kind: 'ellipse', c: [0.3, 5.6], r: [3.6, 1.35], rot: -14, echo: 0.015, texture: 'fluid', wall: { echo: 0.95, width: 0.13 }, enhance: 1.25 },
        { kind: 'ellipse', c: [-1.3, 6.55], r: [0.5, 0.4], rot: -10, echo: 1.35, shadow: 0.93 },
      ],
      calipers: [{ a: [-1.8, 6.62], b: [-0.8, 6.45] }],
      readouts: ['Stone 1.0 cm'],
      callouts: [
        { at: [-1.3, 6.1], text: 'Bright stone in the dependent wall' },
        { at: [-1.3, 9.4], text: 'Clean acoustic shadow behind it', tone: 'amber' },
        { at: [2.0, 5.0], text: 'Gallbladder lumen' },
      ],
    },
  },
};
