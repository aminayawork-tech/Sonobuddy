'use client';

import { useEffect } from 'react';
import { recordSearchMiss } from '@/lib/tap-tracking';

/**
 * Records a search that found nothing, once typing settles. Used by every
 * search box (Home and each section), so the dashboard can show what people
 * couldn't find and in which search box. The page path recorded with it says
 * which box it was.
 */
export function useSearchMiss(query: string, noResults: boolean) {
  useEffect(() => {
    if (!query.trim() || !noResults) return;
    const t = setTimeout(() => recordSearchMiss(query), 1200);
    return () => clearTimeout(t);
  }, [query, noResults]);
}
