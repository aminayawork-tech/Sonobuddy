import type { PlannedPost } from './types';

/**
 * Background music for marketing videos that shipped without any. Each music
 * version is a separate file ("<name>-music.mp4") so posts already scheduled
 * keep the file and caption they were scheduled with.
 *
 * The music is free for commercial use only with a credit in the caption, so
 * the video and its credit are always swapped in together.
 */
export const MUSIC_VERSION = 'puzzle-1';

// Video paths without ".mp4". All use "Puzzle Pieces" by Lee Rosevere: the history
// video as recorded, the rest a quicker version with a clock ticking in time
// (scripts/video-lessons/music/clock.py).
const WITH_MUSIC = new Set([
  '/social/pack-story-videos/history-of-ultrasound',
  '/social/pack-story-videos/ultrasound-artifacts-lying',
  '/social/pack-story-videos/how-to-read-an-ultrasound',
  '/social/pack-story-videos/doppler-color-wrong',
  '/social/pack-story-videos/bat-ultrasound-physics',
  '/social/pack-story-videos/ultrasound-animal-signs',
  '/social/pack-blog-videos-2/scrotal-ultrasound',
  '/social/pack-blog-videos-2/sonographer-benefits',
  '/social/pack-blog-videos-2/sonographer-day',
  '/social/pack-blog-videos-2/sonography-registries',
  '/social/pack-blog-videos-2/veterinary-sonographer',
  '/social/pack-three-apps/which-sonobuddy-app',
  '/social/demo-knobology-guides',
  '/social/demo-articles-jobs',
]);
const CREDIT = 'Music: "Puzzle Pieces" by Lee Rosevere, CC BY 3.0 (edited)';
const CREDIT_YOUTUBE = 'Music: "Puzzle Pieces" by Lee Rosevere (https://leerosevere.bandcamp.com), CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), edited';

/** The post with its music version and credit, or null if there's nothing to change. */
export function withMusic(post: PlannedPost, now: string): PlannedPost | null {
  if (post.status !== 'idea' && post.status !== 'ready') return null;
  // A sound picked in the planner wins.
  if (post.audio?.trackId || post.audio?.trackUrl || post.audio?.voiceText || post.audio?.voiceUrl) return null;
  if (post.media.length !== 1) return null;
  const path = post.media[0].url.replace(/\.mp4$/, '');
  const wide = path.endsWith('-youtube');
  if (!WITH_MUSIC.has(path.replace(/-youtube$/, ''))) return null;
  const credit = wide ? CREDIT_YOUTUBE : CREDIT;
  return {
    ...post,
    caption: post.caption.includes('Lee Rosevere') ? post.caption : `${post.caption}\n\n${credit}`,
    media: [{ ...post.media[0], url: `${path}-music.mp4` }],
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    updatedAt: now,
  };
}
