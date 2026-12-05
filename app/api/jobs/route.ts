import { NextResponse } from 'next/server';
import { getJobs, probeJSearch, withFeaturedFirst } from '@/lib/jobs';

// Reads from Redis cache / calls a live third-party API depending on cache
// age — must never be frozen at build time.
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const location = searchParams.get('location')?.trim() || undefined;
  // ?source=jsearch|mix previews another feed without switching the app over.
  const sourceParam = searchParams.get('source');
  const source = sourceParam === 'jsearch' || sourceParam === 'adzuna' || sourceParam === 'mix' ? sourceParam : undefined;
  if (source === 'jsearch' && searchParams.get('debug') === '1') {
    return NextResponse.json(await probeJSearch(), { headers: { 'Cache-Control': 'no-store' } });
  }
  const found = await getJobs(location, source);
  // The nationwide list is the one the home card, Jobs page and push all
  // feature from; location searches keep their natural order.
  const jobs = location ? found : withFeaturedFirst(found);
  return NextResponse.json(jobs, {
    headers: {
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
