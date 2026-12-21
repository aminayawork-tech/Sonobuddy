import type { PlannedPost } from '../types';
import { APPS } from '../strategy';

/**
 * Explainer videos (vertical cuts for TikTok, Reels and YouTube Shorts), made
 * with a voiceover and music already mixed in, so they can go straight to
 * Buffer. Files in public/social/pack-explainers/.
 */
// [id, title, file, caption hook, extra tags]
const VIDEOS: [string, string, string, string, string][] = [
  ['why-hard', 'Why ultrasound is so hard to learn', 'why-ultrasound-is-hard.mp4',
    'You know the anatomy. Then you pick up the probe and the screen looks like static 😵‍💫 3 reasons ultrasound is so hard to learn, and how practice makes it click.',
    '#sonographystudent #ultrasoundtraining'],
  ['why-hard-short', 'Why ultrasound is hard (short cut)', 'why-ultrasound-is-hard-short.mp4',
    'Why does ultrasound feel impossible at first? Every image is a slice, your hands and eyes are in two places, and everything happens at once 🧠',
    '#sonographystudent #ultrasoundtraining'],
  ['work-from-home', 'Can sonographers work from home?', 'work-from-home.mp4',
    'Can sonographers REALLY work from home? 👀 4 realistic remote paths: teleultrasound image review, teaching online, clinical applications and AI validation.',
    '#remotejobs #ultrasoundjobs'],
  ['work-abroad', 'Working as a sonographer abroad', 'work-abroad.mp4',
    'Want to work abroad as a sonographer? 🌎 How credentials transfer between the US, Canada, the UK and Australia (spoiler: no automatic reciprocity).',
    '#travelsonographer #ultrasoundjobs'],
];

export function explainerPosts(now: string): PlannedPost[] {
  return VIDEOS.map(([id, title, file, hook, tags]) => ({
    id: `explainer-${id}`,
    title,
    series: 'Explainer video',
    app: 'reference' as const,
    format: 'demo',
    caption: `${hook}\n\nSonoBuddy: the pocket reference for sonographers. Link in bio.\n\n${APPS.reference.tags} ${tags}`,
    media: [{ url: `/social/pack-explainers/${file}`, type: 'video' as const }],
    // Voiceover and music are already in the video, so it can be scheduled as is.
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    channels: [],
    dueAt: null,
    status: 'idea' as const,
    createdAt: now,
    updatedAt: now,
  }));
}
