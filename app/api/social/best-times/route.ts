import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { redisCommand } from '@/lib/redis';
import { activityByHour, remoteConfig } from '@/lib/suite/remote';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Hours = Record<string, number>;

/**
 * When people use each app, by weekday and hour (US Eastern): fields are
 * "dow-hour", e.g. "2-19" for Tuesday 7 PM. SonoBuddy counts screen views
 * across its apps and website; Registry Prep and SonoBuddy AI come from their
 * own analytics (last 60 days). Apps that aren't connected are left out.
 */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const sonobuddy: Hours = {};
  for (const s of ['ios', 'android', 'web']) {
    const flat = (await redisCommand(g.cfg, ['HGETALL', `hours:${s}`])) as string[] | null;
    for (let i = 0; flat && i < flat.length; i += 2) sonobuddy[flat[i]] = (sonobuddy[flat[i]] ?? 0) + Number(flat[i + 1]);
  }
  const apps: Record<string, Hours> = { sonobuddy };
  const errors: Record<string, string> = {};
  await Promise.all((['prep', 'ai'] as const).map(async (a) => {
    if (!remoteConfig(a)) return;
    try { apps[a] = await activityByHour(a, g.cfg); } catch (e) { errors[a] = e instanceof Error ? e.message : 'Failed'; }
  }));
  // Kept for older planner pages: SonoBuddy's own hours.
  return NextResponse.json({ hours: sonobuddy, apps, errors }, { headers: noStore });
}
