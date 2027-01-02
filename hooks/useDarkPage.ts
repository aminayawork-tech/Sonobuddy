import { useEffect } from 'react';

/**
 * The trainers are dark, but the page behind them (iPhone app web view, Safari's
 * overscroll and toolbar area) is the app's light grey, which showed as a
 * pale band under the content. Match it while the screen is open.
 */
export function useDarkPage() {
  useEffect(() => {
    const DARK = '#020617';
    const html = document.documentElement, body = document.body;
    const prev = { html: html.style.backgroundColor, body: body.style.backgroundColor };
    html.style.backgroundColor = DARK; body.style.backgroundColor = DARK;
    const meta = document.querySelector('meta[name="theme-color"]');
    const prevTheme = meta?.getAttribute('content') ?? null;
    meta?.setAttribute('content', DARK);
    return () => {
      html.style.backgroundColor = prev.html; body.style.backgroundColor = prev.body;
      if (meta && prevTheme !== null) meta.setAttribute('content', prevTheme);
    };
  }, []);
}
