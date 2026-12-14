import type { SceneSpec } from '@/components/imageGuide/engine';
import { AORTA_SCREENING_GUIDES } from '@/data/imageGuides/aorta-screening';
import { DVT_GUIDES } from '@/data/imageGuides/dvt';
import { RUQ_GUIDES } from '@/data/imageGuides/ruq';
import type { QuizLessonData } from '../quiz';

/*
 * Protocol order drill. Items follow the key images and steps of the matching
 * protocols in data/protocols.ts, shortened to fit on a button.
 */

/** Right CCA in long axis with colour and a CCA spectral trace (carotid duplex). */
const CAROTID_SCENE: SceneSpec = {
  probe: 'linear', depth: 4, width: 4, annotation: 'RT CCA PROX',
  background: { echo: 0.3, texture: 'coarse' },
  shapes: [
    { kind: 'layer', top: 0, bottom: 0.12, echo: 1.0 },
    { kind: 'layer', top: 0.12, bottom: 0.45, echo: 0.28, texture: 'coarse' },
    { kind: 'layer', top: 0.45, bottom: 0.95, echo: 0.32, texture: 'striated', grain: 3 },
    { kind: 'tube', pts: [[-2.2, 1.15], [2.2, 1.05]], radius: 0.33, echo: 0.02, wall: { echo: 0.6, width: 0.04 }, flow: { dir: -1 } },
    { kind: 'tube', pts: [[-2.2, 2.05], [2.2, 1.95]], radius: 0.32, echo: 0.02, wall: { echo: 1.0, width: 0.08 }, flow: { dir: 1 } },
    { kind: 'layer', top: 2.7, bottom: 3.2, echo: 0.34, texture: 'striated' },
  ],
  color: { box: [-1.0, 1.5, 1.0, 2.5], steer: -20 },
  gate: { at: [-0.1, 2.0], vessel: -1.3, steer: -20 },
  spectral: { wave: 'cca', peak: 82, low: 22, beats: 3, marks: [{ t: 1.1, label: 'PSV' }, { t: 1.92, label: 'EDV' }] },
  readouts: ['PSV 82', 'EDV 22', 'cm/s'],
  callouts: [
    { at: [1.3, 2.0], text: 'CCA: start of the Doppler survey' },
    { at: [1.3, 1.1], text: 'IJV' },
    { spec: [1.1], text: 'PSV', tone: 'amber' },
  ],
};

export const ORDER_LESSON: QuizLessonData = {
  id: 'order',
  title: 'Protocol order drill',
  summary: 'A fixed order means you never skip an image: work from proximal to distal, finish one organ before the next, and repeat the same order on every patient. Your lab\'s protocol may differ in the details; learn it and stick to it.',
  steps: [
    {
      kind: 'order', id: 'carotid', title: 'Carotid',
      prompt: 'Carotid duplex, one side: tap the key images in the order you would scan them.',
      hint: 'Gray scale first, then Doppler from the bottom of the neck up: CCA before the branches.',
      why: 'Gray scale shows plaque before you start Doppler. Then Doppler from proximal CCA up through the bifurcation into the ICA and ECA, and finish with the vertebral. Then repeat on the other side.',
      items: [
        'CCA gray scale (transverse sweep)',
        'Proximal CCA Doppler',
        'Distal CCA Doppler',
        'ICA Doppler (proximal, mid, distal)',
        'ECA Doppler',
        'Vertebral artery Doppler',
      ],
      scene: CAROTID_SCENE,
    },
    {
      kind: 'order', id: 'ruq', title: 'RUQ',
      prompt: 'RUQ ultrasound: put these key images in a sensible scanning order.',
      hint: 'Start with the liver, then the structures that hang off it, then move toward the midline and the kidney.',
      why: 'Liver first, then the gallbladder and the bile duct below it, across the midline to the pancreas, then the right kidney (and spleen, left kidney and aorta if your protocol includes them). A fixed route keeps you from forgetting an organ.',
      items: [
        'Liver sagittal and transverse',
        'Liver length',
        'Gallbladder long and short axis',
        'CBD at the porta hepatis',
        'Pancreas transverse',
        'Right kidney long axis',
      ],
      scene: RUQ_GUIDES['ruo-gb-long'].scene,
    },
    {
      kind: 'order', id: 'dvt', title: 'DVT',
      prompt: 'Lower-extremity DVT study: order the compression images from where you start to where you finish.',
      hint: 'Start at the groin crease and work your way down the leg.',
      why: 'Compress every 1 to 2 cm from the groin down: CFV, saphenofemoral junction, femoral vein top to bottom, then the popliteal. Add CFV phasicity and popliteal augmentation, and calf veins if your protocol includes them.',
      items: [
        'CFV with and without compression',
        'Saphenofemoral junction',
        'Proximal femoral vein',
        'Mid femoral vein',
        'Distal femoral vein',
        'Popliteal vein',
      ],
      scene: DVT_GUIDES['dvt-cfv-compress'].scene,
    },
    {
      kind: 'order', id: 'aaa', title: 'AAA',
      prompt: 'AAA screening: order the key images from top to bottom of the aorta.',
      hint: 'Follow the aorta from just below the xiphoid down to where it divides, then turn the probe.',
      why: 'Transverse from proximal to distal, measuring at each level and at the widest point, then the iliacs at the bifurcation. The sagittal view confirms the shape and measurement. Most aneurysms are below the renal arteries, so don\'t stop early.',
      items: [
        'Proximal aorta transverse',
        'Mid aorta transverse (renal level)',
        'Distal aorta transverse',
        'Bifurcation and common iliacs',
        'Aorta sagittal',
      ],
      scene: AORTA_SCREENING_GUIDES['aorta-screening-5'].scene,
    },
  ],
};
