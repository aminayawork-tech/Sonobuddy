import { createSign } from 'crypto';

/**
 * Google Search Console, read-only, through a service account (no user sign-in).
 * Needs GSC_SERVICE_ACCOUNT_EMAIL and GSC_PRIVATE_KEY (from the account's JSON
 * key), and the account added as a user on the property in Search Console.
 * GSC_SITE_URL picks the property; defaults to the sonobuddy.com domain property.
 */

export interface GscRow { key: string; clicks: number; impressions: number; ctr: number; position: number }
export interface GscTotals { clicks: number; impressions: number; ctr: number; position: number }
export interface GscSummary {
  site: string;
  range: { start: string; end: string };
  totals: GscTotals;
  previous: GscTotals;
  daily: { date: string; clicks: number; impressions: number }[];
  pages: GscRow[];
  queries: GscRow[];
}

export function gscMissing(): string[] {
  return ['GSC_SERVICE_ACCOUNT_EMAIL', 'GSC_PRIVATE_KEY'].filter((k) => !process.env[k]);
}

export const gscSite = () => process.env.GSC_SITE_URL?.trim() || 'sc-domain:sonobuddy.com';

const b64url = (s: string | Buffer) => Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

async function accessToken(): Promise<string> {
  const email = process.env.GSC_SERVICE_ACCOUNT_EMAIL!.trim();
  // Vercel stores the key's line breaks as "\n" text when pasted from the JSON file.
  const key = process.env.GSC_PRIVATE_KEY!.replace(/\\n/g, '\n').replace(/^"|"$/g, '');
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({
    iss: email, scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }));
  let sig: string;
  try { sig = b64url(createSign('RSA-SHA256').update(`${head}.${claim}`).sign(key)); }
  catch { throw new GscError('The private key couldn’t be read. Paste the whole "private_key" value from the JSON file, including the BEGIN and END lines.'); }
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }),
    cache: 'no-store',
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) throw new GscError(`Google sign-in failed (${body.error_description || body.error || res.status}). Check the service account email and key.`);
  return body.access_token as string;
}

export class GscError extends Error {}

async function query(token: string, site: string, body: Record<string, unknown>): Promise<{ keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[]> {
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  const out = await res.json().catch(() => ({}));
  const google = typeof out.error?.message === 'string' ? out.error.message : '';
  if (res.status === 403 && /has not been used|is disabled|SERVICE_DISABLED|accessNotConfigured/i.test(google + JSON.stringify(out.error?.details ?? ''))) {
    throw new GscError('The Google Search Console API is turned off in your Google Cloud project. Open APIs & Services → Library, find “Google Search Console API” and click Enable, then wait a few minutes.');
  }
  if (res.status === 403) throw new GscError(`The service account can’t see ${site} yet. In Search Console, open that property, then Settings → Users and permissions and add ${process.env.GSC_SERVICE_ACCOUNT_EMAIL} (Restricted is enough).${google ? ` Google says: “${google.slice(0, 200)}”` : ''}`);
  if (res.status === 404) throw new GscError(`Search Console has no property called ${site}. Set GSC_SITE_URL to the property exactly as Search Console shows it (e.g. sc-domain:sonobuddy.com or https://www.sonobuddy.com/).`);
  if (!res.ok) throw new GscError(`Search Console error (${google || res.status}).`);
  return out.rows ?? [];
}

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return ymd(d); };

function totalsOf(rows: { clicks: number; impressions: number; position: number }[]): GscTotals {
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const impressions = rows.reduce((s, r) => s + r.impressions, 0);
  // Average position weighted by impressions, like the Search Console overview.
  const position = impressions ? rows.reduce((s, r) => s + r.position * r.impressions, 0) / impressions : 0;
  return { clicks, impressions, ctr: impressions ? clicks / impressions : 0, position };
}

/** Last 28 days of data (Search Console lags ~2 days), with the 28 days before for comparison. */
export async function gscSummary(): Promise<GscSummary> {
  const site = gscSite();
  const token = await accessToken();
  const end = daysAgo(2), start = daysAgo(29), prevStart = daysAgo(57), prevEnd = daysAgo(30);
  const toRow = (r: { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }): GscRow =>
    ({ key: r.keys[0], clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position });
  const [days, pages, queries] = await Promise.all([
    query(token, site, { startDate: prevStart, endDate: end, dimensions: ['date'], rowLimit: 100 }),
    query(token, site, { startDate: start, endDate: end, dimensions: ['page'], rowLimit: 500 }),
    query(token, site, { startDate: start, endDate: end, dimensions: ['query'], rowLimit: 50 }),
  ]);
  const cur = days.filter((d) => d.keys[0] >= start && d.keys[0] <= end);
  const prev = days.filter((d) => d.keys[0] >= prevStart && d.keys[0] <= prevEnd);
  return {
    site,
    range: { start, end },
    totals: totalsOf(cur),
    previous: totalsOf(prev),
    daily: cur.map((d) => ({ date: d.keys[0], clicks: d.clicks, impressions: d.impressions })).sort((a, b) => a.date.localeCompare(b.date)),
    pages: pages.map(toRow),
    queries: queries.map(toRow),
  };
}
