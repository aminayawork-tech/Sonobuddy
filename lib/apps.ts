import { PROMOTE_SONOBUDDY_AI } from '@/lib/sonobuddy-ai';

/**
 * The SonoBuddy family of apps, as shown on the sonobuddy.com hub.
 * Store links live here so every page uses the same ones.
 */
export type AppId = 'reference' | 'prep' | 'ai';

export interface FamilyApp {
  id: AppId;
  name: string;            // full name
  short: string;           // name in menus
  tagline: string;         // one line under the name
  pitch: string;           // two-line description for cards
  forWho: string;          // the journey stage this app serves
  href: string;            // page on sonobuddy.com
  icon: string;
  accent: { text: string; bg: string; ring: string; button: string; soft: string };
  appStore: string | null;
  playStore: string | null;
  /** the app's own web app, if it has one (stays on its own domain) */
  webApp?: string;
}

export const FAMILY: FamilyApp[] = [
  {
    id: 'reference',
    name: 'SonoBuddy',
    short: 'SonoBuddy Reference',
    tagline: 'Ultrasound reference',
    pitch: 'Protocols with labeled image guides, normal values, calculators, pathology and a hands-on Knobology Trainer.',
    forWho: 'For new grads and working sonographers',
    href: '/reference',
    icon: '/icons/icon-192.png',
    accent: { text: 'text-sky-600', bg: 'bg-sky-500', ring: 'border-sky-100', button: 'bg-sky-500 hover:bg-sky-600', soft: 'from-sky-50' },
    appStore: 'https://apps.apple.com/us/app/sonobuddy-pro/id6761020726',
    playStore: 'https://play.google.com/store/apps/details?id=com.sonobuddy.app',
  },
  {
    id: 'prep',
    name: 'SonoBuddy Registry Prep',
    short: 'Registry Prep',
    tagline: 'ARDMS registry exam prep',
    pitch: 'Practice questions with explanations, timed mock exams and study guides for all 9 ARDMS registries.',
    forWho: 'For students and registry candidates',
    href: '/prep',
    icon: '/images/sonobuddy-prep-icon.png',
    accent: { text: 'text-emerald-600', bg: 'bg-emerald-500', ring: 'border-emerald-100', button: 'bg-emerald-600 hover:bg-emerald-700', soft: 'from-emerald-50' },
    appStore: 'https://apps.apple.com/us/app/sonopass-ultrasound-exam-prep/id6832092029',
    playStore: 'https://play.google.com/store/apps/details?id=com.sonopass.app',
    webApp: 'https://sonopass.com/login',
  },
  {
    id: 'ai',
    name: 'SonoBuddy AI',
    short: 'SonoBuddy AI',
    tagline: 'Learn to read ultrasound images',
    pitch: 'Snap or upload an ultrasound image and get the structures labeled, what to notice, and answers to your questions.',
    forWho: 'For students and anyone learning to read scans',
    href: '/ai',
    icon: '/images/sonobuddy-ai-icon.png',
    accent: { text: 'text-violet-600', bg: 'bg-violet-500', ring: 'border-violet-100', button: 'bg-violet-600 hover:bg-violet-700', soft: 'from-violet-50' },
    appStore: 'https://apps.apple.com/us/app/sonobuddy-ai/id6835243858',
    playStore: 'https://play.google.com/store/apps/details?id=app.sonobuddy.ai',
    webApp: 'https://www.sonobuddyai.com/app',
  },
];

/** Apps shown in the hub's menus and cards. SonoBuddy AI waits for its launch marketing. */
export const LISTED_APPS = FAMILY.filter((a) => a.id !== 'ai' || PROMOTE_SONOBUDDY_AI);

export const appById = (id: AppId) => FAMILY.find((a) => a.id === id)!;
