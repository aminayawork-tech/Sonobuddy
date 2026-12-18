import type { PlannedPost } from '../types';
import { APPS } from '../strategy';

/**
 * "Guess the normal" quizzes: one number per post, the full ranges stay in the app.
 * Each one replaces a normal-values table card from the earlier packs, which gave
 * the whole reference away on TikTok. Images: public/social/pack-dec-jan/.
 */
// [id, post it replaces, question, hook]
const POSTS: [string, string, string, string][] = [
  ["sb-guess-01","dj-sb-values-01","Normal common bile duct in an adult: up to…","How wide can a normal CBD be? 🤔"],
  ["sb-guess-02","dj-sb-values-02","An abdominal aorta is aneurysmal from…","When does an aorta become an AAA?"],
  ["sb-guess-03","dj-sb-values-03","Normal spleen length: up to…","Spleen size: guess the cutoff"],
  ["sb-guess-04","dj-sb-values-04","Normal adult kidney length?","How long is a normal kidney? 🫘"],
  ["sb-guess-05","dj-sb-values-05","Normal gallbladder wall, fasting: up to…","GB wall: guess the number"],
  ["sb-guess-06","dj-sb-values-06","Normal main portal vein diameter: up to…","Portal vein: how wide is normal?"],
  ["sb-guess-07","dj-sb-values-07","Postmenopausal bleeding: the endometrium is reassuring up to…","Endometrial thickness: the number that matters"],
  ["sb-guess-08","dj-sb-values-08","ICA peak systolic velocity under 50% stenosis: below…","Carotid velocities: guess the cutoff 📈"],
  ["sb-guess-09","dj-sb-values-09","A normal ankle-brachial index is…","ABI: what’s normal? 🦵"],
  ["sb-guess-10","dj-sb-values-10","Normal intrarenal resistive index: up to about…","Renal RI: guess the normal"],
  ["sb-guess-11","dj-sb-values-11","Normal pancreatic duct: up to…","Pancreatic duct: one number to remember"],
  ["sb-guess-12","dj-sb-values-12","A normal amniotic fluid index is…","AFI: guess the normal range 💧"],
  ["sb-guess-13","dj-sb-values-13","At 11–13+6 weeks, nuchal translucency is increased from…","NT: what’s the cutoff?"],
  ["sb-guess-14","dj-sb-values-14","At 16–24 weeks, a normal cervix is at least…","Cervical length: guess the number 📏"],
  ["sb-guess-15","dj-sb-values-15","Normal LV ejection fraction: at least…","EF: what counts as normal? 🫀"],
  ["sb-guess-16","dj-sb-values-16","Normal post-void residual: up to…","PVR: guess the normal"],
  ["sb-guess-17","dj-sb-values-17","Normal median nerve area at the carpal tunnel: up to…","Carpal tunnel: guess the number ✋"],
];

export const GUESS_REPLACES: Record<string, string> = Object.fromEntries(POSTS.map(([id, old]) => [`dj-${id}`, old]));

export function guessNormalPosts(now: string): PlannedPost[] {
  return POSTS.map(([id, , question, hook]) => ({
    id: `dj-${id}`,
    title: question.replace(/…$/, ''),
    series: 'Guess the normal',
    app: 'reference' as const,
    format: 'values',
    caption: `${hook}\n\nComment your answer, then check slide 2. Every range, cutoff and how to measure it is in SonoBuddy. Link in bio.\n\n${APPS.reference.tags}`,
    media: [1, 2].map((n) => ({ url: `/social/pack-dec-jan/${id}-${n}.jpg`, type: 'image' as const })),
    channels: [],
    dueAt: null,
    status: 'idea' as const,
    createdAt: now,
    updatedAt: now,
  }));
}
