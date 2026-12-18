'use client';

import { useEffect } from 'react';

/**
 * Google Tag Manager (which carries Google Analytics) for the website only.
 * Not loaded inside the iPhone or Android apps (their store privacy labels
 * don't declare it) or on the owner-only admin pages.
 */
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || 'GTM-MF3DN3SL';

export default function GoogleTagManager() {
  useEffect(() => {
    if (!GTM_ID || process.env.NEXT_STATIC_EXPORT === 'true') return;
    if (window.location.pathname.startsWith('/admin')) return;
    // In-app: the iOS shell (custom scheme / app user agent) or the Android app (Capacitor).
    const native = window.location.protocol === 'sono-web:' || /SonoBuddyApp/.test(navigator.userAgent)
      || ((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.() ?? false);
    if (native) return;
    const w = window as unknown as { dataLayer?: unknown[] };
    if (document.getElementById('gtm-script')) return;
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = document.createElement('script');
    s.id = 'gtm-script';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
    document.head.appendChild(s);
  }, []);
  return null;
}
