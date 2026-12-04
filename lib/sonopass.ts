import { Capacitor } from '@capacitor/core';
import { recordEvent } from '@/lib/tap-tracking';

/**
 * Cross-promotion to SonoPass (registry exam prep, same company).
 * Android → its Google Play listing; iPhone and web → sonopass.com, since
 * SonoPass isn't on the App Store. UTM / referrer tags let SonoPass see
 * installs that came from SonoBuddy, per placement.
 */
const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.sonopass.app';
const WEB_URL = 'https://www.sonopass.com/';

export function sonoPassUrl(placement: string): string {
  const tag = `utm_source=sonobuddy&utm_medium=app&utm_campaign=${placement}`;
  let android = false;
  try { android = Capacitor.getPlatform() === 'android'; } catch { /* web */ }
  return android ? `${PLAY_URL}&referrer=${encodeURIComponent(tag)}` : `${WEB_URL}?${tag}`;
}

export function openSonoPass(placement: string) {
  recordEvent(`sonopass:click:${placement}`);
  window.open(sonoPassUrl(placement), '_blank', 'noopener,noreferrer');
}

/** Articles worth a SonoPass mention: registry, exams, school and students. */
export function isRegistryTopic(title: string, tags: string[]): boolean {
  const text = `${title} ${tags.join(' ')}`.toLowerCase();
  return /registry|ardms|\bspi\b|exam prep|certification|credential|student|sonography school|study/.test(text);
}
