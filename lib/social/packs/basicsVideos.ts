import type { PlannedPost } from '../types';

/**
 * Six "ultrasound basics" shorts (about 35 s, vertical, voice and music) in the
 * style of the scrotal ultrasound video: what's normal, how to scan, what to report.
 * Files in public/social/pack-basics-videos/; made with scripts/video-lessons/bas.js.
 */
const DIR = '/social/pack-basics-videos';
/** The SonoBuddy Instagram account in Buffer. TikTok is uploaded by hand. */
const INSTAGRAM = '6b2350efb77058c040f2f99b';

// [id, title, file, day on the calendar, caption, hashtags (TikTok allows 5 at most)]
const VIDEOS: [string, string, string, string, string, string][] = [
  ['gallbladder', 'Gallbladder ultrasound basics', 'gallbladder-ultrasound.mp4', '2027-01-05',
    'Gallbladder ultrasound: normal size, how to scan it, and what to report right away ⚠️ Stones roll. Polyps stay put.\n\nWhat\u2019s your trick for finding a hidden gallbladder? 👇',
    '#sonographer #ultrasoundtech #gallbladder #sonographystudent #scanningtips'],
  ['leg-veins', 'Leg vein ultrasound basics', 'leg-vein-ultrasound.mp4', '2027-01-09',
    'Leg vein ultrasound: what\u2019s normal, how to scan it, and what to report right away ⚠️ A normal vein squeezes completely flat.\n\nSave this for your next DVT study 📌',
    '#sonographer #vasculartech #dvt #sonographystudent #scanningtips'],
  ['thyroid', 'Thyroid ultrasound basics', 'thyroid-ultrasound.mp4', '2027-01-12',
    'Thyroid ultrasound: normal size, how to scan it, and 3 nodule features to point out 👀\n\nWhich one do you see most? 👇',
    '#sonographer #ultrasoundtech #thyroid #sonographystudent #scanningtips'],
  ['kidney', 'Kidney ultrasound basics', 'kidney-ultrasound.mp4', '2027-01-16',
    'Kidney ultrasound: normal length, how to scan it, and what to report right away ⚠️ And always check the bladder too.\n\nLeft kidney or right kidney: which one gives you more trouble? 👇',
    '#sonographer #ultrasoundtech #kidney #sonographystudent #scanningtips'],
  ['aorta', 'Aorta ultrasound basics', 'aorta-ultrasound.mp4', '2027-01-19',
    'Aorta ultrasound: normal size, how to measure it, and what to report right away ⚠️ Outer wall to outer wall, every time.\n\nSend this to a student in clinicals 👇',
    '#sonographer #ultrasoundtech #aorta #sonographystudent #scanningtips'],
  ['ovary', 'Ovary ultrasound basics', 'ovary-ultrasound.mp4', '2027-01-23',
    'Ovary ultrasound: normal size, how to scan it, and what to report right away ⚠️ Seeing flow does not rule out torsion.\n\nSave this one 📌',
    '#sonographer #ultrasoundtech #obgynultrasound #sonographystudent #scanningtips'],
];

export function basicsVideoPosts(now: string): PlannedPost[] {
  return VIDEOS.map(([id, title, file, day, caption, tags]) => ({
    id: `basics-${id}`,
    title,
    series: 'Ultrasound basics',
    app: 'reference',
    format: 'demo',
    // The music is free for commercial use only with this credit.
    caption: `${caption}\n\nFull guide on the SonoBuddy blog. Link in bio.\n\n${tags}\n\nMusic: "Puzzle Pieces" by Lee Rosevere, CC BY 3.0 (edited)`,
    media: [{ url: `${DIR}/${file}`, type: 'video' as const }],
    // Voice and music are already in the video, so it can be scheduled as is.
    audio: { musicVolume: 1, voiceVolume: 1, renderedAt: now },
    channels: [INSTAGRAM],
    // 12:30 pm Eastern, when the scrotal ultrasound video went out.
    dueAt: `${day}T17:30:00.000Z`,
    // On the calendar only: nothing goes to Buffer until someone sends it.
    status: 'ready' as const,
    createdAt: now,
    updatedAt: now,
  }));
}
