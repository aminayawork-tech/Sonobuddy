import type { PlannedPost } from '../types';
import { APPS, type AppId } from '../strategy';

/**
 * Story explainers in the style of "Why ultrasound is so hard to learn", one per
 * app. Each has a vertical cut (TikTok, Reels, Shorts) and a wide YouTube cut.
 * Voice only: add a trending sound in the app if wanted. Files in public/social/pack-story-videos/.
 */
const DIR = '/social/pack-story-videos';

// [id, app, title, file, caption hook, extra tags]
const VIDEOS: [string, AppId, string, string, string, string][] = [
  ["cracks","reference","The strange history of ultrasound","history-of-ultrasound.mp4","The machine behind the first baby scans was built to find cracks in metal 🤯 How ultrasound got from a war, to a water tank, to your scan room (with one very important steak 🥩).","#ultrasoundhistory #medicalhistory"],
  ["lying","prep","Your ultrasound machine is lying to you","ultrasound-artifacts-lying.mp4","Your ultrasound machine is lying to you 😳 Not because it's broken. Because it's guessing. 3 artifacts you'll see on the SPI, and what each one is really telling you.","#ultrasoundphysics #sonography"],
  ["static","ai","How to read an ultrasound image","how-to-read-an-ultrasound.mp4","Everyone else sees static. A sonographer sees a map 🗺️ How to read an ultrasound image in 3 simple rules: black is quiet, white is loud, gray is a crowd.","#sonography #ultrasound"],
];

// [id, app, YouTube title, file, description]
const YOUTUBE: [string, AppId, string, string, string][] = [
  ["cracks","reference","The Strange History of Ultrasound: a Submarine, a Water Tank and a Steak","history-of-ultrasound-youtube.mp4","The machine behind the first baby scans wasn't built for babies. It was built to find cracks in metal. How ultrasound went from hunting submarines, to a water tank in Denver, to Ian Donald's lab in Glasgow, and the first published ultrasound images of a fetus in 1958.\n\n0:00 Built to find cracks\n0:07 Three strange steps\n0:16 1. The submarine\n0:36 2. The water tank\n0:56 3. The steak\n1:21 The skill never changed\n1:31 Know what normal looks like\n1:40 SonoBuddy\n\nThe steak story is part of ultrasound folklore: it's widely told, so we say \"reportedly\".\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, and calculators. Free on iPhone and Android.\n\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\nWebsite: https://www.sonobuddy.com/\n\nEducational content only. Images are illustrations, not patient scans.\n\n#ultrasound #sonography #medicalhistory"],
  ["lying","prep","Your Ultrasound Machine Is Lying to You (Ultrasound Artifacts Explained)","ultrasound-artifacts-lying-youtube.mp4","Every ultrasound image is built on a few simple assumptions. When the body breaks one, you get an artifact. Mirror image, speed error, enhancement and shadowing, explained simply, plus why some artifacts are the best clue on the screen.\n\n0:00 Your machine is lying\n0:06 Why artifacts happen\n0:16 1. Mirror image\n0:34 2. Speed error\n0:48 3. Enhancement and shadowing\n1:03 The artifact is the clue\n1:14 Practice for the SPI\n1:25 SonoBuddy Registry Prep\n\nSonoBuddy Registry Prep: practice questions, timed mock exams and an SPI Artifact Drill. Free to start on iPhone and Android.\n\niPhone: https://apps.apple.com/us/app/sonopass-ultrasound-exam-prep/id6832092029\nAndroid: https://play.google.com/store/apps/details?id=com.sonopass.app\n\nRead more: https://www.sonobuddy.com/blog/ultrasound-artifacts-spi-exam/\n\nEducational content only. Images are illustrations, not patient scans.\n\n#ultrasoundphysics #spiexam #sonography"],
  ["static","ai","How to Read an Ultrasound Image: Black, White and Gray Explained","how-to-read-an-ultrasound-youtube.mp4","Ultrasound looks like static until you know what the shades mean. Black is quiet, white is loud, and gray is a crowd. A simple way to read any ultrasound image, plus three questions to ask when you feel lost.\n\n0:00 Static or a map?\n0:06 Your probe mostly listens\n0:21 1. Black is quiet\n0:33 2. White is loud\n0:42 3. Gray is a crowd\n0:53 Lost? Ask 3 questions\n1:05 Practice reading images\n1:16 SonoBuddy AI\n\nSonoBuddy AI labels structures on an ultrasound image and shows you what to notice. It is a study tool, not a diagnosis. Free to try on iPhone, Android and the web.\n\niPhone: https://apps.apple.com/us/app/sonobuddy-ai/id6835243858\nAndroid: https://play.google.com/store/apps/details?id=app.sonobuddy.ai\nWeb: https://www.sonobuddyai.com/\n\nEducational content only. Images are illustrations, not patient scans.\n\n#ultrasound #sonography #learnultrasound"],
];

const CTA: Partial<Record<AppId, string>> = {
  reference: "SonoBuddy: the pocket reference for sonographers. Link in bio.",
  prep: "SonoBuddy Registry Prep: free to start. Link in bio.",
  ai: "SonoBuddy AI: a study tool, not a diagnosis. Link in bio.",
};

export function storyVideoPosts(now: string): PlannedPost[] {
  const base = {
    series: 'Explainer video',
    format: 'demo',
    // The voice is already in the video, so it can be scheduled as is.
    audio: { musicVolume: 0, voiceVolume: 1, renderedAt: now },
    channels: [],
    dueAt: null,
    status: 'idea' as const,
    createdAt: now,
    updatedAt: now,
  };
  return [
    ...VIDEOS.map(([id, app, title, file, hook, tags]) => ({
      ...base,
      id: `story-${id}`,
      title,
      app,
      caption: `${hook}\n\n${CTA[app]}\n\n${APPS[app].tags} ${tags}`,
      media: [{ url: `${DIR}/${file}`, type: 'video' as const }],
    })),
    // The caption's first line is the YouTube title; the rest is the description.
    ...YOUTUBE.map(([id, app, title, file, desc]) => ({
      ...base,
      id: `story-${id}-youtube`,
      title: `${title} (YouTube)`,
      app,
      caption: `${title}\n\n${desc}`,
      media: [{ url: `${DIR}/${file}`, type: 'video' as const, wide: true }],
    })),
  ];
}
