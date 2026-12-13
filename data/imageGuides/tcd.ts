import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Transcranial Doppler (transcranial color-coded imaging with a 1–2 MHz
 * phased array). Transtemporal axial view: anterior toward screen left.
 * Depth readings are along the beam, as the machine shows them.
 */

const BASIS = 'Standard TCD criteria (Aaslid; ASN/SVU practice guidance). Follow your department\'s protocol and reference values.';
const BRAIN = { echo: 0.2, texture: 'tissue' as const };

const TCD_SETTINGS = [
  'TCD preset, 1–2 MHz phased array; sample volume about 10 mm.',
  'Scale so the whole waveform fits; low wall filter.',
  'Start with the lowest power that gives a clean signal.',
];

const vessel = (pts: Pt[], dir: 1 | -1, radius = 0.22): Shape => ({ kind: 'tube', pts, radius, echo: 0.05, flow: { dir } });

/** Skull, cisterns and the butterfly-shaped midbrain (ipsilateral half above, contralateral half below). */
function midbrain(): Shape[] {
  return [
    { kind: 'layer', top: 0, bottom: 0.6, echo: 1.15, texture: 'coarse' },
    { kind: 'ellipse', c: [0, 7.6], r: [2.5, 2.1], echo: 0.75, texture: 'coarse' },   // basal cisterns
    { kind: 'ellipse', c: [0.15, 6.9], r: [1.45, 0.72], rot: 14, echo: 0.1, texture: 'fine' },
    { kind: 'ellipse', c: [0.15, 8.3], r: [1.45, 0.72], rot: -14, echo: 0.1, texture: 'fine' },
    { kind: 'ellipse', c: [0.9, 7.6], r: [0.75, 0.55], echo: 0.1, texture: 'fine' },
  ];
}

/** Circle of Willis seen from the temporal window. */
const WILLIS: Shape[] = [
  vessel([[-2.4, 6.0], [-2.9, 4.5], [-2.7, 2.8]], 1),               // MCA (toward)
  vessel([[-2.4, 6.0], [-2.7, 6.9], [-2.8, 7.9]], -1),              // A1 ACA (away)
  vessel([[-1.6, 7.3], [-1.6, 6.2]], 1),                             // P1 PCA (toward)
  vessel([[-1.6, 6.2], [-0.6, 5.7], [0.8, 5.75], [1.8, 6.3]], -1),  // P2 PCA (away)
];

const temporal = (): Shape[] => [...midbrain(), ...WILLIS];
const TEMP_COLOR = { box: [-4.2, 2.2, 2.6, 9.0] as [number, number, number, number] };

