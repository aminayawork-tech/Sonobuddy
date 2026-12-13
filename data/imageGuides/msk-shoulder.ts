import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Shoulder ultrasound (rotator cuff). High-frequency linear probe, patient
 * seated. Long-axis cuff views: proximal (medial) on screen left, insertion on
 * the greater tuberosity on screen right. Screen orientation for transverse
 * views varies between labs; the pictures label the structures instead.
 */

const side = (s: Shape, sd?: 'L' | 'R'): Shape => (sd ? { ...s, side: sd } : s);
const sides = (arr: Shape[], sd?: 'L' | 'R') => arr.map((s) => side(s, sd));
const BG = { echo: 0.3, texture: 'coarse' as const };

/** Points on a circle arc. Angles in degrees; -90 = straight up on screen. */
function arc(c: Pt, r: number, a0: number, a1: number, n = 14): Pt[] {
  const p: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    p.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
  }
  return p;
}
/** Curved band between radii r0 < r1 (e.g. a tendon wrapped over the humeral head). */
const band = (c: Pt, r0: number, r1: number, a0: number, a1: number): Pt[] => [...arc(c, r1, a0, a1), ...arc(c, r0, a1, a0)];

const skin: Shape[] = [
  { kind: 'layer', top: 0, bottom: 0.08, echo: 1.0 },
  { kind: 'layer', top: 0.08, bottom: 0.3, echo: 0.28, texture: 'coarse' },
];
/** Bright bone surface with a full shadow behind it. */
const cortex = (pts: Pt[], sd?: 'L' | 'R'): Shape => side({ kind: 'tube', pts, radius: 0.055, echo: 1.35, shadow: 0.96 }, sd);
/** Hypoechoic hyaline cartilage over the humeral head. */
const cartilage = (pts: Pt[], sd?: 'L' | 'R'): Shape => side({ kind: 'tube', pts, radius: 0.05, echo: 0.05 }, sd);
const shift = (pts: Pt[], dy: number): Pt[] => pts.map(([x, y]) => [x, y + dy]);

// ── Supraspinatus long axis geometry (shared by several views) ───────────────
const HEAD: Pt[] = [[-2.3, 2.3], [-1.6, 1.98], [-0.8, 1.78], [0.1, 1.7], [0.8, 1.7], [1.35, 1.76], [1.7, 1.92], [1.95, 2.25], [2.3, 2.7]];
const CART: Pt[] = [[-2.3, 2.2], [-1.6, 1.88], [-0.8, 1.68], [-0.2, 1.62]];
const SST_TOP: Pt[] = [[-2.3, 1.2], [-1.2, 1.04], [0, 0.98], [0.85, 1.04], [1.4, 1.27], [1.78, 1.72]];
const SST_BOTTOM: Pt[] = [[1.78, 1.82], [1.3, 1.68], [0.5, 1.62], [-0.2, 1.56], [-0.8, 1.62], [-1.6, 1.82], [-2.3, 2.13]];
const DELT_BOTTOM: Pt[] = [[-2.3, 1.08], [-1.2, 0.92], [0, 0.86], [0.85, 0.92], [1.4, 1.15], [1.78, 1.6], [2.0, 2.1], [2.3, 2.55]];

/** Deltoid, bursa (dark line between bright fat lines), supraspinatus beak, cartilage, humeral head. */
function sstLong(sd?: 'L' | 'R', o: { tendon?: boolean } = {}): Shape[] {
  const s: Shape[] = [
    ...skin,
    { kind: 'layer', top: 0.3, bottom: DELT_BOTTOM, echo: 0.2, texture: 'striated', grain: 4 },
  ];
  if (o.tendon !== false) {
    s.push(
      { kind: 'poly', poly: [...SST_TOP, ...SST_BOTTOM], echo: 0.98, texture: 'fibrillar', grain: 7 },
      { kind: 'tube', pts: shift(SST_TOP.slice(0, 5), -0.1), radius: 0.022, echo: 0.95 },
      { kind: 'tube', pts: shift(SST_TOP.slice(0, 5), -0.055), radius: 0.022, echo: 0.04 },
      { kind: 'tube', pts: shift(SST_TOP.slice(0, 5), -0.012), radius: 0.018, echo: 0.9 },
    );
  }
  s.push(cartilage(CART), cortex(HEAD));
  return sides(s, sd);
}

