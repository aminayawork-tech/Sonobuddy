import { Capacitor, registerPlugin } from '@capacitor/core';
import { recordEvent } from '@/lib/tap-tracking';
import { previewMode } from '@/lib/preview';

/**
 * "Rate SonoBuddy" prompt. Shows the stores' own native review sheet
 * (SKStoreReviewController on iOS, Play In-App Review on Android) right
 * after a happy moment, and only for people who clearly use the app.
 *
 * Eligible when ALL of these are true:
 *  - opened the app 10+ times, on 5+ different days
 *  - first opened 7+ days ago
 *  - not asked in the last 120 days (Apple also caps it at 3 times a year)
 *  - no paywall open and no purchase error this session
 *  - if they bought Pro, at least 3 days ago
 *
 * Happy moments that can ask:
 *  - finishing every item of a protocol checklist
 *  - every 3rd calculator result
 *  - every 5th measurement opened
 *  - every 3rd Knobology lesson finished
 *  - finishing the whole Knobology course. A strong signal on its own, so it
 *    needs less history: 3+ opens on 2+ days, first opened 1+ day ago (the
 *    120-day cooldown and the other rules still apply).
 *
 * No "do you like us?" pre-question: both stores forbid filtering who gets
 * the real review sheet. The store also decides whether the sheet actually
 * appears, so a call here is a request, never a guarantee.
 */

const KEY = 'sb_review_v1';
const DAY = 86_400_000;
const MIN_OPENS = 10;
const MIN_DAYS_USED = 5;
const MIN_INSTALL_DAYS = 7;
const COOLDOWN_DAYS = 120;
const AFTER_PURCHASE_DAYS = 3;
const DELAY_MS = 1200;

type Moment = 'checklist' | 'calculator' | 'measurement' | 'lesson' | 'course';
const EVERY: Record<Moment, number> = { checklist: 1, calculator: 3, measurement: 5, lesson: 3, course: 1 };
/** Moments strong enough to ask with less usage history. */
const STRONG: Partial<Record<Moment, { opens: number; days: number; installDays: number }>> = {
  course: { opens: 3, days: 2, installDays: 1 },
};

interface State {
  first: number;          // first open (ms)
  opens: number;
  days: string[];         // distinct days used (YYYY-MM-DD), newest last, capped
  lastAsked: number;      // ms, 0 = never
  unlockedAt: number;     // ms of a live Pro purchase, 0 = none
  counts: Partial<Record<Moment, number>>;
}

interface ReviewPlugin { requestReview(): Promise<void> }
const SonoBuddyBilling = registerPlugin<ReviewPlugin>('SonoBuddyBilling');

let blockedThisSession = false; // purchase error seen
let paywallOpen = false;
let openedThisSession = false;
let pending: ReturnType<typeof setTimeout> | null = null;

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (s && typeof s.first === 'number') return { counts: {}, days: [], ...s };
  } catch { /* storage blocked or corrupt */ }
  return { first: Date.now(), opens: 0, days: [], lastAsked: 0, unlockedAt: 0, counts: {} };
}

function save(s: State) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ }
}

function nativePlatform(): 'ios' | 'android' | null {
  if (typeof window === 'undefined') return null;
  try {
    if (Capacitor.getPlatform() === 'android' && Capacitor.isNativePlatform()) return 'android';
  } catch { /* not in Capacitor */ }
  if (window.webkit?.messageHandlers?.sonobuddy) return 'ios';
  return null;
}

/** Call once per app launch (not per page view). */
export function noteAppOpen() {
  if (openedThisSession || previewMode()) return;
  openedThisSession = true;
  const s = load();
  s.opens += 1;
  const d = today();
  if (s.days[s.days.length - 1] !== d) s.days = [...s.days, d].slice(-30);
  save(s);
}

export function notePaywall(open: boolean) { paywallOpen = open; }
export function notePurchaseError() { blockedThisSession = true; }
export function noteUnlocked() {
  const s = load();
  s.unlockedAt = Date.now();
  save(s);
}

function eligible(s: State, now: number, kind?: Moment): boolean {
  if (blockedThisSession || paywallOpen) return false;
  const need = (kind && STRONG[kind]) || { opens: MIN_OPENS, days: MIN_DAYS_USED, installDays: MIN_INSTALL_DAYS };
  if (s.opens < need.opens || s.days.length < need.days) return false;
  if (now - s.first < need.installDays * DAY) return false;
  if (s.lastAsked && now - s.lastAsked < COOLDOWN_DAYS * DAY) return false;
  if (s.unlockedAt && now - s.unlockedAt < AFTER_PURCHASE_DAYS * DAY) return false;
  return true;
}

/** A happy moment happened. May ask for a review shortly after. */
export function noteMoment(kind: Moment) {
  const platform = nativePlatform();
  if (!platform) return; // website: there's no store sheet to show
  const s = load();
  const n = (s.counts[kind] ?? 0) + 1;
  s.counts[kind] = n;
  save(s);
  if (n % EVERY[kind] !== 0) return;
  if (!eligible(s, Date.now(), kind) || pending) return;

  pending = setTimeout(() => {
    pending = null;
    const now = Date.now();
    const fresh = load();
    if (!eligible(fresh, now, kind)) return;
    fresh.lastAsked = now;
    save(fresh);
    recordEvent(`review:asked:${kind}`);
    try {
      if (platform === 'ios') {
        window.webkit?.messageHandlers?.sonobuddy?.postMessage({ action: 'requestReview' });
      } else {
        SonoBuddyBilling.requestReview().catch(() => { /* older app build */ });
      }
    } catch { /* older app build without the bridge */ }
  }, DELAY_MS);
}
