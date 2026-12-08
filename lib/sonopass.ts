import { Capacitor } from '@capacitor/core';
import { recordEvent } from '@/lib/tap-tracking';

/**
 * Cross-promotion to SonoPass (registry exam prep, same company).
 * Sends each person to the right store: the iPhone app and iPhone/iPad
 * browsers → App Store; the Android app and Android browsers → Google Play
 * (with a referrer tag); computers → sonopass.com (with UTM tags).
 */
const APP_STORE_URL = 'https://apps.apple.com/us/app/sonopass-ultrasound-exam-prep/id6832092029';
const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.sonopass.app';
const WEB_URL = 'https://www.sonopass.com/';

export function platform(): 'ios' | 'android' | 'web' {
  try {
    const p = Capacitor.getPlatform();
    if (p === 'android') return 'android';
    if (p === 'ios') return 'ios';
  } catch { /* not in a native app */ }
  if (typeof window === 'undefined') return 'web';
  if (window.location.protocol === 'sono-web:' || /SonoBuddyApp\/iOS/.test(navigator.userAgent)) return 'ios';
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return 'ios';
  if (/Android/i.test(navigator.userAgent)) return 'android';
  return 'web';
}

export function sonoPassUrl(placement: string): string {
  const tag = `utm_source=sonobuddy&utm_medium=app&utm_campaign=${placement}`;
  const p = platform();
  if (p === 'ios') return APP_STORE_URL;
  if (p === 'android') return `${PLAY_URL}&referrer=${encodeURIComponent(tag)}`;
  return `${WEB_URL}?${tag}`;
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
