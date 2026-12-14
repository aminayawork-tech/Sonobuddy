import type { SceneSpec, SpectralSpec } from '@/components/imageGuide/engine';
import { RENAL_DUPLEX_GUIDES } from '@/data/imageGuides/renal-duplex';
import { DVT_GUIDES } from '@/data/imageGuides/dvt';
import type { QuizLessonData } from '../quiz';

/** Full-screen spectral trace (no B-mode), like a frozen Doppler sweep. */
const trace = (annotation: string, spectral: SpectralSpec, callouts: SceneSpec['callouts'] = []): SceneSpec => ({
  probe: 'linear', depth: 4, annotation, layout: 'spectral', shapes: [], spectral, callouts,
});

// Intrarenal duplex from the renal guide, without the labels that name the answer.
const RK = RENAL_DUPLEX_GUIDES['renal-duplex-12'].scene!;
const rkTardus = (reveal: boolean): SceneSpec => ({
  ...RK,
  annotation: 'RK MID',
  readouts: reveal ? ['AT 0.20 s', 'PSV 22'] : undefined,
  spectral: { wave: 'tardus', peak: 22, low: 12, ...(reveal ? { bracket: { t0: 1.0, t1: 1.26, label: 'AT' } } : {}) },
  callouts: reveal ? [
    { spec: [0.8, 0], text: 'Acceleration time: start of systole to the first peak', tone: 'amber' },
    { spec: [1.26], text: 'Slow, rounded rise and a low peak' },
  ] : [],
});

// Common femoral vein in long axis with the gate in the vein.
const CFV = DVT_GUIDES['dvt-cfv-spectral'].scene!;
const cfv = (annotation: string, spectral: SpectralSpec, callouts: SceneSpec['callouts']): SceneSpec => ({
  ...CFV, annotation, readouts: undefined, spectral, callouts: [{ at: [-1.8, 2.25], text: 'CFV in long axis' }, ...(callouts ?? [])],
});

const PHASIC = [
  { id: 'tri', label: 'Triphasic' },
  { id: 'bi', label: 'Biphasic' },
  { id: 'mono', label: 'Monophasic' },
  { id: 'tardus', label: 'Tardus-parvus' },
];

const VENOUS = [
  { id: 'phasic', label: 'Phasic with breathing' },
  { id: 'flat', label: 'Continuous (flat)' },
  { id: 'pulsatile', label: 'Pulsatile' },
];

