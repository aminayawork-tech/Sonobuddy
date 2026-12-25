/**
 * Starting points for new emails, and the automatic emails' default text.
 * Shared by the dashboard (client) and the sender (server). Text in [square
 * brackets] is a placeholder to replace before sending.
 */

const OPEN = 'https://www.sonobuddy.com/prep/open/';

export interface Template { id: string; name: string; blurb: string; subject: string; body: string }

export const TEMPLATES: Template[] = [
  { id: 'blank', name: 'Blank email', blurb: 'Start from scratch', subject: '', body: 'Hi {{name}},\n\n' },
  {
    id: 'quick10', name: 'Quick 10 nudge', blurb: 'Bring people back for today’s questions',
    subject: 'Your free Quick 10 is waiting, {{name}}',
    body: `Hi {{name}},

A few minutes a day is all it takes. Your free **Quick 10** is ready: ten registry-style questions with explanations, about five minutes.

[[Start today's Quick 10](${OPEN}?to=quick10)]

Good luck with your studying,
The SonoBuddy team`,
  },
  {
    id: 'announce', name: 'What’s new', blurb: 'Announce a feature or update',
    subject: 'New in SonoBuddy Registry Prep: [feature name]',
    body: `Hi {{name}},

We just added **[feature name]**: [one sentence on how it helps you study].

[Two or three short lines on how to use it.]

[[Try it now](${OPEN}?to=home)]

Questions or ideas? Just reply to this email.
The SonoBuddy team`,
  },
  {
    id: 'tips', name: 'Study tips', blurb: 'Helpful advice, no hard sell',
    subject: '3 ways to get more from 10 minutes a day',
    body: `Hi {{name}},

Short, steady practice beats cramming. Three habits that help:

**1. Do your Quick 10 every day.** Ten questions keeps the material fresh without burning you out.

**2. Read every explanation you miss.** The explanation is where the learning happens, not the score.

**3. Take a full timed mock before exam day.** It shows you what minute 90 feels like, so the real thing doesn't surprise you.

[[Start today's Quick 10](${OPEN}?to=quick10)]

You've got this,
The SonoBuddy team`,
  },
  {
    id: 'feedback', name: 'Ask for feedback', blurb: 'Two quick questions, replies come to you',
    subject: 'Quick question, {{name}}',
    body: `Hi {{name}},

We're a small team building SonoBuddy Registry Prep for sonographers, and we'd love to hear from you.

Two quick questions, if you have a minute:

**1.** What's been most useful so far?
**2.** What's one thing you wish it did?

Just hit reply. We read every answer, and it shapes what we build next.

Thank you,
The SonoBuddy team`,
  },
  {
    id: 'rate', name: 'Ask for a rating', blurb: 'App Store and Google Play review links',
    subject: 'Would you rate SonoBuddy Registry Prep?',
    body: `Hi {{name}},

If SonoBuddy Registry Prep has helped you, a quick rating in the app store would mean a lot. It takes about 30 seconds and helps other sonographers find it.

[[Rate on the App Store](https://apps.apple.com/us/app/sonopass-ultrasound-exam-prep/id6832092029?action=write-review)]

[[Rate on Google Play](https://play.google.com/store/apps/details?id=com.sonopass.app)]

Something not working, or missing? Just reply to this email and we'll look into it.

Thank you,
The SonoBuddy team`,
  },
  {
    id: 'exam', name: 'Exam season', blurb: 'Encouragement before test dates',
    subject: 'Registry exam coming up? Here’s your final-week plan',
    body: `Hi {{name}},

If your registry exam is coming up, here's a simple plan for the last week:

**Early in the week:** take one full timed mock exam.
**Midweek:** review the categories you missed most.
**The day before:** light review only, and get some sleep.

[[Open SonoBuddy Registry Prep](${OPEN}?to=home)]

Good luck. Let us know how it goes!
The SonoBuddy team`,
  },
];

export type AutomationId = 'welcome' | 'nudge3' | 'nudge7' | 'upgraded' | 'exam' | 'firstscan' | 'feedback';

export interface AutomationMeta { id: AutomationId; name: string; when: string; subject: string; body: string }

