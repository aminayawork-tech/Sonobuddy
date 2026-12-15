import { PROMOTE_SONOBUDDY_AI } from '@/lib/sonobuddy-ai';
/**
 * Which app a blog article should promote, and how. Picked from the article's
 * title, tags and slug so each reader sees the app that matches what they
 * came for: registry readers → SonoBuddy Registry Prep, job/career readers → SonoBuddy's
 * job board, image-reading readers → SonoBuddy AI, everyone else →
 * SonoBuddy's reference.
 */
export type BlogApp = 'sonobuddy' | 'sonopass' | 'sonobuddyai';
export type BlogAngle = 'reference' | 'jobs' | 'registry' | 'images';

export interface BlogCta {
  app: BlogApp;
  angle: BlogAngle;
  name: [string, string];      // two-tone wordmark
  icon: string;
  eyebrow: string;
  headline: string;
  body: string;
  button: string;
  iosAppId: string;
  iosUrl: string;
  androidUrl: string | null;   // null = not on Google Play yet
  accent: 'sky' | 'emerald' | 'violet';
}

const APPS = {
  sonobuddy: {
    name: ['Sono', 'Buddy'] as [string, string], icon: '/icons/icon-192.png', iosAppId: '6761020726',
    iosUrl: 'https://apps.apple.com/us/app/sonobuddy-pro/id6761020726',
    androidUrl: 'https://play.google.com/store/apps/details?id=com.sonobuddy.app', accent: 'sky' as const,
  },
  sonopass: {
    name: ['SonoBuddy', ' Prep'] as [string, string], icon: '/images/sonobuddy-prep-icon.png', iosAppId: '6832092029',
    iosUrl: 'https://apps.apple.com/us/app/sonopass-ultrasound-exam-prep/id6832092029',
    androidUrl: 'https://play.google.com/store/apps/details?id=com.sonopass.app', accent: 'emerald' as const,
  },
  sonobuddyai: {
    name: ['SonoBuddy', ' AI'] as [string, string], icon: '/images/sonobuddy-ai-icon.png', iosAppId: '6835243858',
    iosUrl: 'https://apps.apple.com/us/app/sonobuddy-ai/id6835243858',
    // Not live on Google Play yet; Android readers get SonoBuddy instead.
    androidUrl: null, accent: 'violet' as const,
  },
};

const COPY: Record<BlogAngle, { app: BlogApp; eyebrow: string; headline: string; body: string; button: string }> = {
  reference: {
    app: 'sonobuddy', eyebrow: 'For the scan room',
    headline: 'Every normal value in your pocket',
    body: 'Measurements, step-by-step protocols, calculators and pathology, with sources. Works offline.',
    button: 'Get SonoBuddy',
  },
  jobs: {
    app: 'sonobuddy', eyebrow: 'Looking for your next role?',
    headline: 'New sonography jobs every day',
    body: 'Browse hospital and clinic openings in SonoBuddy, plus the reference you’ll use on the job.',
    button: 'Get SonoBuddy',
  },
  registry: {
    app: 'sonopass', eyebrow: 'Studying for your registry?',
    headline: 'Pass your registry with SonoBuddy Registry Prep',
    body: 'Practice questions, timed mock exams and flashcards for SPI, Abdomen, OB/GYN, Vascular and more.',
    button: 'Get Registry Prep',
  },
  images: {
    app: 'sonobuddyai', eyebrow: 'Learn by doing',
    headline: 'Learn to read ultrasound images',
    body: 'Snap or upload an ultrasound image and SonoBuddy AI labels the structures and explains what to notice.',
    button: 'Get SonoBuddy AI',
  },
};

export function pickAngle(title: string, tags: string[], slug: string): BlogAngle {
  const t = `${title} ${tags.join(' ')} ${slug}`.toLowerCase();
  if (/registry|ardms|\bspi\b|exam prep|board exam|certification|credential|student|sonography school|study|reciprocity|\bcci\b|\barrt\b/.test(t)) return 'registry';
  if (/\bjobs?\b|salary|salaries|\bpay\b|career|work[- ]from[- ]home|remote|hiring|interview|travel|shortage|benefits|resume|six figure|part[- ]time|employer|management/.test(t)) return 'jobs';
  if (/artifact|how to read|reading (ultrasound )?images|image (quality|interpretation)|\bpocus\b|knobology|learn ultrasound|scanning tips/.test(t)) return 'images';
  return 'reference';
}

/** Image-reading articles point to the Knobology Trainer while SonoBuddy AI isn't promoted. */
const KNOBOLOGY_COPY = {
  app: 'sonobuddy' as const, eyebrow: 'Learn by doing',
  headline: 'Practice on a simulated ultrasound machine',
  body: 'SonoBuddy\'s Knobology Trainer: hands-on lessons on gain, TGC, Doppler, calipers, artifacts and more.',
  button: 'Get SonoBuddy',
};

export function blogCta(title: string, tags: string[], slug: string): BlogCta {
  const angle = pickAngle(title, tags, slug);
  const c = angle === 'images' && !PROMOTE_SONOBUDDY_AI ? KNOBOLOGY_COPY : COPY[angle];
  return { ...APPS[c.app], ...c, angle };
}

/** SonoBuddy's reference CTA, used where the picked app isn't on the reader's store. */
export function sonobuddyCta(): BlogCta {
  return { ...APPS.sonobuddy, ...COPY.reference, angle: 'reference' };
}
