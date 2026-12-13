import type { VascSpec } from '@/components/imageGuide/vascularSim';

/**
 * "How this image should look" guides for protocol key images.
 * A KeyImage links to a guide with its `guide` id. Each guide can carry a
 * simulated, labeled reference (`sim`) drawn on the device; real example
 * photos stay on the KeyImage itself (`src`).
 */
export interface ImageGuide {
  view: string;          // plane and orientation in a few words
  annotate: string;      // what to type on the image
  onScreen: string[];    // what must be in the frame
  settings: string[];    // machine settings that make or break the image
  measure?: string[];    // where calipers go
  normal: string[];      // what normal looks like
  mistakes: string[];    // common errors that get images rejected
  sim?: VascSpec;
  basis?: string;        // guideline the content follows
}

const SRU = 'Velocity criteria: SRU consensus (Radiology 2003). Follow your department\'s protocol.';

const DOPPLER_SETTINGS = [
  'Angle 60° or less, with the cursor parallel to the vessel wall. Use the same angle every time if your lab requires it.',
  'Small sample gate (about 1.5–2 mm) in the middle of the lumen.',
  'Scale set so the waveform fills about two-thirds of the display without wrapping; baseline low.',
  'Two or three clean, even cardiac cycles before you freeze.',
];

const DOPPLER_MISTAKES = [
  'Angle over 60°: small angle errors turn into big velocity errors.',
  'Angle cursor lined up with the beam instead of the vessel wall.',
  'Gate too big or touching the wall: fills in the spectral window and looks like turbulence.',
  'Scale so high the waveform is tiny, or so low it wraps (aliases).',
];