/** The automatic emails, in the order they're considered when several apply to one person. */
export const AUTOMATIONS: AutomationMeta[] = [
  {
    id: 'upgraded', name: 'Thanks for going Pro', when: 'The day after someone upgrades to Pro',
    subject: 'Thanks for going Pro, {{name}}',
    body: `Hi {{name}},

Thank you for upgrading to **SonoBuddy Registry Prep Pro**. Every question, mock exam and flashcard is now unlocked, for every registry.

A good place to start: take one timed mock exam to see where you stand, then focus on your weakest categories.

[[Open SonoBuddy Registry Prep](${OPEN}?to=home)]

If anything isn't working the way you expect, just reply. We read every email.
The SonoBuddy team`,
  },
  {
    id: 'welcome', name: 'Welcome', when: 'The morning after someone signs up',
    subject: 'Welcome to SonoBuddy Registry Prep, {{name}}',
    body: `Hi {{name}},

Welcome! You can do a free **Quick 10** every day: ten registry-style questions with explanations, about five minutes.

Make it a habit and the material sticks. Here's today's:

[[Start your first Quick 10](${OPEN}?to=quick10)]

Questions? Just reply to this email.
The SonoBuddy team`,
  },
  {
    id: 'feedback', name: 'Pro feedback', when: 'About a week after someone becomes Pro, if they’ve used the app in the last 2 weeks',
    subject: 'Quick question, {{name}}',
    body: `Hi {{name}},

You've had SonoBuddy Registry Prep Pro for about a week, and we'd love to hear how it's going.

Two quick questions, if you have a minute:

**1.** What's been most useful so far?
**2.** What's one thing you wish it did?

Just hit reply. We read every answer, and it shapes what we build next.

Thanks for supporting SonoBuddy,
The SonoBuddy team`,
  },
  {
    id: 'exam', name: 'Exam is close', when: 'When someone’s exam date is 7 to 14 days away',
    subject: 'Your exam is coming up, {{name}}',
    body: `Hi {{name}},

Your registry exam is about two weeks away. A simple plan from here:

**This week:** take a full timed mock exam and note your weakest categories.
**Next week:** review those categories, then keep up a daily Quick 10.
**The day before:** light review only, and rest.

[[Open SonoBuddy Registry Prep](${OPEN}?to=home)]

You've got this,
The SonoBuddy team`,
  },
  {
    id: 'nudge7', name: 'We miss you', when: 'Anyone inactive for 7 to 30 days',
    subject: 'Pick up where you left off, {{name}}',
    body: `Hi {{name}},

It's been about a week since your last study session. Your progress is saved, and a Quick 10 takes about five minutes.

[[Pick up where you left off](${OPEN}?to=quick10)]

The SonoBuddy team`,
  },
  {
    id: 'nudge3', name: 'Quick 10 reminder', when: 'Free users inactive for 3 to 6 days',
    subject: 'Your free Quick 10 is waiting, {{name}}',
    body: `Hi {{name}},

Your free **Quick 10** is ready: ten registry-style questions with explanations, about five minutes.

[[Start today's Quick 10](${OPEN}?to=quick10)]

Good luck with your studying,
The SonoBuddy team`,
  },
];

// ── SonoBuddy AI ─────────────────────────────────────────────────────────────

const AI_APP = 'https://www.sonobuddyai.com/app';
const AI_SCAN = 'https://www.sonobuddyai.com/scan';

