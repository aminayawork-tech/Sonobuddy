/**
 * The apps the email tool can send for. Each has its own sender name, look,
 * audience (its own Supabase), templates, automatic emails, saved emails,
 * history and unsubscribe list. Prep's data keeps its original "email:" keys;
 * SonoBuddy AI's live under "email:ai:".
 */

export type EmailApp = 'prep' | 'ai';
export const EMAIL_APPS: EmailApp[] = ['prep', 'ai'];

export interface Brand {
  /** Full product name, used in sentences ("you have a … account"). */
  name: string;
  /** Short name for the dashboard ("Registry Prep", "SonoBuddy AI"). */
  short: string;
  from: string;
  replyTo: string;
  /** Shown at the top of every email. Absolute URL, since email apps load it from the web. */
  logo: string;
  /** Accent: buttons and links. */
  color: string;
  /** Text after "SonoBuddy" in the email header. */
  wordmark: string;
  ink: string;
  muted: string;
}

const base = { replyTo: 'hello@sonobuddy.com', ink: '#0F172A', muted: '#64748B' };

export const BRANDS: Record<EmailApp, Brand> = {
  prep: {
    ...base,
    name: 'SonoBuddy Registry Prep', short: 'Registry Prep',
    from: 'SonoBuddy Registry Prep <hello@sonobuddy.com>',
    logo: 'https://www.sonobuddy.com/images/sonobuddy-prep-icon.png',
    color: '#3ABC83', wordmark: 'Registry Prep',
  },
  ai: {
    ...base,
    name: 'SonoBuddy AI', short: 'SonoBuddy AI',
    from: 'SonoBuddy AI <hello@sonobuddy.com>',
    logo: 'https://www.sonobuddy.com/images/sonobuddy-ai-icon.png',
    color: '#7C3AED', wordmark: 'AI',
  },
};

export const cleanApp = (v: unknown): EmailApp => (v === 'ai' ? 'ai' : 'prep');

/** Redis key for an app: Prep keeps "email:<k>", SonoBuddy AI uses "email:ai:<k>". */
export const keyOf = (app: EmailApp, k: string) => (app === 'prep' ? `email:${k}` : `email:ai:${k}`);
