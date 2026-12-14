import type { Pt, SceneSpec } from '@/components/imageGuide/engine';
import { RUQ_GUIDES } from '@/data/imageGuides/ruq';
import { AORTA_SCREENING_GUIDES } from '@/data/imageGuides/aorta-screening';
import { RENAL_DUPLEX_GUIDES } from '@/data/imageGuides/renal-duplex';
import { UE_VENOUS_GUIDES } from '@/data/imageGuides/ue-venous';
import { DVT_GUIDES } from '@/data/imageGuides/dvt';
import type { QuizLessonData } from '../quiz';

/**
 * B-mode copy of a guide scene for a "tap the structure" question: no colour,
 * gate, calipers or readouts, and a neutral label. For side-by-side
 * (compression) guides, only the left (uncompressed) panel is kept.
 * Callouts are drawn only after the correct tap, so they explain the answer.
 */
function bmode(scene: SceneSpec | undefined, annotation: string, callouts: SceneSpec['callouts']): SceneSpec {
  const s = scene!;
  const dual = s.layout === 'dual';
  const shapes = dual ? s.shapes.filter((sh) => sh.side !== 'R').map(({ side: _side, ...sh }) => sh) : s.shapes;
  return { probe: s.probe, depth: s.depth, width: s.width, fov: s.fov, background: s.background, annotation, shapes, callouts };
}

/**
 * Porta hepatis, oblique. Built from the RUQ CBD guide but with a shorter
 * in-plane segment of duct (it leaves the plane at both ends), so one tap
 * target covers most of it. Hepatic artery crosses between duct and vein.
 */
const CBD_SCENE: SceneSpec = {
  probe: 'curved', depth: 10, annotation: 'PORTA HEPATIS',
  shapes: [
    ...RUQ_GUIDES['ruo-cbd'].scene!.shapes.filter((sh) => sh.kind === 'layer'),
    { kind: 'tube', pts: [[-6, 7.9], [0, 6.9], [6, 6.3]], radius: 0.6, echo: 0.02, wall: { echo: 1.0, width: 0.1 } },
    { kind: 'tube', pts: [[-3.4, 5.66], [-0.2, 5.28]], radius: 0.22, echo: 0.02, wall: { echo: 0.95, width: 0.08 } },
    { kind: 'ellipse', c: [-1.0, 6.0], r: [0.17, 0.17], echo: 0.02, wall: { echo: 0.9, width: 0.06 } },
  ],
  callouts: [
    { at: [-1.8, 5.47], text: 'Common bile duct (no flow on colour)', tone: 'amber' },
    { at: [-1.0, 6.0], text: 'Hepatic artery crossing between' },
    { at: [-3.5, 7.5], text: 'Main portal vein' },
  ],
};

const PANC: SceneSpec = { ...bmode(RUQ_GUIDES['ruo-pancreas'].scene, 'EPIGASTRIC TRV', [
  { at: [-3.9, 6.4], text: 'Pancreatic head: in front of the IVC' },
  { at: [3.5, 5.2], text: 'Pancreatic body' },
  { at: [3.0, 6.6], text: 'Splenic vein along the back of the pancreas' },
  { at: [0.6, 8.05], text: 'SMA with bright fat collar' },
  { at: [0.9, 10.0], text: 'Aorta' },
  { at: [-3.4, 9.6], text: 'IVC' },
]), background: { echo: 0.34, texture: 'tissue' } };

