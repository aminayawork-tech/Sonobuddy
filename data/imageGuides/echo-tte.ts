import type { ImageGuide } from './types';
import type { Pt, Shape } from '@/components/imageGuide/engine';

/*
 * Transthoracic echo. Phased array, sector apex at the top of the screen.
 * Standard echo orientation: index marker on screen right. Teaching sketches.
 */

const ASE = 'ASE/EACVI chamber quantification (2015) and ASE echo practice. Follow your department\'s protocol.';
const ASE_DD = 'ASE/EACVI diastolic function guideline (2016). Follow your department\'s protocol.';
const ASE_AS = 'ASE/EACVI valve stenosis guidance (2017). Follow your department\'s protocol.';
const ASE_RH = 'ASE right heart guideline (Rudski 2010). Follow your department\'s protocol.';

const BG = { echo: 0.13, texture: 'coarse' as const };
const MYO = 0.5;
const BLOOD = 0.03;

type Side = 'L' | 'R' | undefined;
type Flow = Shape['flow'];

const chest = (b = 1.0): Shape[] => [{ kind: 'layer', top: 0, bottom: b, echo: 0.5, texture: 'coarse' }];
const cav = (c: Pt, r: Pt, rot = 0, side?: Side, flow?: Flow): Shape => ({ kind: 'ellipse', c, r, rot, echo: BLOOD, texture: 'fluid', side, flow });
const cavPoly = (poly: Pt[], side?: Side, flow?: Flow): Shape => ({ kind: 'poly', poly, echo: BLOOD, texture: 'fluid', side, flow });
const bloodTube = (pts: Pt[], radius: number | number[], side?: Side, flow?: Flow): Shape => ({ kind: 'tube', pts, radius, echo: BLOOD, texture: 'fluid', side, flow });
const leaflet = (pts: Pt[], side?: Side, r = 0.08): Shape => ({ kind: 'tube', pts, radius: r, echo: 1.0, side });

const ECHO_SETTINGS = [
  'Cardiac preset, phased array; ECG leads on so frames can be timed.',
  'Depth so the whole view fits with a little room below the deepest structure.',
  'Narrow the sector or zoom when measuring to raise the frame rate.',
];

// ── PLAX ─────────────────────────────────────────────────────────────────────
function plax(dx = 0): Shape[] {
  const m = (p: Pt): Pt => [p[0] + dx, p[1]];
  return [
    ...chest(1.0),
    { kind: 'poly', poly: [[-10, 1.0], [8, 1.0], [8, 10.4], [3.5, 10.4], [1.5, 9.9], [-2, 9.6], [-10, 10.2]].map((p) => m(p as Pt)), echo: MYO, texture: 'fine' },
    cav(m([-1.0, 2.7]), [4.4, 0.8], -6),                         // RV
    cav(m([-3.0, 6.7]), [4.4, 1.95], -6),                        // LV
    cav(m([2.7, 8.6]), [2.2, 1.4], -4),                          // LA
    { kind: 'ellipse', c: m([2.7, 4.9]), r: [2.6, 1.45], rot: -6, echo: BLOOD, texture: 'fluid', wall: { echo: 0.9, width: 0.15 } }, // aortic root
    bloodTube([m([-1.4, 5.9]), m([0.6, 5.3])], 0.9),            // LVOT
    bloodTube([m([-0.8, 7.6]), m([1.0, 8.2])], 0.75),           // mitral inflow
    leaflet([m([0.55, 4.5]), m([1.05, 5.2])]),                   // AV cusps (closed)
    leaflet([m([0.55, 6.0]), m([1.05, 5.2])]),
    leaflet([m([0.6, 6.5]), m([-0.6, 6.95]), m([-1.8, 6.8])]),   // anterior MV leaflet
    leaflet([m([1.2, 9.1]), m([0.0, 8.75]), m([-0.6, 8.4])]),     // posterior MV leaflet
    { kind: 'tube', pts: [[-10, 10.3], [-2, 9.75], [1.5, 10.05], [3.5, 10.5], [8, 10.5]].map((p) => m(p as Pt)), radius: 0.13, echo: 1.3 }, // pericardium
    { kind: 'ellipse', c: m([0.9, 11.4]), r: [0.85, 0.85], echo: BLOOD, texture: 'fluid', wall: { echo: 0.9, width: 0.12 } }, // descending aorta
  ];
}

// ── A4C / A2C / A5C ──────────────────────────────────────────────────────────
const A4C_LV: Pt[] = [[0.6, 2.0], [1.7, 2.4], [3.0, 3.9], [4.0, 6.2], [4.4, 8.6], [4.5, 10.6], [0.5, 10.9], [0.0, 8.6], [-0.3, 6.1], [-0.2, 4.1], [0.1, 2.6]];
const A4C_RV: Pt[] = [[-1.3, 4.1], [-1.3, 6.1], [-1.1, 8.5], [-0.6, 10.4], [-3.4, 10.3], [-3.7, 8.2], [-3.2, 6.0], [-2.3, 4.6]];
const A2C_LV: Pt[] = [[0.4, 2.0], [1.5, 2.4], [2.8, 4.0], [3.5, 6.5], [3.7, 9.0], [3.5, 10.9], [-0.9, 10.9], [-1.4, 9.0], [-1.3, 6.5], [-0.8, 4.0], [-0.2, 2.4]];

function heartEnvelope(poly: Pt[], side?: Side): Shape {
  return { kind: 'poly', poly, echo: 0.48, texture: 'fine', wall: { echo: 1.05, width: 0.18 }, side };
}

