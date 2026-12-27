import type { PlannedPost } from './types';

/**
 * Background music for marketing videos that shipped without any. Each music
 * version is a separate file ("<name>-music.mp4") so posts already scheduled
 * keep the file and caption they were scheduled with.
 *
 * The tracks are free for commercial use only with a credit in the caption, so
 * the video and its credit are always swapped in together.
 */
export const MUSIC_VERSION = 'puzzle-1';

type Track = [title: string, license: '3.0' | '4.0'];

// Video path without ".mp4" → Lee Rosevere track ("Music for Podcasts" albums).
const TRACKS: Record<string, Track> = {
  '/social/pack-story-videos/history-of-ultrasound': ['Puzzle Pieces', '3.0'],
  '/social/pack-story-videos/ultrasound-artifacts-lying': ['Evening Glow', '3.0'],
  '/social/pack-story-videos/how-to-read-an-ultrasound': ['Not My Problem', '4.0'],
  '/social/pack-story-videos/doppler-color-wrong': ['Making It Look Easy', '4.0'],
  '/social/pack-story-videos/bat-ultrasound-physics': ['Biking in the Park', '3.0'],
  '/social/pack-story-videos/ultrasound-animal-signs': ['New Day', '3.0'],
  '/social/pack-blog-videos-2/scrotal-ultrasound': ['Content', '3.0'],
  '/social/pack-blog-videos-2/sonographer-benefits': ['Credit Roll', '3.0'],
  '/social/pack-blog-videos-2/sonographer-day': ['Bigger Questions', '4.0'],
  '/social/pack-blog-videos-2/sonography-registries': ["Here's Where Things Get Interesting", '4.0'],
  '/social/pack-blog-videos-2/veterinary-sonographer': ['Southside', '3.0'],
  '/social/pack-three-apps/which-sonobuddy-app': ['Cloudloop', '4.0'],
  '/social/demo-knobology-guides': ['Going Home', '3.0'],
  '/social/demo-articles-jobs': ['Max Flashback', '3.0'],
};

/** The post with its music version and credit, or null if there's nothing to change. */
export function withMusic(post: PlannedPost, now: string): PlannedPost | null {
  if (post.status !== 'idea' && post.status !== 'ready') return null;
  // A sound picked in the planner wins.
  if (post.audio?.trackId || post.audio?.trackUrl || post.audio?.voiceText || post.audio?.voiceUrl) return null;
  if (post.media.length !== 1) return null;
  const path = post.media[0].url.replace(/\.mp4$/, '');
  const wide = path.endsWith('-youtube');
  const track = TRACKS[path.replace(/-youtube$/, '')];
  if (!track) return null;
  const [title, license] = track;
  const credit = wide
    ? `Music: "${title}" by Lee Rosevere (https://leerosevere.bandcamp.com), CC BY ${license} (https://creativecommons.org/licenses/by/${license}/), edited`
    : `Music: "${title}" by Lee Rosevere, CC BY ${license} (edited)`;
  return {
    ...post,
    caption: post.caption.includes('Lee Rosevere') ? post.caption : `${post.caption}\n\n${credit}`,
    media: [{ ...post.media[0], url: `${path}-music.mp4` }],
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    updatedAt: now,
  };
}
