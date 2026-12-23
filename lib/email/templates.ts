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

export type AutomationId = 'welcome' | 'nudge3' | 'nudge7' | 'upgraded' | 'exam';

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
