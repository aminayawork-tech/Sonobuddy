/**
 * Notification topics chosen in onboarding or the menu, and turning
 * notifications on for this device. Permission is only ever asked after the
 * person chooses topics, never at launch.
 *
 * - iPhone app: asks the native app ('enablePush'); the native app hands the
 *   APNs token back through window.__onPushToken.
 * - Android app: AndroidPushRegistrar registers once topics are chosen and
 *   sends the topics with the token.
 * - Website: a web-push subscription.
 */
import type { PushTopic } from '@/lib/pushTopics';

const KEY = 'sb_notify_topics';
const JOB_LOC_KEY = 'sb_job_location';
const TOKEN_KEY = 'sb_push_token';

/** City or ZIP for job openings near the person (home card, Jobs search, job alerts). */
export function getJobLocation(): string {
  try { return localStorage.getItem(JOB_LOC_KEY)?.trim() ?? ''; } catch { return ''; }
}
let locSync: ReturnType<typeof setTimeout> | null = null;
export function setJobLocation(loc: string) {
  try { const v = loc.trim().slice(0, 60); if (v) localStorage.setItem(JOB_LOC_KEY, v); else localStorage.removeItem(JOB_LOC_KEY); } catch { /* ignore */ }
  window.dispatchEvent(new Event('sb:job-location'));
  // Tell the server right away (after typing stops) so job alerts use the
  // new place from the next daily check, not only after the next launch.
  if (locSync) clearTimeout(locSync);
  locSync = setTimeout(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(TOKEN_KEY) ?? 'null') as { p: Platform; token: string } | null;
      if (saved?.token) syncTopics(saved.p, saved.token);
    } catch { /* storage blocked */ }
  }, 1500);
}
const API = 'https://www.sonobuddy.com/api/push/topics/';

declare global {
  interface Window {
    __onPushToken?: (token: string) => void;
  }
}

export type Platform = 'ios' | 'android' | 'web';

export function platform(): Platform {
  if (typeof navigator === 'undefined') return 'web';
  if (navigator.userAgent.includes('SonoBuddyApp/iOS')) return 'ios';
  const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  if (cap?.getPlatform?.() === 'android' || navigator.userAgent.includes('SonoBuddyApp/Android')) return 'android';
  return 'web';
}

/** Chosen topics; 'off' if they said not now; null if never asked (older installs). */
export function getTopics(): PushTopic[] | 'off' | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return raw === 'off' ? 'off' : (JSON.parse(raw) as PushTopic[]);
  } catch { return null; }
}

export function saveTopics(t: PushTopic[] | 'off') {
  try { localStorage.setItem(KEY, t === 'off' ? 'off' : JSON.stringify(t)); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event('sb:notify-topics'));
}

/** Tell the server which topics this device's token wants. */
export function syncTopics(p: Platform, token: string) {
  const t = getTopics();
  // null = never chose topics: the server keeps sending everything, but it
  // still needs the job-alert location (without it, no job alerts at all).
  const topics = t === 'off' ? [] : t;
  try { localStorage.setItem(TOKEN_KEY, JSON.stringify({ p, token })); } catch { /* ignore */ }
  void fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ platform: p, token, topics, location: getJobLocation() }),
  }).catch(() => { /* offline: synced again next launch */ });
}

/** Save the topics and, if any, turn notifications on for this device. */
export async function chooseTopics(topics: PushTopic[] | 'off'): Promise<void> {
  saveTopics(topics);
  if (topics === 'off' || topics.length === 0) {
    try { localStorage.setItem('sonobuddy-notif-dismissed', '1'); } catch { /* ignore */ }
    // Tell the server too, so this device is skipped from now on.
    try {
      const saved = JSON.parse(localStorage.getItem(TOKEN_KEY) ?? 'null') as { p: Platform; token: string } | null;
      if (saved?.token) syncTopics(saved.p, saved.token);
      else if (platform() === 'web' && 'serviceWorker' in navigator) {
        const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
        if (sub) syncTopics('web', sub.endpoint);
      }
    } catch { /* offline: synced again next launch */ }
    return;
  }
  const p = platform();
  if (p === 'ios') {
    (window as unknown as { webkit?: { messageHandlers?: { sonobuddy?: { postMessage: (m: unknown) => void } } } })
      .webkit?.messageHandlers?.sonobuddy?.postMessage({ action: 'enablePush' });
    return;
  }
  if (p === 'android') return; // AndroidPushRegistrar picks up the change
  await subscribeWeb();
}

/** iOS: the native app calls this with the APNs token after registering. */
export function listenForNativeToken() {
  window.__onPushToken = (token: string) => syncTopics('ios', token);
  // The page may load after the native app got its token: ask for it.
  (window as unknown as { webkit?: { messageHandlers?: { sonobuddy?: { postMessage: (m: unknown) => void } } } })
    .webkit?.messageHandlers?.sonobuddy?.postMessage({ action: 'getPushToken' });
}

export async function subscribeWeb(): Promise<boolean> {
  try {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return false;
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return false;
    const reg = await navigator.serviceWorker.ready;
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) return false;
    const sub = await reg.pushManager.getSubscription() ?? await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey) as unknown as ArrayBuffer,
    });
    await fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub.toJSON()) });
    syncTopics('web', sub.endpoint);
    try { localStorage.setItem('sonobuddy-notif-subscribed', '1'); } catch { /* ignore */ }
    return true;
  } catch {
    return false;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
