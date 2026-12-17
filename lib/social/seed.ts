import type { PlannedPost } from './types';

/**
 * Starter content for the planner: the Notes cards, the group chat cards and
 * the two demo videos (files in public/social). Loaded once into an empty
 * planner as ideas; after that the planner's own copy is the source of truth.
 */

const TAGS = '#sonography #sonographer #ultrasoundtech #sonographystudent #scanlife';

// [file, title, hook]
const NOTES: [string, string, string][] = [
  ['notes-04-things-i-say-40-times-a-day.png', 'things i say 40 times a day', 'Deep breath in… and hold 😮‍💨 What do YOU say 40 times a day?'],
  ['notes-05-words-that-strike-fear-in-a-sonographer.png', 'words that strike fear', '“Add-on” at 4:58 👻 Which word scares you most?'],
  ['notes-06-new-grad-survival-kit.png', 'new grad survival kit', 'New grads, save this 🫶 What would you add to the kit?'],
  ['notes-07-questions-i-m-not-allowed-to-answer.png', 'questions i’m not allowed to answer', '“Is that bad?” 🙃 The doctor will go over it with you.'],
  ['notes-08-before-i-let-the-patient-go.png', 'before i let the patient go', 'My checklist before the patient leaves ✅ What’s on yours?'],
  ['notes-09-my-sonographer-love-languages.png', 'sonographer love languages', 'A full bladder is a love language 💙 Tag your scan buddy.'],
  ['notes-10-small-wins-today.png', 'small wins today', 'Got the pancreas tail. Ate lunch sitting down. 🏆 Share a small win!'],
  ['notes-11-how-i-know-it-s-going-to-be-a-long-day.png', 'long day signs', 'Someone said “it’s quiet today” 🙃 How do you know it’s a long one?'],
  ['notes-12-things-i-learned-my-first-year.png', 'first year lessons', 'What I wish I knew in year one 📝 What did you learn?'],
  ['notes-13-notes-to-my-student-self.png', 'notes to my student self', 'To every sono student: you belong here 💙'],
  ['notes-14-my-knobology-checklist.png', 'my knobology checklist', 'Depth, gain, TGC, focus, Doppler 🎛️ Practice it in SonoBuddy’s Knobology Trainer.'],
  ['notes-15-registry-study-plan-realistic-edition.png', 'registry study plan', 'The realistic registry study plan 📚 What’s your exam date?'],
  ['notes-16-things-my-wrist-has-been-through.png', 'things my wrist has been through', 'Please stretch your wrists, friends 🙏 What’s been hardest on yours?'],
  ['notes-17-night-shift-rules.png', 'night shift rules', 'Night shift rules 🌙 Don’t say the q word.'],
  ['notes-18-what-patients-think-vs-reality.png', 'patients think vs reality', 'What patients think vs reality 😅 Add one 👇'],
  ['notes-19-pre-shift-ritual.png', 'pre-shift ritual', 'Coffee #1, coffee #2 ☕ What’s your pre-shift ritual?'],
  ['notes-20-things-only-sonographers-understand.png', 'only sonographers understand', 'Gel on your scrubs. Always. 😂 Only sonographers get it.'],
  ['notes-21-things-i-double-check-every-time.png', 'things i double-check', 'Left vs right (twice) ✅ What do you always double-check?'],
  ['notes-22-my-scan-room-playlist.png', 'scan room playlist', 'Doppler whooshing on repeat 🎧 What’s on your scan room playlist?'],
  ['notes-23-why-i-love-this-job.png', 'why i love this job', 'Why I love this job 💙 Tell us yours.'],
];

