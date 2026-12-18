import type { PlannedPost } from '../types';
import { decJanPosts } from './decJan';
import { sonobuddyMorePosts } from './sonobuddyMore';

/**
 * Content packs: batches of ready-made posts (files in public/social/<pack>/).
 * Each pack loads into the planner's library once, the first time the planner
 * opens after it ships; deleting its posts later doesn't bring them back.
 */
export interface Pack { id: string; posts: (now: string) => PlannedPost[] }
export const PACKS: Pack[] = [
  { id: 'pack-dec-jan', posts: decJanPosts },
  { id: 'pack-dec-jan-sonobuddy', posts: sonobuddyMorePosts },
];
