import type { PlannedPost } from '../types';

/**
 * "Which SonoBuddy do you need?": one post that explains all three apps by
 * color and moment (green = test, blue = scan, purple = image). A video and a
 * photo carousel. Meant to be pinned. Files in public/social/pack-three-apps/.
 */
const DIR = '/social/pack-three-apps';

const GUIDE =
  '🟢 For the test: SonoBuddy Registry Prep\n🔵 For the scan: SonoBuddy\n🟣 For the image: SonoBuddy AI (a study tool, not a diagnosis)';
// TikTok allows 5 hashtags at most.
const TAGS = '#sonography #sonographer #sonographystudent #ultrasoundtech #ardms';

export function threeAppsPosts(now: string): PlannedPost[] {
  const base = {
    series: 'Three apps',
    app: 'reference' as const,
    format: 'demo',
    channels: [],
    dueAt: null,
    status: 'idea' as const,
    createdAt: now,
    updatedAt: now,
  };
  return [
    {
      ...base,
      id: 'three-apps-video',
      title: 'Which SonoBuddy do you need? (pin this)',
      caption: `Wait, there are 3 SonoBuddy apps? 👀 Here's which one you need:\n\n${GUIDE}\n\nWhich one are you? Tell me your color 👇 All free to start. Link in bio.\n\n${TAGS}`,
      media: [{ url: `${DIR}/which-sonobuddy-app.mp4`, type: 'video' }],
      // The voice is already in the video, so it can be scheduled as is.
      audio: { musicVolume: 0, voiceVolume: 1, renderedAt: now },
    },
    {
      ...base,
      id: 'three-apps-carousel',
      title: 'Which SonoBuddy do you need? (photo slides)',
      caption: `Save this: which SonoBuddy app is for what 📌\n\n${GUIDE}\n\nAll free to start. Link in bio.\n\n${TAGS}`,
      media: [1, 2, 3, 4, 5].map((n) => ({ url: `${DIR}/three-apps-${n}.jpg`, type: 'image' as const })),
    },
  ];
}
