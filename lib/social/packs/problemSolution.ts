import type { PlannedPost } from '../types';
import { APPS } from '../strategy';

/**
 * Problem → solution videos (vertical cuts with voiceover, music and captions
 * already mixed in), one per pain point. Files in public/social/pack-problem-solution/.
 */
type App = 'reference' | 'prep' | 'ai';
// [id, app, title, file, caption hook, extra tags]
const VIDEOS: [string, App, string, string, string, string][] = [
  ['memorize', 'reference', 'Too many measurements to memorize', 'memorize-measurements.mp4',
    'CBD, aorta, GB wall, ICA velocity… quick, what are the cutoffs? 😅 Why memorizing every number fails mid-scan, and what to do instead.',
    '#sonographystudent #normalvalues'],
  ['scan-time', 'reference', 'Not enough scan time in clinicals', 'not-enough-scan-time.mp4',
    'How much time do you actually get on the probe in clinicals? 🫠 How to practice ultrasound away from the patient so your scan time goes to your hands.',
    '#sonographystudent #clinicals'],
  ['protocols', 'reference', 'Protocol sheets are just text', 'protocol-visuals.mp4',
    '"Long axis CBD." Great, but what should that image LOOK like? 👀 Learn protocols visually, step by step.',
    '#scanningprotocol #sonographystudent'],
  ['jobs', 'reference', 'Finding sonography jobs near you', 'sonography-jobs.mp4',
    'Tired of scrolling ten job sites for one sonography opening? 💼 Sonography jobs near you, updated every day.',
    '#sonographyjobs #ultrasoundjobs'],
  ['knobology', 'reference', 'Which knob do you turn?', 'knobology.mp4',
    'Image too dark, too bright, too grainy: which knob do you turn? 🎛️ Learn depth, gain, TGC and Doppler by doing, on a simulated machine.',
    '#knobology #ultrasoundphysics'],
  // "-2": re-cut with the new Pro pricing; pack-prep-price swaps it in for the old post.
  ['prep-cost-2', 'prep', 'Registry prep: $300+ per exam?', 'registry-prep-cost-v2.mp4',
    'Paying $300+ per specialty for registry review? 💸 SonoBuddy Prep covers all 9 ARDMS registries for $39.99 a year.',
    '#registryreview #mockexam'],
  ['ai-read', 'ai', 'What am I looking at?', 'read-ultrasound-images.mp4',
    'Staring at an ultrasound image with no idea what you\'re seeing? 🤔 Snap a teaching image, see the structures labeled, and ask why. A study tool, not a diagnosis.',
    '#ultrasoundimages #studytok'],
];

export function problemSolutionPosts(now: string): PlannedPost[] {
  return VIDEOS.map(([id, app, title, file, hook, tags]) => ({
    id: `problem-${id}`,
    title,
    series: 'Problem → solution video',
    app,
    format: 'demo',
    caption: `${hook}\n\n${APPS[app].name === 'Registry Prep' ? 'SonoBuddy Prep' : APPS[app].name}. Link in bio.\n\n${APPS[app].tags} ${tags}`,
    media: [{ url: `/social/pack-problem-solution/${file}`, type: 'video' as const }],
    // Voiceover and music are already in the video, so it can be scheduled as is.
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    channels: [],
    dueAt: null,
    status: 'idea' as const,
    createdAt: now,
    updatedAt: now,
  }));
}

/**
 * The same videos as wide (16:9) YouTube uploads. The caption's first line is the
 * YouTube title; the rest (description, chapters, links) is the description.
 */
