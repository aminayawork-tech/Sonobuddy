import type { Shape } from '@/components/imageGuide/engine';
import type { QuizLessonData } from '../quiz';

const wall = (fat = 1.1): Shape[] => [
  { kind: 'layer', top: 0, bottom: 0.18, echo: 1.0 },
  { kind: 'layer', top: 0.18, bottom: fat, echo: 0.28, texture: 'coarse' },
  { kind: 'layer', top: fat, bottom: fat + 0.6, echo: 0.36, texture: 'striated' },
];
const gb = (extra: Partial<Shape> = {}): Shape => ({ kind: 'ellipse', c: [0.3, 5.6], r: [3.4, 1.35], rot: -12, echo: 0.015, texture: 'fluid', wall: { echo: 0.95, width: 0.12 }, ...extra });

const ARTIFACT_OPTIONS = [
  { id: 'shadow', label: 'Acoustic shadowing' },
  { id: 'enhance', label: 'Posterior enhancement' },
  { id: 'reverb', label: 'Reverberation' },
  { id: 'mirror', label: 'Mirror image' },
];

export const ARTIFACTS_LESSON: QuizLessonData = {
  id: 'artifacts',
  title: 'Spot the artifact',
  summary: 'Shadowing and enhancement tell you what something is made of. Reverberation, comet tail, mirror image and edge shadows are the machine\'s doing, not anatomy. Name them so you don\'t report them.',
  steps: [
    {
      kind: 'tap', id: 'shadow', title: 'Shadow',
      prompt: 'There\'s a bright stone in this gallbladder. Tap the acoustic shadow it casts.',
      hint: 'Sound can\'t pass through the stone, so look for the dark band directly behind (below) it.',
      why: 'A clean, dark shadow behind a bright focus is typical of a stone or calcium. It helps tell a stone from a polyp, which doesn\'t shadow.',
      scene: {
        probe: 'curved', depth: 12, annotation: 'GB LONG',
        shapes: [...wall(), gb({ enhance: 1.2 }), { kind: 'ellipse', c: [-0.9, 6.6], r: [0.45, 0.36], echo: 1.35, shadow: 0.92 }],
        callouts: [{ at: [-0.9, 6.6], text: 'Stone' }, { at: [-1.0, 9.2], text: 'Acoustic shadow', tone: 'amber' }],
      },
      target: { at: [-1.0, 9.2], r: 1.4 },
      decoys: [{ at: [-0.9, 6.6], r: 0.6, text: 'That\'s the stone itself. Tap the dark band behind it.' }, { at: [1.6, 5.2], r: 1.0, text: 'That\'s bile in the gallbladder. Look below the stone.' }],
    },
    {
      kind: 'choice', id: 'enhance', title: 'Bright band',
      prompt: 'What is the bright band directly behind this cyst?',
      hint: 'Fluid weakens sound less than the tissue beside it.',
      why: 'Posterior enhancement: sound passes easily through fluid, so the tissue behind looks brighter. It\'s one of the signs of a simple cyst.',
      options: ARTIFACT_OPTIONS, answer: 'enhance',
      wrong: { shadow: 'A shadow is dark, not bright. This band is brighter than the tissue beside it.', reverb: 'Reverberation is a ladder of evenly spaced bright lines. This is a broad bright band.' },
      scene: {
        probe: 'curved', depth: 12, annotation: 'LIVER CYST',
        shapes: [...wall(), { kind: 'layer', top: 1.9, bottom: 2.05, echo: 0.9 }, { kind: 'ellipse', c: [0.2, 5.8], r: [1.3, 1.2], echo: 0.015, texture: 'fluid', wall: { echo: 0.8, width: 0.06 }, enhance: 1.6 }],
        callouts: [{ at: [0.2, 5.8], text: 'Simple cyst: anechoic' }, { at: [0.2, 8.8], text: 'Posterior enhancement', tone: 'amber' }],
      },
    },
    {
      kind: 'choice', id: 'reverb', title: 'Ladder',
      prompt: 'What causes these evenly spaced bright lines in the front of the bladder?',
      hint: 'They repeat at equal distances, getting weaker with depth.',
      why: 'Reverberation: sound bounces back and forth between two strong reflectors (here the abdominal wall), making copies at equal spacing. Not a real structure. Try a different angle or harmonics.',
      options: ARTIFACT_OPTIONS, answer: 'reverb',
      wrong: { mirror: 'A mirror image copies a whole organ across a strong reflector like the diaphragm. These are repeating lines.' },
      scene: {
        probe: 'curved', depth: 12, annotation: 'BLADDER TRV',
        shapes: [
          ...wall(0.9),
          { kind: 'ellipse', c: [0, 5.2], r: [4.0, 2.9], echo: 0.015, texture: 'fluid', wall: { echo: 0.9, width: 0.1 }, enhance: 1.3 },
          { kind: 'layer', top: 2.75, bottom: 2.85, echo: 0.55 },
          { kind: 'layer', top: 3.25, bottom: 3.33, echo: 0.4 },
          { kind: 'layer', top: 3.75, bottom: 3.81, echo: 0.27 },
        ],
        callouts: [{ at: [0.8, 3.0], text: 'Reverberation lines', tone: 'amber' }, { at: [0.5, 6.0], text: 'Bladder' }],
      },
    },
    {
      kind: 'choice', id: 'comet', title: 'Comet tail',
      prompt: 'Short, tapering bright tails come off the gallbladder wall. What are they?',
      hint: 'It\'s a special, very short form of one of the artifacts you\'ve just seen.',
      why: 'Comet-tail artifact: a tiny, tightly spaced reverberation from small crystals or reflectors in the wall (often adenomyomatosis). It is a reverberation artifact.',
      options: [{ id: 'reverb', label: 'Reverberation (comet tail)' }, { id: 'stone', label: 'Small stones' }, { id: 'polyp', label: 'Polyps' }],
      answer: 'reverb',
      wrong: { stone: 'Stones are rounded and cast a dark shadow. These are bright tapering tails.', polyp: 'Polyps are small soft-tissue bumps with no tail.' },
      scene: {
        probe: 'curved', depth: 12, annotation: 'GB LONG',
        shapes: [
          ...wall(), gb(),
          { kind: 'poly', poly: [[-0.66, 4.32], [-0.38, 4.32], [-0.48, 5.6], [-0.56, 5.6]], echo: 1.35 },
          { kind: 'poly', poly: [[0.56, 4.15], [0.84, 4.15], [0.74, 5.4], [0.66, 5.4]], echo: 1.3 },
        ],
        callouts: [{ at: [-0.5, 4.8], text: 'Comet tail', tone: 'amber' }, { at: [0.7, 4.6], text: 'Comet tail', tone: 'amber' }],
      },
    },
    {
      kind: 'choice', id: 'mirror', title: 'Mirror',
      prompt: 'Liver-like tissue shows up beyond the bright diaphragm (deeper on the screen), where the air-filled lung should be. What is it?',
      hint: 'The diaphragm and lung act like a mirror for sound.',
      why: 'Mirror image: sound bounces off the bright diaphragm and the machine places a copy of the liver on the other side. Normal finding; losing it can point to a pleural effusion.',
      options: ARTIFACT_OPTIONS, answer: 'mirror',
      scene: {
        probe: 'curved', depth: 16, annotation: 'RUQ SAG',
        shapes: [
          ...wall(1.1),
          { kind: 'tube', pts: [[-9, 10.5], [-4, 12.2], [0, 12.8], [5, 13.0], [9, 13.2]], radius: 0.14, echo: 1.35 },
          { kind: 'layer', top: [[-9, 10.7], [-4, 12.4], [0, 13.0], [5, 13.2], [9, 13.4]], bottom: 20, echo: 0.42 },
          { kind: 'ellipse', c: [1.5, 14.6], r: [0.5, 0.35], echo: 0.03 },
          { kind: 'ellipse', c: [1.5, 11.0], r: [0.5, 0.35], echo: 0.03 },
        ],
        callouts: [{ at: [0, 12.8], text: 'Diaphragm' }, { at: [1.5, 14.6], text: 'Mirrored copy of a vessel', tone: 'amber' }, { at: [1.5, 11.0], text: 'Real vessel' }],
      },
    },
    {
      kind: 'tap', id: 'edge', title: 'Edge shadow',
      prompt: 'Thin dark lines run down from the sides of this round cyst. Tap one of them.',
      hint: 'Look straight below the left or right edge of the cyst, not below its middle.',
      why: 'Edge (refraction) shadows: sound bends at the curved edge of a round structure. They are an artifact, not a lesion or a stone shadow.',
      scene: {
        probe: 'linear', depth: 4, width: 4, annotation: 'TESTIS TRV',
        background: { echo: 0.5, texture: 'fine' },
        shapes: [
          { kind: 'layer', top: 0, bottom: 0.12, echo: 1.0 },
          { kind: 'ellipse', c: [0, 1.6], r: [0.75, 0.7], echo: 0.015, texture: 'fluid', wall: { echo: 0.8, width: 0.05 }, enhance: 1.35 },
          { kind: 'poly', poly: [[-0.82, 1.6], [-0.7, 1.6], [-0.72, 4], [-0.86, 4]], echo: 0.06 },
          { kind: 'poly', poly: [[0.7, 1.6], [0.82, 1.6], [0.86, 4], [0.72, 4]], echo: 0.06 },
        ],
        callouts: [{ at: [-0.78, 3.0], text: 'Edge shadow', tone: 'amber' }, { at: [0.79, 3.0], text: 'Edge shadow', tone: 'amber' }],
      },
      target: { at: [-0.78, 3.0], r: 0.45 },
      decoys: [{ at: [0, 3.0], r: 0.4, text: 'That bright area is posterior enhancement. The edge shadows are the thin dark lines at the sides.' }],
    },
    {
      kind: 'choice', id: 'fix', title: 'Fix it',
      prompt: 'A reverberation artifact is hiding the front of a structure. What is the best first thing to try?',
      hint: 'Reverberation depends on the path the sound takes between reflectors.',
      why: 'Change the angle (or press differently) so the sound no longer bounces straight back and forth, and turn on harmonics. Turning up gain only makes the artifact brighter.',
      options: [
        { id: 'angle', label: 'Change the probe angle and use harmonics' },
        { id: 'gain', label: 'Turn up the gain' },
        { id: 'depth', label: 'Increase the depth' },
      ],
      answer: 'angle',
      wrong: { gain: 'More gain brightens the artifact along with everything else.', depth: 'Depth changes how much you see, not the bouncing that causes reverberation.' },
    },
  ],
};
