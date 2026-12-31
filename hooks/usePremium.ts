'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { recordEvent } from '@/lib/tap-tracking';
import { previewMode } from '@/lib/preview';
import { notePaywall, notePurchaseError, noteUnlocked } from '@/lib/review';

// Android counterpart to the iOS window.webkit.messageHandlers.sonobuddy
// bridge — see android/app/src/main/java/com/sonobuddy/app/SonoBuddyBillingPlugin.java.
// Both platforms end up driving the same window.__onPremiumUnlocked /
// window.__onPurchaseError callbacks below, so nothing else in the app needs
// to know which platform it's running on.
interface SonoBuddyBillingPlugin {
  purchase(): Promise<{ success?: boolean; cancelled?: boolean }>;
  purchaseDiscount(): Promise<{ success?: boolean; cancelled?: boolean }>;
  restore(): Promise<{ success: boolean }>;
  checkStatus(): Promise<{ success: boolean }>;
  share(): Promise<{ completed?: boolean }>;
}
const SonoBuddyBilling = registerPlugin<SonoBuddyBillingPlugin>('SonoBuddyBilling');
const isAndroid = () => Capacitor.getPlatform() === 'android';

// Shared by PaywallModal and the onboarding offer screen so a price test
// only needs flipping in one place instead of drifting between two
// hardcoded copies. Ran a 2-week test at $9.99 (vs the usual $6.99
// flash-sale price); resuming the $6.99 sale to compare conversion.
// Off: the main price is $9.99 again, and $6.99 is offered only when
// someone leaves the pricing screen (components/ExitOffer.tsx).
export const FLASH_SALE_ACTIVE = false;

// Free items per tab — anything not in these sets requires premium
// 1 free item per modality so every sonographer gets a taste
export const FREE_MEASUREMENT_IDS = new Set([
  'aorta-diameter',    // vascular
  'liver-span',        // abdomen
  'uterus-length',     // ob/gyn
  'thyroid-lobe-volume', // thyroid
  'pericardial-effusion-size', // cardiac
  'lymph-node-size',   // superficial
]);
export const FREE_PROTOCOL_IDS = new Set([
  'dvt-lower',         // vascular — has a real reference image, unlike carotid-duplex
  'ruo',              // abdomen
  'ob-first-trimester', // ob
  // thyroid, cardiac, msk each have only 1 protocol — keep fully gated
]);
export const FREE_CALCULATOR_IDS = new Set([
  'abi',               // vascular
  'gestational-age-crl', // ob
  'volume-ellipsoid',  // general
]);
export const FREE_PATHOLOGY_IDS = new Set([
  'dvt-acute',         // vascular
  'cholecystitis-acute', // abdomen
  'ovarian-cyst',      // ob
  'thyroid-cancer-papillary', // thyroid
  'pericardial-effusion', // cardiac
  'rotator-cuff-tear', // msk
  'lymph-node-reactive-vs-malignant', // superficial
]);

const SHARE_UNLOCKED_KEY = 'sb_share_unlocked';

declare global {
  interface Window {
    __isPremium?: boolean;
    __onPremiumUnlocked?: (action?: string) => void;
    __onShareCompleted?: () => void;
    __onPurchaseError?: (message: string, code?: string) => void;
    __onPurchaseCancelled?: () => void;
    webkit?: {
      messageHandlers?: {
        sonobuddy?: { postMessage: (msg: unknown) => void };
      };
    };
  }
}

// Premium status lives in a tiny external store rather than per-component
// state. Per-component state started every screen at `false` and only
// corrected itself in an effect after the first paint, so paying users saw
// the PRO badges flash on every navigation. Reading the store synchronously
// means client-side screens render already-unlocked; the server snapshot
// stays `false` so static HTML still hydrates cleanly.
const premiumListeners = new Set<() => void>();

// Exported for one-off checks inside effects (e.g. honoring a deep link on
// mount), where the hook's value may still be the pre-hydration `false`.
export function readPremium(): boolean {
  if (typeof window === 'undefined') return false;
  const preview = previewMode();
  if (preview) return preview === 'pro';
  if (window.__isPremium === true) return true;
  try {
    return localStorage.getItem('sb_premium') === '1' || isAdminBrowser();
  } catch {
    return false;
  }
}

/**
 * The owner's own browser: signed in to the analytics dashboard
 * (/admin/heatmap stores its token here). Unlocks every Pro feature in the
 * web app for the owner. Gift codes are never claimed from a browser (see
 * lib/proGift giftPlatform), so this can't use one up.
 */
export function isAdminBrowser(): boolean {
  try {
    return !!localStorage.getItem('sb_analytics_token');
  } catch {
    return false;
  }
}

