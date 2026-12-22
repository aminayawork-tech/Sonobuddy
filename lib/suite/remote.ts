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

const VARS = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'ANALYTICS_EMAIL', 'ANALYTICS_PASSWORD'] as const;
const prefix = (app: SuiteApp) => (app === 'prep' ? 'PREP' : 'AI');

/** Names (never values) of this app's variables that aren't set. */
export function missingVars(app: SuiteApp): string[] {
  return VARS.map((v) => `${prefix(app)}_${v}`).filter((k) => !(process.env[k] ?? '').trim());
}

/**
 * The Supabase project's base address. Accepts what people tend to paste: the
 * plain project URL, one with /rest/v1 or /auth/v1 on the end, or a link to the
 * project in the Supabase dashboard.
 */
export function projectUrl(raw: string): string | null {
  const v = raw.trim();
  const dash = /supabase\.com\/dashboard\/project\/([a-z0-9]{10,})/i.exec(v);
  if (dash) return `https://${dash[1].toLowerCase()}.supabase.co`;
  if (/^[a-z0-9]{15,}$/i.test(v)) return `https://${v.toLowerCase()}.supabase.co`;   // just the project ref
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return u.origin;
  } catch {
    return null;
  }
}

export function remoteConfig(app: SuiteApp): Remote | null {
  if (missingVars(app).length) return null;
  const p = prefix(app);
  const url = projectUrl(process.env[`${p}_SUPABASE_URL`]!);
  if (!url) return null;
  return {
    url,
    anon: process.env[`${p}_SUPABASE_ANON_KEY`]!.trim(),
    email: process.env[`${p}_ANALYTICS_EMAIL`]!.trim(),
    password: process.env[`${p}_ANALYTICS_PASSWORD`]!,
  };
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
    const p = prefix(app);
    const name = app === 'prep' ? 'Registry Prep' : 'SonoBuddy AI';
    if (res.status === 404 || res.status === 405 || (res.status >= 300 && res.status < 400)) {
      throw new Error(`${p}_SUPABASE_URL (${r.url}) isn’t a Supabase project address. Use the Project URL from Supabase → Project Settings → API, like https://abcd1234.supabase.co.`);
    }
    if (res.status === 401 && /api key/i.test(JSON.stringify(body ?? ''))) {
      throw new Error(`${p}_SUPABASE_ANON_KEY doesn’t match that project. Copy the anon public key from the same Supabase project.`);
    }
    const why = body?.error_description || body?.msg || body?.error || `status ${res.status}`;
    if (/not confirmed/i.test(why)) throw new Error(`The ${name} reader account’s email isn’t confirmed. Confirm it in Supabase → Authentication → Users.`);
    throw new Error(`Couldn't sign in to ${name} analytics (${why}). Check ${p}_ANALYTICS_EMAIL and ${p}_ANALYTICS_PASSWORD in Vercel.`);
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

/** GET a PostgREST path as the reader account, with an optional row range. */
async function restGet(app: SuiteApp, redis: Cfg, path: string, range?: [number, number]): Promise<unknown[]> {
  const r = remoteConfig(app);
  if (!r) throw new Error('Not connected');
  const call = async (token: string) =>
    fetch(`${r.url}/rest/v1/${path}`, {
      headers: { apikey: r.anon, Authorization: `Bearer ${token}`, ...(range ? { Range: `${range[0]}-${range[1]}`, 'Range-Unit': 'items' } : {}) },
      cache: 'no-store',
    });
  let res = await call(await accessToken(app, r, redis));
  if (res.status === 401) res = await call(await accessToken(app, r, redis, true));
  if (!res.ok && res.status !== 206) throw new Error(`Analytics request failed (status ${res.status})`);
  return (await res.json()) as unknown[];
}

const hourFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hourCycle: 'h23' });
const DOW: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/**
 * Screen views by weekday and hour (US Eastern) over the last 60 days, as
 * {"dow-hour": count}, the same shape as SonoBuddy's own hours data. Cached
 * for three hours, since it reads up to tens of thousands of rows.
 */
export async function activityByHour(app: SuiteApp, redis: Cfg): Promise<Record<string, number>> {
  const key = `suite:hours:${app}`;
  const cached = (await redisCommand(redis, ['GET', key])) as string | null;
  if (cached) return JSON.parse(cached);
  const since = new Date(Date.now() - 60 * 864e5).toISOString();
  const path = `analytics_events?select=created_at&kind=eq.view&env=eq.prod&created_at=gte.${encodeURIComponent(since)}&order=created_at.asc`;
  const out: Record<string, number> = {};
  const PAGE = 1000;
  for (let page = 0; page < 60; page++) {
    const rows = (await restGet(app, redis, path, [page * PAGE, page * PAGE + PAGE - 1])) as { created_at: string }[];
    for (const r of rows) {
      const parts = hourFmt.formatToParts(new Date(r.created_at));
      const k = `${DOW[parts.find((p) => p.type === 'weekday')?.value ?? ''] ?? 0}-${Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24}`;
      out[k] = (out[k] ?? 0) + 1;
    }
    if (rows.length < PAGE) break;
  }
  await redisCommand(redis, ['SET', key, JSON.stringify(out), 'EX', String(3 * 3600)]);
  return out;
}

export interface PurchaseRow { created_at: string; platform: string; product_id: string; price: number | null; currency: string | null }

/**
 * Real in-app purchases (store price and currency, recorded by the app at the
 * moment of purchase; test and TestFlight purchases left out). Renewals of
 * subscriptions aren't recorded, only first purchases. Cached for ten minutes.
 * Returns null when the app has no purchases table.
 */
export async function purchaseRows(app: SuiteApp, redis: Cfg): Promise<PurchaseRow[] | null> {
  const key = `suite:purchases:${app}`;
  const cached = (await redisCommand(redis, ['GET', key])) as string | null;
  if (cached) return JSON.parse(cached);
  const path = 'purchases?select=created_at,platform,product_id,price,currency&env=eq.prod&is_test=eq.false&order=created_at.asc';
  const out: PurchaseRow[] = [];
  const PAGE = 1000;
  try {
    for (let page = 0; page < 50; page++) {
      const rows = (await restGet(app, redis, path, [page * PAGE, page * PAGE + PAGE - 1])) as PurchaseRow[];
      out.push(...rows);
      if (rows.length < PAGE) break;
    }
  } catch (e) {
    if (/status (404|400)/.test(e instanceof Error ? e.message : '')) return null;
    throw e;
  }
  await redisCommand(redis, ['SET', key, JSON.stringify(out), 'EX', '600']);
  return out;
}
