/**
 * Preview mode for the analytics dashboard's tap heatmap, which renders app
 * screens in a frame. "?sbpreview=free|pro" shows the screen as a free or
 * Pro user saw it, skips first-launch onboarding, and keeps the preview from
 * touching this browser's own app state. Only honored inside a frame whose
 * parent is our own /admin page (a cross-origin parent throws).
 */
export type PreviewMode = 'free' | 'pro';

let cached: PreviewMode | null | undefined;

export function previewMode(): PreviewMode | null {
  if (cached !== undefined) return cached;
  cached = null;
  if (typeof window === 'undefined') return null;
  try {
    if (
      window.self !== window.top &&
      window.parent.location.origin === location.origin &&
      window.parent.location.pathname.startsWith('/admin/')
    ) {
      const v = new URLSearchParams(location.search).get('sbpreview');
      if (v === 'free' || v === 'pro') cached = v;
    }
  } catch { /* cross-origin parent */ }
  return cached;
}
