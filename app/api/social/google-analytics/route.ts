import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { redisCommand } from '@/lib/redis';
import { GoogleError } from '@/lib/googleAuth';
import { gaMissing, gaSummary } from '@/lib/googleAnalytics';

export const dynamic = 'force-dynamic';

const CACHE = 'ga:summary';

/** Google Analytics summary for the Website page. Cached 1 hour; ?refresh=1 skips the cache. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const missing = await gaMissing();
  if (missing.length) return NextResponse.json({ configured: false, missing }, { headers: noStore });
  if (!req.nextUrl.searchParams.get('refresh')) {
    const cached = (await redisCommand(g.cfg, ['GET', CACHE])) as string | null;
    if (cached) { try { return NextResponse.json({ configured: true, ...JSON.parse(cached) }, { headers: noStore }); } catch { /* refetch */ } }
  }
  try {
    const summary = { ...(await gaSummary()), fetchedAt: new Date().toISOString() };
    await redisCommand(g.cfg, ['SET', CACHE, JSON.stringify(summary), 'EX', '3600']);
    return NextResponse.json({ configured: true, ...summary }, { headers: noStore });
  } catch (e) {
    const message = e instanceof GoogleError ? e.message : 'Couldn’t reach Google Analytics. Try again in a minute.';
    return NextResponse.json({ configured: true, error: message }, { headers: noStore });
  }
}
