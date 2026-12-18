import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { redisCommand } from '@/lib/redis';
import { GscError, gscMissing, gscSite, gscSummary } from '@/lib/searchConsole';

export const dynamic = 'force-dynamic';

const CACHE = 'gsc:summary';

/** Search Console summary for the planner's Blog tab. Cached 3 hours; ?refresh=1 skips the cache. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const missing = await gscMissing();
  if (missing.length) return NextResponse.json({ configured: false, missing, site: gscSite() }, { headers: noStore });
  if (!req.nextUrl.searchParams.get('refresh')) {
    const cached = (await redisCommand(g.cfg, ['GET', CACHE])) as string | null;
    if (cached) { try { return NextResponse.json({ configured: true, ...JSON.parse(cached) }, { headers: noStore }); } catch { /* refetch */ } }
  }
  try {
    const summary = { ...(await gscSummary()), fetchedAt: new Date().toISOString() };
    await redisCommand(g.cfg, ['SET', CACHE, JSON.stringify(summary), 'EX', '10800']);
    return NextResponse.json({ configured: true, ...summary }, { headers: noStore });
  } catch (e) {
    const message = e instanceof GscError ? e.message : 'Couldn’t reach Search Console. Try again in a minute.';
    return NextResponse.json({ configured: true, error: message, site: gscSite() }, { headers: noStore });
  }
}
