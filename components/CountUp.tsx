'use client';

import { useEffect, useState } from 'react';

/**
 * Counts a numeric result up from 0 to its value (about 0.45 s), keeping
 * the same number of decimals, so a calculation feels computed. Non-numeric
 * values (dates, "10w 3d") and Reduce Motion show the final value at once.
 */
const DURATION = 450;

export default function CountUp({ value }: { value: string }) {
  const numeric = /^-?\d+(\.\d+)?$/.test(value.trim());
  const [shown, setShown] = useState(numeric ? '0' : value);

  useEffect(() => {
    if (!numeric) { setShown(value); return; }
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setShown(value); return; }
    const target = parseFloat(value);
    const decimals = (value.split('.')[1] ?? '').length;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown((target * eased).toFixed(decimals));
      if (t < 1) raf = requestAnimationFrame(tick);
      else setShown(value);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, numeric]);

  return <span className="tabular-nums">{shown}</span>;
}
