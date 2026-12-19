import { googleIdentity, googleToken, oauthAccount } from './googleAuth';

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

/** Empty when the planner can sign in to Google (your connected account, or the service account). */
export async function gscMissing(): Promise<string[]> {
  if (await oauthAccount()) return [];
  return ['GSC_SERVICE_ACCOUNT_EMAIL', 'GSC_PRIVATE_KEY'].filter((k) => !process.env[k]);
}

export const gscSite = () => process.env.GSC_SITE_URL?.trim() || 'sc-domain:sonobuddy.com';

async function accessToken(): Promise<string> {
  try { return await googleToken('https://www.googleapis.com/auth/webmasters.readonly'); }
  catch (e) { throw new GscError(e instanceof Error ? e.message : 'Google sign-in failed.'); }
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
  if (res.status === 403) {
    const who = await googleIdentity();
    if (who?.kind === 'oauth') {
      if (/insufficient.*scope|ACCESS_TOKEN_SCOPE_INSUFFICIENT/i.test(google + JSON.stringify(out.error?.details ?? ''))) {
        throw new GscError('Google didn’t give the planner permission to read Search Console. Click Disconnect, then Connect Google again and make sure the “View Search Console data” box is ticked.');
      }
      throw new GscError(`Your Google account (${who.email}) can’t read ${site} in Search Console.${google ? ` Google says: “${google.slice(0, 200)}”` : ''}`);
    }
    throw new GscError( `The service account can’t see ${site}. Search Console often refuses service accounts, so click “Connect Google” to use your own account instead.${google ? ` Google says: “${google.slice(0, 200)}”` : ''}`);
  }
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
/** With your own account: the configured property if you can see it, else your sonobuddy.com property. */
async function resolveSite(token: string): Promise<string> {
  const wanted = gscSite();
  const account = await oauthAccount();
  if (!account) return wanted;
  if (account.scopes?.length && !account.scopes.some((s) => s.includes('webmasters'))) {
    throw new GscError('Google didn’t give the planner permission to read Search Console. Click Disconnect, then Connect Google again and make sure the “View Search Console data” box is ticked.');
  }
  const res = await fetch('https://www.googleapis.com/webmasters/v3/sites', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) return wanted;
  const sites = ((out.siteEntry ?? []) as { siteUrl: string; permissionLevel: string }[]).filter((s) => s.permissionLevel !== 'siteUnverifiedUser');
  if (sites.some((s) => s.siteUrl === wanted)) return wanted;
  const ours = sites.filter((s) => s.siteUrl.includes('sonobuddy.com'));
  const pick = ours.find((s) => s.siteUrl.startsWith('sc-domain:')) ?? ours.find((s) => s.siteUrl.includes('www.')) ?? ours[0];
  if (pick) return pick.siteUrl;
  throw new GscError(sites.length
    ? `${account.email} can see these Search Console properties, but not ${wanted}: ${sites.map((s) => s.siteUrl).join(', ')}. Set GSC_SITE_URL to the right one.`
    : `${account.email} has no verified Search Console properties. Make sure you connected the account that owns sonobuddy.com in Search Console.`);
}

export async function gscSummary(): Promise<GscSummary> {
  const token = await accessToken();
  const site = await resolveSite(token);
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