/** Humeral head in the transverse (short-axis) cuff view. */
const HC: Pt = [0, 4.7];
function sstShort(sd?: 'L' | 'R', o: { gap?: [number, number] } = {}): Shape[] {
  const tendon: Shape[] = o.gap
    ? [
        { kind: 'poly', poly: band(HC, 3.08, 3.62, -116, o.gap[0]), echo: 0.75, texture: 'fine' },
        { kind: 'poly', poly: band(HC, 3.08, 3.62, o.gap[1], -42), echo: 0.75, texture: 'fine' },
      ]
    : [{ kind: 'poly', poly: band(HC, 3.08, 3.62, -116, -42), echo: 0.75, texture: 'fine' }];
  const s: Shape[] = [
    ...skin,
    { kind: 'layer', top: 0.3, bottom: arc(HC, 3.74, -145, -35, 20), echo: 0.2, texture: 'striated', grain: 0 },
    ...tendon,
    { kind: 'tube', pts: arc(HC, 3.68, -125, -40), radius: 0.022, echo: 0.95 },
    { kind: 'ellipse', c: [-1.95, 1.75], r: [0.27, 0.22], echo: 0.8, texture: 'fine' },
    cartilage(arc(HC, 3.03, -140, -40)),
    cortex(arc(HC, 2.97, -145, -35, 20)),
  ];
  return sides(s, sd);
}

const MSK_SETTINGS = [
  'MSK preset, linear probe 12–15 MHz (or higher if available).',
  'Depth about 3 cm so the bone surface sits in the lower third of the image.',
  'Focus at the tendon.',
];
const ANISO = 'Anisotropy: a tendon looks falsely dark when the beam is not at 90° to its fibres. Heel-toe or tilt until it turns bright before calling anything abnormal.';
const BASIS = 'Follows the AIUM/ACR practice parameter for musculoskeletal ultrasound and standard shoulder technique (ESSR guidelines). Follow your department\'s protocol.';

