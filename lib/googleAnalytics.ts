import { GoogleError, googleFailure, googleIdentity, googleToken, oauthAccount, serviceAccountEmail, serviceAccountMissing } from './googleAuth';

/**
 * Google Analytics 4 (website traffic) through the Data API, read-only, with
 * the same service account as Search Console. Needs GA_PROPERTY_ID (the
 * numeric property ID) and the service account added as a Viewer on the property.
 */

export interface GaRow { key: string; users: number; views: number; sessions: number }
export interface GaTotals { users: number; newUsers: number; sessions: number; views: number; engagementRate: number; avgSession: number }
export interface GaSummary {
  propertyId: string;
  range: { start: string; end: string };
  totals: GaTotals;
  previous: GaTotals;
  daily: { date: string; users: number; views: number; sessions: number }[];
  pages: GaRow[];
  channels: GaRow[];
  sources: GaRow[];
  countries: GaRow[];
  devices: GaRow[];
}

export const gaMissing = async () => [...((await oauthAccount()) ? [] : serviceAccountMissing()), ...(process.env.GA_PROPERTY_ID ? [] : ['GA_PROPERTY_ID'])];
const propertyId = () => (process.env.GA_PROPERTY_ID ?? '').trim().replace(/^properties\//, '');

type Report = { rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[] };

// The property can also hold app streams (Firebase); this page is the website only.
const WEB_ONLY = { filter: { fieldName: 'platform', stringFilter: { value: 'web', matchType: 'EXACT', caseSensitive: false } } };

async function run(token: string, body: Record<string, unknown>): Promise<Report> {
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId())}:runReport`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ dimensionFilter: WEB_ONLY, ...body }),
    cache: 'no-store',
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    const { message, disabled } = googleFailure(out);
    if (disabled) throw new GoogleError('The Google Analytics Data API is turned off in your Google Cloud project. Open APIs & Services → Library, find “Google Analytics Data API” and click Enable, then wait a few minutes.');
    if (res.status === 403) {
      const who = await googleIdentity();
      throw new GoogleError(who?.kind === 'oauth'
        ? `Your Google account (${who.email}) can’t read Analytics property ${propertyId()}. Connect with the account that has access to it.`
        : `The service account can’t read this Analytics property yet. In Google Analytics, open Admin → Property access management → + → Add users, add ${serviceAccountEmail()} as Viewer, or click “Connect Google” to use your own account.${message ? ` Google says: “${message.slice(0, 200)}”` : ''}`);
    }
    if (res.status === 400 || res.status === 404) throw new GoogleError(`Google Analytics couldn’t find property ${propertyId()}. GA_PROPERTY_ID should be the number under Admin → Property details (not the G- measurement ID).${message ? ` Google says: “${message.slice(0, 200)}”` : ''}`);
    throw new GoogleError(`Google Analytics error (${message || res.status}).`);
  }
  return out as Report;
}

const n = (v?: string) => Number(v ?? 0) || 0;
const CUR = { startDate: '28daysAgo', endDate: 'yesterday', name: 'cur' };
const PREV = { startDate: '56daysAgo', endDate: '29daysAgo', name: 'prev' };
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (k: number) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - k); return ymd(d); };

async function breakdown(token: string, dimension: string, limit: number): Promise<GaRow[]> {
  const r = await run(token, {
    dateRanges: [CUR], dimensions: [{ name: dimension }],
    metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }],
    orderBys: [{ metric: { metricName: dimension === 'pagePath' ? 'screenPageViews' : 'activeUsers' }, desc: true }],
    limit,
  });
  return (r.rows ?? []).map((row) => ({
    key: row.dimensionValues?.[0]?.value || '(not set)',
    users: n(row.metricValues?.[0]?.value), views: n(row.metricValues?.[1]?.value), sessions: n(row.metricValues?.[2]?.value),
  }));
}

export async function gaSummary(): Promise<GaSummary> {
  const token = await googleToken('https://www.googleapis.com/auth/analytics.readonly');
  const metrics = ['activeUsers', 'newUsers', 'sessions', 'screenPageViews', 'engagementRate', 'averageSessionDuration'].map((name) => ({ name }));
  const [totals, daily, pages, channels, sources, countries, devices] = await Promise.all([
    run(token, { dateRanges: [CUR, PREV], metrics }),
    run(token, { dateRanges: [CUR], dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }], orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 40 }),
    breakdown(token, 'pagePath', 15),
    breakdown(token, 'sessionDefaultChannelGroup', 10),
    breakdown(token, 'sessionSourceMedium', 10),
    breakdown(token, 'country', 10),
    breakdown(token, 'deviceCategory', 5),
  ]);
  // With two date ranges, GA adds a "dateRange" dimension to each row.
  const totalFor = (name: string): GaTotals => {
    const row = (totals.rows ?? []).find((r) => r.dimensionValues?.some((d) => d.value === name)) ?? (name === 'cur' ? totals.rows?.[0] : undefined);
    const m = row?.metricValues ?? [];
    return { users: n(m[0]?.value), newUsers: n(m[1]?.value), sessions: n(m[2]?.value), views: n(m[3]?.value), engagementRate: n(m[4]?.value), avgSession: n(m[5]?.value) };
  };
  return {
    propertyId: propertyId(),
    range: { start: daysAgo(28), end: daysAgo(1) },
    totals: totalFor('cur'),
    previous: totalFor('prev'),
    daily: (daily.rows ?? []).map((r) => {
      const d = r.dimensionValues?.[0]?.value ?? '';
      return { date: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`, users: n(r.metricValues?.[0]?.value), views: n(r.metricValues?.[1]?.value), sessions: n(r.metricValues?.[2]?.value) };
    }),
    pages, channels, sources, countries, devices,
  };
}
