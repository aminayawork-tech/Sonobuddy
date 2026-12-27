/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Collecting data for 170+ blog/article pages can exceed the 60s default
  // on slower disks (e.g. an iCloud-synced checkout), failing the build.
  staticPageGenerationTimeout: 300,
  trailingSlash: true,
  experimental: {
    // The sitemap rebuilds hourly on the server and reads content/blog, but
    // file tracing doesn't pick those files up for it (pages get them through
    // their imports). Without this every rebuild failed with a 500.
    outputFileTracingIncludes: {
      '/sitemap.xml': ['./content/blog/**/*'],
    },
  },
  // Apple reads this file as JSON and won't follow a redirect, so serve it
  // with a JSON type (it has no file extension to go by).
  async headers() {
    return [
      { source: '/.well-known/apple-app-site-association', headers: [{ key: 'Content-Type', value: 'application/json' }] },
      // Lesson videos stay in the browser for a week, so replays don't download again
      { source: '/social/course/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }] },
    ];
  },
  images: {
    unoptimized: true,
  },
  // Static export is required for the iOS app bundle (build-ios.sh sets this).
  // Do NOT set it for Vercel deploys — it breaks API route handlers.
  ...(process.env.NEXT_STATIC_EXPORT === 'true' ? {
    output: 'export',
    // Silence the fatal error from the push/send API route during static export.
    // That route is server-only and intentionally absent from the iOS bundle.
    onDemandEntries: { maxInactiveAge: 0 },
  } : {}),
};

module.exports = nextConfig;
