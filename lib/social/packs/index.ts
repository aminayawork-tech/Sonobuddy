import type { PlannedPost } from '../types';
import { decJanPosts } from './decJan';
import { sonobuddyMorePosts } from './sonobuddyMore';
import { guessNormalPosts, GUESS_REPLACES } from './guessNormal';
import { explainerPosts } from './explainers';
import { problemSolutionPosts, problemSolutionYouTubePosts, PREP_PRICE_REPLACES } from './problemSolution';
import { blogVideoPosts, blogVideoPosts2 } from './blogVideos';
import { aiDemoPosts } from './aiDemo';
import { storyVideoPosts } from './storyVideos';
import { threeAppsPosts } from './threeApps';
import { janNotePosts } from './janNotes';
import { prepVideoPosts } from './prepVideos';
import { factVideoPosts } from './factVideos';
import { basicsVideoPosts } from './basicsVideos';
import { anatomyTrainerPosts } from './anatomyTrainer';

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
  // The Prep video re-cut for the new Pro pricing ($39.99 a year / $79.99 Lifetime).
  {
    id: 'pack-prep-price',
    posts: (now) => [...problemSolutionPosts(now), ...problemSolutionYouTubePosts(now)].filter((p) => p.id in PREP_PRICE_REPLACES),
    replaces: PREP_PRICE_REPLACES,
  },
  { id: 'pack-blog-videos', posts: blogVideoPosts },
  { id: 'pack-blog-videos-2', posts: blogVideoPosts2 },
  { id: 'pack-ai-demo', posts: aiDemoPosts },
  // Loads the AI demo again for a planner that marked pack-ai-demo as loaded
  // without the post. Adds nothing if it's already there (posts are added
  // with HSETNX, keyed by id).
  { id: 'pack-ai-demo-2', posts: aiDemoPosts },
  { id: 'pack-story-videos', posts: storyVideoPosts },
  { id: 'pack-three-apps', posts: threeAppsPosts },
  { id: 'pack-notes-jan-2027', posts: janNotePosts },
  { id: 'pack-prep-videos', posts: prepVideoPosts },
  // Loads the promo again if a planner marked it as loaded without the post.
  // Adds nothing if it's already there.
  { id: 'pack-prep-videos-2', posts: prepVideoPosts },
  { id: 'pack-fact-videos', posts: factVideoPosts },
  { id: 'pack-basics-videos', posts: basicsVideoPosts },
  { id: 'pack-anatomy-trainer', posts: anatomyTrainerPosts },
];
