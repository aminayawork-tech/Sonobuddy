import type { PlannedPost } from '../types';
import { APPS } from '../strategy';

/**
 * SonoBuddy AI app demo (27 s vertical, music only, no voiceover): snap an
 * image, AI labels the anatomy, explains findings, follow-up questions.
 * File in public/social/pack-ai-demo/.
 */
export function aiDemoPosts(now: string): PlannedPost[] {
  return [{
    id: 'ai-demo-walkthrough',
    title: 'SonoBuddy AI demo: snap, label, ask',
    series: 'Demo video',
    app: 'ai',
    format: 'demo',
    caption:
      'Staring at an ultrasound with no idea what you\u2019re seeing? 👀 Snap a teaching image, see the anatomy labeled, get study tips for your next views, and ask follow-up questions. ' +
      'Try 5 scans free on iPhone & Android. An educational study tool, not medical advice.\n\nLink in bio.\n\n' +
      // TikTok allows 5 hashtags at most.
      `${APPS.ai.tags} #sonobuddyai`,
    media: [{ url: '/social/pack-ai-demo/sonobuddy-ai-demo.mp4', type: 'video' }],
    // Music is already in the video, so it can be scheduled as is.
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    channels: [],
    dueAt: null,
    status: 'idea',
    createdAt: now,
    updatedAt: now,
  }];
}
