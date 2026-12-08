import { recordEvent } from '@/lib/tap-tracking';
import { platform } from '@/lib/sonopass';

/**
 * Cross-promotion to SonoBuddy AI (free AI study buddy that explains
 * ultrasound images, same company). iPhone only for now, so it's hidden on
 * Android and in Android browsers.
 */
const APP_STORE_URL = 'https://apps.apple.com/us/app/sonobuddy-ai/id6835243858';

export function sonoBuddyAIAvailable(): boolean {
  return platform() !== 'android';
}

export function openSonoBuddyAI(placement: string) {
  recordEvent(`sonobuddyai:click:${placement}`);
  window.open(APP_STORE_URL, '_blank', 'noopener,noreferrer');
}
