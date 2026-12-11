import { NextRequest, NextResponse } from 'next/server';
import { redisConfig, redisCommand } from '@/lib/redis';
import { available, claim, isPlatform } from '@/lib/gift-store';
import { analyticsDayKey } from '@/lib/date';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// The iOS app's origin is the sono-web:// scheme, so calls are cross-origin.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } });

// A handful of phones per network per day is plenty for real people; this
// stops one person draining the pool by resetting the app over and over.
const CLAIMS_PER_IP_PER_DAY = 5;

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

/** Is there a code left for this store? (Hides the gift when there isn't.) */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams.get('platform');
  const cfg = redisConfig();
  if (!isPlatform(p) || !cfg) return json({ available: false });
  try {
    return json({ available: (await available(cfg, p)) > 0 });
  } catch {
    return json({ available: false });
  }
}

/** Claim this phone's code. Body: {"platform":"ios"|"android","device":"<random id>"} (sent as text/plain). */
export async function POST(req: NextRequest) {
  const cfg = redisConfig();
  if (!cfg) return json({ error: 'unavailable' }, 503);
  let body: { platform?: unknown; device?: unknown };
  try { body = JSON.parse(await req.text()); } catch { return json({ error: 'bad request' }, 400); }
  const p = body.platform;
  const device = typeof body.device === 'string' ? body.device : '';
  if (!isPlatform(p) || !/^[a-z0-9-]{8,64}$/i.test(device)) return json({ error: 'bad request' }, 400);
  try {
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
    const already = await redisCommand(cfg, ['HEXISTS', `gift:claimed:${p}`, device]);
    if (Number(already) !== 1) {
      const key = `gift:ip:${ip}:${analyticsDayKey(Date.now())}`;
      const n = Number(await redisCommand(cfg, ['INCR', key]));
      if (n === 1) await redisCommand(cfg, ['EXPIRE', key, '86400']);
      if (n > CLAIMS_PER_IP_PER_DAY) return json({ error: 'try later' }, 429);
    }
    const got = await claim(cfg, p, device);
    if (!got) return json({ error: 'none left' }, 404);
    return json(got);
  } catch {
    return json({ error: 'unavailable' }, 503);
  }
}
