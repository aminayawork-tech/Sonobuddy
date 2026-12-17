import { NextRequest, NextResponse } from 'next/server';
import { redisConfig } from '@/lib/redis';
import { authorize } from '@/lib/analytics-auth';

export const noStore = { 'Cache-Control': 'no-store, private', 'Referrer-Policy': 'no-referrer' };

/** Same token and lockout as the analytics dashboard. */
export async function gate(req: NextRequest) {
  const expected = process.env.ANALYTICS_TOKEN;
  const cfg = redisConfig();
  if (!expected || !cfg) return { error: NextResponse.json({ error: 'Not configured' }, { status: 503, headers: noStore }) };
  const auth = await authorize(req, cfg, expected);
  if (!auth.ok) return { error: NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore }) };
  return { cfg };
}
