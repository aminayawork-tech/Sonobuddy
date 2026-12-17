import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { redisCommand } from '@/lib/redis';

export const dynamic = 'force-dynamic';

/**
 * When people use SonoBuddy, by weekday and hour (US Eastern), counted from
 * screen views across the apps and website. Fields are "dow-hour", e.g. "2-19"
 * for Tuesday 7 PM.
 */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const totals: Record<string, number> = {};
  for (const s of ['ios', 'android', 'web']) {
    const flat = (await redisCommand(g.cfg, ['HGETALL', `hours:${s}`])) as string[] | null;
    for (let i = 0; flat && i < flat.length; i += 2) totals[flat[i]] = (totals[flat[i]] ?? 0) + Number(flat[i + 1]);
  }
  return NextResponse.json({ hours: totals }, { headers: noStore });
}
