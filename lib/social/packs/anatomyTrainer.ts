import type { PlannedPost } from '../types';

/**
 * "Why anatomy is so hard to remember" (1:51, vertical, voice and music): the
 * follow-up to "Why ultrasound is so hard to learn", pointing to the Anatomy
 * Trainer. Made with scripts/video-lessons (lesson `anhard`).
 */
export function anatomyTrainerPosts(now: string): PlannedPost[] {
  return [{
    id: 'anatomy-why-hard',
    title: 'Why anatomy is so hard to remember (post after the Anatomy Trainer is live)',
    series: 'Explainer video',
    app: 'reference',
    format: 'demo',
    // The music is free for commercial use only with this credit.
    caption: 'You studied the whole arm. You passed the test. Two weeks later, you can\u2019t name one artery 😭 It\u2019s not your memory. 3 reasons anatomy is so hard to remember, and how to make it stick.\n\nWhich artery or vein do you always mix up? 👇\n\nPractice it in the new Anatomy Trainer, in the SonoBuddy app. Link in bio.\n\n#sonographystudent #anatomy #sonographer #ultrasoundtech #studytips\n\nMusic: "Puzzle Pieces" by Lee Rosevere, CC BY 3.0 (edited)',
    media: [{ url: '/social/pack-anatomy-trainer/why-anatomy-is-so-hard.mp4', type: 'video' }],
    // Voice and music are already in the video, so it can be scheduled as is.
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    channels: [],
    // No date: it must not go out before the feature is in the app.
    dueAt: null,
    status: 'idea',
    createdAt: now,
    updatedAt: now,
  }];
}
