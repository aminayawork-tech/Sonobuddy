import { redisCommand } from '@/lib/redis';

/**
 * Read-only access to the other SonoBuddy apps' analytics (Registry Prep and
 * SonoBuddy AI). Each keeps its own Supabase project where only admins can
 * read analytics, so the server signs in as a dedicated reader admin account
 * and calls the same dashboard functions those apps' own dashboards use.
 * Credentials live in Vercel env vars: {PREP|AI}_SUPABASE_URL, _SUPABASE_ANON_KEY,
 * _ANALYTICS_EMAIL, _ANALYTICS_PASSWORD.
 */

export type SuiteApp = 'prep' | 'ai';
export const SUITE_APPS: SuiteApp[] = ['prep', 'ai'];
type Cfg = { url: string; token: string };

interface Remote { url: string; anon: string; email: string; password: string }

export function remoteConfig(app: SuiteApp): Remote | null {
  const p = app === 'prep' ? 'PREP' : 'AI';
  const url = process.env[`${p}_SUPABASE_URL`];
  const anon = process.env[`${p}_SUPABASE_ANON_KEY`];
  const email = process.env[`${p}_ANALYTICS_EMAIL`];
  const password = process.env[`${p}_ANALYTICS_PASSWORD`];
  if (!url || !anon || !email || !password) return null;
  return { url: url.replace(/\/+$/, ''), anon, email, password };
}

/** Sign in as the reader account; the session is cached in Redis until shortly before it expires. */
async function accessToken(app: SuiteApp, r: Remote, redis: Cfg, fresh = false): Promise<string> {
  const key = `suite:token:${app}`;
  if (!fresh) {
    const cached = (await redisCommand(redis, ['GET', key])) as string | null;
    if (cached) return cached;
  }
  const res = await fetch(`${r.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: r.anon, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: r.email, password: r.password }),
    cache: 'no-store',
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.access_token) {
    const why = body?.error_description || body?.msg || body?.error || `status ${res.status}`;
    throw new Error(`Couldn't sign in to ${app === 'prep' ? 'Registry Prep' : 'SonoBuddy AI'} analytics (${why}). Check the reader email and password in Vercel.`);
  }
  const ttl = Math.max(60, Number(body.expires_in ?? 3600) - 120);
  await redisCommand(redis, ['SET', key, body.access_token, 'EX', String(ttl)]);
  return body.access_token as string;
}

/** Call one of the app's analytics functions (analytics_overview, analytics_day, analytics_days). */
export async function rpc<T>(app: SuiteApp, redis: Cfg, fn: string, args: Record<string, unknown>): Promise<T> {
  const r = remoteConfig(app);
  if (!r) throw new Error('Not connected');
  const call = async (token: string) =>
    fetch(`${r.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: r.anon, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      cache: 'no-store',
    });
  let res = await call(await accessToken(app, r, redis));
  if (res.status === 401) res = await call(await accessToken(app, r, redis, true));
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = body?.message || `status ${res.status}`;
    throw new Error(/not allowed/i.test(msg)
      ? 'The reader account isn’t an admin in that app yet. Add its user ID to the admins table.'
      : `Analytics request failed (${msg})`);
  }
  return body as T;
}
