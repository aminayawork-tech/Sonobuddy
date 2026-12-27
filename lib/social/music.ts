import type { PlannedPost } from './types';

/**
 * Background music for marketing videos that shipped without any. Each music
 * version is a separate file ("<name>-music.mp4") so posts already scheduled
 * keep the file and caption they were scheduled with.
 *
 * The music is free for commercial use only with a credit in the caption, so
 * the video and its credit are always swapped in together.
 */
export const MUSIC_VERSION = 'puzzle-2';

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

const LABEL = ' (new music)';

/** The video's path without ".mp4" when it has a music version, looking past a sound mixed in from the planner. */
function videoPath(post: PlannedPost): string | null {
  for (const list of [post.media, post.sourceMedia]) {
    if (list?.length !== 1) continue;
    const path = list[0].url.replace(/\.mp4$/, '').replace(/-music$/, '');
    if (WITH_MUSIC.has(path.replace(/-youtube$/, ''))) return path;
  }
  return null;
}

/**
 * The post with its music version, credit and a "(new music)" label, or null if
 * there's nothing to change. An unscheduled post is updated in place. One that's
 * scheduled or posted keeps its video, and a new unscheduled post is made for
 * the music version. A post with its own voiceover is left alone.
 */
export function withMusic(post: PlannedPost, now: string): PlannedPost | null {
  const path = videoPath(post);
  if (!path || post.audio?.voiceText || post.audio?.voiceUrl) return null;
  const url = `${path}-music.mp4`;
  const inPlace = post.status === 'idea' || post.status === 'ready';
  if (post.title.endsWith(LABEL) || (!inPlace && post.media[0]?.url === url)) return null;
  const wide = path.endsWith('-youtube');
  const credit = wide ? CREDIT_YOUTUBE : CREDIT;
  const next: PlannedPost = {
    ...post,
    title: `${post.title.slice(0, 120 - LABEL.length)}${LABEL}`,
    caption: post.caption.includes('Lee Rosevere') ? post.caption : `${post.caption}\n\n${credit}`,
    media: [{ url, type: 'video', ...(wide ? { wide: true } : {}) }],
    sourceMedia: undefined,
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    updatedAt: now,
  };
  if (inPlace) return next;
  return { ...next, id: `${post.id}-music`, status: 'idea', dueAt: null, buffer: undefined, postedManually: undefined, createdAt: now };
}
