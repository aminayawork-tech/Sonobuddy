'use client';

import { useEffect } from 'react';
import { listenForNativeToken, platform } from '@/lib/notify';

/** iPhone app: receives the APNs token from the native app so notification topics are saved against it. */
export default function PushTopicsBridge() {
  useEffect(() => { if (platform() === 'ios') listenForNativeToken(); }, []);
  return null;
}
