import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { gate, noStore } from '@/lib/social/gate';
import { redisCommand } from '@/lib/redis';
import { OAUTH_SCOPES, googleIdentity, oauthConfigured, saveOauthAccount } from '@/lib/googleAuth';

export const dynamic = 'force-dynamic';

const callbackUrl = (req: NextRequest) => `${req.nextUrl.origin}/api/social/google/callback/`;

/** Which Google identity the planner uses, and whether "Connect Google" is set up. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  return NextResponse.json({ oauthConfigured: oauthConfigured(), identity: await googleIdentity(), callback: callbackUrl(req) }, { headers: noStore });
}

/** Start "Connect Google": returns Google's consent page URL. */
export async function POST(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  if (!oauthConfigured()) return NextResponse.json({ error: 'Add GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET in Vercel first.' }, { status: 503, headers: noStore });
  const state = randomBytes(24).toString('hex');
  await redisCommand(g.cfg, ['SET', `google:oauth-state:${state}`, '1', 'EX', '600']);
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_OAUTH_CLIENT_ID!, redirect_uri: callbackUrl(req), response_type: 'code',
    scope: OAUTH_SCOPES.join(' '), access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state,
  }).toString();
  return NextResponse.json({ url: url.toString() }, { headers: noStore });
}

/** Disconnect your Google account (the service account, if set, is used again). */
export async function DELETE(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  await saveOauthAccount(null);
  for (const k of ['gsc:summary', 'ga:summary']) await redisCommand(g.cfg, ['DEL', k]);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
