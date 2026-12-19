import HubPage from '@/components/site/HubPage';
import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/blog';

// Rebuilt at most hourly, so future-dated articles appear in lists and the sitemap on their day.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: 'SonoBuddy: Apps for Sonographers, from School to the Scan Room' },
  description: 'The SonoBuddy family of apps: SonoBuddy ultrasound reference with image guides and a Knobology Trainer, and SonoBuddy Registry Prep for ARDMS exams.',
  alternates: { canonical: 'https://www.sonobuddy.com/' },
};

/** sonobuddy.com: hub for the SonoBuddy family of apps. */
export default function Page() {
  const posts = getAllPosts().slice(0, 3).map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, date: p.date }));
  return <HubPage posts={posts} />;
}