export const MSK_SHOULDER_GUIDES: Record<string, ImageGuide> = {
  'msk-shoulder-1': {
    view: 'Transverse over the front of the shoulder, at the bicipital groove',
    annotate: 'RT SHOULDER BICEPS TRV',
    onScreen: [
      'The bony groove between the greater and lesser tuberosities.',
      'The biceps tendon as a bright oval sitting in the groove.',
      'Any fluid around the tendon.',
    ],
    settings: [
      ...MSK_SETTINGS,
      'Arm at the side, elbow bent 90°, palm up, hand resting on the thigh.',
      'Tilt the probe until the tendon is bright: it is very prone to anisotropy here.',
    ],
    normal: ['Bright oval tendon in the groove ("an egg in a cup"), with little or no fluid around it.', 'A thin rim of fluid can be normal joint fluid tracking down the sheath.'],
    mistakes: [
      'Calling a dark tendon abnormal without tilting the probe first (anisotropy).',
      'Not checking that the tendon stays in the groove when the arm rotates out (dynamic test).',
      'An empty groove can suggest a dislocated or ruptured tendon. Look medially, then report it.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3, width: 4, annotation: 'RT BICEPS TRV',
      shapes: [
        ...skin,
        { kind: 'layer', top: 0.3, bottom: [[-2, 1.05], [-1, 0.95], [0, 0.92], [1, 0.97], [2, 1.12]], echo: 0.2, texture: 'striated', grain: 0 },
        { kind: 'ellipse', c: [0, 1.45], r: [0.34, 0.26], echo: 0.85, texture: 'fine' },
        { kind: 'tube', pts: [[-0.85, 1.08], [0, 1.1], [0.85, 1.08]], radius: 0.022, echo: 0.9 },
        cortex([[-2.1, 1.32], [-1.4, 1.12], [-0.8, 1.12], [-0.52, 1.35], [-0.4, 1.72], [0, 1.82], [0.4, 1.72], [0.52, 1.35], [0.8, 1.14], [1.4, 1.2], [2.1, 1.42]]),
      ],
      callouts: [
        { at: [0, 1.45], text: 'Biceps tendon: bright oval in the groove' },
        { at: [-1.2, 1.3], text: 'Greater tuberosity (lateral side)' },
        { at: [1.2, 1.38], text: 'Lesser tuberosity (medial side)' },
        { at: [-1.2, 0.62], text: 'Deltoid muscle' },
        { at: [0.6, 1.0], text: 'Ligament roof over the groove' },
        { at: [0.33, 1.65], text: 'Dark rim of fluid > a thin line: report', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'msk-shoulder-2': {
    view: 'Long axis of the biceps tendon, turned 90° from the groove view',
    annotate: 'RT SHOULDER BICEPS LONG',
    onScreen: ['The biceps tendon as a straight bright band of parallel lines, over the bright humeral shaft.'],
    settings: [...MSK_SETTINGS, 'Press a little harder on the lower end of the probe (heel-toe) so the beam meets the tendon at 90°.'],
    normal: ['Straight, even thickness, tightly packed bright parallel fibres (fibrillar pattern) along its whole length.'],
    mistakes: [
      ANISO,
      'Showing only a short segment. Follow the tendon down to where it meets the muscle.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3, width: 4.5, annotation: 'RT BICEPS LONG',
      shapes: [
        ...skin,
        { kind: 'layer', top: 0.3, bottom: [[-2.3, 1.0], [2.3, 1.1]], echo: 0.2, texture: 'striated', grain: 2 },
        { kind: 'poly', poly: [[-2.3, 1.1], [2.3, 1.2], [2.3, 1.58], [-2.3, 1.48]], echo: 0.98, texture: 'fibrillar', grain: 1.3 },
        { kind: 'tube', pts: [[-2.3, 1.06], [2.3, 1.16]], radius: 0.02, echo: 0.9 },
        cortex([[-2.3, 1.8], [2.3, 1.9]]),
      ],
      callouts: [
        { at: [-0.5, 1.33], text: 'Biceps tendon: bright parallel fibres' },
        { at: [1.2, 0.6], text: 'Deltoid muscle' },
        { at: [-1.5, 1.82], text: 'Humeral shaft: bright line, shadow below' },
        { at: [1.6, 1.38], text: 'Fibres stay bright end to end: probe is at 90°', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'msk-shoulder-3': {
    view: 'Long axis of the subscapularis tendon at the lesser tuberosity (transverse probe over the front of the shoulder)',
    annotate: 'RT SHOULDER SUBSCAP LONG',
    onScreen: [
      'The subscapularis tendon running from medial to its insertion on the lesser tuberosity.',
      'The biceps tendon in the groove just lateral to it, as a landmark.',
    ],
    settings: [
      ...MSK_SETTINGS,
      'Elbow at the side, bent 90°, then rotate the forearm outward (external rotation): this pulls the tendon out from under the coracoid.',
      'Image it in short axis too (probe turned 90°), and repeat while the arm rotates.',
    ],
    normal: [
      'A bright, fibrillar tendon that tapers onto the lesser tuberosity, with an even convex top surface.',
      'Dark muscle bands can run into the tendon medially; that layered look is normal.',
    ],
    mistakes: [
      'Scanning with the arm in neutral, where most of the tendon hides under the coracoid.',
      'Missing a tear at the upper edge, next to the biceps. Sweep up to the top of the tendon.',
      ANISO,
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3, width: 4.5, annotation: 'RT SUBSCAP LONG',
      shapes: [
        ...skin,
        { kind: 'layer', top: 0.3, bottom: [[-2.3, 0.95], [0, 0.95], [1.2, 1.05], [1.6, 1.2], [2.3, 1.15]], echo: 0.2, texture: 'striated', grain: 2 },
        {
          kind: 'poly', echo: 0.98, texture: 'fibrillar', grain: 10,
          poly: [[-2.3, 1.02], [-0.6, 1.02], [0.6, 1.08], [1.15, 1.18], [1.42, 1.28], [1.2, 1.36], [0.5, 1.54], [-0.6, 1.78], [-2.3, 2.12]],
        },
        { kind: 'tube', pts: [[-2.3, 1.45], [-1.2, 1.4], [-0.5, 1.38]], radius: 0.05, echo: 0.2 },
        { kind: 'tube', pts: [[-2.3, 1.78], [-1.3, 1.62], [-0.7, 1.58]], radius: 0.045, echo: 0.2 },
        { kind: 'ellipse', c: [1.95, 1.48], r: [0.25, 0.2], echo: 0.8, texture: 'fine' },
        cartilage([[-2.3, 2.17], [-1.0, 1.86], [0.0, 1.66]]),
        cortex([[-2.3, 2.24], [-1.0, 1.93], [0.3, 1.66], [1.0, 1.45], [1.45, 1.36], [1.65, 1.5], [1.8, 1.75], [2.1, 1.78], [2.3, 1.62]]),
      ],
      callouts: [
        { at: [-0.3, 1.3], text: 'Subscapularis tendon: bright fibres' },
        { at: [1.42, 1.36], text: 'Insertion on the lesser tuberosity', tone: 'amber' },
        { at: [1.95, 1.48], text: 'Biceps tendon in the groove (lateral)' },
        { at: [-1.7, 1.55], text: 'Dark muscle bands within the tendon: normal' },
        { at: [-1.0, 0.62], text: 'Deltoid muscle' },
      ],
    },
    basis: BASIS,
  },
  'msk-shoulder-4': {
    view: 'Long axis of the supraspinatus, modified Crass position',
    annotate: 'RT SHOULDER SUPRA LONG',
    onScreen: [
      'The supraspinatus "bird\'s beak" tapering onto the greater tuberosity footprint.',
      'Deltoid on top, the bursa as a thin dark line between them, cartilage and humeral head below.',
      'Thickness caliper at the critical zone, about 1 cm from the insertion.',
    ],
    settings: [
      ...MSK_SETTINGS,
      'Modified Crass: palm on the back pocket, elbow pointing backward. This brings the tendon out from under the acromion.',
      'Probe angled about halfway between sagittal and coronal, along the tendon fibres.',
    ],
    measure: ['Thickness at the critical zone: top of the tendon (under the bursa) to the top of the cartilage. Compare with the other side if asked.'],
    normal: [
      'Bright fibrillar beak with a smooth, convex top surface, inserting cleanly on the footprint.',
      'Bursa: only a thin dark line between two bright fat lines.',
    ],
    mistakes: [
      ANISO + ' The curved insertion is where this happens most.',
      'Not showing the insertion: most tears start at the footprint and critical zone.',
      'A flat or dipping top surface, or a dark gap through the tendon, can suggest a tear. Image it in both planes and report it.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3, width: 4.5, annotation: 'RT SUPRA LONG',
      shapes: sstLong(),
      calipers: [{ a: [0.6, 1.0], b: [0.6, 1.6] }],
      readouts: ['Supra 6.0 mm'],
      callouts: [
        { at: [-1.2, 0.6], text: 'Deltoid muscle' },
        { at: [-1.0, 0.97], text: 'Bursa: thin dark line between bright fat' },
        { at: [-0.6, 1.3], text: 'Supraspinatus: bright fibrillar "beak"' },
        { at: [1.55, 1.68], text: 'Insertion on the greater tuberosity footprint' },
        { at: [-1.6, 1.88], text: 'Cartilage: dark band over the humeral head' },
        { at: [0.6, 1.6], text: 'Critical zone ~1 cm from the insertion: thickness', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'msk-shoulder-5': {
    view: 'Short axis of the supraspinatus at the critical zone (probe turned 90°)',
    annotate: 'RT SHOULDER SUPRA TRV',
    onScreen: [
      'The cuff draped over the round humeral head like a tyre on a wheel.',
      'The intra-articular biceps tendon at the front edge, as a landmark.',
      'Thickness caliper at the middle of the tendon.',
    ],
    settings: [...MSK_SETTINGS, 'Same modified Crass position. Sweep from the front (biceps) to the back of the tendon.'],
    measure: ['Thickness: top of the tendon to the top of the cartilage, at right angles to the bone.'],
    normal: ['Even thickness and brightness across the whole width, with a convex top surface.', 'Cartilage is a thin, even dark band over a smooth bright bone line.'],
    mistakes: [
      'Calling the dark cartilage band a tear: it sits under the tendon and follows the bone exactly.',
      'Sweeping only the middle of the tendon. Tears often start at the front edge, next to the biceps.',
      ANISO,
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3, width: 4.5, annotation: 'RT SUPRA TRV',
      shapes: sstShort(),
      calipers: [{ a: [0.3, 1.1], b: [0.3, 1.63] }],
      readouts: ['Supra 5.4 mm'],
      callouts: [
        { at: [-0.5, 1.35], text: 'Supraspinatus in short axis: even band' },
        { at: [-1.95, 1.75], text: 'Biceps tendon: front edge landmark' },
        { at: [1.2, 1.9], text: 'Cartilage over the humeral head' },
        { at: [-1.0, 0.6], text: 'Deltoid muscle' },
        { at: [0.3, 1.1], text: 'Thickness: tendon top to cartilage', tone: 'amber' },
      ],
    },
    basis: BASIS,
  },
  'msk-shoulder-6': {
    view: 'Long axis of the infraspinatus from the back of the shoulder',
    annotate: 'RT SHOULDER INFRA LONG',
    onScreen: [
      'The infraspinatus muscle becoming tendon and inserting on the back (posterior facet) of the greater tuberosity.',
      'The humeral head below.',
    ],
    settings: [
      ...MSK_SETTINGS,
      'Hand on the opposite shoulder (arm across the chest) to stretch the tendon.',
      'Probe just below the spine of the scapula, along the tendon.',
      'A bit more depth: the deltoid is thicker at the back.',
    ],
    normal: ['Dark, striated muscle that turns into a bright fibrillar tendon and tapers onto the bone.', 'No fluid between the tendon and the deltoid.'],
    mistakes: [
      'Imaging the teres minor (lower) and labelling it infraspinatus. The infraspinatus sits just below the scapular spine.',
      ANISO,
    ],
    scene: {
      probe: 'linear', background: BG, depth: 3.4, width: 4.5, annotation: 'RT INFRA LONG',
      shapes: [
        ...skin,
        { kind: 'layer', top: 0.3, bottom: shift(DELT_BOTTOM, 0.25), echo: 0.2, texture: 'striated', grain: 4 },
        { kind: 'poly', poly: [...shift(SST_TOP, 0.25), ...shift(SST_BOTTOM, 0.25)], echo: 0.98, texture: 'fibrillar', grain: 7 },
        { kind: 'poly', poly: [[-2.3, 1.42], [-1.2, 1.27], [-0.6, 1.24], [-0.6, 1.83], [-1.6, 2.06], [-2.3, 2.37]], echo: 0.2, texture: 'striated', grain: 9 },
        { kind: 'tube', pts: shift(SST_TOP.slice(0, 5), 0.18), radius: 0.02, echo: 0.9 },
        cartilage(shift(CART, 0.25)),
        cortex(shift(HEAD, 0.25)),
      ],
      callouts: [
        { at: [-1.6, 1.75], text: 'Infraspinatus muscle (dark, striated)' },
        { at: [0.3, 1.5], text: 'Tendon: bright fibrillar' },
        { at: [1.55, 1.93], text: 'Insertion: back of the greater tuberosity', tone: 'amber' },
        { at: [-1.0, 0.7], text: 'Deltoid (thicker at the back)' },
        { at: [0.4, 2.2], text: 'Humeral head' },
      ],
    },
    basis: BASIS,
  },
  'msk-shoulder-7': {
    view: 'Long axis over the supraspinatus, showing the subacromial-subdeltoid bursa',
    annotate: 'RT SHOULDER SASD BURSA',
    onScreen: [
      'The bursa between the deltoid and the supraspinatus, in the same plane as the supraspinatus long axis.',
      'If fluid is present: one image with an AP caliper at its thickest.',
    ],
    settings: [
      ...MSK_SETTINGS,
      'Very light pressure: the probe easily pushes bursal fluid out of view.',
      'Sweep the bursa front to back and out to the side; fluid collects in the most dependent part.',
    ],
    measure: ['Bursal fluid: AP thickness at the thickest point, from the deltoid fat line to the tendon fat line.'],
    normal: [
      'Only a thin dark line between two bright fat lines, about 2 mm or less (the cut-off this app\'s protocol uses).',
      'Follow your department\'s cut-off.',
    ],
    mistakes: [
      'Pressing hard and squeezing the fluid away.',
      'Measuring the bright fat lines as part of the fluid.',
      'Fluid in the bursa together with a gap in the tendon can suggest a full-thickness tear. Check the tendon and report both.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 2.4, width: 3, annotation: 'RT SASD BURSA', layout: 'dual', dualLabels: ['Normal: thin line', 'Bursal fluid'],
      shapes: [
        ...sstLong(),
        { kind: 'poly', poly: [[-1.8, 0.95], [-0.8, 0.82], [0, 0.76], [0.8, 0.82], [1.4, 1.1], [1.25, 1.18], [0.8, 1.0], [0, 0.96], [-0.8, 1.01], [-1.8, 1.12]], echo: 0.02, texture: 'fluid', side: 'R' },
      ],
      calipers: [{ a: [0, 0.76], b: [0, 0.96], side: 'R' }],
      readouts: ['Bursal fluid 2 mm'],
      callouts: [
        { at: [0.4, 0.97], text: 'Bursa: thin dark line between bright fat lines', side: 'L' },
        { at: [-0.4, 1.3], text: 'Supraspinatus', side: 'L' },
        { at: [-0.8, 0.55], text: 'Deltoid', side: 'L' },
        { at: [0, 0.76], text: 'Fluid: AP caliper at its thickest', tone: 'amber', side: 'R' },
        { at: [-0.9, 0.9], text: 'Dark fluid lens, deltoid lifted', side: 'R' },
      ],
    },
    basis: BASIS,
  },
  'msk-shoulder-8': {
    view: 'Coronal (transverse) over the acromioclavicular joint',
    annotate: 'RT AC JOINT',
    onScreen: ['The end of the clavicle and the acromion as two bright bone lines, with the joint gap between them and the capsule over the top.'],
    settings: [
      'Linear probe; shallow depth (2–3 cm), focus at the bone surface.',
      'Feel for the joint with your finger at the end of the clavicle, then place the probe across it.',
      'Arm at the side; add a dynamic view with the arm across the chest if your lab does.',
    ],
    measure: ['Measure the joint gap or capsule bulge only if your protocol asks.'],
    normal: ['Two smooth bright bone ends at about the same level, a small dark gap between them, and a thin capsule line that does not bulge.'],
    mistakes: [
      'Placing the probe too far lateral or medial so only one bone shows.',
      'Too much depth: the joint is only a few millimetres under the skin.',
      'Bone spurs, a bulging capsule, or one bone end stepped down can suggest arthritis or injury. Report what you see.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 2.2, width: 3.6, annotation: 'RT AC JOINT',
      shapes: [
        { kind: 'layer', top: 0, bottom: 0.08, echo: 1.0 },
        { kind: 'layer', top: 0.08, bottom: 0.45, echo: 0.26, texture: 'coarse' },
        { kind: 'poly', poly: [[-0.24, 0.92], [0.24, 0.92], [0.16, 1.12], [-0.16, 1.12]], echo: 0.1, texture: 'fine' },
        { kind: 'tube', pts: [[-1.0, 0.92], [-0.5, 0.82], [0, 0.8], [0.5, 0.82], [1.0, 0.92]], radius: 0.03, echo: 0.9 },
        { kind: 'layer', top: 0.45, bottom: [[-1.8, 0.85], [-0.5, 0.78], [0, 0.76], [0.5, 0.78], [1.8, 0.85]], echo: 0.2, texture: 'striated', grain: 0 },
        cortex([[-1.8, 1.02], [-0.6, 0.96], [-0.3, 0.98], [-0.2, 1.08]]),
        cortex([[0.2, 1.08], [0.3, 0.98], [0.6, 0.96], [1.8, 1.0]]),
      ],
      callouts: [
        { at: [-1.1, 0.99], text: 'Clavicle (end): bright line + shadow' },
        { at: [1.1, 0.98], text: 'Acromion: bright line + shadow' },
        { at: [0, 1.4], text: 'Joint gap (sound passes through, no shadow)' },
        { at: [0.55, 0.82], text: 'Capsule: thin line, should not bulge', tone: 'amber' },
        { at: [-1.2, 0.25], text: 'Skin and fat: the joint is shallow' },
      ],
    },
    basis: BASIS,
  },
  'msk-shoulder-9': {
    view: 'The tear in long axis (retraction) and short axis (width)',
    annotate: 'RT SHOULDER SUPRA LONG / TRV TEAR',
    onScreen: [
      'Long axis: the gap, the torn tendon edge, and the empty footprint, with a retraction caliper.',
      'Short axis: the gap across the tendon, with a width caliper.',
      'Say whether it goes through the full thickness or only part of it.',
    ],
    settings: [
      ...MSK_SETTINGS,
      'Light pressure, then gentle compression: a tear fills with fluid or the deltoid dips into it.',
      'Tilt (heel-toe) first to make sure the dark area is not anisotropy.',
    ],
    measure: [
      'Retraction (long axis): from the edge of the footprint (greater tuberosity) to the torn tendon end.',
      'Width (short axis): from one edge of the gap to the other, front to back.',
      'For partial tears: depth of the gap and which surface it involves (bursal or joint side).',
    ],
    normal: ['Not applicable. Normal tendon: continuous bright fibres to the footprint with a convex top.'],
    mistakes: [
      'Calling anisotropy a tear: a true tear stays dark at every probe angle and shows in both planes.',
      'Measuring retraction from the wrong point. Start at the footprint, not at the edge of the image.',
      'Only one plane: tears need both length (retraction) and width.',
    ],
    scene: {
      probe: 'linear', background: BG, depth: 2.6, width: 4, annotation: 'RT SUPRA TEAR', layout: 'dual', dualLabels: ['Long axis (retraction)', 'Short axis (width)'],
      shapes: [
        // long axis: retracted stump, fluid-filled gap, deltoid sagging into it
        ...sides([
          ...skin,
          { kind: 'layer', top: 0.3, bottom: [[-2.3, 1.08], [-1.2, 0.92], [-0.2, 0.9], [0.3, 1.18], [1.0, 1.3], [1.5, 1.45], [1.8, 1.65], [2.0, 2.1], [2.3, 2.55]], echo: 0.2, texture: 'striated', grain: 4 },
          { kind: 'poly', poly: [[-2.3, 1.2], [-1.2, 1.04], [-0.35, 1.0], [-0.1, 1.15], [-0.05, 1.35], [-0.2, 1.58], [-0.8, 1.62], [-1.6, 1.82], [-2.3, 2.13]], echo: 0.98, texture: 'fibrillar', grain: 7 },
          { kind: 'poly', poly: [[-0.15, 1.0], [0.3, 1.2], [1.0, 1.32], [1.5, 1.47], [1.8, 1.68], [1.7, 1.76], [1.3, 1.68], [0.5, 1.6], [-0.15, 1.6]], echo: 0.03, texture: 'fluid' },
          { kind: 'tube', pts: [[-0.1, 1.6], [0.5, 1.62], [1.3, 1.7]], radius: 0.022, echo: 1.2 },
          cartilage(CART), cortex(HEAD),
        ], 'L'),
        // short axis: gap across the tendon filled with fluid
        ...sstShort('R', { gap: [-90, -68] }),
        { kind: 'poly', poly: band(HC, 3.08, 3.62, -90, -68), echo: 0.03, texture: 'fluid', side: 'R' },
      ],
      calipers: [
        { a: [-0.05, 1.3], b: [1.72, 1.6], side: 'L' },
        { a: [0.0, 1.35], b: [1.25, 1.59], side: 'R' },
      ],
      readouts: ['Retraction 1.8 cm · width 1.3 cm'],
      callouts: [
        { at: [-0.9, 1.3], text: 'Torn tendon, pulled back (retracted)', side: 'L' },
        { at: [0.75, 1.45], text: 'Dark fluid-filled gap; deltoid sags in', tone: 'amber', side: 'L' },
        { at: [1.72, 1.6], text: 'Empty footprint: start the retraction caliper here', tone: 'amber', side: 'L' },
        { at: [0.62, 1.15], text: 'Width: gap across the tendon', tone: 'amber', side: 'R' },
        { at: [-1.0, 1.55], text: 'Intact tendon either side', side: 'R' },
      ],
    },
    basis: BASIS,
  },
};