export const AI_TEMPLATES: Template[] = [
  { id: 'blank', name: 'Blank email', blurb: 'Start from scratch', subject: '', body: 'Hi {{name}},\n\n' },
  {
    id: 'tryscan', name: 'Try a scan', blurb: 'Bring people back to upload an image',
    subject: 'What would SonoBuddy AI label on your next image, {{name}}?',
    body: `Hi {{name}},

Pick a teaching image from class, a textbook or your own practice scans, upload it, and see the anatomy labeled with an explanation of each structure.

Then ask follow-up questions, like "why does this look dark?" or "what view should I get next?"

[[Try a scan](${AI_SCAN})]

SonoBuddy AI is an educational study tool, not medical advice.
The SonoBuddy team`,
  },
  {
    id: 'announce', name: 'What’s new', blurb: 'Announce a feature or update',
    subject: 'New in SonoBuddy AI: [feature name]',
    body: `Hi {{name}},

We just added **[feature name]**: [one sentence on how it helps you learn].

[Two or three short lines on how to use it.]

[[Try it now](${AI_APP})]

Questions or ideas? Just reply to this email.
The SonoBuddy team`,
  },
  {
    id: 'feedback', name: 'Ask for feedback', blurb: 'Two quick questions, replies come to you',
    subject: 'Quick question, {{name}}',
    body: `Hi {{name}},

We're a small team building SonoBuddy AI for sonographers, and we'd love to hear from you.

Two quick questions, if you have a minute:

**1.** What's been most useful so far?
**2.** What's one thing you wish it did?

Just hit reply. We read every answer, and it shapes what we build next.

Thank you,
The SonoBuddy team`,
  },
  {
    id: 'rate', name: 'Ask for a rating', blurb: 'App Store and Google Play review links',
    subject: 'Would you rate SonoBuddy AI?',
    body: `Hi {{name}},

If SonoBuddy AI has helped you, a quick rating in the app store would mean a lot. It takes about 30 seconds and helps other sonographers find it.

[[Rate on the App Store](https://apps.apple.com/us/app/sonobuddy-ai/id6835243858?action=write-review)]

[[Rate on Google Play](https://play.google.com/store/apps/details?id=app.sonobuddy.ai)]

Something not working, or missing? Just reply to this email and we'll look into it.

Thank you,
The SonoBuddy team`,
  },
  {
    id: 'tips', name: 'Study tip', blurb: 'Helpful advice, no hard sell',
    subject: '3 ways to learn more from every image',
    body: `Hi {{name}},

Three habits that make each image you study count:

**1. Name the structures before you look at the labels.** Then check yourself.

**2. Ask why.** Why is it bright, dark or shadowed? The follow-up questions are where it clicks.

**3. Look at the suggested next views.** Knowing what to scan next is half of a good exam.

[[Open SonoBuddy AI](${AI_APP})]

Happy studying,
The SonoBuddy team`,
  },
];

export const AI_AUTOMATIONS: AutomationMeta[] = [
  {
    id: 'upgraded', name: 'Thanks for going Pro', when: 'The day after someone upgrades to Pro',
    subject: 'Thanks for going Pro, {{name}}',
    body: `Hi {{name}},

Thank you for upgrading to **SonoBuddy AI Pro**. You can now study as many images as you like.

A good way to start: upload an image from a protocol you're learning, then ask follow-up questions about anything you're unsure of.

[[Open SonoBuddy AI](${AI_APP})]

If anything isn't working the way you expect, just reply. We read every email.
The SonoBuddy team`,
  },
  {
    id: 'welcome', name: 'Welcome', when: 'The morning after someone signs up',
    subject: 'Welcome to SonoBuddy AI, {{name}}',
    body: `Hi {{name}},

Welcome! Here's how to get the most out of SonoBuddy AI:

**1.** Upload or snap a teaching ultrasound image.
**2.** Pick a protocol, or let the AI suggest one.
**3.** See the anatomy labeled, then ask follow-up questions.

[[Try your first scan](${AI_SCAN})]

SonoBuddy AI is an educational study tool, not medical advice. Questions? Just reply to this email.
The SonoBuddy team`,
  },
  {
    id: 'feedback', name: 'Pro feedback', when: 'About a week after someone becomes Pro, if they’ve used the app in the last 2 weeks',
    subject: 'Quick question, {{name}}',
    body: `Hi {{name}},

You've had SonoBuddy AI Pro for about a week, and we'd love to hear how it's going.

Two quick questions, if you have a minute:

**1.** What's been most useful so far?
**2.** What's one thing you wish it did?

Just hit reply. We read every answer, and it shapes what we build next.

Thanks for supporting SonoBuddy,
The SonoBuddy team`,
  },
  {
    id: 'firstscan', name: 'Try your first scan', when: 'Free users who signed up 2 to 14 days ago and haven’t scanned yet',
    subject: 'Your free scans are waiting, {{name}}',
    body: `Hi {{name}},

You haven't tried a scan yet. It takes about a minute: upload a teaching image, and SonoBuddy AI labels the anatomy and explains what you're seeing.

[[Try your first scan](${AI_SCAN})]

The SonoBuddy team`,
  },
  {
    id: 'nudge7', name: 'We miss you', when: 'Anyone inactive for 7 to 30 days',
    subject: 'Ready for your next image, {{name}}?',
    body: `Hi {{name}},

It's been about a week. Your past scans are saved in your history, and a new one takes about a minute.

[[Open SonoBuddy AI](${AI_APP})]

The SonoBuddy team`,
  },
];

export const TEMPLATES_FOR = { prep: TEMPLATES, ai: AI_TEMPLATES } as const;
export const AUTOMATIONS_FOR = { prep: AUTOMATIONS, ai: AI_AUTOMATIONS } as const;
