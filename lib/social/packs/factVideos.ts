import type { PlannedPost } from '../types';
import type { AppId } from '../strategy';

/**
 * Five short stories (57 to 73 s, vertical, voice and music): three surprising
 * ultrasound facts and two "why is it so hard" videos, spread over the 3 apps.
 * Files in public/social/pack-fact-videos/; made with scripts/video-lessons/facts.js.
 */
const DIR = '/social/pack-fact-videos';

const CTA: Record<string, string> = {
  reference: 'SonoBuddy: the pocket reference for sonographers. Link in bio.',
  prep: 'SonoBuddy Registry Prep: free to start. Link in bio.',
  ai: 'SonoBuddy AI: a study tool, not a diagnosis. Link in bio.',
};

// [id, app, title, file, caption, hashtags (TikTok allows 5 at most)]
const VIDEOS: [string, AppId, string, string, string, string][] = [
  ['quiet', 'reference', 'Why your sonographer goes quiet', 'why-your-sonographer-goes-quiet.mp4',
    'Your sonographer just went quiet. Did they find something bad? 😳 Most of the time, quiet just means busy. 3 reasons we stop talking.\n\nSonographers: what do you say when a patient asks, "Is it bad?" 👇',
    '#sonographer #sonography #ultrasoundtech #sonographerlife #ultrasound'],
  ['physics', 'prep', 'Why physics feels impossible', 'why-ultrasound-physics-feels-impossible.mp4',
    'You can find a gallbladder in 10 seconds. So why does the physics exam make you want to cry? 😭 It\u2019s not because you\u2019re bad at math. 3 real reasons, and what to do instead.\n\nWhich physics topic made you cry? 👇',
    '#sonographystudent #ultrasoundphysics #spiexam #ardms #sonography'],
  ['lighter', 'reference', 'There\u2019s a lighter in your probe', 'lighter-in-your-ultrasound-probe.mp4',
    'There\u2019s a barbecue lighter hiding inside your ultrasound probe 🔥 Not the flame. The trick. It\u2019s in your watch, too.\n\nDid you know this one? 👇',
    '#ultrasound #sonography #sciencefacts #sonographer #ultrasoundphysics'],
  ['trumpets', 'prep', 'Trumpets on a train', 'trumpets-on-a-train-doppler.mp4',
    'The science behind hearing a baby\u2019s heartbeat was proved by trumpet players. On a train. In 1845 🎺🚂 And yes, Doppler is on your exam.\n\nSend this to someone studying for the SPI 👇',
    '#doppler #sonographystudent #ultrasoundphysics #spiexam #sciencehistory'],
  ['baby3d', 'ai', 'That 3D baby picture isn\u2019t a photo', '3d-baby-picture-not-a-photo.mp4',
    'That 3D baby picture on the fridge? It isn\u2019t a photo 🤯 No camera. No light. It\u2019s made of sound, and the golden color is added by a computer.\n\nDid you get a 3D picture of yours? 👇',
    '#3dultrasound #ultrasound #sonography #pregnancy #sciencefacts'],
];

export function factVideoPosts(now: string): PlannedPost[] {
  return VIDEOS.map(([id, app, title, file, caption, tags]) => ({
    id: `fact-${id}`,
    title,
    series: 'Explainer video',
    app,
    format: 'demo',
    // The music is free for commercial use only with this credit.
    caption: `${caption}\n\n${CTA[app]}\n\n${tags}\n\nMusic: "Puzzle Pieces" by Lee Rosevere, CC BY 3.0 (edited)`,
    media: [{ url: `${DIR}/${file}`, type: 'video' as const }],
    // Voice and music are already in the video, so it can be scheduled as is.
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    channels: [],
    dueAt: null,
    status: 'idea' as const,
    createdAt: now,
    updatedAt: now,
  }));
}