function a4c(o: { side?: Side; flow?: boolean; a5c?: boolean } = {}): Shape[] {
  const s = o.side;
  const f: Flow = o.flow ? { dir: 1 } : undefined;
  const out: Shape[] = [
    ...chest(1.0).map((x) => ({ ...x, side: s })),
    heartEnvelope([[0.6, 1.2], [2.0, 1.5], [4.4, 3.6], [5.5, 6.5], [5.7, 11], [5.4, 14.5], [3.5, 15.6], [-3.6, 15.4], [-4.6, 13.5], [-5.0, 10], [-5.0, 7.5], [-3.8, 4.6], [-1.6, 2.6], [-0.2, 1.3]], s),
    cavPoly(A4C_LV, s),
    cavPoly(A4C_RV, s),
    cav([2.5, 13.1], [2.0, 1.95], 0, s),     // LA
    cav([-2.0, 12.8], [1.75, 1.9], 0, s),    // RA
    bloodTube([[2.5, 10.2], [2.5, 11.6]], 1.6, s),
    bloodTube([[-2.0, 10.0], [-2.0, 11.3]], 1.25, s),
  ];
  if (f) {
    out.push(
      bloodTube([[2.5, 12.0], [2.45, 10.6], [2.3, 8.4]], [1.1, 0.95, 0.6], s, f),
      bloodTube([[-2.0, 11.8], [-2.0, 10.4], [-2.1, 8.6]], [0.9, 0.8, 0.5], s, f),
    );
  }
  if (o.a5c) {
    out.push(
      bloodTube([[0.9, 7.6], [0.5, 10.6], [0.2, 14.2]], [0.95, 1.0, 1.25], s),
      leaflet([[-0.4, 10.7], [-0.75, 14.2]], s, 0.1),
      leaflet([[1.45, 10.7], [1.25, 14.2]], s, 0.1),
      leaflet([[-0.35, 10.6], [-0.1, 11.6]], s, 0.06),   // open AV cusps (systole)
      leaflet([[1.35, 10.6], [1.1, 11.6]], s, 0.06),
    );
  }
  out.push(
    leaflet([[0.6, 10.9], [1.2, 9.3]], s),    // anterior MV leaflet (open)
    leaflet([[4.4, 10.7], [3.8, 9.5]], s),    // posterior MV leaflet
    leaflet([[-0.7, 10.4], [-1.2, 9.0]], s),  // septal TV leaflet
    leaflet([[-3.3, 10.3], [-3.0, 8.9]], s),  // anterior TV leaflet
  );
  return out;
}

function a2c(side?: Side): Shape[] {
  return [
    ...chest(1.0).map((x) => ({ ...x, side })),
    heartEnvelope([[0.4, 1.2], [1.6, 1.5], [3.8, 3.6], [4.6, 6.5], [4.8, 10.5], [4.4, 14.6], [2.5, 15.6], [-1.2, 15.4], [-2.6, 13.6], [-2.6, 10.5], [-2.4, 6.5], [-1.6, 3.6], [-0.6, 1.5]], side),
    cavPoly(A2C_LV, side),
    cav([1.3, 13.1], [2.1, 2.0], 0, side),
    bloodTube([[1.2, 10.4], [1.2, 11.6]], 1.7, side),
    cav([4.0, 11.7], [0.65, 0.38], -30, side),   // LA appendage
    leaflet([[-0.8, 10.9], [-0.2, 9.4]], side),
    leaflet([[3.4, 10.9], [2.7, 9.5]], side),
  ];
}

const mv = (pts: Pt[], dx: number): Pt[] => pts.map(([x, y]) => [x + dx, y]);
/** Move a set of shapes sideways (to centre the LV in a narrow sector). */
const shift = (shapes: Shape[], dx: number): Shape[] => shapes.map((sh) => ({
  ...sh,
  ...(sh.c ? { c: [sh.c[0] + dx, sh.c[1]] as Pt } : {}),
  ...(sh.pts ? { pts: mv(sh.pts, dx) } : {}),
  ...(sh.poly ? { poly: mv(sh.poly, dx) } : {}),
}));

/** End-systolic trace: LV shrinks toward its long axis and the base moves toward the apex. */
const esTrace = (lv: Pt[], cx: number): Pt[] => lv.map(([x, y]) => [cx + (x - cx) * 0.68, 2.3 + (y - 2.3) * 0.86]);

// ── PSAX ─────────────────────────────────────────────────────────────────────
function psaxLV(): Shape[] {
  return [
    ...chest(1.0),
    { kind: 'ellipse', c: [0.3, 6.8], r: [5.2, 4.8], echo: 0.4, texture: 'fine', wall: { echo: 1.1, width: 0.2 } },
    cav([-1.6, 4.0], [3.6, 1.7], 25),                                        // RV
    { kind: 'ellipse', c: [0.4, 7.2], r: [3.2, 3.05], echo: MYO, texture: 'fine' }, // LV myocardium
  ];
}

// ── Subcostal ────────────────────────────────────────────────────────────────
const SC_DEG = 22;
/** Subcostal local frame: u along the heart toward the apex (screen right), v toward the back. */
const T = ([u, v]: Pt): Pt => {
  const C: Pt = [0.6, 10.8], a = (SC_DEG * Math.PI) / 180;
  return [C[0] + u * Math.cos(a) - v * Math.sin(a), C[1] + u * Math.sin(a) + v * Math.cos(a)];
};
function subcostal(): Shape[] {
  const deg = SC_DEG;
  return [
    ...chest(1.2),
    { kind: 'poly', poly: [[-12, 1.2], [10, 1.2], [9, 6], [4, 7.6], [-2, 9.6], [-12, 12]], echo: 0.44, texture: 'fine' },  // liver
    { kind: 'ellipse', c: T([0, 0]), r: [6.9, 3.4], rot: deg, echo: 0.48, texture: 'fine', wall: { echo: 1.1, width: 0.2 } },
    cav(T([-3.9, -1.5]), [2.2, 1.1], deg),   // RA
    cav(T([1.9, -1.6]), [3.3, 1.1], deg),    // RV
    cav(T([-3.9, 1.35]), [2.1, 1.1], deg),   // LA
    cav(T([2.1, 1.75]), [3.5, 1.3], deg),    // LV
    leaflet([T([-1.55, -2.5]), T([-1.55, -0.6])]),   // TV (closed)
    leaflet([T([-1.65, 0.4]), T([-1.65, 2.8])]),      // MV (closed)
  ];
}