export const WAVEFORMS_LESSON: QuizLessonData = {
  id: 'waveforms',
  title: 'Name that waveform',
  summary: 'Read the shape before the numbers. Resting leg arteries are triphasic or biphasic; organ arteries like the ICA and kidney stay low resistance; a slow, rounded upstroke or a flat vein means look upstream. Describe what you see and report changes between segments.',
  steps: [
    {
      kind: 'choice', id: 'tri', title: 'Groin artery',
      prompt: 'Resting common femoral artery in a healthy young patient. Name the waveform.',
      hint: 'Follow one beat: how many times does the signal go forward, back, and forward again?',
      why: 'Triphasic: a sharp forward peak, a short dip of reverse flow, then a small forward wave. This is the normal pattern of a resting leg artery. Losing it from one segment to the next can point to disease between them.',
      options: PHASIC, answer: 'tri',
      wrong: {
        bi: 'Look just after the dip below the baseline. Is there a small forward wave before the next beat?',
        mono: 'Part of each beat goes below the baseline, so it is not monophasic.',
        tardus: 'The upstroke here is almost vertical and the peak is sharp.',
      },
      scene: trace('RT CFA', { wave: 'triphasic', peak: 100, beats: 3 }, [
        { spec: [1.1], text: 'Sharp forward peak' },
        { spec: [1.24], text: 'Brief reverse flow below the baseline' },
        { spec: [1.37], text: 'Small late forward wave: the third phase', tone: 'amber' },
      ]),
    },
    {
      kind: 'choice', id: 'bi', title: 'Knee artery',
      prompt: 'Resting popliteal artery in a 70-year-old. Name the waveform.',
      hint: 'There is a dip below the baseline. What happens after it?',
      why: 'Biphasic: a forward peak and one reverse component, with no late forward wave. It can be normal, especially with stiffer arteries in older patients, so compare it with the segments above and below and with the other leg.',
      options: PHASIC, answer: 'bi',
      wrong: {
        tri: 'Look after the reverse dip: there is no third, forward wave before the next beat.',
        mono: 'There is a reverse dip below the baseline, so it is not monophasic.',
        tardus: 'The upstroke is quick and the peak is sharp.',
      },
      scene: trace('RT POP A', { wave: 'biphasic', peak: 70, beats: 3 }, [
        { spec: [1.1], text: 'Forward peak' },
        { spec: [1.25], text: 'One reverse component, then nothing until the next beat', tone: 'amber' },
      ]),
    },
    {
      kind: 'choice', id: 'mono', title: 'Below a block',
      prompt: 'This popliteal artery is downstream of a long blocked segment of the SFA. Name the waveform.',
      hint: 'Does the signal ever go below the baseline?',
      why: 'Monophasic: all flow stays above the baseline, with a slow rise, a rounded peak and flow through diastole. Below a blockage the small vessels open up, so the reverse flow disappears. A change from multiphasic to damped monophasic between two segments points to disease between them. Report it.',
      options: PHASIC.slice(0, 3), answer: 'mono',
      wrong: {
        tri: 'There is no reverse flow below the baseline at all.',
        bi: 'Look for the dip below the baseline: there isn\'t one.',
      },
      scene: trace('RT POP A', { wave: 'tardus', peak: 34, low: 9, beats: 3, fill: 'broad' }, [
        { spec: [1.26], text: 'Slow rise to a rounded, low peak (damped)' },
        { spec: [1.6], text: 'Forward flow all through diastole: no reverse component', tone: 'amber' },
      ]),
    },
    {
      kind: 'choice', id: 'tardus', title: 'Kidney',
      prompt: 'Interlobar artery in the right kidney. Look at the upstroke and the peak. What pattern is this?',
      hint: 'In a normal kidney the systolic upstroke is almost vertical. Is this one?',
      why: 'Tardus-parvus: a slow, rounded rise (tardus) and a small, late peak (parvus). It can suggest a significant narrowing upstream, such as renal artery stenosis. Measure the acceleration time and sample the other kidney; an AT over about 0.07 s is commonly treated as abnormal.',
      options: [
        { id: 'lowres', label: 'Normal low resistance' },
        { id: 'tardus', label: 'Tardus-parvus' },
        { id: 'highres', label: 'High resistance' },
        { id: 'tri', label: 'Triphasic' },
      ],
      answer: 'tardus',
      wrong: {
        lowres: 'There is flow through diastole, but look at the upstroke: a normal intrarenal artery rises almost straight up to a sharp peak.',
        highres: 'Diastolic flow is still well above the baseline, so resistance isn\'t high. Look at how slowly it rises.',
        tri: 'There is no reverse flow below the baseline.',
      },
      scene: rkTardus(false),
      reveal: rkTardus(true),
    },
    {
      kind: 'choice', id: 'lowres', title: 'Renal artery',
      prompt: 'Main renal artery near its origin. Is this low or high resistance?',
      hint: 'Look at diastole, just before the next upstroke. How far above the baseline is the flow?',
      why: 'Low resistance: a quick upstroke and forward flow all the way through diastole. Organs that need a constant supply (brain, kidney, liver, testis) have low-resistance arteries. Diastolic flow that drops toward the baseline in one of them is worth reporting.',
      options: [
        { id: 'low', label: 'Low resistance' },
        { id: 'high', label: 'High resistance' },
        { id: 'tardus', label: 'Tardus-parvus' },
      ],
      answer: 'low',
      wrong: {
        high: 'High-resistance flow drops to or below the baseline in diastole. Here it stays well above it.',
        tardus: 'The upstroke is quick and the peak is sharp, so this isn\'t tardus-parvus.',
      },
      scene: trace('RT RENAL A PROX', { wave: 'lowres', peak: 100, low: 34, beats: 3 }, [
        { spec: [1.12], text: 'Quick upstroke to a sharp peak' },
        { spec: [1.9], text: 'Plenty of forward flow at end-diastole', tone: 'amber' },
      ]),
    },
    {
      kind: 'choice', id: 'eca', title: 'Neck branch',
      prompt: 'You sampled one branch just past the carotid bifurcation and got this. Which branch is it?',
      hint: 'Compare diastole with the renal artery you just saw. Does flow stay high, or fall close to the baseline?',
      why: 'ECA: high resistance, with a sharp peak and low diastolic flow, because it feeds the face and scalp. The ICA feeds the brain and stays low resistance. Mixing the two up can make you grade a stenosis in the wrong vessel; a temporal tap usually makes small ripples on the ECA trace.',
      options: [
        { id: 'ica', label: 'Internal carotid (ICA)' },
        { id: 'eca', label: 'External carotid (ECA)' },
      ],
      answer: 'eca',
      wrong: { ica: 'The ICA keeps plenty of forward flow through diastole (low resistance). Here diastolic flow falls close to the baseline.' },
      scene: trace('LT BIF BRANCH', { wave: 'eca', peak: 90, low: 8, beats: 3 }, [
        { spec: [1.1], text: 'Sharp, narrow systolic peak' },
        { spec: [1.85], text: 'Low diastolic flow: high resistance', tone: 'amber' },
      ]),
    },
    {
      kind: 'choice', id: 'phasic', title: 'Right CFV',
      prompt: 'Right common femoral vein, patient at rest and breathing quietly. Describe the flow.',
      hint: 'Watch the slow rise and fall across the whole sweep, not each heartbeat.',
      why: 'Phasic: venous flow rises and falls with breathing. It shows the veins between the groin and the heart are open. Always compare both CFVs.',
      options: VENOUS, answer: 'phasic',
      wrong: {
        flat: 'The flow is not steady: it rises and falls slowly through the sweep.',
        pulsatile: 'Pulsatile flow follows each heartbeat with quick regular bumps. This follows the slower rhythm of breathing.',
      },
      scene: cfv('RT CFV', { wave: 'venous', peak: 25, beats: 6, fill: 'broad', scaleMax: 18, baseline: 0.1 }, [
        { spec: [1.0], text: 'Flow rises and falls with each breath', tone: 'amber' },
      ]),
    },
    {
      kind: 'choice', id: 'flat', title: 'Left CFV',
      prompt: 'Now the left common femoral vein in the same patient, also at rest. Describe the flow.',
      hint: 'Compare it with the right side you just saw. Does it change with breathing?',
      why: 'Continuous (flat) flow that barely changes with breathing. On one side it can suggest a blockage higher up, such as in the iliac vein; on both sides, think of the IVC. Report it and compare with the other side.',
      options: VENOUS, answer: 'flat',
      wrong: {
        phasic: 'Compare with the right CFV: this one hardly rises and falls at all.',
        pulsatile: 'There are no regular heartbeat bumps. The flow is steady.',
      },
      scene: cfv('LT CFV', { wave: 'portal', peak: 14, beats: 6, fill: 'broad', scaleMax: 18, baseline: 0.1 }, [
        { spec: [3.0], text: 'Steady flow with almost no change from breathing', tone: 'amber' },
      ]),
    },
  ],
};
