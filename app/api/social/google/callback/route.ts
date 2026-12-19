import { NextRequest, NextResponse } from 'next/server';
import { redisCommand, redisConfig } from '@/lib/redis';
import { oauthConfigured, saveOauthAccount } from '@/lib/googleAuth';

export const dynamic = 'force-dynamic';

/** Google sends you back here after "Connect Google"; keeps a refresh token so the planner can read your data. */
export async function GET(req: NextRequest) {
  const back = (result: string) => NextResponse.redirect(new URL(`/admin/planner/?google=${result}`, req.nextUrl.origin));
  const cfg = redisConfig();
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  if (!cfg || !oauthConfigured() || !code || !state) return back('failed');
  // The state proves this sign-in was started from the planner (and only once).
  if ((await redisCommand(cfg, ['GETDEL', `google:oauth-state:${state}`])) !== '1') return back('failed');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, redirect_uri: `${req.nextUrl.origin}/api/social/google/callback/`,
      client_id: process.env.GOOGLE_OAUTH_CLIENT_ID!, client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET!,
    }),
    cache: 'no-store',
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.refresh_token) return back('failed');
  let email = 'your Google account';
  try { email = JSON.parse(Buffer.from(String(body.id_token).split('.')[1], 'base64url').toString()).email || email; } catch { /* keep default */ }
  await saveOauthAccount({ refreshToken: body.refresh_token, email, scopes: String(body.scope ?? '').split(' ').filter(Boolean) });
  for (const k of ['gsc:summary', 'ga:summary']) await redisCommand(cfg, ['DEL', k]);
  return back('connected');
}