export const TCD_GUIDES: Record<string, ImageGuide> = {
  'tcd-1': {
    view: 'Transtemporal axial B-mode, probe just above the zygomatic arch in front of the ear',
    annotate: 'RT TEMPORAL B-MODE',
    onScreen: [
      'Butterfly- or heart-shaped dark midbrain in the middle of the image.',
      'Bright basal cisterns around it.',
      'The far (contralateral) skull as a bright line at the bottom.',
    ],
    settings: [
      'Transcranial preset, 1–2 MHz phased array.',
      'Depth about 15–16 cm so the far skull shows.',
      'Gain up enough to see brain texture; slide or angle along the window until the midbrain appears.',
    ],
    normal: [
      'Midline (centre of the midbrain) usually about 7–8 cm deep in adults.',
      'The circle of Willis lies just in front of the midbrain.',
    ],
    mistakes: [
      'Giving up on a poor window too fast: try further back or forward along the temporal bone.',
      'Gain too low, so the midbrain blends into the cisterns.',
      'Record which windows were inadequate in the report.',
    ],
    scene: {
      probe: 'phased', depth: 16, annotation: 'RT TEMPORAL', background: BRAIN,
      shapes: [
        ...midbrain(),
        { kind: 'layer', top: 14.5, bottom: 15.2, echo: 1.2, texture: 'coarse' },
      ],
      callouts: [
        { at: [0, 0.3], text: 'Temporal bone: the window' },
        { at: [0.15, 6.9], text: 'Midbrain: dark butterfly shape', tone: 'amber' },
        { at: [-2.2, 8.9], text: 'Bright basal cisterns around it' },
        { at: [2.6, 14.6], text: 'Far skull: confirms the depth', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'tcd-2': {
    view: 'Transtemporal, spectral Doppler in the M1 middle cerebral artery',
    annotate: 'RT MCA 55 mm',
    onScreen: [
      'Gate in the MCA with the depth on screen.',
      'Waveform above the baseline (toward the probe) with PSV, EDV and mean marked.',
    ],
    settings: [...TCD_SETTINGS, 'Step the gate through the MCA every 2–5 mm and keep the highest clean velocity.'],
    measure: ['PSV, EDV and mean velocity (TAMMV), and PI if your lab reports it.', 'Record depth and side on every trace.'],
    normal: [
      'Low-resistance waveform: steady flow through diastole.',
      'MCA is usually the fastest intracranial artery; adult mean velocity is roughly 55 cm/s and PI about 0.6–1.1.',
      'After SAH, MCA mean over about 120 cm/s with Lindegaard ratio over 3 can suggest vasospasm. Report it.',
    ],
    mistakes: [
      'Not checking flow direction: MCA flow is toward the probe.',
      'Missing the highest velocity by not stepping through the whole vessel.',
      'Angle correction: TCD is usually recorded without it. Follow your lab.',
    ],
    scene: {
      probe: 'phased', depth: 10, annotation: 'RT MCA', background: BRAIN,
      shapes: temporal(),
      color: TEMP_COLOR,
      gate: { at: [-2.85, 4.6] },
      spectral: { wave: 'lowres', peak: 90, low: 40, beats: 3, marks: [{ t: 1.12, label: 'PSV' }, { t: 1.96, label: 'EDV' }] },
      readouts: ['55 mm', 'PSV 90', 'EDV 40', 'Mean 58'],
      callouts: [
        { at: [-1.4, 3.6], text: 'Gate in the MCA (red: toward the probe)', tone: 'amber' },
        { at: [0.15, 7.6], text: 'Midbrain: landmark' },
        { spec: [1.12], text: 'PSV', tone: 'amber' },
        { spec: [1.96], text: 'End-diastolic velocity', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'tcd-3': {
    view: 'Transtemporal, spectral Doppler in the A1 anterior cerebral artery',
    annotate: 'RT ACA 70 mm',
    onScreen: [
      'Gate in the ACA, deeper than the MCA bifurcation, with depth on screen.',
      'Waveform below the baseline (flow away from the probe).',
    ],
    settings: [...TCD_SETTINGS, 'From the MCA, follow to the bifurcation, then aim slightly forward and deeper.'],
    measure: ['PSV, EDV and mean velocity, with depth and direction.'],
    normal: [
      'Flow away from the probe, below the baseline.',
      'Low-resistance shape like the MCA, usually a little slower.',
    ],
    mistakes: [
      'Labeling the MCA as ACA: check direction (ACA away, MCA toward).',
      'Reversed ACA flow can mean it is filling from the other side. Report the direction.',
    ],
    scene: {
      probe: 'phased', depth: 10, annotation: 'RT ACA', background: BRAIN,
      shapes: temporal(),
      color: TEMP_COLOR,
      gate: { at: [-2.65, 6.8] },
      spectral: { wave: 'lowres', peak: 75, low: 35, beats: 3, invert: true, marks: [{ t: 1.12, label: 'PSV' }] },
      readouts: ['70 mm', 'PSV 75', 'EDV 35'],
      callouts: [
        { at: [-3.6, 7.9], text: 'Gate in the ACA (blue: away)', tone: 'amber' },
        { at: [-2.4, 5.3], text: 'MCA/ACA bifurcation above it' },
        { spec: [1.12], text: 'Below the baseline = flow away', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'tcd-4': {
    view: 'Transtemporal, spectral Doppler in the posterior cerebral artery',
    annotate: 'RT PCA 65 mm',
    onScreen: [
      'Gate in the PCA as it wraps around the front of the midbrain, depth on screen.',
      'Direction labeled: P1 toward the probe, P2 away.',
    ],
    settings: [...TCD_SETTINGS, 'From the bifurcation, aim slightly backward and down toward the midbrain.'],
    measure: ['PSV, EDV and mean velocity, with depth and which segment (P1 or P2).'],
    normal: [
      'P1 toward the probe (above the baseline), P2 away.',
      'Usually slower than the MCA.',
    ],
    mistakes: [
      'Mixing up PCA and the top of the basilar: stay lateral and close to the midbrain.',
      'Not noting the segment, so the direction looks wrong.',
    ],
    scene: {
      probe: 'phased', depth: 10, annotation: 'RT PCA P1', background: BRAIN,
      shapes: temporal(),
      color: TEMP_COLOR,
      gate: { at: [-1.6, 6.6] },
      spectral: { wave: 'lowres', peak: 55, low: 25, beats: 3, marks: [{ t: 1.12, label: 'PSV' }] },
      readouts: ['66 mm', 'PSV 55', 'EDV 25'],
      callouts: [
        { at: [-0.7, 6.9], text: 'Gate in P1 (red: toward)', tone: 'amber' },
        { at: [1.6, 5.4], text: 'P2 wraps around the midbrain (blue: away)' },
        { spec: [1.12], text: 'PSV', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'tcd-5': {
    view: 'Transorbital, probe on the closed eyelid, spectral Doppler in the ophthalmic artery',
    annotate: 'RT OA 45 mm',
    onScreen: [
      'Gate in the ophthalmic artery behind the globe, about 4–5 cm deep.',
      'Flow direction clearly shown and labeled.',
      'Reduced power setting visible on screen.',
    ],
    settings: [
      'Turn power down FIRST: ophthalmic preset or lowest output (FDA ophthalmic limit MI 0.23).',
      'Plenty of gel, no pressure on the eye; keep the scan short.',
      'Ask the patient to keep the eyes closed and still.',
    ],
    measure: ['Flow direction; PSV if your lab records it.'],
    normal: [
      'Flow toward the probe (above the baseline) = antegrade.',
      'High-resistance waveform with low diastolic flow, unlike the intracranial arteries.',
    ],
    mistakes: [
      'Scanning the eye at full transcranial power.',
      'Reversed flow (below the baseline) can mean the eye is fed from the external carotid around a severe ICA lesion. Report it.',
      'Pressing on the eye, which changes flow and is uncomfortable.',
    ],
    scene: {
      probe: 'phased', depth: 7, annotation: 'RT ORBIT  MI 0.2', background: { echo: 0.55, texture: 'coarse' },
      shapes: [
        { kind: 'layer', top: 0, bottom: 0.25, echo: 0.6 },
        { kind: 'ellipse', c: [0, 1.5], r: [1.2, 1.2], echo: 0.02, texture: 'fluid' },
        { kind: 'tube', pts: [[-0.45, 0.62], [0, 0.52], [0.45, 0.62]], radius: 0.05, echo: 1.0 },
        { kind: 'tube', pts: [[-0.45, 0.9], [0, 1.02], [0.45, 0.9]], radius: 0.05, echo: 0.9 },
        { kind: 'tube', pts: [[0, 2.8], [0.15, 4.5], [0.35, 6.6]], radius: [0.22, 0.25, 0.27], echo: 0.15, texture: 'fine' },
        vessel([[-1.0, 5.2], [0.1, 4.4], [1.0, 3.7]], 1, 0.13),
      ],
      color: { box: [-1.6, 3.2, 1.6, 5.6] },
      gate: { at: [-0.15, 4.6] },
      spectral: { wave: 'highres', peak: 35, low: 6, beats: 3, marks: [{ t: 1.1, label: 'PSV' }] },
      readouts: ['46 mm', 'PSV 35', 'Antegrade'],
      callouts: [
        { at: [0, 1.6], text: 'Globe' },
        { at: [0.45, 6.0], text: 'Optic nerve: dark band behind the globe' },
        { at: [-1.2, 4.3], text: 'Gate in the ophthalmic artery', tone: 'amber' },
        { spec: [1.1], text: 'Above the baseline = toward the probe (antegrade)', tone: 'amber' },
        { spec: [1.6], text: 'High resistance: low diastolic flow' },
      ],
    },
    basis: BASIS,
  },
  'tcd-6': {
    view: 'Suboccipital (transforaminal), probe below the back of the skull aimed at the nose',
    annotate: 'LT VA 60 mm / RT VA 60 mm',
    onScreen: [
      'Gate in one vertebral artery with depth, then the same on the other side.',
      'Waveform below the baseline (flow away).',
    ],
    settings: [...TCD_SETTINGS, 'Patient sitting with chin to chest, or lying on the side.', 'Probe in the midline, then angled slightly left and right.'],
    measure: ['PSV, EDV and mean velocity on each side, with depth and direction.'],
    normal: [
      'Both vertebral arteries flow away from the probe (below the baseline).',
      'Similar velocities on both sides; one side can be naturally smaller (hypoplastic).',
    ],
    mistakes: [
      'Recording only one side: compare both.',
      'Flow toward the probe in a vertebral artery is abnormal (for example, steal). Report it.',
      'Calling the basilar a vertebral: the basilar is midline and deeper.',
    ],
    scene: {
      probe: 'phased', depth: 12, annotation: 'LT VA', background: BRAIN,
      shapes: [
        { kind: 'layer', top: 0, bottom: 3.6, echo: 0.42, texture: 'striated', grain: 0 },
        { kind: 'ellipse', c: [0, 6.6], r: [2.6, 2.1], echo: 0.14, texture: 'fine', wall: { echo: 1.2, width: 0.3 } }, // foramen magnum
        vessel([[-1.8, 4.9], [-1.2, 6.2], [-0.1, 8.3]], -1),
        vessel([[1.8, 4.9], [1.2, 6.2], [0.1, 8.3]], -1),
        vessel([[0, 8.3], [0, 11.3]], -1, 0.25),
      ],
      color: { box: [-3.0, 4.2, 3.0, 11.6] },
      gate: { at: [-1.25, 6.1] },
      spectral: { wave: 'lowres', peak: 45, low: 20, beats: 3, invert: true, marks: [{ t: 1.12, label: 'PSV' }] },
      readouts: ['61 mm', 'PSV 45', 'EDV 20'],
      callouts: [
        { at: [-2.6, 5.4], text: 'Gate in the left vertebral', tone: 'amber' },
        { at: [1.6, 6.0], text: 'Right vertebral: record it too' },
        { at: [0.6, 10.2], text: 'Basilar: midline, deeper' },
        { spec: [1.12], text: 'Below the baseline = flow away', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'tcd-7': {
    view: 'Suboccipital, spectral Doppler in the basilar artery',
    annotate: 'BA 90 mm',
    onScreen: [
      'Gate in the basilar artery in the midline, deep to where the vertebrals join.',
      'Waveform below the baseline with depth on screen.',
    ],
    settings: [...TCD_SETTINGS, 'Follow the vertebrals deeper to where they join; step through the basilar to its top.'],
    measure: ['PSV, EDV and mean velocity at the proximal and distal basilar, with depths.'],
    normal: [
      'Flow away from the probe (below the baseline), low-resistance shape.',
      'Usually slower than the MCA.',
    ],
    mistakes: [
      'Stopping too shallow and recording the vertebral junction only.',
      'No basilar signal with posterior circulation symptoms is urgent: tell the reading physician right away.',
    ],
    scene: {
      probe: 'phased', depth: 12, annotation: 'BASILAR', background: BRAIN,
      shapes: [
        { kind: 'layer', top: 0, bottom: 3.6, echo: 0.42, texture: 'striated', grain: 0 },
        { kind: 'ellipse', c: [0, 6.6], r: [2.6, 2.1], echo: 0.14, texture: 'fine', wall: { echo: 1.2, width: 0.3 } },
        vessel([[-1.8, 4.9], [-1.2, 6.2], [-0.1, 8.3]], -1),
        vessel([[1.8, 4.9], [1.2, 6.2], [0.1, 8.3]], -1),
        vessel([[0, 8.3], [0, 11.3]], -1, 0.25),
      ],
      color: { box: [-3.0, 4.2, 3.0, 11.6] },
      gate: { at: [0, 9.6] },
      spectral: { wave: 'lowres', peak: 50, low: 22, beats: 3, invert: true, marks: [{ t: 1.12, label: 'PSV' }] },
      readouts: ['96 mm', 'PSV 50', 'EDV 22'],
      callouts: [
        { at: [1.3, 9.9], text: 'Gate in the basilar (midline, deep)', tone: 'amber' },
        { at: [-1.4, 7.4], text: 'Vertebrals join to form the basilar' },
        { spec: [1.12], text: 'PSV below the baseline', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'tcd-8': {
    view: 'MCA spectral Doppler during an agitated saline (bubble) injection',
    annotate: 'BUBBLE STUDY RT MCA',
    onScreen: [
      'Continuous MCA trace at a fixed depth from before the injection to at least the set count window.',
      'HITS visible as short bright streaks; note rest or Valsalva and the timing.',
    ],
    settings: [
      'Fix the probe with a headframe if available; keep the gate in the MCA throughout.',
      'Lower gain slightly so HITS stand out from the background trace.',
      'Agitated saline injected as a fast bolus; Valsalva as your protocol directs.',
    ],
    measure: ['Count HITS in the window your lab uses, at rest and with Valsalva.', 'Note when the first HITS appear after injection.'],
    normal: [
      'No HITS: no right-to-left shunt seen.',
      'HITS are short, very bright, one-directional signals within the trace with a chirp sound.',
      'Grade the count with your lab\'s scale (for example, the international consensus or Spencer grades).',
    ],
    mistakes: [
      'Calling artifact a HIT: artifacts usually cross both sides of the baseline.',
      'Weak Valsalva, which can miss a shunt.',
      'Losing the MCA signal during the Valsalva.',
    ],
    scene: {
      probe: 'phased', depth: 10, annotation: 'RT MCA BUBBLES 55 mm', layout: 'spectral', shapes: [],
      spectral: { wave: 'hits', peak: 90, low: 40, beats: 3 },
      readouts: ['HITS 3  (Valsalva)'],
      callouts: [
        { spec: [0.45], text: 'HIT: short, bright streak', tone: 'amber' },
        { spec: [1.62], text: 'HIT', tone: 'amber' },
        { spec: [2.3], text: 'HIT', tone: 'amber' },
        { spec: [1.9], text: 'MCA trace stays steady throughout' },
      ],
    },
    basis: BASIS,
  },
};