// [id, app, YouTube title, file, description]
const YOUTUBE: [string, App, string, string, string][] = [
  [
    "memorize",
    "reference",
    "Too Many Ultrasound Measurements to Memorize? Do This Instead",
    "memorize-measurements-youtube.mp4",
    "Common bile duct, aorta, gallbladder wall, ICA velocities: every exam comes with its own normal values, and you need them mid-scan. Here is why memorizing every number fails, and a better way to keep the exact values one tap away.\n\n0:00 Quick quiz\n0:10 Every exam, its own numbers\n0:27 You need them mid-scan\n0:37 Why guessing fails\n0:46 Patterns, not every number\n0:53 Ranges at a glance\n1:04 Your specialty first\n1:12 SonoBuddy\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."
  ],
  [
    "scan-time",
    "reference",
    "Not Enough Scan Time in Clinicals? How to Practice Ultrasound Away From the Patient",
    "not-enough-scan-time-youtube.mp4",
    "In clinicals the patient comes first, and some days you barely touch the probe. Scanning is a motor skill, so here is how to practice everything you can away from the patient: the protocol order, the knobs and recognizing anatomy.\n\n0:00 Time on the probe\n0:06 The patient comes first\n0:18 Scanning is a motor skill\n0:28 The pressure\n0:37 Practice away from the patient\n0:49 Steps & Practice\n0:57 Knobology Trainer\n1:07 Image guides\n1:16 SonoBuddy\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."
  ],
  [
    "protocols",
    "reference",
    "Your Ultrasound Protocol Sheet Is Missing Something: Learn Protocols Visually",
    "protocol-visuals-youtube.mp4",
    "Most protocol sheets are a list of words: long axis CBD, sag mid kidney, transverse bifurcation. None of them show you what a good image looks like. Here is how to learn protocols visually, step by step, with image guides and practice.\n\n0:00 Protocol sheets\n0:06 Most protocols are just text\n0:17 So you guess\n0:28 Learn it visually\n0:39 Every step, in order\n0:46 See every key image\n0:55 Then practice it\n1:04 SonoBuddy\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags, a sonography job board and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."
  ],
  [
    "jobs",
    "reference",
    "How to Find Sonography Jobs Near You (Without Ten Job Sites)",
    "sonography-jobs-youtube.mp4",
    "General job boards bury sonography openings under unrelated roles and old postings. Here is a faster way to find sonography jobs near you, updated every day.\n\n0:00 Job hunting\n0:06 General job boards bury you\n0:17 Timing matters\n0:25 What you actually need\n0:32 Jobs updated daily\n0:42 Openings near you\n0:50 SonoBuddy\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags, a sonography job board and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."
  ],
  [
    "knobology",
    "reference",
    "Ultrasound Knobology: Learn Depth, Gain, TGC and Doppler by Doing",
    "knobology-youtube.mp4",
    "Knobology is usually taught fast: a lecture, a diagram, a few minutes on a machine. Here is why bad settings cost you, and how to practice depth, gain, TGC, focus, calipers and Doppler on a simulated machine.\n\n0:00 Which knob?\n0:06 Knobology is taught fast\n0:16 Bad settings cost you\n0:27 Learn it by doing\n0:34 Knobology Trainer\n0:43 Practice on a sim\n0:53 SonoBuddy\n\nSonoBuddy, the pocket reference for sonographers: normal values, step-by-step protocols with hands-on practice, calculators, pathology red flags, a sonography job board and a Knobology Trainer.\niPhone: https://apps.apple.com/us/app/sonobuddy-ultrasound-reference/id6761020726\nAndroid: https://play.google.com/store/apps/details?id=com.sonobuddy.app\n\nEducational reference only. Always follow your department protocols and the interpreting physician."
  ],
  [
    "prep-cost-2",
    "prep",
    "Registry Review Courses Cost $300+ per Exam. Here Is a Cheaper Way to Study",
    "registry-prep-cost-v2-youtube.mp4",
    "Many registry review courses charge $300 or more per specialty, and access often expires. Here is what to look for, and how SonoBuddy Prep covers every ARDMS registry for $39.99 a year.\n\n0:00 What registry prep costs\n0:06 It adds up fast\n0:16 It stacks up\n0:24 Same goal, different price\n0:37 Everything in one app\n0:46 Try it free first\n0:54 SonoBuddy Prep\n\nSonoBuddy Prep: practice questions, timed mock exams and flashcards for all 9 ARDMS registries. Pro is $39.99 a year, or $79.99 one-time for Pro Lifetime.\niPhone: https://apps.apple.com/us/app/sonopass-ultrasound-exam-prep/id6832092029\nAndroid: https://play.google.com/store/apps/details?id=com.sonopass.app\nWeb: https://www.sonopass.com\n\nEducational reference only. Always follow your department protocols and the interpreting physician."
  ],
  [
    "ai-read",
    "ai",
    "Learn to Read Ultrasound Images: Snap, Label, Ask Why",
    "read-ultrasound-images-youtube.mp4",
    "Ultrasound images are hard to read, and you do not always have someone to ask. Here is how to learn one image at a time: snap a teaching image, see the structures labeled, and ask follow-up questions. A study tool, not a diagnosis.\n\n0:00 What am I looking at?\n0:06 Images are hard to read\n0:18 Questions pile up\n0:25 One image at a time\n0:32 Snap it, understand it\n0:42 Ask anything\n0:52 A study tool, not a diagnosis\n1:02 SonoBuddy AI\n\nSonoBuddy AI: an AI study companion for ultrasound. Snap or upload a teaching image, see the structures labeled, and ask follow-up questions. 5 free AI study sessions every month.\niPhone: https://apps.apple.com/us/app/sonobuddy-ai/id6835243858\nAndroid: https://play.google.com/store/apps/details?id=app.sonobuddy.ai\nWeb: https://www.sonobuddyai.com\n\nEducational reference only. Always follow your department protocols and the interpreting physician."
  ]
];

export function problemSolutionYouTubePosts(now: string): PlannedPost[] {
  return YOUTUBE.map(([id, app, title, file, description]) => ({
    id: `problem-${id}-youtube`,
    title: `${title} (YouTube)`,
    series: 'Problem → solution video',
    app,
    format: 'demo',
    caption: `${title}\n\n${description}`,
    media: [{ url: `/social/pack-problem-solution/${file}`, type: 'video' as const, wide: true }],
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    channels: [],
    dueAt: null,
    status: 'idea' as const,
    createdAt: now,
    updatedAt: now,
  }));
}

/** Old Prep post id → its re-cut with the new Pro pricing. */
export const PREP_PRICE_REPLACES: Record<string, string> = {
  'problem-prep-cost-2': 'problem-prep-cost',
  'problem-prep-cost-2-youtube': 'problem-prep-cost-youtube',
};
