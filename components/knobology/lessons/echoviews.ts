import type { SceneSpec } from '@/components/imageGuide/engine';
import { ECHO_TTE_GUIDES } from '@/data/imageGuides/echo-tte';
import type { QuizLessonData } from '../quiz';

/**
 * 2D-only copy of an echo guide scene: no Doppler, M-mode, calipers or
 * readouts, and a neutral on-screen label so the view name isn't given away.
 * Callouts (shown only after a correct answer) explain the landmarks.
 */
function view(id: string, callouts: SceneSpec['callouts'], depth?: number): SceneSpec {
  const s = ECHO_TTE_GUIDES[id].scene!;
  return { probe: s.probe, depth: depth ?? s.depth, fov: s.fov, background: s.background, annotation: 'TTE', shapes: s.shapes, callouts };
}

const PSAX = [
  { id: 'av', label: 'PSAX, aortic valve level' },
  { id: 'mv', label: 'PSAX, mitral valve level' },
  { id: 'pm', label: 'PSAX, papillary muscle level' },
  { id: 'plax', label: 'Parasternal long axis' },
];

const APICAL = [
  { id: 'a4c', label: 'Apical 4-chamber' },
  { id: 'a2c', label: 'Apical 2-chamber' },
  { id: 'a5c', label: 'Apical 5-chamber' },
  { id: 'sc4c', label: 'Subcostal 4-chamber' },
];

const A4C = view('echo-tte-6', [
  { at: [2.6, 13.2], text: 'LA: the atrium on the LV side (screen right)', tone: 'amber' },
  { at: [-2.1, 12.9], text: 'RA' },
  { at: [2.2, 6.4], text: 'LV' },
  { at: [-2.6, 7.0], text: 'RV' },
  { at: [-0.65, 10.0], text: 'Tricuspid valve sits a little closer to the apex than the mitral' },
]);

