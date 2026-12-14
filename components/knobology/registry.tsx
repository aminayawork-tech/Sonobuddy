'use client';

import type { ComponentType } from 'react';
import {
  Activity, AudioWaveform, Crosshair, Heart, ListOrdered, Palette, Ruler, ScanLine, ScanSearch,
  SlidersHorizontal, Sparkles, Target, Waves, Zap, type LucideIcon,
} from 'lucide-react';
import OptimizeLesson from './OptimizeLesson';
import MeasureLesson from './MeasureLesson';
import DopplerLesson from './DopplerLesson';
import PresetsLesson from './PresetsLesson';
import SpectralLesson from './SpectralLesson';
import QuizLesson from './QuizLesson';
import type { QuizLessonData } from './quiz';
import { ARTIFACTS_LESSON } from './lessons/artifacts';
import { WAVEFORMS_LESSON } from './lessons/waveforms';
import { STRUCTURES_LESSON } from './lessons/structures';
import { ECHOVIEWS_LESSON } from './lessons/echoviews';
import { MEASURE2_LESSON } from './lessons/measure2';
import { COLOR2_LESSON } from './lessons/color2';
import { OPTIMIZE2_LESSON } from './lessons/optimize2';
import { ORDER_LESSON } from './lessons/order';
import { TIRADS_LESSON } from './lessons/tirads';

export type LessonGroup = 'Machine controls' | 'Measuring' | 'Recognize it';
export interface LessonEntry {
  id: string; title: string; blurb: string; mins: string; icon: LucideIcon; group: LessonGroup;
  Comp: ComponentType<{ onBack: () => void }>;
  /** quiz lessons with no steps yet are hidden */
  ready: boolean;
}

/** Free lessons; everything else needs Pro. */
export const FREE_LESSONS = new Set(['presets', 'artifacts']);

const quiz = (data: QuizLessonData): Pick<LessonEntry, 'Comp' | 'ready'> => {
  const Comp = ({ onBack }: { onBack: () => void }) => <QuizLesson data={data} onBack={onBack} />;
  Comp.displayName = `Quiz(${data.id})`;
  return { Comp, ready: data.steps.length > 0 };
};

export const LESSONS: LessonEntry[] = [
  // Machine controls
  { id: 'presets', group: 'Machine controls', title: 'Pick the probe and preset', blurb: 'Six exams: choose the right transducer and preset for each.', mins: '2 min', icon: ScanLine, Comp: PresetsLesson, ready: true },
  { id: 'optimize', group: 'Machine controls', title: 'Optimize a gallbladder image', blurb: 'Depth, gain, TGC, focus and freeze on a live image.', mins: '2 min', icon: SlidersHorizontal, Comp: OptimizeLesson, ready: true },
  { id: 'optimize2', group: 'Machine controls', title: OPTIMIZE2_LESSON.title, blurb: 'Harmonics, compound imaging, dynamic range, persistence and zoom.', mins: '3 min', icon: Sparkles, ...quiz(OPTIMIZE2_LESSON) },
  { id: 'spectral', group: 'Machine controls', title: 'Spectral Doppler setup', blurb: 'Gate, sample size, angle, baseline and scale on a carotid trace.', mins: '3 min', icon: AudioWaveform, Comp: SpectralLesson, ready: true },
  { id: 'doppler', group: 'Machine controls', title: 'Color Doppler: portal vein', blurb: 'Color box, scale, aliasing, color gain and flow direction.', mins: '3 min', icon: Waves, Comp: DopplerLesson, ready: true },
  { id: 'color2', group: 'Machine controls', title: COLOR2_LESSON.title, blurb: 'Fix poor fill, noise, slow flow, box size and steering.', mins: '3 min', icon: Palette, ...quiz(COLOR2_LESSON) },
  // Measuring
  { id: 'measure', group: 'Measuring', title: 'Measure the bile duct', blurb: 'Find the CBD, zoom, freeze and place calipers correctly.', mins: '3 min', icon: Ruler, Comp: MeasureLesson, ready: true },
  { id: 'measure2', group: 'Measuring', title: MEASURE2_LESSON.title, blurb: 'AAA, kidney, endometrium, CRL and thyroid nodule calipers.', mins: '4 min', icon: Crosshair, ...quiz(MEASURE2_LESSON) },
  // Recognize it
  { id: 'artifacts', group: 'Recognize it', title: ARTIFACTS_LESSON.title, blurb: 'Shadowing, enhancement, reverberation, comet tail, mirror and edge shadows.', mins: '3 min', icon: Zap, ...quiz(ARTIFACTS_LESSON) },
  { id: 'waveforms', group: 'Recognize it', title: WAVEFORMS_LESSON.title, blurb: 'Triphasic, monophasic, tardus-parvus, low vs high resistance, venous.', mins: '3 min', icon: Activity, ...quiz(WAVEFORMS_LESSON) },
  { id: 'structures', group: 'Recognize it', title: STRUCTURES_LESSON.title, blurb: 'Tap the CBD, SMA, splenic vein, IJV and more.', mins: '3 min', icon: Target, ...quiz(STRUCTURES_LESSON) },
  { id: 'echoviews', group: 'Recognize it', title: ECHOVIEWS_LESSON.title, blurb: 'PLAX, PSAX levels, A4C, A2C, A5C and subcostal.', mins: '3 min', icon: Heart, ...quiz(ECHOVIEWS_LESSON) },
  { id: 'tirads', group: 'Recognize it', title: TIRADS_LESSON.title, blurb: 'Score a thyroid nodule feature by feature to a TR level.', mins: '4 min', icon: ScanSearch, ...quiz(TIRADS_LESSON) },
  { id: 'order', group: 'Recognize it', title: ORDER_LESSON.title, blurb: 'Put the key images of carotid, RUQ and DVT protocols in order.', mins: '3 min', icon: ListOrdered, ...quiz(ORDER_LESSON) },
];
