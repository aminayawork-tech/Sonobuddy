import { useSyncExternalStore } from 'react';

const noop = () => () => {};

/**
 * Only the iPhone app works offline (its pages are bundled). The Android app
 * and the website load the live site, so they must not claim offline use.
 */
export function useWorksOffline(): boolean {
  return useSyncExternalStore(noop, () => navigator.userAgent.includes('SonoBuddyApp/iOS'), () => false);
}