export const IMAGE_GUIDES: Record<string, ImageGuide> = {
  // ── Carotid duplex ─────────────────────────────────────────────────────────
  'carotid-cca-trans': {
    view: 'Transverse, low neck',
    annotate: 'RT CCA TRV',
    onScreen: [
      'CCA as a round, black circle with crisp walls, in the middle third of the image.',
      'IJV beside it (lateral, usually a little anterior).',
      'Thyroid lobe on the medial side; trachea shadow at the medial edge.',
    ],
    settings: [
      'Depth about 3–4 cm so the artery sits mid-screen.',
      'Focus at the level of the CCA.',
      'Gain low enough that the lumen is black, not gray.',
    ],
    measure: [
      'If your protocol includes a measurement here, it is usually the CCA diameter (wall to wall) or any plaque. Check your department\'s protocol.',
    ],
    normal: ['Round lumen, smooth walls, no plaque.', 'IJV squashes with light pressure; the CCA does not.'],
    mistakes: [
      'Calling the IJV the CCA. The IJV compresses and changes size with breathing.',
      'Too much gain fills the lumen with echoes that can hide or mimic plaque.',
      'An oblique cut makes the artery look oval and the measurement too big.',
    ],
    sim: { scene: 'trans', annotation: 'RT CCA TRV', measure: 'diameter' },
  },
  'carotid-cca-prox': {
    view: 'Sagittal (long axis), proximal CCA',
    annotate: 'RT CCA PROX',
    onScreen: [
      'CCA running across the screen in long axis.',
      'Color box over the vessel, steered with the flow.',
      'Sample gate mid-stream, angle cursor parallel to the wall.',
      'Spectral trace with 2–3 clean cycles.',
    ],
    settings: DOPPLER_SETTINGS,
    measure: ['PSV at the top of systole.', 'EDV at the end of diastole, just before the next upstroke.'],
    normal: ['Sharp systolic upstroke.', 'Forward flow all through diastole.', 'Clear spectral window under the systolic peak.'],
    mistakes: DOPPLER_MISTAKES,
    sim: { scene: 'long', vessel: 'CCA', color: true, spectral: 'cca', gateX: 0.35, annotation: 'RT CCA PROX', psv: 82, edv: 22 },
    basis: SRU,
  },
  'carotid-cca-dist': {
    view: 'Sagittal (long axis), distal CCA',
    annotate: 'RT CCA DIST',
    onScreen: [
      'Distal CCA about 2 cm below the bifurcation, away from the bulb.',
      'Gate mid-stream, angle cursor parallel to the wall.',
      'Spectral trace with 2–3 clean cycles.',
    ],
    settings: DOPPLER_SETTINGS,
    measure: [
      'PSV and EDV, as for the proximal CCA.',
      'This PSV is the one usually used as the denominator of the ICA/CCA ratio.',
    ],
    normal: ['Same shape as the proximal CCA: sharp upstroke, forward diastolic flow.'],
    mistakes: [...DOPPLER_MISTAKES, 'Sampling inside the bulb, where normal flow is disturbed, instead of the straight distal CCA.'],
    sim: { scene: 'long', vessel: 'CCA', color: true, spectral: 'cca', gateX: 0.6, annotation: 'RT CCA DIST', psv: 78, edv: 21 },
    basis: SRU,
  },
  'carotid-ica-prox': {
    view: 'Sagittal (long axis), ICA just past the bulb',
    annotate: 'RT ICA PROX',
    onScreen: [
      'ICA just beyond the bulb: no branches, usually deeper (posterolateral) than the ECA.',
      'Gate mid-stream at the highest-velocity point you found.',
      'Spectral trace with PSV and EDV marked.',
    ],
    settings: [...DOPPLER_SETTINGS, 'Walk the gate through the bulb and proximal ICA and record the highest velocity, not just one spot.'],
    measure: ['PSV and EDV at the highest-velocity point.', 'ICA/CCA ratio = ICA PSV ÷ distal CCA PSV.'],
    normal: [
      'Low resistance: broad systolic peak and high, continuous diastolic flow.',
      'ICA PSV under 125 cm/s with no visible plaque is normal by SRU criteria.',
    ],
    mistakes: [
      ...DOPPLER_MISTAKES,
      'Sampling the ECA by mistake. Confirm with branches and a temporal tap.',
      'Mistaking normal flow reversal in the bulb for disease.',
    ],
    sim: { scene: 'long', vessel: 'ICA', color: true, spectral: 'ica', gateX: 0.4, annotation: 'RT ICA PROX', psv: 70, edv: 25, ratio: 'ICA/CCA 0.9' },
    basis: SRU,
  },
  'carotid-ica-mid': {
    view: 'Sagittal (long axis), mid ICA',
    annotate: 'RT ICA MID',
    onScreen: ['Mid ICA, following the vessel as it runs deeper.', 'Gate mid-stream, angle cursor parallel to the wall.', 'Spectral trace with 2–3 clean cycles.'],
    settings: [...DOPPLER_SETTINGS, 'Heel-toe the probe so the vessel slopes and the angle stays at 60° or less.'],
    measure: ['PSV and EDV.'],
    normal: ['Low-resistance waveform like the proximal ICA, with similar or slightly lower velocities.'],
    mistakes: [...DOPPLER_MISTAKES, 'Losing the vessel and sampling the ECA or a vein instead.'],
    sim: { scene: 'long', vessel: 'ICA', color: true, spectral: 'ica', gateX: 0.5, annotation: 'RT ICA MID', psv: 66, edv: 24 },
    basis: SRU,
  },
  'carotid-ica-dist': {
    view: 'Sagittal (long axis), distal ICA',
    annotate: 'RT ICA DIST',
    onScreen: ['ICA as far toward the jaw as you can follow it.', 'Gate mid-stream, angle cursor parallel to the wall.', 'Spectral trace with 2–3 clean cycles.'],
    settings: [...DOPPLER_SETTINGS, 'A lower-frequency setting or a curved probe can help reach a deep distal ICA.'],
    measure: ['PSV and EDV.'],
    normal: ['Low-resistance waveform with continuous diastolic flow.'],
    mistakes: [
      ...DOPPLER_MISTAKES,
      'Stopping too low in the neck.',
      'Ignoring a high-resistance ICA waveform: it can be a clue to disease further up. Mention it to the interpreting physician.',
    ],
    sim: { scene: 'long', vessel: 'ICA', color: true, spectral: 'ica', gateX: 0.65, annotation: 'RT ICA DIST', psv: 62, edv: 24 },
    basis: SRU,
  },
  'carotid-eca': {
    view: 'Sagittal (long axis), proximal ECA',
    annotate: 'RT ECA',
    onScreen: ['ECA: smaller, usually more superficial and medial, with branches.', 'Gate mid-stream, angle cursor parallel to the wall.', 'Spectral trace; a temporal tap shown on the trace if your lab documents it.'],
    settings: [...DOPPLER_SETTINGS, 'Tap the temporal artery in front of the ear while sampling: ripples in diastole confirm the ECA.'],
    measure: ['PSV.'],
    normal: ['High resistance: sharp systolic peak, dicrotic notch, low diastolic flow.', 'Ripples from the temporal tap.'],
    mistakes: [
      ...DOPPLER_MISTAKES,
      'Calling the vessel by waveform alone. When the ICA is blocked, the ECA can pick up more diastolic flow and look like an ICA. Use branches and the temporal tap.',
    ],
    sim: { scene: 'long', vessel: 'ECA', color: true, spectral: 'eca', gateX: 0.5, annotation: 'RT ECA', psv: 85, edv: 8, tap: true },
    basis: SRU,
  },
  'carotid-vertebral': {
    view: 'Sagittal, between the transverse processes',
    annotate: 'RT VERT',
    onScreen: [
      'Vertebral artery and vein running between transverse processes, which cast evenly spaced shadows.',
      'Color showing artery and vein in opposite colors.',
      'Gate in the artery between two shadows, with its spectral trace.',
    ],
    settings: [
      'From the long-axis CCA view, angle slightly lateral and posterior until the shadows appear.',
      'Lower the color and Doppler scale; vertebral flow is slower than carotid flow.',
      ...DOPPLER_SETTINGS.slice(0, 2),
    ],
    measure: ['PSV.', 'Direction of flow.'],
    normal: ['Antegrade flow (same direction as the CCA).', 'Low-resistance waveform.'],
    mistakes: [
      'Sampling the vertebral vein: venous flow is phasic, not pulsatile.',
      'Calling the direction without checking the color bar.',
      'Missing reversed or to-and-fro flow, which can mean subclavian steal. Report it and compare arm blood pressures if your lab does.',
    ],
    sim: { scene: 'vertebral', color: true, spectral: 'vert', annotation: 'RT VERT', psv: 45, edv: 14 },
  },
  'carotid-bifurcation': {
    view: 'Long axis (or coronal) through the bifurcation',
    annotate: 'RT BIF',
    onScreen: [
      'CCA dividing into ICA and ECA in one image if the anatomy allows (the "tuning fork" view).',
      'Color filling both branches.',
      'The bulb, where plaque most often forms.',
    ],
    settings: [
      'Color scale set so normal flow fills without wrapping. Aliasing that stays in one spot after you optimize can point to a stenosis.',
      'Color box just covering the bulb and origins (bigger boxes lower the frame rate).',
      'Color gain just below where speckles appear outside the vessels.',
    ],
    normal: ['Smooth color filling to the walls.', 'A small area of reversed flow along the outer bulb wall is normal.'],
    mistakes: [
      'Color gain too high, painting over plaque.',
      'Not rotating the probe: many necks need an anterior or posterior approach to show both branches together.',
    ],
    sim: { scene: 'bifurcation', color: true, annotation: 'RT BIF' },
  },
  'carotid-plaque': {
    view: 'Long axis and transverse through the plaque',
    annotate: 'RT ICA PROX + plaque location',
    onScreen: [
      'The plaque in long axis showing its length and thickness, then in transverse showing the residual lumen.',
      'Color to outline the flow channel if the plaque edge is hard to see.',
    ],
    settings: [
      'Gray-scale gain a little lower than usual so soft (hypoechoic) plaque edges show.',
      'Focus at the plaque.',
    ],
    measure: ['Length along the wall and maximum thickness, in both planes.'],
    normal: ['Not applicable: describe location, extent, surface (smooth or irregular) and echogenicity (hypo-, iso-, hyperechoic, calcified with shadow).'],
    mistakes: [
      'Missing soft plaque that looks almost as dark as blood. Check that color fills to the wall.',
      'Measuring in one plane only.',
      'Grading stenosis by how the plaque looks. Grade it by Doppler velocities.',
      'Letting a calcium shadow hide the lumen: sample just beyond the shadow.',
    ],
    sim: { scene: 'plaque', annotation: 'RT ICA PROX', measure: 'plaque' },
    basis: SRU,
  },
};
