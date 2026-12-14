import { recordEvent } from '@/lib/tap-tracking';
import { platform } from '@/lib/sonopass';

/**
 * Cross-promotion to SonoBuddy AI (free AI study buddy that explains
 * ultrasound images, same company). Sends each person to the right store:
 * the iPhone app and iPhone/iPad browsers → App Store; the Android app and
 * Android browsers → Google Play (with a referrer tag); computers → App Store.
 */
const APP_STORE_URL = 'https://apps.apple.com/us/app/sonobuddy-ai/id6835243858';
const PLAY_URL = 'https://play.google.com/store/apps/details?id=app.sonobuddy.ai';

/**
 * Flip to true once SonoBuddy AI is live in production on Google Play; until
 * then its Play page is "Not Found", so Android users don't see the promo.
 */
const LIVE_ON_GOOGLE_PLAY = false;

/**
 * Master switch for every SonoBuddy AI promotion (menu row, inline invites,
 * Home card, the Pro gift and its onboarding/paywall lines, blog CTAs and the
 * website section). Off until the launch marketing is ready.
 */
export const PROMOTE_SONOBUDDY_AI = false;

export function sonoBuddyAIAvailable(): boolean {
  if (!PROMOTE_SONOBUDDY_AI) return false;
  return LIVE_ON_GOOGLE_PLAY || platform() !== 'android';
}

export function sonoBuddyAIUrl(placement: string): string {
  if (platform() === 'android') {
    const tag = `utm_source=sonobuddy&utm_medium=app&utm_campaign=${placement}`;
    return `${PLAY_URL}&referrer=${encodeURIComponent(tag)}`;
  }
  return APP_STORE_URL;
}

export function openSonoBuddyAI(placement: string) {
  recordEvent(`sonobuddyai:click:${placement}`);
  window.open(sonoBuddyAIUrl(placement), '_blank', 'noopener,noreferrer');
}
