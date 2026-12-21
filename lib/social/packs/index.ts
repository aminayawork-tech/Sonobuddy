import type { PlannedPost } from '../types';
import { decJanPosts } from './decJan';
import { sonobuddyMorePosts } from './sonobuddyMore';
import { guessNormalPosts, GUESS_REPLACES } from './guessNormal';
import { explainerPosts } from './explainers';
import { problemSolutionPosts, problemSolutionYouTubePosts } from './problemSolution';

/**
 * Content packs: batches of ready-made posts (files in public/social/<pack>/).
 * Each pack loads into the planner's library once, the first time the planner
 * opens after it ships; deleting its posts later doesn't bring them back.
 */
export interface Pack {
  id: string;
  posts: (now: string) => PlannedPost[];
  /**
   * New post id → older post it replaces. The old post is removed and the new one
   * takes over its calendar slot, unless the old one was already sent to Buffer.
   */
  replaces?: Record<string, string>;
}
export const PACKS: Pack[] = [
  { id: 'pack-dec-jan', posts: decJanPosts },
  { id: 'pack-dec-jan-sonobuddy', posts: sonobuddyMorePosts },
  { id: 'pack-guess-the-normal', posts: guessNormalPosts, replaces: GUESS_REPLACES },
  { id: 'pack-explainers', posts: explainerPosts },
  { id: 'pack-problem-solution', posts: (now) => [...problemSolutionPosts(now), ...problemSolutionYouTubePosts(now)] },
];
