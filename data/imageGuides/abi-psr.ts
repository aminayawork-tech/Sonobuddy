import type { ImageGuide } from './types';

/*
 * ABI and physiologic segmental pressures. No B-mode image: the key images are
 * CW Doppler (pencil probe) waveforms, PVR tracings and pressure worksheets.
 */

const CW_SETTINGS = [
  '8 MHz CW pencil probe with plenty of gel; hold it at 45–60° pointing toward the heart.',
  'Move in tiny steps until the signal is loudest and the trace is crisp.',
  'Sweep speed showing 3–4 beats; scale so the peak fills most of the display.',
  'Cuff above the ankle; deflate slowly (2–3 mmHg per second).',
];
const BASIS = 'ABI categories follow the 2016 ACC/AHA PAD guideline (>1.40 noncompressible, 1.00–1.40 normal, 0.91–0.99 borderline, ≤0.90 abnormal); technique follows IAC vascular testing standards. Follow your department\'s protocol.';

export const ABI_PSR_GUIDES: Record<string, ImageGuide> = {
  'abi-psr-1': {
    view: 'Worksheet: brachial systolic pressure in both arms',
    annotate: 'RT BRACH ___ / LT BRACH ___ mmHg',
    onScreen: ['Right and left brachial systolic pressures.', 'Which arm is higher: that value is the ABI denominator for both legs.'],
    settings: [
      'Patient supine and rested 5–10 minutes in a warm room.',
      'Cuff sized to the arm; CW probe on the brachial (or radial) artery at 45–60°.',
      'Inflate until the signal stops, then deflate slowly: pressure = first return of the signal.',
    ],
    measure: ['Systolic pressure in each arm.'],
    normal: [
      'Both arms within a few mmHg of each other.',
      'A difference over 15 mmHg can suggest subclavian narrowing on the lower side. Report it.',
    ],
    mistakes: [
      'Measuring one arm only: a low arm would make the ABI falsely high.',
      'Using the lower brachial pressure as the denominator.',
      'Re-inflating straight away: wait about 2 minutes before repeating on the same arm.',
    ],
    scene: {
      probe: 'linear', depth: 4, annotation: 'BRACHIAL PRESSURES', layout: 'table', shapes: [],
      table: {
        title: 'Brachial systolic pressures (example)',
        header: ['', 'Right', 'Left'],
        rows: [
          ['Brachial (mmHg)', '138', '132'],
          ['Difference', '6 mmHg', ''],
          ['ABI denominator', '138 (higher)', ''],
        ],
      },
      callouts: [
        { row: 0, text: 'Always both arms' },
        { row: 1, text: 'Over 15 mmHg apart: report it', tone: 'amber' },
        { row: 2, text: 'Use the HIGHER arm for both legs\' ABI', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'abi-psr-2': {
    view: 'CW Doppler waveform from the posterior tibial artery at the ankle, with its pressure',
    annotate: 'RT PT ___ mmHg',
    onScreen: ['A clean PT waveform (3–4 beats) with the pressure typed on the image.'],
    settings: [...CW_SETTINGS, 'PT sits just behind the medial malleolus.'],
    measure: ['Systolic pressure: the cuff reading when the PT signal first returns.'],
    normal: [
      'Sharp upstroke and peak, with a short reverse component (triphasic).',
      'Ankle pressure equal to or a little higher than the brachial.',
    ],
    mistakes: [
      'Pressing the probe hard enough to squash the artery.',
      'Noisy, half-found signal: a weak signal under-reads the pressure.',
      'Cuff over the malleolus or too narrow, which reads falsely high.',
    ],
    scene: {
      probe: 'linear', depth: 4, annotation: 'RT PT CW', layout: 'spectral', shapes: [],
      spectral: { wave: 'triphasic', peak: 45, beats: 3, fill: 'cw', marks: [{ t: 1.1, label: 'Peak' }] },
      readouts: ['RT PT 142 mmHg', 'Triphasic'],
      callouts: [
        { spec: [1.1], text: 'Sharp upstroke and peak' },
        { spec: [1.33, -6], text: 'Brief reverse flow below baseline' },
        { spec: [1.37], text: 'Small late forward wave = triphasic' },
        { spec: [0.92, -13], text: 'Type the pressure on the image', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'abi-psr-3': {
    view: 'CW Doppler waveform from the dorsalis pedis artery, with its pressure',
    annotate: 'RT DP ___ mmHg',
    onScreen: ['A clean DP waveform (3–4 beats) with the pressure typed on the image.'],
    settings: [...CW_SETTINGS, 'DP sits on the top of the foot, between the 1st and 2nd metatarsals; use very light pressure.'],
    measure: ['Systolic pressure: the cuff reading when the DP signal first returns.'],
    normal: [
      'Sharp upstroke; triphasic or biphasic. Classify it the way your lab does.',
      'Pressure close to the PT on the same leg.',
    ],
    mistakes: [
      'Calling the DP absent too quickly: it can be small, slightly off-line, or (in some people) absent from birth. Try the lateral tarsal area and report what you find.',
      'Pushing the probe into the foot, which flattens this superficial artery.',
    ],
    scene: {
      probe: 'linear', depth: 4, annotation: 'RT DP CW', layout: 'spectral', shapes: [],
      spectral: { wave: 'biphasic', peak: 38, beats: 3, fill: 'cw', marks: [{ t: 1.1, label: 'Peak' }] },
      readouts: ['RT DP 136 mmHg', 'Biphasic'],
      callouts: [
        { spec: [1.1], text: 'Sharp systolic peak' },
        { spec: [1.36, -5], text: 'Reverse component, no late forward wave = biphasic' },
        { spec: [0.92, -8.5], text: 'Pressure typed on the image', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'abi-psr-4': {
    view: 'Worksheet: segmental pressures at every cuff level, both legs, with ABI',
    annotate: 'SEGMENTAL PRESSURES',
    onScreen: [
      'Both brachials, then high thigh, low thigh, below-knee, ankle PT and DP for each leg.',
      'ABI for each leg, with the pressures used.',
    ],
    settings: [
      'Four cuffs per leg, each sized to about 40% of the limb\'s circumference.',
      'Listen at the ankle (PT or DP) while you inflate each cuff in turn.',
      'Inflate about 20–30 mmHg past the point where the signal stops.',
    ],
    measure: [
      'ABI = higher ankle pressure (PT or DP) ÷ higher brachial pressure.',
      'Drop between neighbouring cuff levels, and difference between legs at each level.',
    ],
    normal: [
      'High thigh about 30–40 mmHg above the brachial (wide-cuff effect).',
      'No drop of more than 20 mmHg between neighbouring levels.',
      'ABI 1.00–1.40 normal; 0.91–0.99 borderline; 0.90 or less abnormal; over 1.40 noncompressible.',
    ],
    mistakes: [
      'Dividing by the lower brachial, or by the wrong leg\'s ankle.',
      'Missing a high thigh pressure that is LOWER than the brachial: it points to inflow (aortoiliac) level disease.',
      'Reporting an ABI over 1.40 as normal: the arteries did not compress. Get toe pressures.',
    ],
    scene: {
      probe: 'linear', depth: 4, annotation: 'SEGMENTAL PRESSURES', layout: 'table', shapes: [],
      table: {
        title: 'Segmental pressures, mmHg (example)',
        header: ['Level', 'Right', 'Left'],
        rows: [
          ['Brachial', '136', '134'],
          ['High thigh', '168', '122'],
          ['Low thigh', '160', '116'],
          ['Below knee', '150', '110'],
          ['Ankle PT', '142', '96'],
          ['Ankle DP', '138', '92'],
          ['ABI', '1.04', '0.71'],
        ],
      },
      callouts: [
        { row: 0, text: 'Higher brachial (136) is the denominator for both legs' },
        { row: 1, text: 'Left high thigh below brachial: points to inflow disease on the left. Report it.', tone: 'amber' },
        { row: 3, text: 'Compare each level with the one above (>20 mmHg drop) and with the other leg' },
        { row: 6, text: 'ABI = higher ankle ÷ higher brachial: R 142÷136, L 96÷136', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'abi-psr-5': {
    view: 'CW Doppler waveforms at the common femoral, popliteal and ankle arteries, both legs',
    annotate: 'RT CFA / RT POP / RT PT CW (repeat left)',
    onScreen: ['One labelled waveform per site: CFA, popliteal, PT/DP, on each leg.', '3–4 clean beats per trace on the same scale.'],
    settings: [
      'CW probe at 45–60° pointing toward the heart.',
      'Same scale and sweep at each site so shapes can be compared.',
      'CFA just below the groin crease; popliteal behind the knee (patient on side or knee bent).',
    ],
    measure: ['No numbers; classify each waveform: triphasic, biphasic, monophasic or absent.'],
    normal: [
      'Triphasic at every level: sharp peak, brief reverse flow, small forward wave.',
      'A change from triphasic to monophasic between two sites points to disease between them.',
    ],
    mistakes: [
      'Calling a waveform monophasic because the probe angle was poor: adjust until the signal is crisp first.',
      'At the groin, picking up the femoral vein (low, steady flow) instead of the artery.',
      'Different scales at each site, which makes shapes hard to compare.',
    ],
    scene: {
      probe: 'linear', depth: 4, annotation: 'RT CFA CW', layout: 'spectral', shapes: [],
      spectral: { wave: 'triphasic', peak: 80, beats: 3, fill: 'cw' },
      readouts: ['CFA triphasic', 'POP triphasic', 'PT triphasic'],
      callouts: [
        { spec: [0.1], text: 'Forward flow in systole: sharp upstroke' },
        { spec: [1.34, -10], text: 'Brief reverse flow in early diastole' },
        { spec: [1.37], text: 'Small forward wave: triphasic (normal)' },
        { spec: [2.1], text: 'Same scale at CFA, POP and ankle so the shapes compare', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },

  'abi-psr-6': {
    view: 'Pulse volume recording at each cuff level, both legs',
    annotate: 'RT HIGH THIGH / LOW THIGH / CALF / ANKLE PVR',
    onScreen: ['One labelled PVR tracing at each cuff level, on each leg.', 'Same gain at every level so amplitudes can be compared.'],
    settings: [
      'Cuff inflated to about 65 mmHg (or your system\'s set pressure).',
      'Patient still; movement ruins the tracing.',
      'Keep the same gain for all levels and both legs.',
    ],
    measure: ['No numbers; describe the shape (upstroke, peak, notch) and compare amplitudes level to level.'],
    normal: [
      'Sharp upstroke, pointed peak, and a small bump (dicrotic notch) on the way down.',
      'A rounded peak with no notch, or a flat tracing, can suggest disease above that cuff. Report it.',
    ],
    mistakes: [
      'Changing the gain between levels, which fakes an amplitude drop.',
      'Cuff too loose or under-inflated, giving a small tracing.',
      'Recording while the patient moves or talks.',
    ],
    scene: {
      probe: 'linear', depth: 4, annotation: 'RT CALF PVR', layout: 'spectral', shapes: [],
      spectral: { wave: 'pvr', peak: 20, beats: 3, unit: 'mmHg', fill: 'line' },
      readouts: ['Cuff 65 mmHg'],
      callouts: [
        { spec: [1.1], text: 'Sharp upstroke' },
        { spec: [1.17], text: 'Pointed peak' },
        { spec: [1.42], text: 'Dicrotic notch: small bump on the downslope', tone: 'amber' },
        { spec: [2.7], text: 'Gentle downslope back to baseline' },
      ],
    },
    basis: BASIS,
  },

  'abi-psr-7': {
    view: 'Worksheet: toe systolic pressure with the TBI calculated',
    annotate: 'RT TOE ___ / LT TOE ___ mmHg · TBI',
    onScreen: [
      'Toe pressure for each great toe, the brachial used, and the TBI.',
      'The PPG tracing showing the signal returning, if your system records it.',
    ],
    settings: [
      'Small toe cuff on the base of the great toe; PPG sensor on the pad of the toe.',
      'Warm feet first: cold toes read falsely low.',
      'Deflate slowly; pressure = first return of the PPG pulse.',
    ],
    measure: ['TBI = toe pressure ÷ higher brachial pressure.'],
    normal: [
      'TBI above 0.70.',
      'TBI 0.70 or less is abnormal. An absolute toe pressure under 30 mmHg is linked to poor wound healing. Report the absolute pressure too.',
    ],
    mistakes: [
      'Testing a cold foot.',
      'Cuff too wide for the toe, or the sensor not taped flat.',
      'Using the lower brachial pressure.',
    ],
    scene: {
      probe: 'linear', depth: 4, annotation: 'TOE PRESSURES', layout: 'table', shapes: [],
      table: {
        title: 'Toe-brachial index (example)',
        header: ['', 'Right', 'Left'],
        rows: [
          ['Higher brachial', '140', '140'],
          ['Great toe', '106', '26'],
          ['TBI', '0.76', '0.19'],
          ['ABI (same visit)', '>1.40', '>1.40'],
        ],
      },
      callouts: [
        { row: 1, text: 'Left toe under 30 mmHg: report the absolute value', tone: 'amber' },
        { row: 2, text: 'TBI = toe ÷ higher brachial; 0.70 or less is abnormal', tone: 'amber' },
        { row: 3, text: 'Noncompressible ankles are why toes were done' },
      ],
    },
    basis: 'TBI ≤0.70 abnormal per the 2016 ACC/AHA PAD guideline; toe pressure technique per IAC vascular testing standards. Follow your department\'s protocol.',
  },
};
