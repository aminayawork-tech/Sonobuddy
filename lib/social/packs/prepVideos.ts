import type { PlannedPost } from '../types';

/**
 * Registry Prep update promo (44 s vertical, voice and music): every RVT, SPI and
 * Abdomen lesson now has its own video. File in public/social/pack-prep-videos/;
 * made with scripts/video-lessons/promo.
 */
export function prepVideoPosts(now: string): PlannedPost[] {
  return [{
    id: 'prep-new-video-lessons',
    title: 'Registry Prep: new video lessons',
    series: 'Demo video',
    app: 'prep',
    format: 'demo',
    caption:
      'Read the same page 3 times and it\u2019s still not sticking? 😵‍💫 Every RVT, SPI and Abdomen lesson in SonoBuddy Registry Prep now has its own short video, in plain English.\n\n' +
      '▶️ Watch it\n✅ Take the quick check\n⏱️ Then a full mock exam, with the timer running\n\n' +
      'The first video is free. Which exam are you studying for? 👇 Link in bio.\n\n' +
      // TikTok allows 5 hashtags at most.
      '#sonography #sonographystudent #ultrasoundstudent #ardms #registryprep\n\n' +
      // The music is free for commercial use only with this credit.
      'Music: "Puzzle Pieces" by Lee Rosevere, CC BY 3.0 (edited)',
    media: [{ url: '/social/pack-prep-videos/prep-new-video-lessons.mp4', type: 'video' }],
    // Voice and music are already in the video, so it can be scheduled as is.
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    channels: [],
    dueAt: null,
    status: 'idea',
    createdAt: now,
    updatedAt: now,
  }];
}
