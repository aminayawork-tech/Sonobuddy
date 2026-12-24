import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { Redis } from '@upstash/redis';
import { PUSH_TOPICS, locKey, topicKey } from '@/lib/pushTopics';

// Which notification topics a device chose (onboarding or the menu).
// Keyed by a hash of its push token or web endpoint; devices with no entry
// keep getting every notification, as before topics existed.
// The iOS app's origin is sono-web://, so this is called cross-origin and
// posted as text/plain to stay a "simple" request (no preflight).
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: NextRequest) {
  let body: { platform?: unknown; token?: unknown; topics?: unknown; location?: unknown };
  try { body = JSON.parse(await req.text()); } catch { return NextResponse.json({ error: 'bad request' }, { status: 400, headers: CORS }); }
  const { platform, token, topics } = body;
  if (platform !== 'ios' && platform !== 'android' && platform !== 'web') return NextResponse.json({ error: 'bad platform' }, { status: 400, headers: CORS });
  if (typeof token !== 'string' || token.length < 20 || token.length > 4096) return NextResponse.json({ error: 'bad token' }, { status: 400, headers: CORS });
  // topics: null = this device never chose topics (it keeps getting
  // everything); only its job-alert location is saved.
  if (topics !== null && !Array.isArray(topics)) return NextResponse.json({ error: 'bad topics' }, { status: 400, headers: CORS });
  const hash = createHash('sha256').update(token).digest('hex').slice(0, 32);
  if (Array.isArray(topics)) {
    const clean = topics.filter((t): t is string => typeof t === 'string' && (PUSH_TOPICS as readonly string[]).includes(t));
    await redis.set(topicKey(platform, hash), JSON.stringify(clean));
  }
  const loc = typeof body.location === 'string' ? body.location.trim().slice(0, 60) : '';
  if (loc) await redis.set(locKey(platform, hash), loc); else await redis.del(locKey(platform, hash));
  return NextResponse.json({ ok: true }, { headers: CORS });
}
