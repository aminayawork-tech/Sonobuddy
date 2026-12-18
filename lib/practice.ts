/**
 * Step practice: turns any protocol step into a short hands-on drill built
 * from the protocol's own simulated images.
 *   1. Set up the image: the scene starts with the wrong depth, gain and focus.
 *   2. Find it: tap the structures the step is about.
 *   3. What comes next: put the step in order within the protocol.
 * Pure helpers only (no React); the UI is components/practice/StepPractice.tsx.
 */
import type { Protocol, ProtocolStep } from '@/data/protocols';
import { IMAGE_GUIDES } from '@/data/imageGuides';
import type { ImageGuide } from '@/data/imageGuides/types';
import type { SceneSpec } from '@/components/imageGuide/engine';

const STOP = new Set(('a an and the of to in on at for with from by or is are be as it its this that these those your you into onto over under ' +
  'image images view views scan scanning probe use using then each both all any one two three if when while patient check make get keep ' +
  'long trans transverse sagittal longitudinal axis plane').split(' '));

const words = (s: string) => new Set(
  s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w)),
);

export interface PracticeImage { index: number; label: string; guide: ImageGuide }

/** The protocol image that best matches a step (shared words), else one spread evenly through the protocol. */
export function imageForStep(protocol: Protocol, stepIndex: number): PracticeImage | null {
  const imgs = protocol.keyImages
    .map((img, index) => ({ index, label: img.label, guide: img.guide ? IMAGE_GUIDES[img.guide] : undefined }))
    .filter((x): x is PracticeImage => !!x.guide && !!(x.guide.scene || x.guide.sim));
  if (!imgs.length) return null;
  const step = protocol.steps[stepIndex];
  const sw = words(`${step.title} ${step.title} ${step.description}`);
  let best: PracticeImage | null = null, bestScore = 0;
  for (const im of imgs) {
    const iw = words(`${im.label} ${im.guide.view} ${im.guide.annotate}`);
    let score = 0;
    iw.forEach((w) => { if (sw.has(w)) score++; });
    // Prefer images we can drill knobs on.
    if (score > 0 && canAdjust(im.guide.scene)) score += 0.5;
    if (score > bestScore) { best = im; bestScore = score; }
  }
  if (best) return best;
  return imgs[Math.min(imgs.length - 1, Math.floor((stepIndex / Math.max(1, protocol.steps.length)) * imgs.length))];
}

// ── Stage 1: knobs ───────────────────────────────────────────────────────
/** Only plain B-mode layouts get the knob drill (not spectral, tables or M-mode). */
export function canAdjust(scene?: SceneSpec): scene is SceneSpec {
  if (!scene) return false;
  const layout = scene.layout ?? (scene.spectral ? 'duplex' : scene.mmode ? 'mmode' : 'full');
  return layout === 'full' || layout === 'dual';
}

export interface KnobState { depthK: number; gain: number; focusK: number }
export interface KnobPlan {
  depthUnit: number; focusUnit: number; target: { depth: number; focus: number };
  start: KnobState; depthMin: number; depthMax: number;
}

/** Gain slider 0–100 → multiplier: 50 = 1×, 0 = ¼×, 100 = 4×. */
export const gainOf = (v: number) => Math.pow(2, (v - 50) / 25);
export const GAIN_OK = 8;

export function knobPlan(scene: SceneSpec, seed: number): KnobPlan {
  const depth = scene.depth;
  const depthUnit = depth <= 6 ? 0.5 : depth <= 14 ? 1 : 2;
  const focus = scene.focus ?? depth * 0.55;
  const focusUnit = Math.max(0.25, Math.round((depth / 10) * 4) / 4);
  // Start too deep (most common real mistake) or, every third step, too shallow.
  const shallow = seed % 3 === 2 && depth / depthUnit > 5;
  const depthK = shallow ? -Math.min(3, Math.floor((depth * 0.4) / depthUnit)) : Math.max(3, Math.round((depth * 0.7) / depthUnit));
  const gain = seed % 2 ? 14 : 88;
  const focusK = shallow ? -Math.min(3, Math.floor((focus - depthUnit) / focusUnit)) : 4;
  return {
    depthUnit, focusUnit, target: { depth, focus },
    start: { depthK, gain, focusK },
    depthMin: -Math.floor((depth * 0.5) / depthUnit), depthMax: Math.ceil(depth / depthUnit),
  };
}

export function sceneWith(scene: SceneSpec, plan: KnobPlan, k: KnobState): SceneSpec {
  const depth = plan.target.depth + k.depthK * plan.depthUnit;
  const focus = Math.max(depth * 0.08, Math.min(depth * 0.95, plan.target.focus + k.focusK * plan.focusUnit));
  return { ...scene, depth, focus, gain: (scene.gain ?? 1) * gainOf(k.gain) };
}

export const knobOk = {
  depth: (k: KnobState) => Math.abs(k.depthK) <= 1,
  gain: (k: KnobState) => Math.abs(k.gain - 50) <= GAIN_OK,
  focus: (k: KnobState) => Math.abs(k.focusK) <= 1,
};

export function knobHint(k: KnobState): string {
  if (!knobOk.depth(k)) return k.depthK > 0
    ? 'Too deep: the anatomy is small and the bottom of the screen is wasted. Bring the depth up.'
    : 'Too shallow: part of the anatomy is cut off. Add depth until it all fits.';
  if (!knobOk.gain(k)) return k.gain > 50
    ? 'Too bright: fluid should be black and tissue mid-gray. Turn the gain down.'
    : 'Too dark: you can’t judge the texture. Turn the gain up.';
  if (!knobOk.focus(k)) return k.focusK > 0
    ? 'The focus is below the area of interest. Move it up to the level of what you’re imaging.'
    : 'The focus is above the area of interest. Move it down to the level of what you’re imaging.';
  return 'Image set up. Depth fits the anatomy, gain is mid-gray, focus is at the target.';
}

// ── Stage 3: order question ──────────────────────────────────────────────
export interface OrderQuestion { prompt: string; options: string[]; correct: number }

function shuffle<T>(arr: T[], seed: number): T[] {
  const a = arr.slice();
  let s = seed * 9301 + 49297;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function orderQuestion(steps: ProtocolStep[], i: number): OrderQuestion | null {
  if (steps.length < 3) return null;
  const last = i === steps.length - 1;
  const answer = steps[last ? i - 1 : i + 1];
  const others = shuffle(steps.filter((s, j) => j !== i && s !== answer), i + steps.length).slice(0, 2);
  const options = shuffle([answer, ...others], i * 7 + 3);
  return {
    prompt: last ? 'This is the last step. Which step comes right before it?' : 'You’ve done this step. What comes next?',
    options: options.map((s) => s.title),
    correct: options.indexOf(answer),
  };
}

// ── Progress (this device) ───────────────────────────────────────────────
const key = (protocolId: string) => `sb_practice_${protocolId}`;
export function practicedSteps(protocolId: string): number[] {
  try { return JSON.parse(localStorage.getItem(key(protocolId)) ?? '[]'); } catch { return []; }
}
export function markPracticed(protocolId: string, step: number): number[] {
  const next = Array.from(new Set([...practicedSteps(protocolId), step])).sort((a, b) => a - b);
  try { localStorage.setItem(key(protocolId), JSON.stringify(next)); } catch { /* storage blocked */ }
  return next;
}