/**
 * Whether a purchase or restore is waiting on the App Store / Google Play.
 * Shared by every screen (paywall, onboarding offer) so the buttons can show
 * "Opening App Store…" and ignore repeat taps. Repeat taps on a button that
 * looked dead were inflating the funnel (more Unlock taps than paywall views
 * on Android) and, on Android, hitting "purchase already in progress".
 */
type Purchasing = null | 'purchase' | 'restore';
let purchasing: Purchasing = null;
let purchasingTimer: ReturnType<typeof setTimeout> | null = null;
const purchasingListeners = new Set<() => void>();
function setPurchasing(v: Purchasing) {
  purchasing = v;
  if (purchasingTimer) { clearTimeout(purchasingTimer); purchasingTimer = null; }
  purchasingListeners.forEach((l) => l());
}
export function getPurchasing(): Purchasing { return purchasing; }
export function usePurchasing(): Purchasing {
  return useSyncExternalStore(
    (l) => { purchasingListeners.add(l); return () => { purchasingListeners.delete(l); }; },
    getPurchasing,
    () => null,
  );
}
/** Start waiting on the store. Returns false (and counts a repeat tap) if already waiting. */
function beginPurchasing(kind: 'purchase' | 'restore'): boolean {
  if (purchasing) { recordEvent('paywall:result:repeat-tap'); return false; }
  setPurchasing(kind);
  // Safety net if the store never answers (older app builds don't report a
  // cancel): free the button and count it, so it can't stay stuck.
  purchasingTimer = setTimeout(() => {
    purchasingTimer = null;
    if (!purchasing) return;
    recordEvent(`paywall:result:timeout:${purchasing}`);
    const wasRestore = purchasing === 'restore';
    setPurchasing(null);
    // Older iPhone builds stay silent when there's nothing to restore.
    if (wasRestore) {
      window.__onPurchaseError?.('No previous purchase was found. If you bought SonoBuddy Pro before, make sure you\u2019re signed in with that account and try again.', 'restore_none');
    }
  }, kind === 'restore' ? 30_000 : 45_000);
  return true;
}

/**
 * An Android buy or restore that failed. UNIMPLEMENTED means the page never got
 * connected to the app's Google Play code, which happens on phones with a very
 * old Android System WebView: say what to do about it, and count the Android
 * and WebView versions so it's clear which phones are affected.
 */
function androidPurchaseError(err: { message?: string; code?: string } | undefined) {
  if (err?.code === 'UNIMPLEMENTED') {
    const ua = navigator.userAgent;
    const android = /Android (\d+)/.exec(ua)?.[1] ?? 'unknown';
    const webview = /Chrome\/(\d+)/.exec(ua)?.[1] ?? 'unknown';
    recordEvent(`paywall:result:phone:android-${android}:webview-${webview}`);
    window.__onPurchaseError?.('This phone needs an update before it can open Google Play checkout. In the Play Store, update Android System WebView and Google Chrome, then reopen SonoBuddy and try again.', err.code);
    return;
  }
  window.__onPurchaseError?.(err?.message || 'Something went wrong — please try again.', err?.code);
}

function subscribePremium(listener: () => void) {
  premiumListeners.add(listener);
  return () => { premiumListeners.delete(listener); };
}

function markPremium() {
  try { localStorage.setItem('sb_premium', '1'); } catch { /* storage blocked */ }
  document.documentElement.setAttribute('data-premium', '1');
  premiumListeners.forEach((l) => l());
}

