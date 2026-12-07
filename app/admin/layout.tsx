import type { Metadata } from 'next';

// Internal tooling — keep it out of search results and the sitemap.
// Its own manifest, so "Add to Home Screen" from the dashboard opens the
// dashboard rather than the app's /home start page (and its web-access gate).
export const metadata: Metadata = {
  title: 'Analytics',
  robots: { index: false, follow: false },
  manifest: '/admin-manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Analytics',
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
