'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import ProGiftSheet, { type GiftState, type GiftVariant } from '@/components/ProGiftSheet';
import { readPremium } from '@/hooks/usePremium';
import { recordEvent } from '@/lib/tap-tracking';
import {
  EXISTING_SHOWN_KEY, claimGift, giftAvailable, giftPlatform, redeemUrl, savedGift, type GiftStore,
} from '@/lib/proGift';

/**
 * When the Pro gift sheet appears:
 *  - right after a real purchase, once the unlock celebration has finished ('welcome')
 *  - once for people who were already Pro, on Home a moment after launch ('gift')
 *  - whenever the menu's "Your Pro gift" row is tapped
 * Never after a restore, on the website, or while the store has no codes.
 */
export default function GiftController() {
  const pathname = usePathname();
  const [variant, setVariant] = useState<GiftVariant | null>(null);
  const [state, setState] = useState<GiftState>('offer');
  const [code, setCode] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);
  const [store, setStore] = useState<GiftStore>('ios');

  const open = useCallback(async (v: GiftVariant, source: string) => {
    const s = giftPlatform();
    if (!s || !(await giftAvailable())) return;
    setStore(s);
    const saved = savedGift();
    setCode(saved?.code);
    setState(saved ? 'code' : 'offer');
    setCopied(false);
    setVariant(v);
    try { localStorage.setItem(EXISTING_SHOWN_KEY, '1'); } catch { /* storage blocked */ }
    recordEvent(`gift:shown:${source}`);
  }, []);

  // After a live purchase (not a restore), once the celebration has played.
  useEffect(() => {
    const onUnlock = (e: Event) => {
      const action = (e as CustomEvent<{ action?: string }>).detail?.action;
      if (action === 'purchase' || action === 'purchaseDiscount') {
        setTimeout(() => void open('welcome', 'welcome'), 4600);
      }
    };
    const onOpen = () => void open('gift', 'menu');
    window.addEventListener('sb:unlocked', onUnlock);
    window.addEventListener('sb:open-gift', onOpen);
    return () => {
      window.removeEventListener('sb:unlocked', onUnlock);
      window.removeEventListener('sb:open-gift', onOpen);
    };
  }, [open]);

  // Existing Pro members: once, on Home, after launch has settled.
  useEffect(() => {
    if (pathname !== '/home' && pathname !== '/home/') return;
    let shown = false;
    try { shown = localStorage.getItem(EXISTING_SHOWN_KEY) === '1'; } catch { shown = true; }
    if (shown || !readPremium()) return;
    const t = setTimeout(() => {
      try { if (!localStorage.getItem('sonobuddy_onboarded')) return; } catch { return; }
      void open('gift', 'existing');
    }, 2500);
    return () => clearTimeout(t);
  }, [pathname, open]);

  if (!variant) return null;

  const close = () => {
    if (state !== 'code') recordEvent('gift:later');
    setVariant(null);
  };

  const redeem = async () => {
    if (state === 'code' && code) {
      recordEvent('gift:redeem');
      window.open(redeemUrl(store, code), '_blank', 'noopener,noreferrer');
      return;
    }
    setState('loading');
    const r = await claimGift();
    if (!r.ok) {
      if (r.reason === 'none') { setVariant(null); return; }
      setState('offline');
      return;
    }
    setCode(r.gift.code);
    setState('code');
    recordEvent('gift:claim');
    if (store === 'ios') {
      // Apple's redeem link carries the code, so go straight there.
      window.open(redeemUrl(store, r.gift.code), '_blank', 'noopener,noreferrer');
    } else {
      // Google Play codes are entered at SonoBuddy AI's checkout: copy it
      // first and let them read the steps before leaving the app.
      try { await navigator.clipboard.writeText(r.gift.code); setCopied(true); } catch { /* shown to copy by hand */ }
    }
  };

  const copy = async () => {
    if (!code) return;
    try { await navigator.clipboard.writeText(code); setCopied(true); recordEvent('gift:copy'); } catch { /* clipboard blocked: the code stays visible to type */ }
  };

  return (
    <ProGiftSheet
      variant={variant}
      state={state}
      code={code}
      store={store}
      copied={copied}
      onRedeem={() => void redeem()}
      onLater={close}
      onCopy={() => void copy()}
      onRetry={() => void redeem()}
    />
  );
}
