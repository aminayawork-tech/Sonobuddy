import type { PlannedPost } from '../types';
import { APPS } from '../strategy';

/**
 * Videos that go with the top blog articles. Each has a vertical cut (TikTok,
 * Reels, Shorts) and a wide YouTube cut whose description links back to the
 * article. Voiceover and music are mixed in. Files in public/social/pack-blog-videos/.
 */
const DIR = '/social/pack-blog-videos';

// [id, title, file, caption hook, extra tags]
const VIDEOS: [string, string, string, string, string][] = [
  ["first-trimester", "First trimester measurements", "first-trimester-measurements.mp4", "CRL, NT and the gestational sac: the first trimester numbers every sonographer should know 🤰 Values by week, and which findings to report.", "#obultrasound #firsttrimester"],
  ["pancreas", "Can't see the pancreas?", "pancreas-ultrasound.mp4", "Bowel gas hiding the pancreas again? 😤 Normal values by segment, the 3 mm duct rule, landmarks, and tricks to actually see it.", "#abdominalultrasound #scanningtips"],
  ["shortage", "The sonographer shortage", "sonographer-shortage.mp4", "Hospitals are struggling to hire sonographers 📈 Why the shortage persists, where it is sharpest, and how to use it when you negotiate.", "#sonographerlife #ultrasoundjobs"],
  ["credentials", "Which sonography credential?", "sonography-credentials.mp4", "RDMS, RDCS, RVT, RCS… 🤯 Every main sonography credential explained simply: the SPI, general, cardiac, vascular and CCI.", "#ardms #sonographystudent"],
  ["pediatric", "How to become a pediatric sonographer", "pediatric-sonographer.mp4", "Want to scan kids? 👶 What makes pediatric sonography different, the credential you need, and how to get experience.", "#pediatricsonography #sonographystudent"],
];

// [id, YouTube title, file, description]
const YOUTUBE: [string, string, string, string][] = [
  ["first-trimester", "First Trimester Ultrasound Measurements: CRL, NT and the Gestational Sac", "first-trimester-measurements-youtube.mp4", "The first trimester measurements every sonographer should know: when the gestational and yolk sacs appear, CRL by week for dating, nuchal translucency criteria, and which findings to report promptly.\n\n0:00 First trimester numbers\n0:06 The gestational sac\n0:18 CRL by week\n0:34 Nuchal translucency\n0:54 Findings to report\n1:11 Normal values in your pocket\n1:18 Read the full guide\n1:29 SonoBuddy\n\nRead the full guide: https://www.sonobuddy.com/blog/first-trimester-ultrasound-measurements/\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags, a sonography job board and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."],
  ["pancreas", "Pancreas Ultrasound: Normal Values and Tricks When You Can't See It", "pancreas-ultrasound-youtube.mp4", "Normal pancreas size by segment, pancreatic duct diameter, echogenicity with age, the landmarks to find it, and practical tricks to get past bowel gas.\n\n0:00 Hard to see\n0:06 Normal size\n0:16 Pancreatic duct\n0:28 Echogenicity\n0:39 Landmarks\n0:49 Beat the bowel gas\n1:01 Read the full guide\n1:12 SonoBuddy\n\nRead the full guide: https://www.sonobuddy.com/blog/pancreas-ultrasound-normal-values/\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags, a sonography job board and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."],
  ["shortage", "The Sonographer Shortage: What It Means for Your Pay (and How to Use It)", "sonographer-shortage-youtube.mp4", "Why sonographers are hard to hire, where the shortage is sharpest, and how to use it when you negotiate a new job or a raise.\n\n0:00 The shortage\n0:06 Why it persists\n0:20 Demand keeps growing\n0:32 Where it's sharpest\n0:42 Use your leverage\n0:55 Already employed?\n1:05 Find jobs near you\n1:12 Read the full guide\n1:20 SonoBuddy\n\nRead the full guide: https://www.sonobuddy.com/blog/sonographer-shortage-2026/\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags, a sonography job board and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."],
  ["credentials", "Sonography Credentials Explained: RDMS, RDCS, RVT and CCI", "sonography-credentials-youtube.mp4", "The main sonography credentials in plain language: the SPI, RDMS specialties, cardiac (RDCS), vascular (RVT), and the CCI options, plus how to keep them active.\n\n0:00 Which credential?\n0:09 Start with the SPI\n0:18 RDMS: general\n0:30 RDCS: cardiac\n0:38 RVT: vascular\n0:45 CCI options\n0:59 Keep growing\n1:09 Read the full guide\n1:19 SonoBuddy\n\nRead the full guide: https://www.sonobuddy.com/blog/sonographer-specializations-complete-guide/\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags, a sonography job board and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."],
  ["pediatric", "How to Become a Pediatric Sonographer", "pediatric-sonographer-youtube.mp4", "What makes pediatric sonography different, the RDMS pediatric credential, how to get pediatric experience, and the skills to build.\n\n0:00 Pediatric sonography\n0:05 What's different\n0:18 Ultrasound comes first\n0:26 The credential\n0:38 Getting experience\n0:49 Skills to build\n0:59 Read the full guide\n1:10 SonoBuddy\n\nRead the full guide: https://www.sonobuddy.com/blog/pediatric-sonographer-requirements/\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags, a sonography job board and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."],
];

const base = (now: string) => ({
  series: 'Blog video',
  app: 'reference' as const,
  format: 'demo',
  // Voiceover and music are already in the video, so it can be scheduled as is.
  audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
  channels: [],
  dueAt: null,
  status: 'idea' as const,
  createdAt: now,
  updatedAt: now,
});

export function blogVideoPosts(now: string): PlannedPost[] {
  const vertical = VIDEOS.map(([id, title, file, hook, tags]) => ({
    ...base(now),
    id: `blogvid-${id}`,
    title,
    caption: `${hook}\n\nFull guide on the SonoBuddy blog. Link in bio.\n\n${APPS.reference.tags} ${tags}`,
    media: [{ url: `${DIR}/${file}`, type: 'video' as const }],
  }));
  // The caption's first line is the YouTube title; the rest is the description.
  const wide = YOUTUBE.map(([id, title, file, desc]) => ({
    ...base(now),
    id: `blogvid-${id}-youtube`,
    title: `${title} (YouTube)`,
    caption: `${title}\n\n${desc}`,
    media: [{ url: `${DIR}/${file}`, type: 'video' as const, wide: true }],
  }));
  return [...vertical, ...wide];
}