export function usePremium() {
  const isPremium = useSyncExternalStore(subscribePremium, readPremium, () => false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  // Persisted once someone completes a share, so the discounted price stays
  // available on future paywall visits without asking them to share again.
  const [shareUnlocked, setShareUnlocked] = useState(false);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  useEffect(() => {
    // Native injects window.__isPremium = true before the page loads.
    // localStorage fallback covers web-PWA and dev environments.
    const alreadyPremium = readPremium();

    setShareUnlocked(localStorage.getItem(SHARE_UNLOCKED_KEY) === '1');

    // Called by native after a successful purchase or restore. `action` is
    // the request that succeeded — 'purchase' | 'purchaseDiscount' |
    // 'restore' — passed only from a live tap, never from the silent
    // checkStatus() sync on launch, so a real completed sale can finally be
    // told apart from someone merely tapping the button. Recording the
    // completion here, not in PaywallModal, since the modal is already
    // closed by the time this fires.
    window.__onPremiumUnlocked = (action?: string) => {
      setPurchasing(null);
      markPremium();
      setPaywallOpen(false);
      notePaywall(false);
      if (action) {
        recordEvent(`paywall:completed:${action}`);
        noteUnlocked();
        // Only live purchases/restores pass an action, never the silent
        // launch-time sync, so the celebration never replays on app open.
        window.dispatchEvent(new CustomEvent('sb:unlocked', { detail: { action } }));
      }
    };

    // Called by native only when the share sheet completes (a target was
    // picked) — cancelling it does not call this, so backing out of the
    // share sheet never unlocks the discount.
    window.__onShareCompleted = () => {
      localStorage.setItem(SHARE_UNLOCKED_KEY, '1');
      setShareUnlocked(true);
      recordEvent('paywall:share-completed');
    };

    // Called by native when a purchase/restore/discount attempt throws.
    // Without this the button looked broken on failure, which is what was
    // driving people to tap Restore Purchase repeatedly.
    window.__onPurchaseError = (message: string, code?: string) => {
      const kind = purchasing ?? 'purchase';
      setPurchasing(null);
      recordEvent(code === 'restore_none' ? 'paywall:result:restore-none' : `paywall:result:error:${kind}:${code ?? 'unknown'}`);
      if (code !== 'restore_none') notePurchaseError();
      setPurchaseError(message);
    };

    // The store sheet was closed without buying (iOS reports it natively;
    // Android resolves the purchase call with {cancelled: true}).
    window.__onPurchaseCancelled = () => {
      setPurchasing(null);
      recordEvent('paywall:result:cancelled');
    };

    // Android has no WKWebView-style "inject a global before the page
    // parses" hook, so premium status is confirmed asynchronously here
    // instead of synchronously like iOS's window.__isPremium.
    if (isAndroid() && !alreadyPremium) {
      SonoBuddyBilling.checkStatus()
        .then((result) => { if (result.success) window.__onPremiumUnlocked?.(); })
        .catch(() => { /* billing not connected yet — user can still try to buy */ });
    }
  }, []);

  // `source` says which locked feature drove the tap — the paywall itself is
  // identical from every screen, so without this every trigger looked the
  // same and there was no way to tell which limit actually pushes people
  // toward buying.
  const openPaywall = useCallback((source: string = 'unknown') => {
    recordEvent(`paywall:trigger:${source}`);
    setPurchaseError(null);
    setPaywallOpen(true);
    notePaywall(true);
  }, []);
  const closePaywall = useCallback(() => { setPaywallOpen(false); notePaywall(false); }, []);
  const clearPurchaseError = useCallback(() => setPurchaseError(null), []);

  // Called by paywall buttons to trigger StoreKit (iOS) or Play Billing
  // (Android) in native. Android resolves/rejects this plugin call directly
  // instead of native calling back into evaluated JS, but drives the exact
  // same window.__onPremiumUnlocked / window.__onPurchaseError callbacks so
  // the rest of this hook doesn't need a platform branch anywhere else.
  const requestPurchase = useCallback(() => {
    if (!beginPurchasing('purchase')) return;
    if (isAndroid()) {
      SonoBuddyBilling.purchase()
        .then((result) => {
          if (result.success) window.__onPremiumUnlocked?.('purchase');
          else if (result.cancelled) window.__onPurchaseCancelled?.();
          else setPurchasing(null);
        })
        .catch(androidPurchaseError);
      return;
    }
    window.webkit?.messageHandlers?.sonobuddy?.postMessage({ action: 'purchase' });
  }, []);

  const requestDiscountPurchase = useCallback(() => {
    if (!beginPurchasing('purchase')) return;
    if (isAndroid()) {
      SonoBuddyBilling.purchaseDiscount()
        .then((result) => {
          if (result.success) window.__onPremiumUnlocked?.('purchaseDiscount');
          else if (result.cancelled) window.__onPurchaseCancelled?.();
          else setPurchasing(null);
        })
        .catch(androidPurchaseError);
      return;
    }
    window.webkit?.messageHandlers?.sonobuddy?.postMessage({ action: 'purchaseDiscount' });
  }, []);

  const requestRestore = useCallback(() => {
    if (!beginPurchasing('restore')) return;
    if (isAndroid()) {
      SonoBuddyBilling.restore()
        .then((result) => {
          if (result.success) window.__onPremiumUnlocked?.('restore');
          else window.__onPurchaseError?.('No previous purchase was found for this Google account. If you bought SonoBuddy Pro before, sign in to Google Play with that account and try again.', 'restore_none');
        })
        .catch(androidPurchaseError);
      return;
    }
    window.webkit?.messageHandlers?.sonobuddy?.postMessage({ action: 'restore' });
  }, []);

  const requestShare = useCallback(() => {
    if (isAndroid()) {
      SonoBuddyBilling.share()
        .then((result) => { if (result.completed) window.__onShareCompleted?.(); })
        .catch(() => { /* cancelled or failed — leave the share offer untouched, same as iOS */ });
      return;
    }
    window.webkit?.messageHandlers?.sonobuddy?.postMessage({ action: 'share' });
  }, []);

  return {
    isPremium,
    paywallOpen,
    openPaywall,
    closePaywall,
    requestPurchase,
    requestRestore,
    shareUnlocked,
    requestShare,
    requestDiscountPurchase,
    purchaseError,
    clearPurchaseError,
  };
}
