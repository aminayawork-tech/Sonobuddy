import type { Pt, SceneSpec } from '@/components/imageGuide/engine';

/**
 * Data model for quiz-style Knobology lessons (see QuizLesson.tsx).
 * Every step shows a simulated image (drawn by components/imageGuide/engine)
 * and asks the learner to do one thing. After a correct answer the step's
 * `why` is shown with the image's numbered labels, and the learner taps Next.
 */
interface Base {
  id: string;
  title: string;        // short label for the progress bar (1–2 words)
  prompt: string;       // the question or task
  hint: string;
  why: string;          // shown after the correct answer
  scene?: SceneSpec;    // the image (labels/callouts appear only after a correct answer)
}

/** Pick one answer. `reveal` replaces the image after a correct answer (e.g. the fixed image). */
export interface ChoiceStep extends Base {
  kind: 'choice';
  options: { id: string; label: string }[];
  answer: string;
  /** feedback for specific wrong options */
  wrong?: Record<string, string>;
  reveal?: SceneSpec;
}

/** Tap a structure on the image. Target and decoys are circles in image cm. */
export interface TapStep extends Base {
  kind: 'tap';
  scene: SceneSpec;
  target: { at: Pt; r: number; side?: 'L' | 'R' };
  /** more circles that also count as correct (e.g. along a long tube) */
  alsoTargets?: { at: Pt; r: number; side?: 'L' | 'R' }[];
  /** "That's the IVC" style feedback for common wrong taps */
  decoys?: { at: Pt; r: number; side?: 'L' | 'R'; text: string }[];
}

/** Place two calipers. Each must land within `tol` cm of a or b (either order). */
export interface MeasureStep extends Base {
  kind: 'measure';
  scene: SceneSpec;
  a: Pt; b: Pt;
  tol: number;
  side?: 'L' | 'R';
  /** readout label and unit, e.g. ['AO AP', 'cm'] or ['CBD', 'mm'] */
  readout: [string, 'cm' | 'mm'];
}

/** Put items in the right order by tapping them one by one. */
export interface OrderStep extends Base {
  kind: 'order';
  items: string[];      // the correct order (shown shuffled)
}

export type QuizStep = ChoiceStep | TapStep | MeasureStep | OrderStep;

export interface QuizLessonData {
  id: string;           // lesson id (used for progress and analytics)
  title: string;
  summary: string;      // shown on the completion card
  steps: QuizStep[];
}
