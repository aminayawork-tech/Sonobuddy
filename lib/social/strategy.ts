/**
 * The content strategy as data: which app and format fill each of the three
 * daily slots (see the "SonoBuddy content strategy" doc). The planner's
 * "3 a day" option plans from this grid.
 */

export type AppId = 'reference' | 'prep' | 'ai';

export const APPS: Record<AppId, { name: string; dot: string; chip: string; cta: string; tags: string }> = {
  reference: {
    name: 'SonoBuddy', dot: 'bg-sky-500', chip: 'bg-sky-50 text-sky-700',
    cta: 'Every value here is in SonoBuddy. Link in bio.',
    tags: '#sonography #sonographer #ultrasoundtech #newgradsonographer #scanlife',
  },
  prep: {
    name: 'Registry Prep', dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700',
    cta: 'Answer in the comments, then try 10 more free. Link in bio.',
    tags: '#ardms #spiexam #sonographystudent #registryexam #studytok',
  },
  ai: {
    name: 'SonoBuddy AI', dot: 'bg-violet-500', chip: 'bg-violet-50 text-violet-700',
    cta: 'Upload your own image and see what it labels. Link in bio.',
    tags: '#ultrasoundanatomy #learnultrasound #sonographystudent #pocus',
  },
};

export const FORMATS: Record<string, { label: string; app: AppId; brief: string }> = {
  notes: { label: 'Notes card', app: 'reference', brief: 'iPhone-Notes style list a sonographer relates to.' },
  chat: { label: 'Group chat', app: 'reference', brief: 'A clinical question answered in a group chat; values match the app.' },
  values: { label: 'Normal-values card', app: 'reference', brief: 'One clean reference table people save: a measurement, its normal range and cutoffs.' },
  checklist: { label: 'Image checklist', app: 'reference', brief: 'The 5 to 8 images to save for one protocol.' },
  redflag: { label: 'Red-flag card', app: 'reference', brief: 'Findings to tell the radiologist about right away; no diagnosis.' },
  jobs: { label: 'Job spotlight', app: 'reference', brief: 'Real sonographer openings in one city this week, pay where listed.' },
  qotd: { label: 'Question of the day', app: 'prep', brief: 'One original registry question; the answer and why on the next slide.' },
  challenge: { label: '5-question challenge', app: 'prep', brief: 'Five quick registry questions on one topic; answers at the end.' },
  physics: { label: 'Physics in 30 seconds', app: 'prep', brief: 'One SPI concept, one diagram, one plain sentence.' },
  myth: { label: 'Myth vs fact', app: 'prep', brief: 'A common exam belief and what is actually true.' },
  plan: { label: 'Study plan', app: 'prep', brief: 'A realistic weekly or countdown study plan.' },
  structure: { label: 'Name the structure', app: 'ai', brief: 'An ultrasound image with an arrow; the labeled answer at the end.' },
  artifact: { label: 'Spot the artifact', app: 'ai', brief: 'An image with an artifact, then what it is and why it happens.' },
  fix: { label: 'Fix this image', app: 'ai', brief: 'Before/after with the knob that fixed it (gain, depth, TGC, focus).' },
  demo: { label: 'App demo', app: 'reference', brief: '15 to 45 s screen recording with a voiceover.' },
  tip: { label: 'Scanning tip', app: 'reference', brief: 'One practical scan-room tip: positioning, a window, a probe trick.' },
  studytip: { label: 'Study tip', app: 'prep', brief: 'One study or test-taking tip for the registry.' },
  imagetip: { label: 'Image tip', app: 'ai', brief: 'One image-reading or knob tip, shown on an image.' },
};

export type Slot = 'morning' | 'midday' | 'evening';
export const SLOTS: Record<Slot, { label: string; from: number; to: number; weekday: string; weekend: string }> = {
  morning: { label: 'Morning', from: 6, to: 9, weekday: '07:30', weekend: '09:00' },
  midday: { label: 'Midday', from: 11, to: 14, weekday: '12:30', weekend: '12:30' },
  evening: { label: 'Evening', from: 18, to: 22, weekday: '20:00', weekend: '19:00' },
};

/** [app, format(s) that fit, in order of preference] per slot, Sunday = 0. */
type Cell = [AppId, string[]];
export const GRID: Record<number, { theme: string; morning: Cell; midday: Cell; evening: Cell }> = {
  1: { theme: 'Measurement Monday', morning: ['prep', ['qotd']], midday: ['reference', ['values', 'chat']], evening: ['ai', ['structure']] },
  2: { theme: 'Test-yourself Tuesday', morning: ['ai', ['artifact']], midday: ['reference', ['chat']], evening: ['prep', ['challenge', 'qotd']] },
  3: { theme: 'What’s-this Wednesday', morning: ['prep', ['physics', 'qotd']], midday: ['ai', ['fix']], evening: ['reference', ['notes']] },
  4: { theme: 'Tips Thursday', morning: ['reference', ['tip', 'checklist']], midday: ['prep', ['studytip', 'myth']], evening: ['ai', ['imagetip', 'demo']] },
  5: { theme: 'Funny Friday', morning: ['prep', ['qotd']], midday: ['ai', ['structure']], evening: ['reference', ['notes', 'chat']] },
  6: { theme: 'Study Saturday', morning: ['prep', ['plan', 'myth', 'qotd']], midday: ['reference', ['redflag', 'checklist', 'chat']], evening: ['ai', ['artifact']] },
  0: { theme: 'Sunday reset', morning: ['reference', ['jobs', 'demo', 'notes']], midday: ['ai', ['fix']], evening: ['prep', ['plan', 'qotd']] },
};
