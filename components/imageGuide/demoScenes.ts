import type { ImageGuide } from '@/data/imageGuides';

/** Engine feature showcase, shown at /try/guides/?p=demo. Not used in the app. */
const base = { view: 'Demo', annotate: 'DEMO', onScreen: [], settings: [], normal: [], mistakes: [] };

export const DEMO_GUIDES: { label: string; guide: ImageGuide }[] = [
  {
    label: 'Phased array + M-mode (PLAX-style)',
    guide: {
      ...base,
      scene: {
        probe: 'phased', depth: 15, annotation: 'PLAX M-MODE', background: { echo: 0.35 },
        shapes: [
          { kind: 'ellipse', c: [0.8, 8.2], r: [3.3, 2.0], rot: -12, echo: 0.03 },
          { kind: 'ellipse', c: [0.6, 5.4], r: [3.5, 0.55], rot: -12, echo: 0.6, texture: 'fine' },
        ],
        mmode: {
          x: 0.6,
          layers: [
            { y: 3.6, thick: 0.9, echo: 0.6, amp: 0.15 },
            { y: 5.4, thick: 1.0, echo: 0.7, amp: 0.25, phase: 0.5 },
            { y: 10.2, thick: 1.0, echo: 0.75, amp: 0.4 },
            { y: 11.0, thick: 0.25, echo: 1.2, amp: 0.4 },
          ],
          calipers: [{ t: 0.12, y0: 5.95, y1: 9.7, label: 'LVIDd' }],
        },
        callouts: [{ mm: [0.12, 7.8], text: 'LVIDd caliper' }, { at: [0.6, 5.4], text: 'Septum' }],
      },
    },
  },
  {
    label: 'Endocavitary + power Doppler',
    guide: {
      ...base,
      scene: {
        probe: 'endo', depth: 8, annotation: 'UT SAG TV',
        shapes: [
          { kind: 'ellipse', c: [0, 3.8], r: [3.2, 1.8], rot: 10, echo: 0.48, texture: 'fine' },
          { kind: 'ellipse', c: [0, 3.8], r: [2.4, 0.35], rot: 10, echo: 0.95, flow: { dir: 1, power: true } },
        ],
        color: { box: [-2, 2.5, 2, 5], power: true },
        calipers: [{ a: [0.1, 3.4], b: [-0.05, 4.2] }],
        readouts: ['ET 8 mm'],
        callouts: [{ at: [1.5, 4.1], text: 'Endometrium' }],
      },
    },
  },
  {
    label: 'Spectral only (CW) + bracket + VTI',
    guide: { ...base, scene: { probe: 'phased', depth: 15, annotation: 'AV CW', layout: 'spectral', shapes: [], spectral: { wave: 'avcw', peak: 1.4, unit: 'm/s', invert: true, fill: 'cw', marks: [{ t: 1.22, label: 'Vmax' }], vti: { t0: 2.05, t1: 2.4 } }, callouts: [{ spec: [1.22], text: 'Peak velocity' }] } },
  },
  {
    label: 'Reflux with bracket',
    guide: { ...base, scene: { probe: 'linear', depth: 4, annotation: 'GSV REFLUX', layout: 'spectral', shapes: [], spectral: { wave: 'reflux', peak: 30, low: 25, beats: 3, fill: 'broad', bracket: { t0: 1.0, t1: 2.5, label: '1.5 s' } }, callouts: [{ spec: [1.7], text: 'Reflux below baseline' }] } },
  },
  {
    label: 'Table',
    guide: { ...base, scene: { probe: 'linear', depth: 4, annotation: 'ABI', layout: 'table', shapes: [], table: { title: 'Ankle-brachial index', header: ['Site', 'Right', 'Left'], rows: [['Brachial', '132', '128'], ['PT', '140', '96'], ['DP', '136', '90'], ['ABI', '1.06', '0.73']] }, callouts: [{ row: 3, text: 'ABI = higher ankle ÷ higher brachial', tone: 'amber' }] } },
  },
  {
    label: 'Mosaic jet + yin-yang + PVR line',
    guide: {
      ...base,
      scene: {
        probe: 'linear', depth: 4, annotation: 'PSA', shapes: [
          { kind: 'ellipse', c: [0.6, 1.8], r: [0.9, 0.8], echo: 0.02, flow: { dir: 1, swirl: true } },
          { kind: 'tube', pts: [[-2, 2.9], [2, 2.9]], radius: 0.3, echo: 0.02, flow: { dir: 1, mosaic: true } },
        ],
        color: { box: [-1.6, 0.8, 1.8, 3.4] },
        spectral: { wave: 'pvr', peak: 20, unit: 'mmHg', fill: 'line' },
        callouts: [{ at: [0.6, 1.8], text: 'Yin-yang' }],
      },
    },
  },
];