export const ECHOVIEWS_LESSON: QuizLessonData = {
  id: 'echoviews',
  title: 'Which echo view?',
  summary: 'Name the view from its landmarks: PLAX shows the aortic root and mitral valve together; PSAX levels go aortic valve (Mercedes sign), mitral valve (fish mouth), then papillary muscles; apical views add the right heart (A4C), take it away (A2C) or open the LVOT (A5C); subcostal looks through the liver.',
  steps: [
    {
      kind: 'choice', id: 'plax', title: 'View 1',
      prompt: 'Probe at the left sternal border. Which view is this?',
      hint: 'You can see a long LV, the aortic root and both mitral leaflets in one picture.',
      why: 'Parasternal long axis: RV at the top, then septum, LV, aortic root and LA behind it. Usually the first view of the study, and the one used for the aortic root and LV wall measurements.',
      options: [
        { id: 'plax', label: 'Parasternal long axis' },
        { id: 'av', label: 'PSAX, aortic valve level' },
        { id: 'a4c', label: 'Apical 4-chamber' },
        { id: 'sc4c', label: 'Subcostal 4-chamber' },
      ],
      answer: 'plax',
      wrong: {
        av: 'A short-axis cut shows round structures. Here the LV is long and the aorta leaves it in one line.',
        a4c: 'An apical view has the pointed apex at the top and all four chambers. Here the apex is off screen to the left.',
        sc4c: 'Subcostal views look through the liver first. There is no liver here.',
      },
      scene: view('echo-tte-1', [
        { at: [-1.4, 2.8], text: 'RV: closest to the probe' },
        { at: [-3.4, 4.25], text: 'Septum runs into the front wall of the aorta' },
        { at: [-4.0, 6.9], text: 'LV: long, apex off screen left' },
        { at: [2.7, 4.9], text: 'Aortic root and valve', tone: 'amber' },
        { at: [2.7, 8.6], text: 'LA behind the aortic root' },
        { at: [0.9, 11.4], text: 'Descending aorta behind the LA' },
      ]),
    },
    {
      kind: 'choice', id: 'av', title: 'View 2',
      prompt: 'Rotated 90° clockwise from PLAX. Which level is this short-axis view?',
      hint: 'Look at the round structure in the middle. How many thin lines are inside it, and what shape do they make?',
      why: 'PSAX at the aortic valve: three cusps close in a "Y" (the Mercedes sign), with the RVOT wrapping over the top and the atria below. This view shows whether the valve has three cusps and whether they open well.',
      options: PSAX, answer: 'av',
      wrong: {
        mv: 'At the mitral level you see two leaflets opening like a mouth inside a round LV, not three cusps in a circle.',
        pm: 'At the papillary level the LV is a round ring with two muscle bumps inside, and no valve.',
        plax: 'This is a short-axis cut: the valve is seen as a circle.',
      },
      scene: view('echo-tte-3', [
        { at: [0.5, 7.65], text: 'Three cusps make a "Y" (Mercedes sign)', tone: 'amber' },
        { at: [-0.6, 3.6], text: 'RVOT wraps over the top' },
        { at: [4.9, 8.3], text: 'Pulmonary valve and main PA' },
        { at: [-4.3, 7.0], text: 'Tricuspid valve' },
        { at: [-3.5, 9.9], text: 'RA' },
        { at: [1.6, 10.6], text: 'LA' },
      ]),
    },
    {
      kind: 'choice', id: 'mv', title: 'View 3',
      prompt: 'Tilted toward the apex from the last view. Which level is this?',
      hint: 'Inside the round LV there is an oval opening edged by two leaflets.',
      why: 'PSAX at the mitral valve: the leaflets open into an oval "fish mouth". It shows whether both leaflets move freely, and it is where mitral stenosis is traced (planimetry).',
      options: PSAX, answer: 'mv',
      wrong: {
        av: 'The aortic valve sits in the middle with the RVOT wrapped over it and three cusps. Here the circle is the whole LV.',
        pm: 'Close: this is the LV, but there is a valve opening inside it. The papillary level has two muscle bumps and no valve.',
        plax: 'This is a short-axis cut: the LV is seen as a circle.',
      },
      scene: view('echo-tte-4', [
        { at: [-2.4, 3.6], text: 'RV: crescent in front of the LV' },
        { at: [1.6, 6.3], text: 'Anterior mitral leaflet' },
        { at: [0.4, 7.25], text: 'Open orifice: the "fish mouth"', tone: 'amber' },
        { at: [-0.8, 8.21], text: 'Posterior mitral leaflet' },
      ]),
    },
    {
      kind: 'choice', id: 'pm', title: 'View 4',
      prompt: 'Tilted further toward the apex. Which level is this?',
      hint: 'No valve now. What are the two rounded bumps inside the LV?',
      why: 'PSAX at the papillary muscles (mid LV): a round "doughnut" with both papillary muscles inside. It shows all six mid-wall segments at once, so it is the key view for wall motion. A flattened, D-shaped septum here can suggest RV pressure or volume overload. Report it.',
      options: PSAX, answer: 'pm',
      wrong: {
        mv: 'There is no leaflet opening inside the LV here. Those bumps are muscle attached to the wall.',
        av: 'The aortic level has three thin cusps in a small central circle. This circle is the whole LV.',
        plax: 'This is a short-axis cut: the LV is seen as a circle.',
      },
      scene: view('echo-tte-5', [
        { at: [-2.4, 3.6], text: 'RV crescent' },
        { at: [2.05, 8.25], text: 'Anterolateral papillary muscle', tone: 'amber' },
        { at: [-1.05, 8.85], text: 'Posteromedial papillary muscle', tone: 'amber' },
        { at: [0.4, 6.4], text: 'LV cavity: round "doughnut"' },
      ]),
    },
    {
      kind: 'tap', id: 'la', title: 'Tap the LA',
      prompt: 'This is an apical 4-chamber view in standard orientation. Tap the left atrium.',
      hint: 'Find the LV first: it is the bigger, longer ventricle. The LA sits below it, behind the mitral valve.',
      why: 'In the standard apical view the left heart is on screen right and the atria are at the bottom (far from the probe). Getting the sides right matters when you measure LA volume or trace an MR jet.',
      scene: A4C,
      target: { at: [2.5, 13.1], r: 1.7 },
      decoys: [
        { at: [-2.0, 12.8], r: 1.6, text: 'That\'s the RA. It sits below the smaller RV, on the screen-left side.' },
        { at: [2.2, 6.4], r: 1.6, text: 'That\'s the LV. The LA is the chamber below it, on the other side of the mitral valve.' },
        { at: [-2.3, 7.0], r: 1.3, text: 'That\'s the RV. Look on the other side, below the LV.' },
      ],
    },
    {
      kind: 'choice', id: 'a2c', title: 'View 6',
      prompt: 'Probe still at the apex, rotated counterclockwise from A4C. Which view is this?',
      hint: 'Count the chambers. Is any right-heart chamber left?',
      why: 'Apical 2-chamber: only the LV and LA, with the inferior wall on one side and the anterior wall on the other. It is the second plane for biplane LV volumes and EF.',
      options: APICAL, answer: 'a2c',
      wrong: {
        a4c: 'An A4C shows the RV and RA too. Here there are only two chambers.',
        a5c: 'An A5C still shows all four chambers, plus the LVOT and aortic valve in the middle.',
        sc4c: 'A subcostal view looks through the liver, with the heart lying across the screen.',
      },
      scene: view('echo-tte-8', [
        { at: [0.4, 2.4], text: 'Apex at the top' },
        { at: [-1.75, 6.5], text: 'Inferior wall' },
        { at: [4.05, 6.5], text: 'Anterior wall' },
        { at: [1.3, 13.3], text: 'LA' },
        { at: [-3.8, 9.0], text: 'No RV or RA in this view', tone: 'amber' },
      ]),
    },
    {
      kind: 'choice', id: 'a5c', title: 'View 7',
      prompt: 'From A4C the beam is angled slightly anterior (toward the front of the chest). Which view is this?',
      hint: 'Look at the middle of the heart, between the two atria. What has opened up there?',
      why: 'Apical 5-chamber: the A4C plus the LVOT and aortic valve in the middle (the "fifth chamber"). It lines the beam up with LVOT and aortic flow for Doppler.',
      options: APICAL, answer: 'a5c',
      wrong: {
        a4c: 'Close, but look between the atria: the LVOT and aortic valve have opened up in the middle.',
        a2c: 'The right heart is still in view, so this is not A2C.',
        sc4c: 'A subcostal view looks through the liver, with the heart lying across the screen.',
      },
      scene: view('echo-tte-10', [
        { at: [0.5, 12.0], text: 'LVOT and aortic valve: the "fifth chamber"', tone: 'amber' },
        { at: [2.2, 6.4], text: 'LV' },
        { at: [-2.6, 7.0], text: 'RV' },
      ], 16),
    },
    {
      kind: 'choice', id: 'sc4c', title: 'View 8',
      prompt: 'Probe under the xiphoid, patient supine with knees bent. Which view is this?',
      hint: 'What organ is the sound passing through before it reaches the heart?',
      why: 'Subcostal 4-chamber: the liver is the window and the heart lies across the screen. It is often the best view when the lungs get in the way (COPD, ventilated patients) and a good view for pericardial fluid and the interatrial septum.',
      options: APICAL, answer: 'sc4c',
      wrong: {
        a4c: 'An apical view has the pointed apex at the top of the sector. Here the heart lies sideways under the liver.',
        a2c: 'There are four chambers here, so it isn\'t A2C.',
        a5c: 'An apical view has the apex at the top. Here the heart lies sideways under the liver.',
      },
      scene: view('echo-tte-14', [
        { at: [-2.5, 4.0], text: 'Liver: the acoustic window', tone: 'amber' },
        { at: [-2.45, 7.95], text: 'RA' },
        { at: [2.96, 10.03], text: 'RV: free wall closest to the liver' },
        { at: [-3.52, 10.59], text: 'LA' },
        { at: [1.89, 13.21], text: 'LV' },
      ]),
    },
  ],
};