export const STRUCTURES_LESSON: QuizLessonData = {
  id: 'structures',
  title: 'Name that structure',
  summary: 'Find structures by their neighbours, not just their look: the CBD rides in front of the portal vein, the splenic vein hugs the back of the pancreas, the SMA has a bright fat collar, the left renal vein squeezes between the SMA and aorta, and veins sit beside arteries and squash with light pressure.',
  steps: [
    {
      kind: 'tap', id: 'cbd', title: 'CBD',
      prompt: 'Oblique view at the porta hepatis. Tap the common bile duct.',
      hint: 'Find the big portal vein first. The duct is a thinner tube running just in front of it (closer to the probe).',
      why: 'The CBD runs in front of the main portal vein, with the hepatic artery often crossing between them. Colour Doppler confirms it: the duct has no flow. Measure it inner wall to inner wall.',
      scene: CBD_SCENE,
      target: { at: [-1.8, 5.47], r: 0.7 },
      decoys: [
        { at: [-3.15, 5.63], r: 0.45, text: 'You\'re on the duct, at its very end. Tap nearer its middle to answer.' },
        { at: [-0.4, 5.3], r: 0.4, text: 'You\'re on the duct, at its very end. Tap nearer its middle to answer.' },
        ...([[-4.5, 7.65], [-2.5, 7.32], [-0.5, 6.98], [1.5, 6.75], [3.5, 6.55], [5.2, 6.38]] as Pt[]).map((at) => (
          { at, r: 0.75, text: 'That\'s the main portal vein. The duct is the thinner tube in front of it (closer to the probe).' })),
        { at: [-1.0, 6.0], r: 0.3, text: 'That\'s the hepatic artery crossing between the duct and the vein. Colour would fill it; the duct has no flow.' },
      ],
    },
    {
      kind: 'tap', id: 'splenicv', title: 'Splenic vein',
      prompt: 'Transverse epigastric view. Tap the splenic vein.',
      hint: 'Find the pancreas body. The vein is the dark tube running along its back edge.',
      why: 'The splenic vein runs along the back of the pancreatic body and tail to join the portal confluence. It is the landmark that marks the back of the pancreas, and it is often mistaken for a dilated pancreatic duct.',
      scene: PANC,
      target: { at: [2.4, 6.6], r: 0.85 },
      decoys: [
        { at: [-0.6, 6.75], r: 0.7, text: 'Close: that\'s the splenic vein reaching the portal confluence. Tap it further along, behind the pancreatic body (screen right).' },
        { at: [4.8, 6.65], r: 0.6, text: 'You\'re on the splenic vein, near the tail. Tap it a little closer to the midline, behind the body.' },
        { at: [3.6, 5.1], r: 0.5, text: 'That\'s the pancreatic body. The splenic vein is the dark tube right behind it.' },
        { at: [0.6, 8.05], r: 0.6, text: 'That\'s the SMA with its bright fat collar. The splenic vein runs in front of it.' },
        { at: [0.9, 10.0], r: 1.0, text: 'That\'s the aorta, deep against the spine.' },
        { at: [-3.4, 9.6], r: 0.9, text: 'That\'s the IVC, on the patient\'s right.' },
      ],
    },
    {
      kind: 'tap', id: 'panchead', title: 'Pancreas head',
      prompt: 'Same view. Tap the head of the pancreas.',
      hint: 'The head is on the patient\'s right (screen left), sitting right in front of the IVC.',
      why: 'The pancreatic head lies to the right of the SMV and in front of the IVC, cradled by the duodenum. Masses here can block the CBD, so look at both together.',
      scene: PANC,
      target: { at: [-3.7, 6.6], r: 1.0 },
      decoys: [
        { at: [-3.4, 9.6], r: 0.9, text: 'That\'s the IVC. The pancreatic head sits just in front of it.' },
        { at: [3.5, 5.15], r: 1.0, text: 'That\'s the body of the pancreas. The head is on the patient\'s right (screen left).' },
        { at: [3.0, 6.6], r: 0.5, text: 'That\'s the splenic vein behind the pancreatic body.' },
      ],
    },
    {
      kind: 'tap', id: 'sma', title: 'SMA',
      prompt: 'Transverse view of the upper abdominal aorta. Tap the SMA.',
      hint: 'Look in front of the aorta for a small round artery wrapped in bright fat.',
      why: 'The SMA leaves the front of the aorta and runs down in front of it, surrounded by a bright collar of fat. It is the level marker for the proximal aorta and a landmark for the pancreas and the left renal vein.',
      scene: bmode(AORTA_SCREENING_GUIDES['aorta-screening-1'].scene, 'UPPER ABD TRV', [
        { at: [0.8, 6.25], text: 'SMA with its bright fat collar', tone: 'amber' },
        { at: [1.4, 8.6], text: 'Aorta' },
        { at: [-2.8, 8.3], text: 'IVC' },
        { at: [-4.5, 4.2], text: 'Left lobe of the liver' },
      ]),
      target: { at: [0.8, 6.25], r: 0.65 },
      decoys: [
        { at: [0.8, 8.6], r: 1.0, text: 'That\'s the aorta itself. The SMA is the small artery in front of it.' },
        { at: [-2.6, 8.3], r: 0.9, text: 'That\'s the IVC, on the patient\'s right.' },
        { at: [0.3, 11.2], r: 1.0, text: 'That\'s the vertebral body and its shadow.' },
      ],
    },
    {
      kind: 'tap', id: 'celiac', title: 'Celiac',
      prompt: 'Sagittal aorta. Two branches leave its front wall. Tap the celiac trunk.',
      hint: 'Head is on screen left. Which branch comes off first, closer to the head?',
      why: 'The celiac trunk is the first branch off the front of the abdominal aorta and divides quickly. The SMA leaves about 1 cm lower and runs down parallel to the aorta. These two mark the level of the proximal aorta.',
      scene: bmode(AORTA_SCREENING_GUIDES['aorta-screening-5'].scene, 'AO SAG', [
        { at: [-3.8, 6.5], text: 'Celiac trunk: first branch, short', tone: 'amber' },
        { at: [3.0, 6.3], text: 'SMA: runs down parallel to the aorta' },
        { at: [-6.0, 8.3], text: 'Aorta' },
      ]),
      target: { at: [-3.8, 6.6], r: 0.75 },
      decoys: [
        { at: [2.0, 6.3], r: 1.6, text: 'That\'s the SMA: it leaves a little lower and runs down parallel to the aorta. Look for the branch above it.' },
        { at: [-1.95, 6.75], r: 0.4, text: 'That\'s the start of the SMA. The celiac trunk is the branch nearer the head (screen left).' },
        ...([[-7.5, 8.25], [-5.5, 8.29], [-2.5, 8.35], [0.5, 8.41], [3.5, 8.47], [6.5, 8.53]] as Pt[]).map((at) => (
          { at, r: 0.85, text: 'That\'s the aorta itself. Tap one of the branches coming off its front.' })),
      ],
    },
    {
      kind: 'tap', id: 'lrv', title: 'Left renal vein',
      prompt: 'Transverse at the level of the renal vessels. Tap the left renal vein.',
      hint: 'It crosses from the patient\'s left (screen right) and squeezes between two arteries on its way to the IVC.',
      why: 'The left renal vein passes between the SMA in front and the aorta behind to reach the IVC. It confirms you are at the renal level. Compression between the two arteries ("nutcracker") is sometimes looked for in symptomatic patients.',
      scene: bmode(RENAL_DUPLEX_GUIDES['renal-duplex-2'].scene, 'AO TRV', [
        { at: [2.4, 7.5], text: 'Left renal vein crossing between the SMA and aorta', tone: 'amber' },
        { at: [0.8, 6.35], text: 'SMA' },
        { at: [1.25, 9.35], text: 'Aorta' },
        { at: [-2.8, 8.15], text: 'IVC' },
        { at: [-3.6, 10.1], text: 'Right renal artery behind the IVC' },
      ]),
      target: { at: [1.7, 7.5], r: 0.6 },
      decoys: [
        { at: [0.8, 6.35], r: 0.5, text: 'That\'s the SMA. The left renal vein passes just behind (below) it.' },
        { at: [0.8, 9.1], r: 0.9, text: 'That\'s the aorta. The left renal vein crosses just in front of it.' },
        { at: [-2.4, 8.3], r: 0.8, text: 'That\'s the IVC, where the left renal vein ends.' },
        { at: [-0.6, 7.8], r: 0.4, text: 'You\'re on the left renal vein where it enters the IVC. Tap it where it passes between the SMA and the aorta: that\'s the landmark.' },
        { at: [-3.0, 10.0], r: 0.6, text: 'That\'s the right renal artery, passing behind the IVC.' },
        { at: [3.4, 9.35], r: 0.6, text: 'That\'s the left renal artery, deeper than the vein.' },
        { at: [4.6, 7.65], r: 0.75, text: 'You\'re on the left renal vein, on its way from the kidney. Follow it toward the midline and tap it where it passes between the SMA and the aorta: that\'s the landmark.' },
      ],
    },
    {
      kind: 'tap', id: 'ijv', title: 'IJV',
      prompt: 'Transverse right neck. Tap the internal jugular vein.',
      hint: 'Two vessels sit side by side. The vein is the larger, oval one on the lateral side (screen left on the right neck).',
      why: 'The IJV lies lateral to and slightly in front of the common carotid, under the sternocleidomastoid. It is bigger, oval and closes completely with light pressure; the carotid is round with a thicker wall and does not compress.',
      scene: bmode(UE_VENOUS_GUIDES['ue-venous-1'].scene, 'RT NECK TRV', [
        { at: [-1.25, 0.85], text: 'Sternocleidomastoid' },
        { at: [-0.6, 1.75], text: 'IJV: lateral, larger, oval', tone: 'amber' },
        { at: [0.6, 2.05], text: 'Common carotid: round, thick wall' },
        { at: [1.6, 1.35], text: 'Thyroid lobe' },
      ]),
      target: { at: [-0.6, 1.75], r: 0.6 },
      decoys: [
        { at: [0.6, 2.05], r: 0.45, text: 'That\'s the common carotid artery: round, with a thick bright wall. The IJV is the larger oval beside it.' },
        { at: [-0.8, 0.85], r: 0.35, text: 'That\'s the sternocleidomastoid muscle. The IJV sits under it.' },
        { at: [1.6, 1.35], r: 0.6, text: 'That\'s the thyroid lobe, toward the midline.' },
      ],
    },
    {
      kind: 'tap', id: 'cfv', title: 'CFV',
      prompt: 'Transverse right groin at the saphenofemoral junction. Tap the common femoral vein.',
      hint: 'Three round structures: an artery, a big deep vein, and a smaller vein joining it from the medial side.',
      why: 'The CFV is the large deep vein medial to the common femoral artery. Here the great saphenous vein joins it (the "Mickey Mouse" view). Compression of the CFV and the junction is a key part of every DVT exam.',
      scene: bmode(DVT_GUIDES['dvt-sfj'].scene, 'RT GROIN TRV', [
        { at: [0.35, 2.3], text: 'Common femoral vein', tone: 'amber' },
        { at: [-1.1, 2.0], text: 'Common femoral artery (lateral)' },
        { at: [1.45, 1.35], text: 'Great saphenous vein joining from medial' },
      ]),
      target: { at: [0.35, 2.25], r: 0.6 },
      decoys: [
        { at: [-1.1, 2.0], r: 0.5, text: 'That\'s the common femoral artery: round, thick wall, lateral. The vein is medial to it.' },
        { at: [1.3, 1.5], r: 0.4, text: 'That\'s the great saphenous vein joining in. The CFV is the bigger, deeper vein it joins.' },
      ],
    },
    {
      kind: 'tap', id: 'popv', title: 'Popliteal vein',
      prompt: 'Transverse popliteal fossa, scanned from behind the knee. Tap the popliteal vein.',
      hint: 'Scanning from behind, which vessel is closer to the probe?',
      why: 'Scanning from behind the knee, the popliteal vein lies closer to the probe than the artery. It should close completely with gentle pressure; the artery stays round.',
      scene: bmode(DVT_GUIDES['dvt-pop'].scene, 'RT POP FOSSA TRV', [
        { at: [0.1, 1.75], text: 'Popliteal vein: closer to the probe', tone: 'amber' },
        { at: [0.05, 2.55], text: 'Popliteal artery: deeper' },
      ]),
      target: { at: [0.1, 1.72], r: 0.45 },
      decoys: [
        { at: [0.05, 2.6], r: 0.32, text: 'That\'s the popliteal artery: round, thick wall, deeper. From behind the knee, the vein is the one closer to the probe.' },
      ],
    },
  ],
};
