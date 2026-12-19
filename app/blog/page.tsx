import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/blog';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import BlogListClient from '@/components/BlogListClient';

// Rebuilt at most hourly, so future-dated articles appear in lists and the sitemap on their day.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Sonography tips, registry exam prep, protocol guides, clinical reference articles, and updates from the SonoBuddy team.',
};

export default function BlogPage() {
  const posts = getAllPosts();

  return (
    <div className="min-h-screen bg-white text-gray-900">

      <SiteHeader />

      <main className="pt-24 pb-20 px-5">
        <div className="max-w-3xl mx-auto">

          {/* Header */}
          <div className="mb-12">
            <p className="text-sky-500 text-sm font-semibold uppercase tracking-widest mb-3">From the team</p>
            <h1 className="text-4xl font-black tracking-tight text-gray-900 mb-3">Blog</h1>
            <p className="text-gray-500 text-lg">
              Sonography tips, registry exam prep, protocol guides and clinical reference articles.
            </p>
          </div>

          {/* Posts */}
          <BlogListClient posts={posts} />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
