import type { SceneSpec } from '@/components/imageGuide/engine';
import type { BMode } from '../sim';
import type { ColorBox } from '../colorFlow';
import type { Probe } from '../PresetsLesson';

/**
 * Knobology course: short lessons that teach a control before the learner
 * practices it. Each step is a headline, a few sentences and an image the
 * learner can change, sometimes followed by one question.
 */

/** A control under the image. It plays once from `from` to `to`, then the learner can drag it. */
export interface Dial {
  label: string;
  from: number; to: number;
  min: number; max: number; step: number;
  format?: (v: number) => string;
  /** words at the two ends of the slider */
  ends?: [string, string];
}

export type Visual =
  | { kind: 'sim'; label: string; dial?: Dial; image: (v: number) => { b: BMode; color?: { box: ColorBox; scale: number; gain: number } } }
  | { kind: 'scene'; dial: Dial; scene: (v: number) => SceneSpec }
  /** two or more images to switch between, e.g. off / on */
  | { kind: 'toggle'; options: { label: string; scene?: SceneSpec; sim?: BMode }[]; labels?: boolean }
  | { kind: 'probe'; probe: Probe }
  /** a narrated explainer in public/social/course (streamed, not in the app bundle) */
  | { kind: 'video'; file: string };

export interface CourseStep {
  id: string;
  /** *stars* mark the accent-colored words */
  title: string;
  body: string;
  /** why it matters for the exam or the patient */
  why?: string;
  /** the moment to reach for it */
  when?: string;
  visual: Visual;
  /** narration, /audio/knobology/<audio>.mp3 */
  audio?: string;
  check?: {
    question: string;
    options: { id: string; label: string }[];
    answer: string;
    why: string;
    /** feedback for a wrong pick */
    nudge: string;
    /** played, and `after` shown, once answered correctly */
    audio?: string;
    after?: Visual;
  };
}

export interface CourseLesson {
  id: string;
  title: string;
  blurb: string;
  mins: string;
  free?: boolean;
  steps: CourseStep[];
  recap: string[];
  /** practice lessons (ids in ../registry) that go with this one */
  practice: string[];
}
