import { NextRequest, NextResponse } from 'next/server';
import { redisConfig } from '@/lib/redis';
import { authorize } from '@/lib/analytics-auth';
import { addCodes, isPlatform, stats } from '@/lib/gift-store';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const noStore = { 'Cache-Control': 'no-store, private', 'Referrer-Policy': 'no-referrer' };

async function gate(req: NextRequest) {
  const expected = process.env.ANALYTICS_TOKEN;
  const cfg = redisConfig();
  if (!expected || !cfg) return { error: NextResponse.json({ error: 'Not configured' }, { status: 503 }) };
  const auth = await authorize(req, cfg, expected);
  if (!auth.ok) return { error: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  return { cfg };
}

/** Codes left / claimed per store. Same token as the analytics dashboard. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const [ios, android] = await Promise.all([stats(g.cfg, 'ios'), stats(g.cfg, 'android')]);
  return NextResponse.json({ ios, android }, { headers: noStore });
}

/** Upload a batch: {"platform","expires":"YYYY-MM-DD","codes":[...]} */
export async function POST(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  let body: { platform?: unknown; expires?: unknown; codes?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const { platform, expires } = body;
  const codes = Array.isArray(body.codes) ? body.codes.map(String).map((c) => c.trim()).filter((c) => /^[A-Za-z0-9-]{6,40}$/.test(c)) : [];
  if (!isPlatform(platform) || typeof expires !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(expires) || codes.length === 0 || codes.length > 20000) {
    return NextResponse.json({ error: 'Need a store, an expiry date and at least one code' }, { status: 400 });
  }
  const result = await addCodes(g.cfg, platform, codes, expires);
  return NextResponse.json({ ...result, stats: await stats(g.cfg, platform) }, { headers: noStore });
}
