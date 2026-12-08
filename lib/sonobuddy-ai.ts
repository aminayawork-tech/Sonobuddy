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

/** Available on both stores now; kept so placements can still be switched off in one place. */
export function sonoBuddyAIAvailable(): boolean {
  return true;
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
