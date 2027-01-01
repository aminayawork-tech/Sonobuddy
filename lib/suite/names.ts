/** Plain names for the addresses the apps record. */

const SCREENS: Record<string, string> = {
  '/': 'Website home', '/app': 'App home', '/dashboard': 'Home', '/scan': 'Scan', '/results': 'Scan result', '/history': 'History',
  '/protocols': 'Protocols', '/account': 'Account', '/subscription': 'Plans', '/onboarding': 'Welcome screens',
  '/auth/error': 'Link expired page', '/auth/confirm': 'Confirm email', '/auth/reset-password': 'Reset password', '/reset-password': 'Reset password',
  '/forgot-password': 'Forgot password', '/verify-email': 'Check your email', '/login': 'Sign in', '/signup': 'Sign up',
  '/practice': 'Practice', '/study-guide': 'Study guide', '/progress': 'Progress', '/lessons': 'Lessons', '/lessons/lesson': 'A lesson',
  '/lessons/checkpoint': 'Lesson checkpoint', '/exam/mock-exams': 'Mock exams', '/exam/quick-10': 'Quick 10', '/exam/study': 'Study questions',
  '/exam/review': 'Exam review', '/how-it-works': 'How it works', '/terms': 'Terms', '/privacy': 'Privacy', '/support': 'Support', '/blog': 'Blog',
};

/** Screens that mean something went wrong for the person who saw them. */
export const PROBLEM_SCREENS = ['/auth/error'];

const SHORT: Record<string, string> = {
  ruq: 'RUQ', efast: 'eFAST', ivc: 'IVC', plax: 'PLAX', psax: 'PSAX', a4c: 'A4C', dvt: 'DVT', ob: 'OB', gyn: 'GYN', rvt: 'RVT', spi: 'SPI', rdms: 'RDMS', msk: 'MSK', blue: 'BLUE',
};
const words = (s: string) => {
  const t = s.split('-').map((w) => SHORT[w] ?? w).join(' ');
  return t.startsWith('eFAST') ? t : t.charAt(0).toUpperCase() + t.slice(1);
};

export function screenName(path: string): string {
  const p = path.length > 1 ? path.replace(/\/+$/, '') : path;
  if (SCREENS[p]) return SCREENS[p];
  const parts = p.split('/').filter(Boolean);
  if (!parts.length) return path || '(none)';
  const last = words(parts[parts.length - 1]);
  if (parts[0] === 'protocols') return `Protocol: ${last}`;
  if (parts[0] === 'blog') return `Article: ${last}`;
  if (parts[0] === 'exam') return last;
  return parts.map(words).join(' · ');
}

/** What opened the pricing screen: a path, with or without the first slash, or a few words. */
export const triggerName = (t: string) => (!t ? '(none)' : t.includes(' ') ? words(t) : screenName(t.startsWith('/') ? t : `/${t}`));

const SOURCES: Record<string, string> = {
  direct: 'Direct', 'com.google.android.gm': 'Gmail app', 'mail.google.com': 'Gmail', 'google.com': 'Google search', 'accounts.google.com': 'Google sign-in',
  'appleid.apple.com': 'Apple sign-in', 'chatgpt.com': 'ChatGPT', 'sonobuddy.com': 'sonobuddy.com',
};
export const sourceName = (s: string) => SOURCES[s] ?? s;
