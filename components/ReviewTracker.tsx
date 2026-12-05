'use client';

import { useEffect } from 'react';
import { noteAppOpen } from '@/lib/review';

/** Counts app launches and days used for the rating prompt's eligibility. */
export default function ReviewTracker() {
  useEffect(() => { noteAppOpen(); }, []);
  return null;
}
