import type { PlannedPost } from '../types';
import type { AppId } from '../strategy';

/**
 * Notes cards for Dec 28, 2026 to Jan 31, 2027: one a day, written for its date.
 * Instagram size (4:5) in public/social/notes-ig, TikTok size (9:16) in
 * public/social. Drawn by scripts/social/notes.js.
 */
export interface NoteCard { n: number; day: string; app: AppId; time: string; title: string; lines: string[]; caption: string }

const R = '#sonographer #ultrasoundtech #relatable #sonographylife';
const N = '#newgradsonographer #sonographer #ultrasoundtech #sonographylife';
const S = '#sonographystudent #sonographer #ultrasoundtech #clinicals';
const P = '#registryprep #sonographystudent #ARDMS #ultrasoundtech';
const A = '#sonographystudent #ultrasoundtech #learnultrasound #sonographer';

export const JAN_NOTES: NoteCard[] = [
  { n: 24, day: '2026-12-29', app: 'reference', time: 'Today at 7:12 AM', title: 'things i’m leaving in 2026',
    lines: ['scanning with my shoulder by my ear', 'saying “quick add-on” like it’s real', 'skipping lunch to catch up', 'holding my own bladder for 6 hours', 'pretending my wrist is fine'],
    caption: `scanning with my shoulder by my ear, skipping lunch to catch up, pretending my wrist is fine. all of it stays in 2026 👋 what are you leaving behind? ${R}` },
  { n: 25, day: '2026-12-30', app: 'reference', time: 'Today at 12:41 PM', title: 'my 2026, in ultrasound',
    lines: ['gallbladders scanned: lost count', '“deep breath in”: at least a million', 'bottles of gel: yes', 'lunches eaten warm: 4', 'patients who made my day: so many'],
    caption: `gallbladders: lost count. bottles of gel: yes. lunches eaten warm: 4. patients who made my day: so many 💙 sum up your 2026 in one line 👇 ${R}` },
  { n: 26, day: '2027-01-09', app: 'prep', time: 'Today at 9:03 PM', title: 'if 2027 is your registry year',
    lines: ['pick the date first, then study', 'physics before everything', '20 questions a day beats 200 on Sunday', 'read why you got it wrong', 'you don’t have to feel ready to start'],
    caption: `pick the date first. physics before everything. 20 questions a day beats 200 on sunday 📚 which exam are you taking in 2027? we’ll cheer for you 👇 ${P}` },
  { n: 27, day: '2026-12-31', app: 'reference', time: 'Today at 5:58 PM', title: 'new year’s eve, working edition',
    lines: ['the countdown is to 7 AM', 'sparkling water in the break room', '“happy new year, deep breath in”', 'the ED did not get the holiday memo', 'thank you to everyone on tonight'],
    caption: `the countdown is to 7 AM. “happy new year, now deep breath in” 🎉 who’s working tonight? tag them so we can say thank you 💙 ${R}` },
  { n: 28, day: '2027-01-01', app: 'reference', time: 'Today at 8:00 AM', title: 'my sonographer resolutions',
    lines: ['raise the bed. every time.', 'stretch before my shoulder asks', 'drink water like i tell patients to', 'learn one new protocol a month', 'be who i needed as a student'],
    caption: `raise the bed. every time. drink water like i tell my patients to. be who i needed as a student ✨ what’s yours for 2027? ${R}` },
  { n: 29, day: '2027-01-02', app: 'reference', time: 'Today at 10:26 AM', title: 'green flags in a sonography job',
    lines: ['they ask about your wrist', 'the beds go up AND down', 'someone covers your lunch', 'exam times that make sense', 'radiologists who pick up the phone'],
    caption: `the beds go up AND down. someone covers your lunch. radiologists who pick up the phone 💚 what’s your biggest green flag? ${R} #ultrasoundjobs` },
  { n: 30, day: '2027-01-03', app: 'prep', time: 'Today at 7:35 PM', title: 'sunday study plan (realistic)',
    lines: ['open the laptop', 'reorganize my highlighters', 'one topic, 25 minutes', '10 practice questions', 'close the laptop feeling proud'],
    caption: `step 1: open the laptop. step 2: reorganize my highlighters. step 3: actually, one topic for 25 minutes 😌 what are you studying today? ${P}` },
  { n: 31, day: '2027-01-04', app: 'reference', time: 'Today at 6:48 AM', title: 'first monday back',
    lines: ['forgot my login', 'the schedule did not miss me', 'someone moved my chair', '14 outpatients and a dream', 'the good probe is missing'],
    caption: `forgot my login. someone moved my chair. 14 outpatients and a dream 🫠 how’s your first monday back going? ${R}` },
  { n: 32, day: '2027-01-05', app: 'reference', time: 'Yesterday at 3:20 PM', title: 'things patients tell me mid-scan',
    lines: ['their whole surgical history, at the end', '“i ate, but only a little”', '“my cousin does what you do”', 'a really good soup recipe', '“you must see everything in there”'],
    caption: `“i ate, but only a little.” “my cousin does what you do.” and once, a really good soup recipe 🍲 what’s the best thing a patient told you mid-scan? (no names!) ${R}` },
  { n: 33, day: '2027-01-06', app: 'reference', time: 'Today at 1:15 PM', title: 'signs you’ve been scanning too long',
    lines: ['you tilt your phone to see better', 'you say “breathe normally” to friends', 'you label your leftovers “LT”', 'you look at clouds and see a kidney', 'you own five wrist braces'],
    caption: `you tilt your phone to see better. you label your leftovers “LT” 😂 add yours 👇 ${R}` },
  { n: 34, day: '2027-01-07', app: 'ai', time: 'Today at 4:44 PM', title: 'how i learned to read images',
    lines: ['find the diaphragm first', 'then the liver', 'then name what’s next to it', 'black, gray, white: ask why', 'look at a few every single day'],
    caption: `find one thing you know. name what’s next to it. ask why it’s black, gray or white 🔍 what structure took you the longest to find? ${A}` },
  { n: 35, day: '2027-01-08', app: 'reference', time: 'Today at 4:57 PM', title: 'friday at 4:57',
    lines: ['my coat is on', 'the machine is wiped down', 'the phone rings', '“are you still here?”', 'i am, unfortunately, still here'],
    caption: `coat on. machine wiped down. the phone rings. “are you still here?” ☎️ tell me your worst friday add-on 👇 ${R}` },
  { n: 36, day: '2026-12-28', app: 'reference', time: 'Today at 11:08 AM', title: 'what my family thinks i do',
    lines: ['mom: “she’s basically a doctor”', 'uncle: “can you check my knee?”', 'grandma: “the baby pictures!”', 'friends: “so, x-rays?”', 'me: tiny math in a dark room'],
    caption: `mom: basically a doctor. friends: so, x-rays? me: tiny math in a dark room 🧮 what does your family think you do? ${R}` },
  { n: 37, day: '2027-01-10', app: 'prep', time: 'Today at 6:30 PM', title: 'physics, translated',
    lines: ['attenuation: sound gets tired', 'impedance: how hard it is to get in', 'aliasing: too fast to keep up', 'axial resolution: front to back', 'ALARA: be gentle'],
    caption: `attenuation: sound gets tired. aliasing: too fast to keep up. ALARA: be gentle 🫶 which physics word should we translate next? ${P} #spiexam` },
  { n: 38, day: '2027-01-11', app: 'reference', time: 'Today at 7:02 AM', title: 'things i googled as a new grad',
    lines: ['“normal cbd after gallbladder removed”', '“which way is hepatopetal”', '“is it supposed to look like that”', '“how to get gel out of hair”', '“how long until i feel confident”'],
    caption: `“which way is hepatopetal.” “how to get gel out of hair.” “how long until i feel confident” 💙 (now the values live in my pocket, in SonoBuddy.) what did you google? ${N}` },
  { n: 39, day: '2027-01-12', app: 'reference', time: 'Today at 2:33 PM', title: 'the order said',
    lines: ['“pain”', '“R/O”', '“per patient request”', '“abdomen” (it was a leg)', '“see notes” (there were no notes)'],
    caption: `“pain.” “see notes.” there were no notes 📝 what’s the best clinical history you’ve ever been given? ${R}` },
  { n: 40, day: '2027-01-13', app: 'reference', time: 'Today at 9:51 AM', title: 'to the student in my room today',
    lines: ['your hands will learn this', 'nobody finds the pancreas on day 3', 'ask me again, i don’t mind', 'take the probe. i’m right here.', 'you’re doing better than you think'],
    caption: `nobody finds the pancreas on day 3. ask me again, i don’t mind. take the probe, i’m right here 💙 tag the tech who taught you ${S}` },
  { n: 41, day: '2027-01-14', app: 'prep', time: 'Today at 10:12 PM', title: 'things i said while studying for SPI',
    lines: ['“i passed physics once, somehow”', '“why are there so many formulas”', '“so it’s all the speed of sound?”', '“wait, i get it now”', '“never mind”'],
    caption: `“wait, i get it now.” “never mind” 😵‍💫 what SPI topic keeps doing this to you? ${P} #spiexam` },
  { n: 42, day: '2027-01-15', app: 'reference', time: 'Today at 12:20 PM', title: 'sonographer lunch menu',
    lines: ['half a granola bar, 10:40', 'someone’s birthday cake, 1:15', 'cold coffee, all day', 'crackers from my scrub pocket', 'dinner, in the car'],
    caption: `half a granola bar at 10:40. someone’s birthday cake at 1:15. dinner, in the car 🍰 what did you actually eat today? ${R}` },
  { n: 43, day: '2027-01-16', app: 'reference', time: 'Today at 9:40 AM', title: 'kind things patients have said',
    lines: ['“you have warm hands”', '“thank you for explaining”', '“i was so scared until you”', '“you didn’t rush me”', 'i remember every single one'],
    caption: `“you didn’t rush me.” “i was so scared until you.” i remember every single one 🥹 what’s one you’ll never forget? ${R}` },
  { n: 44, day: '2027-01-17', app: 'prep', time: 'Today at 5:05 PM', title: 'one week before the registry',
    lines: ['no new topics', 'one timed practice test', 'redo only what you missed', 'find the testing center', 'sleep is studying too'],
    caption: `no new topics. redo only what you missed. sleep is studying too 😴 save this for your last week 📌 when’s your exam? ${P}` },
  { n: 45, day: '2027-01-18', app: 'reference', time: 'Today at 7:18 AM', title: 'monday, but make it vascular',
    lines: ['three carotids before 10', 'the leg swelling is “new”', 'my angle: 60 or less', 'my patience: also 60 or less', 'whoosh is my love language'],
    caption: `three carotids before 10. my angle: 60 or less. my patience: also 60 or less 🩸 vascular techs, how’s your monday? ${R} #vascularultrasound` },
  { n: 46, day: '2027-01-19', app: 'reference', time: 'Today at 3:47 PM', title: 'bowel gas: a love story',
    lines: ['i saw you. i lost you.', 'i rolled the patient for you', 'i pressed (gently)', 'i tried another window', 'the pancreas was never yours to hide'],
    caption: `i rolled the patient for you. i tried another window. the pancreas was never yours to hide 💔 what’s your best bowel gas trick? ${R}` },
  { n: 47, day: '2027-01-20', app: 'reference', time: 'Yesterday at 8:29 PM', title: 'my body after 10 gallbladders',
    lines: ['shoulder: filed a complaint', 'wrist: on strike', 'neck: turned left, stayed left', 'feet: which feet?', 'heart: still loves this job'],
    caption: `shoulder: filed a complaint. wrist: on strike. heart: still loves this job 💙 please raise your bed today. what hurts most on yours? ${R} #ergonomics` },
  { n: 48, day: '2027-01-21', app: 'ai', time: 'Today at 1:58 PM', title: 'what ultrasound looks like to',
    lines: ['patients: a snowstorm', 'my dad: “is that the baby?” (it’s a liver)', 'students: a snowstorm with pressure', 'me, year one: gray', 'me now: home'],
    caption: `patients: a snowstorm. my dad: “is that the baby?” it’s a liver. me now: home 🥹 when did it finally click for you? ${A}` },
  { n: 49, day: '2027-01-22', app: 'reference', time: 'Today at 4:15 PM', title: 'things i’ve said to a machine',
    lines: ['“not today”', '“please don’t freeze”', '“i pressed that. i did press that.”', '“who changed my preset”', '“thank you” (it booted up)'],
    caption: `“please don’t freeze.” “who changed my preset.” “thank you” (it booted up) 🖥️ does your machine have a name? ${R}` },
  { n: 50, day: '2027-01-23', app: 'reference', time: 'Today at 10:02 AM', title: 'advice i’d give a new grad',
    lines: ['slow is smooth. smooth gets fast.', 'write down every tip', 'protect your shoulder on day one', 'look it up. nobody memorized it all.', 'the first year is hard for everyone'],
    caption: `slow is smooth, and smooth gets fast. look it up, nobody memorized it all. the first year is hard for everyone 💙 what would you add? save this for a new grad 📌 ${N}` },
  { n: 51, day: '2027-01-24', app: 'prep', time: 'Today at 8:11 PM', title: 'my study excuses, ranked',
    lines: ['5. i’ll start on monday', '4. i need a new notebook', '3. my cat is on my notes', '2. i’ll learn it in clinicals', '1. i’ll just do one practice question… fine'],
    caption: `4. i need a new notebook. 3. my cat is on my notes. 1. fine, just one practice question 🐈 what’s your number one? ${P}` },
  { n: 52, day: '2027-01-25', app: 'reference', time: 'Today at 6:55 AM', title: 'OB days, honestly',
    lines: ['baby is face down. of course.', '“can you tell what it is?”', 'five family members, two chairs', 'waiting for baby to roll', 'the heartbeat still gets me'],
    caption: `baby is face down, of course. five family members, two chairs. and the heartbeat still gets me every time 🤍 OB techs, how long have you waited for a baby to roll? ${R} #obultrasound` },
  { n: 53, day: '2027-01-26', app: 'reference', time: 'Today at 2:14 PM', title: 'little things that fix a bad day',
    lines: ['warm gel', 'a no-show at 3', 'a coworker who grabs the portable', 'a gallbladder with no stones, no gas', 'one patient who says thank you'],
    caption: `warm gel. a no-show at 3. a coworker who grabs the portable without being asked 🫶 tag that coworker ${R}` },
  { n: 54, day: '2027-01-27', app: 'reference', time: 'Today at 11:36 AM', title: 'things that aren’t my job (i do them)',
    lines: ['finding the patient’s glasses', 'fixing the printer', 'explaining the parking garage', 'calling transport, again', 'holding someone’s hand'],
    caption: `fixing the printer. explaining the parking garage. holding someone’s hand 🤝 what’s on your unofficial job description? ${R}` },
  { n: 55, day: '2027-01-28', app: 'prep', time: 'Today at 9:22 PM', title: 'texts from my registry study group',
    lines: ['“did anyone understand chapter 4”', '“no”', '“ok who’s making the flashcards”', '(everyone has left the chat)', '“we’re going to pass though”'],
    caption: `“did anyone understand chapter 4.” “no.” “we’re going to pass though” 😭 tag your study group ${P}` },
  { n: 56, day: '2027-01-29', app: 'reference', time: 'Today at 3:33 PM', title: 'sonographer math',
    lines: ['8 slots + 5 add-ons = 8 slots', '1 machine ÷ 3 rooms', '30 minutes – 25 of paperwork', 'full bladder + late start = panic', 'coffee × 3 = me'],
    caption: `8 slots + 5 add-ons = 8 slots. full bladder + late start = panic. coffee × 3 = me 🧮 give me your equation 👇 ${R}` },
  { n: 57, day: '2027-01-30', app: 'reference', time: 'Today at 10:49 AM', title: 'red flags in a job interview',
    lines: ['“we’re like a family”', '“how fast can you scan?”', '“lunch is flexible”', '“call is only sometimes”', 'the tech giving the tour whispers “run”'],
    caption: `“lunch is flexible.” “call is only sometimes.” the tech giving the tour whispers “run” 🚩 what’s the biggest one you’ve seen? ${R} #ultrasoundjobs` },
  { n: 58, day: '2027-01-31', app: 'reference', time: 'Today at 7:44 PM', title: 'january, a review',
    lines: ['scanned a lot', 'learned something new', 'asked for help twice', 'raised the bed (most of the time)', 'still here. proud of that.'],
    caption: `learned something new. asked for help twice. raised the bed most of the time. still here, and proud of that 💙 what was your win this month? ${R}` },
];

export const noteSlug = (c: Pick<NoteCard, 'n' | 'title'>) =>
  `notes-${c.n}-${c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

export function janNotePosts(now: string): PlannedPost[] {
  return JAN_NOTES.map((c) => ({
    id: noteSlug(c), title: c.title, series: 'Notes', app: c.app, format: 'notes', caption: c.caption,
    media: [{ url: `/social/notes-ig/${noteSlug(c)}.jpg`, type: 'image' }],
    channels: [], dueAt: null, status: 'idea', createdAt: now, updatedAt: now,
  }));
}