const CHATS: [string, string, string][] = [
  ['chat-01-night-shift-group-chat-at-2am.png', 'Night shift chat: AAA', 'Night shift group chat at 2am 🌙 Aorta 3.2 cm: AAA or not?'],
  ['chat-02-the-group-chat-during-a-gallbladder.png', 'Gallbladder wall', 'GB wall 4 mm after a bagel 🥯 What would you note?'],
  ['chat-03-vascular-lab-chat-every-monday.png', 'Carotid SRU', 'Vascular lab chat, every Monday 🫀 Do you know your SRU criteria?'],
  ['chat-04-thyroid-days-in-the-group-chat.png', 'TI-RADS TR4', 'TR4, 1.2 cm: FNA or follow-up? 🦋'],
  ['chat-05-ed-group-chat-every-single-night.png', 'Appendix', 'ED group chat, every single night 🚑 Appendix 7 mm and won’t compress…'],
  ['chat-06-ob-group-chat-first-trimester-edition.png', 'First trimester criteria', 'First trimester edition 🤍 Know your SRU criteria.'],
  ['chat-07-gyn-group-chat-on-a-tuesday.png', 'Postmenopausal endometrium', 'Postmenopausal bleeding, endometrium 3 mm. Reassuring? 📝'],
  ['chat-08-ob-group-chat-at-5am.png', 'AFI', 'AFI 4.2 at 5am 😴 Oligo or not?'],
  ['chat-09-vascular-group-chat-doing-math-at-6am.png', 'ABI math', 'Doing ABI math at 6am 🧮 Ankle 98, brachial 140…'],
  ['chat-10-renal-group-chat-at-noon.png', 'Renal RI', 'Renal RI 0.78. Normal? 🫘 Plus the formula.'],
  ['chat-11-sono-group-chat-every-single-day.png', 'Spleen size', 'Spleen 14.5 cm. Big? 🤔'],
  ['chat-12-clinicals-group-chat-be-like.png', 'CBD post-chole', 'CBD 8 mm after a cholecystectomy 👀 Clinicals group chat be like…'],
  ['chat-13-abdomen-group-chat-2am-edition.png', 'Portal vein', 'Portal vein 14 mm and flowing the wrong way 😬'],
  ['chat-14-vascular-group-chat-plot-twist-edition.png', 'Subclavian steal', 'Vertebral flow going the wrong way?? Plot twist 🕵️'],
  ['chat-15-new-grad-group-chat-week-one.png', 'DVT new grad', 'New grad week one: the CFV won’t compress 😳'],
  ['chat-16-abdomen-group-chat-friday-edition.png', 'Pancreatic duct', 'Pancreatic duct 4 mm. Why is the pancreas always hiding? 👋'],
  ['chat-17-renal-group-chat-saturday-shift.png', 'Kidney size', 'Kidney 8.6 cm on a Saturday shift 🫘'],
  ['chat-18-every-sono-group-chat-doing-math.png', 'Bladder volume', 'L × W × H × 0.52 🧮 Who else forgets the 0.52?'],
  ['chat-19-ob-group-chat-12-weeks-edition.png', 'NT', 'NT 3.2 mm at 12 weeks 🤍 Do you know the CRL range?'],
  ['chat-20-registry-study-group-night-before.png', 'Nyquist limit', 'Registry study group, night before 📖 Nyquist limit is…?'],
];

const VIDEOS: [string, string, string, string][] = [
  ['demo-knobology-guides.mp4', 'Demo: image guides + Knobology', 'Demo video',
    'Every image in 20 exam protocols has a labeled guide, plus a hands-on Knobology Trainer 🎛️ Free to try on iPhone & Android.'],
  ['demo-articles-jobs.mp4', 'Demo: articles + jobs', 'Demo video',
    'POV: your sonography app also finds your next job 👀💼 Daily insights, 190+ articles and real ultrasound jobs you can search by city.'],
];

export function seedPosts(now: string): PlannedPost[] {
  const base = { channels: [], dueAt: null, status: 'idea' as const, createdAt: now, updatedAt: now };
  const card = (series: string, cta: string) => ([file, title, hook]: [string, string, string]): PlannedPost => ({
    ...base,
    id: file.replace(/\.(png|mp4)$/, ''),
    title,
    series,
    caption: `${hook}\n\n${cta}\n\n${TAGS}`,
    media: [{ url: `/social/${file}`, type: 'image' }],
  });
  return [
    ...NOTES.map(card('Notes', 'SonoBuddy: the pocket reference for sonographers. Link in bio.')).map((p) => ({ ...p, app: 'reference' as const, format: 'notes' })),
    ...CHATS.map(card('Group chat', 'Every value here is in SonoBuddy. Link in bio.')).map((p) => ({ ...p, app: 'reference' as const, format: 'chat' })),
    ...VIDEOS.map(([file, title, series, hook]) => ({
      ...base,
      id: file.replace(/\.mp4$/, ''),
      title,
      series,
      caption: `${hook}\n\nLink in bio.\n\n${TAGS}${file.includes('jobs') ? ' #ultrasoundjobs' : ''}`,
      media: [{ url: `/social/${file}`, type: 'video' as const }],
      app: 'reference' as const,
      format: 'demo',
    })),
  ];
}