// ── IVC ──────────────────────────────────────────────────────────────────────
const IVC_SHAPES: Shape[] = [
  ...chest(1.0),
  { kind: 'layer', top: 1.0, bottom: 11.5, echo: 0.43, texture: 'fine' },
  { kind: 'tube', pts: [[-7, 8.3], [0, 7.9], [3.6, 7.6]], radius: 0.9, echo: BLOOD, texture: 'fluid', wall: { echo: 0.85, width: 0.1 } },
  bloodTube([[2.5, 7.3], [0.8, 4.4], [-0.3, 3.0]], [0.45, 0.35, 0.3]),   // hepatic vein
  cav([5.3, 7.1], [1.9, 1.5]),                                            // RA
];

export const ECHO_TTE_GUIDES: Record<string, ImageGuide> = {
  'echo-tte-1': {
    view: 'Parasternal long axis, left sternal border, 3rd–4th space, marker to the right shoulder',
    annotate: 'PLAX',
    onScreen: [
      'RV at the top, then septum, LV, posterior wall and pericardium.',
      'Aortic root and aortic valve on the right, LA below the root.',
      'Both mitral leaflets, and the descending aorta behind the LA.',
    ],
    settings: [...ECHO_SETTINGS, 'Zoom on the aortic root and LA for the measurements.'],
    measure: [
      'Aortic root at the sinuses of Valsalva, end-diastole, leading edge to leading edge, at right angles to the root.',
      'LA AP dimension at end-systole (largest LA), from the back wall of the aorta to the back wall of the LA.',
    ],
    normal: [
      'Septum continues into the front wall of the aorta; the anterior mitral leaflet continues into its back wall.',
      'Aortic root usually up to about 4.0 cm (men) and 3.7 cm (women); many labs index to body size.',
      'LA AP dimension usually about 3.0–4.0 cm (men) and 2.7–3.8 cm (women); LA volume index is preferred.',
    ],
    mistakes: [
      'LV looks short or the apex points up: slide one space up or down until the LV is long and cylindrical.',
      'Measuring the root in the wrong frame or at an angle, which overestimates it.',
      'Fluid in front of the descending aorta is pericardial; fluid behind it is pleural.',
    ],
    scene: {
      probe: 'phased', depth: 15, annotation: 'PLAX', background: BG,
      shapes: plax(),
      calipers: [{ a: [2.47, 3.32], b: [2.8, 6.3], label: 'Ao' }, { a: [2.9, 6.55], b: [3.25, 9.95], label: 'LA' }],
      readouts: ['Ao root 3.0 cm', 'LA 3.4 cm'],
      callouts: [
        { at: [-1.4, 2.8], text: 'RV: closest to the probe' },
        { at: [-3.4, 4.25], text: 'Septum: runs into the front wall of the aorta' },
        { at: [-4.0, 6.9], text: 'LV: long and cylindrical, apex off screen left' },
        { at: [3.5, 4.4], text: 'Aortic root caliper at the sinuses (end-diastole)', tone: 'amber' },
        { at: [4.0, 8.4], text: 'LA caliper (end-systole)', tone: 'amber' },
        { at: [0.9, 11.4], text: 'Descending aorta: landmark behind the LA' },
      ],
    },
    basis: ASE,
  },
  'echo-tte-2': {
    view: 'PLAX with M-mode cursor through the LV at the mitral leaflet tips',
    annotate: 'PLAX M-MODE LV',
    onScreen: [
      'M-mode trace showing RV wall, septum, LV cavity and posterior wall over 2–3 beats.',
      'ECG on screen to time end-diastole and end-systole.',
    ],
    settings: ['Cursor at right angles to the septum and posterior wall, at the leaflet tips or just below.', 'Sweep speed 50–100 mm/s.', 'Gain so the endocardium is a crisp line, not a fuzzy band.'],
    measure: [
      'End-diastole (start of QRS): IVSd, LVIDd and LVPWd in one line.',
      'End-systole (smallest cavity): LVIDs.',
      'Measure from tissue–blood edges; leave out RV bands, chordae and the mitral leaflet.',
    ],
    normal: [
      'Septum and posterior wall move toward each other in systole and thicken.',
      'LVIDd about 4.2–5.8 cm (men) and 3.8–5.2 cm (women).',
      'Septal and posterior wall about 0.6–1.0 cm (men) and 0.6–0.9 cm (women).',
    ],
    mistakes: [
      'Oblique cursor: cuts the LV at a slant and overestimates every number. Use 2D calipers if you cannot line up.',
      'Including the RV moderator band or chordae in the septum or wall.',
    ],
    scene: {
      probe: 'phased', depth: 12, annotation: 'PLAX M-MODE', background: BG,
      shapes: plax(0.6),
      mmode: {
        x: -0.5,
        layers: [
          { y: 0.5, thick: 1.0, echo: 0.55 },
          { y: 1.55, thick: 0.5, echo: 0.55, amp: 0.08 },
          { y: 3.65, thick: 0.9, echo: 0.65, amp: 0.25, phase: 0 },
          { y: 9.5, thick: 0.9, echo: 0.65, amp: 0.5, phase: 0.5 },
          { y: 10.1, thick: 0.25, echo: 1.25, amp: 0.48, phase: 0.5 },
        ],
        calipers: [
          { t: 0.25, y0: 3.2, y1: 4.1, label: 'IVSd' },
          { t: 0.25, y0: 4.1, y1: 9.05, label: 'LVIDd' },
          { t: 0.25, y0: 9.05, y1: 9.95, label: 'LVPWd' },
          { t: 0.4167, y0: 4.6, y1: 8.05, label: 'LVIDs' },
        ],
      },
      readouts: ['IVSd 0.9', 'LVIDd 5.0', 'LVPWd 0.9', 'LVIDs 3.5', 'FS 30%'],
      callouts: [
        { at: [-0.7, 7.0], text: 'M-line at the leaflet tips, square to the walls', tone: 'amber' },
        { mm: [0.08, 3.4], text: 'Septum' },
        { mm: [0.25, 6.5], text: 'LVIDd at end-diastole (start of QRS)', tone: 'amber' },
        { mm: [0.4167, 6.3], text: 'LVIDs at end-systole (smallest cavity)', tone: 'amber' },
        { mm: [0.6, 10.6], text: 'Posterior wall and bright pericardium' },
      ],
    },
    basis: ASE,
  },
  'echo-tte-3': {
    view: 'Parasternal short axis at the aortic valve, rotated 90° clockwise from PLAX',
    annotate: 'PSAX AV',
    onScreen: [
      'Aortic valve as a round circle in the middle with all three cusps.',
      'RVOT wrapping over the top from the tricuspid valve (left) to the pulmonary valve (right).',
      'RA and LA below the aortic valve, with the interatrial septum between them.',
    ],
    settings: [...ECHO_SETTINGS, 'Zoom on the valve and record a loop so cusp opening can be judged in systole.'],
    normal: [
      'Three thin cusps that close as a "Y" (Mercedes sign) in diastole and open to a triangle in systole.',
      'Aortic valve is round, not oval.',
    ],
    mistakes: [
      'Oval aortic valve: the cut is oblique. Tilt until it is round.',
      'Calling bicuspid from a diastolic frame: a raphe can look like a third line. Judge the opening shape in systole (a bicuspid valve opens like a fish mouth).',
      'Too low a cut shows the LVOT, not the cusps.',
    ],
    scene: {
      probe: 'phased', depth: 14, annotation: 'PSAX AV', background: BG,
      shapes: [
        ...chest(1.0),
        { kind: 'ellipse', c: [0, 7.6], r: [5.8, 5.0], echo: 0.45, texture: 'fine', wall: { echo: 1.1, width: 0.2 } },
        bloodTube([[-4.4, 7.4], [-3.8, 5.0], [-1.8, 3.7], [1, 3.5], [3.0, 4.4], [4.3, 6.0]], 0.85),  // RV inflow → RVOT
        bloodTube([[4.3, 6.0], [4.9, 8.2]], 0.9),                                                   // main PA
        cav([-3.5, 9.6], [1.8, 1.45]),                                                              // RA
        cav([0.9, 10.6], [2.4, 1.25]),                                                              // LA
        { kind: 'ellipse', c: [0, 6.9], r: [1.35, 1.35], echo: 0.04, texture: 'fluid', wall: { echo: 0.85, width: 0.18 } },
        leaflet([[0, 6.9], [-1.17, 6.22]], undefined, 0.07),
        leaflet([[0, 6.9], [1.17, 6.22]], undefined, 0.07),
        leaflet([[0, 6.9], [0, 8.25]], undefined, 0.07),
        leaflet([[4.27, 4.7], [3.03, 5.7]], undefined, 0.07),   // pulmonary valve
        leaflet([[-4.6, 8.3], [-3.6, 7.9]], undefined, 0.07),   // tricuspid valve
      ],
      callouts: [
        { at: [0.5, 7.65], text: 'Aortic valve: three cusps make a "Y" (Mercedes sign)', tone: 'amber' },
        { at: [-0.6, 3.6], text: 'RVOT wraps over the top' },
        { at: [4.9, 8.3], text: 'Pulmonary valve and main PA' },
        { at: [-4.3, 7.0], text: 'Tricuspid valve' },
        { at: [-3.5, 9.9], text: 'RA' },
        { at: [1.6, 10.6], text: 'LA' },
      ],
    },
    basis: ASE,
  },
  'echo-tte-4': {
    view: 'Parasternal short axis at the mitral valve level',
    annotate: 'PSAX MV',
    onScreen: [
      'Round LV with both mitral leaflets opening as an oval "fish mouth".',
      'RV as a crescent in front of and to the left of the LV.',
    ],
    settings: [...ECHO_SETTINGS, 'Tilt from the AV level toward the apex until the leaflets fill the LV.'],
    normal: [
      'Anterior leaflet (top) is longer than the posterior leaflet (bottom).',
      'Leaflets are thin and open widely in diastole; both commissures move freely.',
      'LV is round and all walls thicken equally.',
    ],
    mistakes: [
      'Oval LV: the plane is oblique. Rotate until it is round.',
      'Cutting above the leaflet tips, which makes the opening look too small.',
    ],
    scene: {
      probe: 'phased', depth: 14, annotation: 'PSAX MV', background: BG,
      shapes: [
        ...psaxLV(),
        cav([0.4, 7.2], [2.4, 2.25]),
        { kind: 'ellipse', c: [0.4, 7.25], r: [2.0, 1.2], echo: 0.9, texture: 'fine' },
        { kind: 'ellipse', c: [0.4, 7.25], r: [1.75, 0.88], echo: BLOOD, texture: 'fluid' },
      ],
      callouts: [
        { at: [-2.4, 3.6], text: 'RV: crescent in front of the LV' },
        { at: [1.6, 6.3], text: 'Anterior mitral leaflet (longer)' },
        { at: [0.4, 7.25], text: 'Open orifice: the "fish mouth"', tone: 'amber' },
        { at: [-0.8, 8.21], text: 'Posterior mitral leaflet (shorter)' },
        { at: [3.3, 7.4], text: 'LV wall: should look round and even' },
      ],
    },
    basis: ASE,
  },
  'echo-tte-5': {
    view: 'Parasternal short axis at the papillary muscles (mid LV)',
    annotate: 'PSAX PM',
    onScreen: [
      'Round LV "doughnut" with both papillary muscles inside it.',
      'RV crescent in front; septum between RV and LV.',
    ],
    settings: [...ECHO_SETTINGS, 'Record a clip long enough to judge wall thickening in every segment.'],
    normal: [
      'Anterolateral papillary muscle at about 3–4 o\'clock, posteromedial at about 7–8 o\'clock.',
      'All six mid segments (anterior, anterolateral, inferolateral, inferior, inferoseptal, anteroseptal) thicken and move in equally.',
      'Septum keeps the LV round in both systole and diastole.',
    ],
    mistakes: [
      'Oval LV from an oblique cut, which fakes a wall motion problem.',
      'Mistaking a papillary muscle for a mass or thrombus: it attaches to the wall and moves with it.',
      'A septum flattened into a "D" shape can suggest RV pressure or volume overload. Report it.',
    ],
    scene: {
      probe: 'phased', depth: 14, annotation: 'PSAX PM', background: BG,
      shapes: [
        ...psaxLV(),
        cav([0.4, 7.2], [2.3, 2.2]),
        { kind: 'ellipse', c: [2.05, 8.25], r: [0.62, 0.5], rot: -35, echo: MYO, texture: 'fine' },
        { kind: 'ellipse', c: [-1.05, 8.85], r: [0.62, 0.5], rot: 35, echo: MYO, texture: 'fine' },
      ],
      callouts: [
        { at: [-2.4, 3.6], text: 'RV crescent' },
        { at: [-2.4, 5.75], text: 'Septum' },
        { at: [2.05, 8.25], text: 'Anterolateral papillary muscle', tone: 'amber' },
        { at: [-1.05, 8.85], text: 'Posteromedial papillary muscle', tone: 'amber' },
        { at: [0.4, 6.4], text: 'LV cavity: round "doughnut"' },
      ],
    },
    basis: ASE,
  },
  'echo-tte-6': {
    view: 'Apical four-chamber, probe at the apex, marker toward the patient\'s left',
    annotate: 'A4C',
    onScreen: [
      'All four chambers with the LV apex at the top of the sector.',
      'LV on screen right, RV on screen left, atria at the bottom.',
      'Mitral and tricuspid valves, and both septa in one line.',
    ],
    settings: [...ECHO_SETTINGS, 'Move down one space or more lateral if the apex looks round and thick (foreshortened).'],
    normal: [
      'LV is a long bullet shape; the apex is thin and moves little.',
      'RV is smaller than the LV (about two-thirds of its size) and its apex sits below the LV apex.',
      'Tricuspid valve inserts slightly closer to the apex than the mitral valve.',
    ],
    mistakes: [
      'Foreshortening: the LV looks short and round. Move the probe lower and more lateral.',
      'Including the LVOT (a 5-chamber cut) when you meant A4C.',
      'Dropout of the thin interatrial septum is common; do not call it a defect from 2D alone.',
    ],
    scene: {
      probe: 'phased', depth: 16, annotation: 'A4C', background: BG,
      shapes: a4c(),
      callouts: [
        { at: [0.6, 2.4], text: 'True apex at the top: thin and pointed', tone: 'amber' },
        { at: [2.2, 6.4], text: 'LV (screen right)' },
        { at: [-2.6, 7.0], text: 'RV (screen left): smaller than the LV' },
        { at: [-0.65, 10.0], text: 'Tricuspid inserts a little closer to the apex than the mitral', tone: 'amber' },
        { at: [2.6, 13.2], text: 'LA' },
        { at: [-2.1, 12.9], text: 'RA' },
      ],
    },
    basis: ASE,
  },
  'echo-tte-7': {
    view: 'Apical four-chamber with color Doppler over the mitral and tricuspid valves',
    annotate: 'A4C COLOR MV / TV',
    onScreen: [
      'Color box covering each valve and the whole atrium behind it.',
      'A clip through systole (looking for regurgitation) and diastole (inflow).',
    ],
    settings: [
      'Color scale (Nyquist) about 50–70 cm/s.',
      'Color gain just below the level where speckles appear in tissue.',
      'Narrow box and sector to keep the frame rate up; one valve at a time if needed.',
    ],
    normal: [
      'Diastole: red inflow (toward the probe) through both valves into the ventricles.',
      'Systole: no jet, or a thin trace jet, back into the atria. Trace TR is common.',
    ],
    mistakes: [
      'Box too small, cutting off the far end of a jet in the atrium.',
      'Scale set too low, which makes normal flow look like a jet; too high hides small jets.',
      'Grading a jet from one frame. Grade from the whole clip with other measures.',
    ],
    scene: {
      probe: 'phased', depth: 16, annotation: 'A4C COLOR', background: BG,
      shapes: a4c({ flow: true }),
      color: { box: [-4.6, 7.6, 4.8, 14.6] },
      callouts: [
        { at: [2.5, 9.0], text: 'Mitral inflow: red, toward the probe (diastole)' },
        { at: [-2.4, 8.8], text: 'Tricuspid inflow' },
        { at: [2.5, 13.6], text: 'Box covers the whole LA: watch for a jet back in systole', tone: 'amber' },
        { at: [-2.0, 13.4], text: 'Same for the RA (TR)', tone: 'amber' },
      ],
    },
    basis: 'ASE native valvular regurgitation guideline (2017). Follow your department\'s protocol.',
  },
  'echo-tte-8': {
    view: 'Apical two-chamber, rotated about 60° counterclockwise from A4C',
    annotate: 'A2C',
    onScreen: [
      'Only the LV and LA; no right heart in view.',
      'Inferior wall on screen left, anterior wall on screen right, apex at the top.',
    ],
    settings: [...ECHO_SETTINGS, 'Rotate until both right-sided chambers disappear, without moving the probe off the apex.'],
    normal: [
      'LV long and bullet-shaped; both walls thicken equally.',
      'Mitral leaflets open widely; the LA appendage may be seen at the right side of the LA.',
    ],
    mistakes: [
      'RV still visible: rotate further.',
      'Foreshortened apex: the LV looks shorter than in A4C.',
    ],
    scene: {
      probe: 'phased', depth: 16, annotation: 'A2C', background: BG,
      shapes: a2c(),
      callouts: [
        { at: [0.4, 2.4], text: 'Apex at the top' },
        { at: [-1.75, 6.5], text: 'Inferior wall (screen left)' },
        { at: [4.05, 6.5], text: 'Anterior wall (screen right)' },
        { at: [1.3, 13.3], text: 'LA' },
        { at: [-3.8, 9.0], text: 'No RV or RA in this view', tone: 'amber' },
      ],
    },
    basis: ASE,
  },
  'echo-tte-9': {
    view: 'A4C and A2C, endocardial traces at end-diastole and end-systole',
    annotate: 'BIPLANE EF',
    onScreen: [
      'A4C and A2C focused on the LV, each traced at end-diastole (largest) and end-systole (smallest).',
      'Calculated EDV, ESV and EF on screen.',
    ],
    settings: [
      'Reduce depth so the LV fills the screen; avoid foreshortening.',
      'Gain up enough to see the whole endocardium, especially the apex and lateral wall.',
      'Use the ECG: end-diastole at the start of QRS, end-systole at the smallest cavity.',
    ],
    measure: [
      'Trace the blood–tissue edge; leave papillary muscles and trabeculations inside the cavity.',
      'Close the trace with a straight line across the mitral annulus.',
    ],
    normal: ['LVEF 52–72% (men) and 54–74% (women) by biplane; many labs report 55% or more as normal.'],
    mistakes: [
      'Foreshortened apex, which underestimates volumes.',
      'Tracing inside the trabeculations or around papillary muscles.',
      'A4C and A2C lengths differing by more than about 10%: one view is foreshortened.',
    ],
    scene: {
      probe: 'phased', depth: 13, fov: 66, annotation: 'BIPLANE SIMPSON', background: BG, layout: 'dual', dualLabels: ['A4C', 'A2C'],
      shapes: [...shift(a4c({ side: 'L' }), -1.5), ...shift(a2c('R'), -1.0)],
      traces: [
        { pts: mv(A4C_LV, -1.5), closed: true, side: 'L' },
        { pts: mv(esTrace(A4C_LV, 2.1), -1.5), closed: true, side: 'L' },
        { pts: mv(A2C_LV, -1.0), closed: true, side: 'R' },
        { pts: mv(esTrace(A2C_LV, 1.3), -1.0), closed: true, side: 'R' },
      ],
      readouts: ['EDV 112 mL  ESV 46 mL  EF 59%'],
      callouts: [
        { at: [2.75, 7.4], text: 'End-diastolic trace on the endocardium', side: 'L', tone: 'amber' },
        { at: [0.6, 5.6], text: 'End-systolic trace (smaller)', side: 'L', tone: 'amber' },
        { at: [1.0, 10.75], text: 'Close straight across the mitral annulus', side: 'L' },
        { at: [-2.35, 7.5], text: 'Repeat in A2C', side: 'R', tone: 'amber' },
        { at: [-0.6, 2.0], text: 'True apex in both views', side: 'R' },
      ],
    },
    basis: ASE,
  },
  'echo-tte-10': {
    view: 'Apical five-chamber, PW Doppler in the LVOT',
    annotate: 'LVOT PW',
    onScreen: [
      'A5C image with the PW gate in the LVOT, just below the aortic valve.',
      'Spectral trace below the baseline (flow away) with a traced VTI.',
    ],
    settings: [
      'Sample volume 3–5 mm, placed about 0.5–1 cm on the apical side of the valve.',
      'Line the cursor up with the LVOT; no angle correction.',
      'Sweep 50–100 mm/s, low wall filter, scale so the trace fills about two-thirds.',
    ],
    measure: ['Trace the modal (densest) outer edge of the envelope for VTI; average several beats (more if irregular rhythm).'],
    normal: [
      'Narrow, smooth envelope with a clear window under it.',
      'LVOT VTI commonly about 18–22 cm; peak velocity usually under about 1.1 m/s.',
    ],
    mistakes: [
      'Gate too close to the valve: a valve click or a wider, faster trace from flow acceleration.',
      'Tilted cursor, which underestimates velocity and VTI.',
      'Using a different LVOT position for the diameter and for the gate.',
    ],
    scene: {
      probe: 'phased', depth: 14, annotation: 'A5C LVOT PW', background: BG,
      shapes: a4c({ a5c: true }),
      gate: { at: [0.62, 9.8] },
      spectral: { wave: 'lvot', peak: 1.0, unit: 'm/s', invert: true, beats: 3, marks: [{ t: 1.21, label: 'Vmax' }], vti: { t0: 2.05, t1: 2.37 } },
      readouts: ['Vmax 1.0', 'VTI 21 cm'],
      callouts: [
        { at: [2.4, 8.2], text: 'Gate in the LVOT, 0.5–1 cm below the valve', tone: 'amber' },
        { at: [0.5, 12.9], text: 'Aortic valve and root' },
        { spec: [1.21], text: 'Peak LVOT velocity' },
        { spec: [2.21, -0.55], text: 'VTI: trace the outer edge of the envelope', tone: 'amber' },
      ],
    },
    basis: 'ASE recommendations for Doppler quantification and valve stenosis (2017). Follow your department\'s protocol.',
  },
  'echo-tte-11': {
    view: 'CW Doppler through the aortic valve from the apex',
    annotate: 'AV CW',
    onScreen: [
      'CW cursor through the aortic valve in A5C (or A3C).',
      'Full envelope below the baseline with Vmax marked and traced for mean gradient.',
    ],
    settings: [
      'Line the cursor up with the jet; use color to find its direction.',
      'Scale so the peak fits with a little room; sweep 50–100 mm/s.',
      'If velocity is raised, also try right parasternal, suprasternal and subcostal windows; report the highest.',
    ],
    measure: ['Mark the peak (Vmax) at the dense outer edge, not the faint feathering.', 'Trace the envelope for VTI and mean gradient.'],
    normal: [
      'Normal AV peak velocity is usually under about 2 m/s.',
      'Aortic stenosis is graded with Vmax, mean gradient and valve area together; Vmax 4 m/s or more and mean gradient 40 mmHg or more fit severe AS.',
    ],
    mistakes: [
      'Off-axis cursor, which underestimates the gradient. Use more than one window.',
      'Recording MR instead of AS: MR is longer, starts at valve closure and is usually faster.',
      'Measuring the faint feathered edge instead of the dense envelope.',
    ],
    scene: {
      probe: 'phased', depth: 14, annotation: 'AV CW', background: BG,
      shapes: a4c({ a5c: true }),
      gate: { at: [0.5, 10.9] },
      spectral: { wave: 'avcw', peak: 1.3, unit: 'm/s', invert: true, fill: 'cw', beats: 3, marks: [{ t: 1.22, label: 'Vmax' }], vti: { t0: 2.05, t1: 2.39 } },
      readouts: ['Vmax 1.3', 'Mean PG 4', 'VTI 25 cm'],
      callouts: [
        { at: [2.5, 12.4], text: 'CW cursor straight through the aortic valve', tone: 'amber' },
        { spec: [1.22], text: 'Vmax at the dense outer edge', tone: 'amber' },
        { spec: [2.22, -0.7], text: 'Traced envelope gives VTI and mean gradient' },
        { spec: [0.2, -0.6], text: 'Flow away from the probe: below the baseline' },
      ],
    },
    basis: ASE_AS,
  },
  'echo-tte-12': {
    view: 'Apical four-chamber, PW Doppler at the mitral leaflet tips',
    annotate: 'MV INFLOW',
    onScreen: [
      'PW gate between the leaflet tips in diastole.',
      'E wave (early filling) then A wave (atrial contraction), above the baseline.',
    ],
    settings: [
      'Sample volume 1–3 mm, at the leaflet tips.',
      'Sweep 50–100 mm/s, low wall filter, scale to fit both waves.',
      'Measure at end-expiration.',
    ],
    measure: ['Peak E and peak A velocity.', 'Deceleration time: from the E peak down along its slope to the baseline.'],
    normal: [
      'In young adults E is usually taller than A; with age A often becomes taller.',
      'E/A, DT and e\' are read together, not alone. Follow your department\'s protocol.',
    ],
    mistakes: [
      'Gate at the annulus instead of the tips, which lowers E and changes E/A.',
      'Atrial fibrillation: no A wave. Average several beats.',
      'Fused E and A from a fast heart rate. Note it rather than measure.',
    ],
    scene: {
      probe: 'phased', depth: 14, annotation: 'MV INFLOW PW', background: BG,
      shapes: a4c(),
      gate: { at: [2.4, 9.6] },
      spectral: {
        wave: 'mitral', peak: 0.8, low: 0.6, unit: 'm/s', beats: 2,
        marks: [{ t: 1.45, label: 'E' }, { t: 1.78, label: 'A' }],
        bracket: { t0: 1.45, t1: 1.64, label: 'DT' },
      },
      readouts: ['E 0.8 m/s', 'A 0.6 m/s', 'E/A 1.3', 'DT 190 ms'],
      callouts: [
        { at: [3.9, 7.9], text: 'Gate between the leaflet tips', tone: 'amber' },
        { spec: [1.45], text: 'E wave: early filling', tone: 'amber' },
        { spec: [1.78], text: 'A wave: atrial contraction', tone: 'amber' },
        { spec: [1.53], text: 'DT: E peak down its slope to the baseline' },
      ],
    },
    basis: ASE_DD,
  },
  'echo-tte-13': {
    view: 'Apical four-chamber, tissue Doppler at the septal and lateral mitral annulus',
    annotate: 'TDI SEPT / TDI LAT',
    onScreen: [
      'TDI gate on the septal annulus, then a second image on the lateral annulus.',
      's\' above the baseline; e\' and a\' below it.',
    ],
    settings: [
      'TDI preset: low scale (about ±20 cm/s), low gain, low wall filter.',
      'Sample volume 5–10 mm at or just inside the annulus.',
      'Line the cursor up with the wall motion.',
    ],
    measure: ['Peak e\' at septal and lateral sites; average them for E/e\'.'],
    normal: [
      'Septal e\' 7 cm/s or more and lateral e\' 10 cm/s or more.',
      'Average E/e\' over 14 counts as raised in the ASE 2016 scheme.',
    ],
    mistakes: [
      'Gate in the blood or the leaflet instead of the annulus.',
      'Angle between the beam and the wall, which underestimates e\'.',
      'Reporting only one site when your lab uses the average.',
    ],
    scene: {
      probe: 'phased', depth: 14, annotation: 'TDI SEPTAL', background: BG,
      shapes: a4c(),
      gate: { at: [0.1, 10.5] },
      spectral: { wave: 'tdi', peak: 9, low: 10, unit: 'cm/s', beats: 2, marks: [{ t: 1.5, label: "e'" }, { t: 1.82, label: "a'" }] },
      readouts: ["e' sept 9", "e' lat 13", "E/e' 7"],
      callouts: [
        { at: [-1.0, 8.6], text: 'Gate on the septal annulus', tone: 'amber' },
        { spec: [1.18], text: "s': systolic, above the baseline" },
        { spec: [1.5, -12], text: "e': measure this peak", tone: 'amber' },
        { spec: [1.82, -9.5], text: "a': atrial" },
      ],
    },
    basis: ASE_DD,
  },
  'echo-tte-14': {
    view: 'Subcostal four-chamber, patient supine with knees bent, probe under the xiphoid',
    annotate: 'SUBCOSTAL 4C',
    onScreen: [
      'Liver in the near field, then the RV free wall closest to the heart.',
      'All four chambers with the interatrial septum crossing the image.',
      'Pericardium all around the heart.',
    ],
    settings: [...ECHO_SETTINGS, 'Probe flat on the belly, aimed toward the left shoulder; bent knees relax the abdomen.'],
    measure: ['RV free wall thickness at end-diastole if asked.', 'Any effusion: largest depth in diastole.'],
    normal: [
      'Thin RV free wall that moves well.',
      'Intact interatrial septum: this view puts it square to the beam.',
      'No fluid between the pericardium and the heart.',
    ],
    mistakes: [
      'Too much depth, leaving the heart small.',
      'Calling fat in front of the RV an effusion: fat moves with the heart and has texture.',
      'Pushing too hard, which hurts and can tilt the plane.',
    ],
    scene: {
      probe: 'phased', depth: 17, annotation: 'SUBCOSTAL 4C', background: BG,
      shapes: subcostal(),
      callouts: [
        { at: [-2.5, 4.0], text: 'Liver: the acoustic window' },
        { at: T([1.9, -2.95]), text: 'RV: free wall closest to the probe', tone: 'amber' },
        { at: T([-3.9, -1.5]), text: 'RA' },
        { at: T([-3.9, 1.35]), text: 'LA' },
        { at: T([2.6, 1.75]), text: 'LV' },
        { at: T([-2.7, 0]), text: 'Interatrial septum: square to the beam here', tone: 'amber' },
      ],
    },
    basis: ASE,
  },
  'echo-tte-15': {
    view: 'Subcostal IVC long axis with M-mode, normal breathing and a sniff',
    annotate: 'IVC M-MODE SNIFF',
    onScreen: [
      'IVC entering the RA, with a hepatic vein joining it.',
      'M-mode through the IVC just before the hepatic vein, showing a sniff.',
    ],
    settings: ['Patient supine.', 'Cursor square to the IVC, about 1–2 cm from the RA junction.', 'Sweep slow enough to see several breaths.'],
    measure: ['Largest IVC diameter (expiration) and smallest diameter after the sniff.', 'Collapse % = (max − min) ÷ max.'],
    normal: [
      'IVC 2.1 cm or less that collapses more than 50% with a sniff fits a normal RA pressure (about 3 mmHg, range 0–5).',
      'IVC over 2.1 cm that collapses less than 50% fits a high RA pressure (about 15 mmHg).',
    ],
    mistakes: [
      'Measuring the aorta instead of the IVC: the IVC enters the RA and has a hepatic vein joining it.',
      'Cursor too far from the RA or at a slant, so the IVC moves out of the line.',
      'Not asking for a real sniff (a quick sharp breath in through the nose).',
    ],
    scene: {
      probe: 'phased', depth: 12, annotation: 'IVC SNIFF', background: BG,
      shapes: IVC_SHAPES,
      mmode: {
        x: 1.2,
        layers: [
          { y: 0.5, thick: 1.0, echo: 0.55 },
          { y: 3.9, thick: 5.8, echo: 0.42 },
          { y: 6.3, thick: 1.0, echo: 0.42, amp: 0.5, motion: 'sniff' },
          { y: 6.88, thick: 0.12, echo: 1.0, amp: 0.5, motion: 'sniff' },
          { y: 8.78, thick: 0.12, echo: 1.0, amp: -0.5, motion: 'sniff' },
          { y: 9.6, thick: 1.6, echo: 0.38, amp: -0.5, motion: 'sniff' },
          { y: 11.0, thick: 2.0, echo: 0.38 },
        ],
        calipers: [
          { t: 0.2, y0: 6.92, y1: 8.7, label: 'Max' },
          { t: 0.633, y0: 7.42, y1: 8.2, label: 'Min' },
        ],
      },
      readouts: ['IVC 1.8 cm', 'Sniff 0.8', 'Coll. 56%', 'RAP 3'],
      callouts: [
        { at: [-3.5, 8.1], text: 'IVC' },
        { at: [0.9, 5.1], text: 'Hepatic vein joining' },
        { at: [5.4, 7.1], text: 'RA' },
        { mm: [0.2, 7.8], text: 'Max diameter (expiration)', tone: 'amber' },
        { mm: [0.633, 7.8], text: 'After the sniff: walls nearly meet', tone: 'amber' },
      ],
    },
    basis: ASE_RH,
  },
  'echo-tte-16': {
    view: 'CW Doppler through the tricuspid regurgitant jet (A4C or RV-focused view)',
    annotate: 'TR CW',
    onScreen: [
      'Color showing the TR jet with the CW cursor lined up with it.',
      'Dense, complete TR envelope below the baseline with Vmax marked.',
    ],
    settings: [
      'Use color to find the jet direction; also try parasternal RV inflow and PSAX.',
      'Scale so the whole envelope fits; low wall filter.',
      'Use the view that gives the highest clean velocity.',
    ],
    measure: ['TR Vmax at the dense edge.', 'RVSP = 4 × Vmax² + RA pressure (RA pressure from the IVC).'],
    normal: [
      'Trace TR is common in normal hearts.',
      'TR velocity up to about 2.8 m/s is usual; above that can suggest raised pulmonary pressure. Report it and correlate.',
    ],
    mistakes: [
      'Incomplete or faint envelope: no reliable Vmax. Try another view or say it could not be measured.',
      'Measuring the feathered edge, which overestimates.',
      'Forgetting to add the RA pressure.',
    ],
    scene: {
      probe: 'phased', depth: 14, annotation: 'TR CW', background: BG,
      shapes: [
        ...a4c(),
        { kind: 'tube', pts: [[-2.1, 10.4], [-2.0, 11.6], [-2.0, 12.8]], radius: [0.25, 0.4, 0.55], echo: BLOOD, flow: { dir: -1, mosaic: true } },
      ],
      color: { box: [-4.2, 9.2, 0.2, 14.2] },
      gate: { at: [-2.1, 10.4] },
      spectral: { wave: 'trcw', peak: 2.5, unit: 'm/s', invert: true, fill: 'cw', beats: 3, marks: [{ t: 1.28, label: 'Vmax' }] },
      readouts: ['TR 2.5 m/s', 'PG 25', '+ RAP 3', 'RVSP 28'],
      callouts: [
        { at: [-2.0, 12.6], text: 'TR jet in the RA (color)' },
        { at: [-1.15, 6.0], text: 'CW cursor along the jet', tone: 'amber' },
        { spec: [1.28], text: 'TR Vmax at the dense edge', tone: 'amber' },
        { spec: [2.28, -1.0], text: 'Full, dense envelope' },
      ],
    },
    basis: ASE_RH,
  },
};
