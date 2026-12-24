'use client';

import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { previewMode } from '@/lib/preview';
import { sonoBuddyAIAvailable } from '@/lib/sonobuddy-ai';

/**
 * Pro perk: 1 month of SonoBuddy AI Pro free for SonoBuddy Pro members,
 * redeemed with a one-time App Store / Google Play offer code from the pool
 * (lib/gift-store.ts). Only in the apps, only while that store has codes.
 */
export const PRO_GIFT_ENABLED = true; // a thank-you for Pro members. Also needs PROMOTE_SONOBUDDY_AI (lib/sonobuddy-ai.ts); hidden per store while it has no codes

const API = 'https://www.sonobuddy.com/api/gift/';
const DEVICE_KEY = 'sb_gift_device';
const CODE_KEY = 'sb_gift_code_v1';
export const EXISTING_SHOWN_KEY = 'sb_gift_existing_shown';
const SONOBUDDY_AI_APPLE_ID = '6835243858';

export type GiftStore = 'ios' | 'android';
export interface Gift { code: string; expires: string }

/** Which store's code this phone needs; null on the website. */
export function giftPlatform(): GiftStore | null {
  if (typeof window === 'undefined' || previewMode()) return null;
  const ua = navigator.userAgent;
  if (location.protocol === 'sono-web:' || ua.includes('SonoBuddyApp/iOS')) return 'ios';
  if (ua.includes('SonoBuddyApp/Android')) return 'android';
  try {
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') return 'android';
  } catch { /* not native */ }
  return null;
}

function deviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`).toLowerCase();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return 'nostore-' + Math.random().toString(36).slice(2, 12);
  }
}

export function savedGift(): Gift | null {
  try {
    const g = JSON.parse(localStorage.getItem(CODE_KEY) ?? 'null');
    return g && typeof g.code === 'string' ? g : null;
  } catch { return null; }
}

let availability: Promise<boolean> | null = null;
/** True when this phone already has a code, or its store still has codes. */
export function giftAvailable(): Promise<boolean> {
  const p = giftPlatform();
  // No gift where SonoBuddy AI can't be installed yet (Android until it's live on Play).
  if (!PRO_GIFT_ENABLED || !p || !sonoBuddyAIAvailable()) return Promise.resolve(false);
  if (savedGift()) return Promise.resolve(true);
  availability ??= fetch(`${API}?platform=${p}`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : { available: false }))
    .then((b) => !!b.available)
    .catch(() => false);
  return availability;
}

export function useGiftAvailable(): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => { let live = true; giftAvailable().then((v) => { if (live) setOk(v); }); return () => { live = false; }; }, []);
  return ok;
}

export type ClaimResult = { ok: true; gift: Gift } | { ok: false; reason: 'offline' | 'none' | 'later' };

/** This phone's code: the saved one, or a fresh claim (the server returns the same code for the same phone). */
export async function claimGift(): Promise<ClaimResult> {
  const saved = savedGift();
  if (saved) return { ok: true, gift: saved };
  const p = giftPlatform();
  if (!p) return { ok: false, reason: 'none' };
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ platform: p, device: deviceId() }),
    });
    if (res.status === 404) return { ok: false, reason: 'none' };
    if (res.status === 429) return { ok: false, reason: 'later' };
    if (!res.ok) return { ok: false, reason: 'offline' };
    const gift = (await res.json()) as Gift;
    try { localStorage.setItem(CODE_KEY, JSON.stringify(gift)); } catch { /* storage blocked */ }
    return { ok: true, gift };
  } catch {
    return { ok: false, reason: 'offline' };
  }
}

/**
 * Where Redeem goes. Apple's redeem link fills the code in. Google Play
 * subscription codes can't be redeemed from Play's general redeem screen
 * ("redeem it in that app"), so Android opens SonoBuddy AI's listing (which
 * offers Open/Install) and the sheet shows how to enter the code at checkout.
 */
export function redeemUrl(store: GiftStore, code: string): string {
  const c = encodeURIComponent(code);
  return store === 'ios'
    ? `https://apps.apple.com/redeem?ctx=offercodes&id=${SONOBUDDY_AI_APPLE_ID}&code=${c}`
    : 'https://play.google.com/store/apps/details?id=app.sonobuddy.ai';
}

/** Ask the gift sheet to open (menu row). */
export function openGiftSheet() {
  window.dispatchEvent(new CustomEvent('sb:open-gift'));
}
