import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { redisCommand } from '@/lib/redis';
import { lastDays, summarizeRecent } from '@/lib/suite/recent';
import { missingVars, purchaseRows, remoteConfig, rpc, type SuiteApp } from '@/lib/suite/remote';

export const dynamic = 'force-dynamic';

const PLATFORMS = ['web', 'ios', 'android'] as const;
type Platform = (typeof PLATFORMS)[number];

type Num = Record<string, number>;
interface Overview {
  first_day: string | null; sessions_month: number; sessions_prev: number; views_month: number; taps_month: number;
  views_by_month: { month: string; views: number }[];
  sessions_by_day: { day: string; sessions: number }[];
  top_pages: { screen: string; views: number }[];
  paywall: Num;
  paywall_triggers: { trigger: string | null; views: number }[];
  sources: { source: string; sessions: number }[];
}
interface CountryRow { country: string; sessions: number; paywall: number; purchases: number }
interface Day {
  sessions: number; views: number; taps: number; paywall: Num;
  activity: { what: string | null; count: number }[];
  journeys: string[][];
}

/** Add up a list of {label, value} rows from several platforms. */
function mergeRows<T extends Record<string, unknown>>(lists: T[][], label: keyof T, value: keyof T, limit = 20): T[] {
  const m = new Map<string, number>();
  for (const l of lists) for (const r of l ?? []) m.set(String(r[label] ?? ''), (m.get(String(r[label] ?? '')) ?? 0) + Number(r[value] ?? 0));
  return Array.from(m, ([k, v]) => ({ [label]: k, [value]: v }) as T).sort((a, b) => Number(b[value]) - Number(a[value])).slice(0, limit);
}
const sumNum = (xs: Num[]) => xs.reduce<Num>((acc, x) => { for (const k in x ?? {}) acc[k] = (acc[k] ?? 0) + Number(x[k] ?? 0); return acc; }, {});

/**
 * GET /api/suite/?app=prep|ai&kind=overview|recent|days|day&platform=all|web|ios|android&day=YYYY-MM-DD
 * Same token as the analytics dashboard. "all" adds the three platforms together.
 */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const q = req.nextUrl.searchParams;
  const app = q.get('app') as SuiteApp;
  if (app !== 'prep' && app !== 'ai') return NextResponse.json({ error: 'Unknown app' }, { status: 400, headers: noStore });
  if (!remoteConfig(app)) return NextResponse.json({ connected: false, missing: missingVars(app) }, { headers: noStore });
  const kind = q.get('kind') ?? 'overview';
  const pf = q.get('platform') ?? 'all';
  const platforms: Platform[] = pf === 'all' ? [...PLATFORMS] : PLATFORMS.includes(pf as Platform) ? [pf as Platform] : [];
  if (!platforms.length) return NextResponse.json({ error: 'Unknown platform' }, { status: 400, headers: noStore });

  try {
    if (kind === 'days') {
      const lists = await Promise.all(platforms.map((p) => rpc<{ day: string }[]>(app, g.cfg, 'analytics_days', { p_platform: p, p_env: 'prod' })));
      const days = Array.from(new Set(lists.flat().map((d) => d.day))).sort().reverse();
      return NextResponse.json({ connected: true, days }, { headers: noStore });
    }
    if (kind === 'day') {
      const day = q.get('day') ?? '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return NextResponse.json({ error: 'Bad day' }, { status: 400, headers: noStore });
      const ds = await Promise.all(platforms.map((p) => rpc<Day>(app, g.cfg, 'analytics_day', { p_platform: p, p_env: 'prod', p_day: day })));
      return NextResponse.json({
        connected: true,
        day: {
          sessions: ds.reduce((a, d) => a + (d.sessions ?? 0), 0),
          views: ds.reduce((a, d) => a + (d.views ?? 0), 0),
          taps: ds.reduce((a, d) => a + (d.taps ?? 0), 0),
          paywall: sumNum(ds.map((d) => d.paywall)),
          activity: mergeRows(ds.map((d) => d.activity ?? []), 'what', 'count'),
          journeys: ds.flatMap((d) => d.journeys ?? []).slice(0, 40),
        },
      }, { headers: noStore });
    }
    if (kind === 'recent') {
      // This week and the week before. 14 reports per platform, so keep the answer for ten minutes.
      const key = `suite:recent:${app}:${pf}`;
      const cached = (await redisCommand(g.cfg, ['GET', key])) as string | null;
      if (cached) return NextResponse.json({ connected: true, recent: JSON.parse(cached) }, { headers: noStore });
      const list = lastDays(14);
      const rows = (await Promise.all(platforms.map(async (platform) => {
        const have = await rpc<{ day: string }[]>(app, g.cfg, 'analytics_days', { p_platform: platform, p_env: 'prod' });
        const active = new Set(have.map((d) => d.day));
        return Promise.all(list.filter((day) => active.has(day)).map(async (day) => ({
          day, platform, report: await rpc<Day>(app, g.cfg, 'analytics_day', { p_platform: platform, p_env: 'prod', p_day: day }),
        })));
      }))).flat();
      const recent = summarizeRecent(list, rows);
      await redisCommand(g.cfg, ['SET', key, JSON.stringify(recent), 'EX', '600']);
      return NextResponse.json({ connected: true, recent }, { headers: noStore });
    }
    if (kind === 'revenue') {
      const rows = await purchaseRows(app, g.cfg);
      if (!rows) return NextResponse.json({ connected: true, revenue: null }, { headers: noStore });
      return NextResponse.json({ connected: true, revenue: summarizeRevenue(rows.filter((r) => (platforms as string[]).includes(r.platform)).map((r) => withListPrice(app, r))) }, { headers: noStore });
    }
    if (kind === 'countries') {
      // Needs the app's analytics_countries SQL; null until it has been run.
      try {
        const lists = await Promise.all(platforms.map((p) => rpc<CountryRow[]>(app, g.cfg, 'analytics_countries', { p_platform: p, p_env: 'prod' })));
        const m = new Map<string, CountryRow>();
        for (const r of lists.flat()) {
          const t = m.get(r.country) ?? { country: r.country, sessions: 0, paywall: 0, purchases: 0 };
          t.sessions += Number(r.sessions) || 0; t.paywall += Number(r.paywall) || 0; t.purchases += Number(r.purchases) || 0;
          m.set(r.country, t);
        }
        return NextResponse.json({ connected: true, countries: Array.from(m.values()).sort((a, b) => b.sessions - a.sessions) }, { headers: noStore });
      } catch {
        return NextResponse.json({ connected: true, countries: null }, { headers: noStore });
      }
    }
    const os = await Promise.all(platforms.map((p) => rpc<Overview>(app, g.cfg, 'analytics_overview', { p_platform: p, p_env: 'prod' })));
    const firsts = os.map((o) => o.first_day).filter(Boolean).sort() as string[];
    const overview = {
      first_day: firsts[0] ?? null,
      sessions_month: os.reduce((a, o) => a + (o.sessions_month ?? 0), 0),
      sessions_prev: os.reduce((a, o) => a + (o.sessions_prev ?? 0), 0),
      views_month: os.reduce((a, o) => a + (o.views_month ?? 0), 0),
      taps_month: os.reduce((a, o) => a + (o.taps_month ?? 0), 0),
      views_by_month: mergeRows(os.map((o) => o.views_by_month ?? []), 'month', 'views', 12).sort((a, b) => a.month.localeCompare(b.month)),
      sessions_by_day: mergeRows(os.map((o) => o.sessions_by_day ?? []), 'day', 'sessions', 60).sort((a, b) => a.day.localeCompare(b.day)),
      top_pages: mergeRows(os.map((o) => o.top_pages ?? []), 'screen', 'views'),
      paywall: sumNum(os.map((o) => o.paywall)),
      paywall_triggers: mergeRows(os.map((o) => o.paywall_triggers ?? []), 'trigger', 'views', 10),
      sources: mergeRows(os.map((o) => o.sources ?? []), 'source', 'sessions'),
    };
    return NextResponse.json({ connected: true, overview }, { headers: noStore });
  } catch (e) {
    return NextResponse.json({ connected: true, error: e instanceof Error ? e.message : 'Failed' }, { status: 502, headers: noStore });
  }
}

/**
 * List prices (USD) by product, for purchases the app couldn't price at the
 * moment of sale (the store lookup can fail). Each entry applies from its date
 * until the next one. Prep's pricing changed on Dec 21, 2026.
 */
const LIST_PRICES: Partial<Record<SuiteApp, Record<string, [string, number][]>>> = {
  prep: {
    sonopass_pro_lifetime: [['2000-01-01', 49.99], ['2026-12-21T22:30:00Z', 79.99]],
    sonopass_pro_monthly: [['2000-01-01', 9.99], ['2026-12-21T22:30:00Z', 12.99]],
    sonopass_pro_yearly: [['2000-01-01', 39.99]],
  },
};

type Row = { created_at: string; product_id: string; price: number | null; currency: string | null; estimated?: boolean };

function withListPrice(app: SuiteApp, r: Row): Row {
  if (r.price != null) return r;
  const list = LIST_PRICES[app]?.[r.product_id];
  if (!list) return r;
  const at = Date.parse(r.created_at);
  const price = list.filter(([from]) => Date.parse(from) <= at).pop()?.[1];
  return price == null ? r : { ...r, price, currency: 'USD', estimated: true };
}

/** Totals for the revenue card: money in the main currency, plus counts by plan and by month. */
function summarizeRevenue(rows: Row[]) {
  const byCurrency = new Map<string, number>();
  for (const r of rows) if (r.price != null && r.currency) byCurrency.set(r.currency, (byCurrency.get(r.currency) ?? 0) + 1);
  const currency = byCurrency.has('USD') ? 'USD' : Array.from(byCurrency).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'USD';
  const month = (iso: string) => iso.slice(0, 7);
  const now = new Date();
  const thisMonth = now.toISOString().slice(0, 7);
  const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  let total = 0, monthTotal = 0, lastMonthTotal = 0, otherCurrency = 0, noPrice = 0, estimated = 0;
  const plans = new Map<string, { count: number; amount: number }>();
  const months = new Map<string, { count: number; amount: number }>();
  for (const r of rows) {
    const inMain = r.price != null && r.currency === currency;
    const amt = inMain ? Number(r.price) : 0;
    if (r.estimated) estimated++;
    if (r.price == null) noPrice++;
    else if (!inMain) otherCurrency++;
    total += amt;
    if (month(r.created_at) === thisMonth) monthTotal += amt;
    if (month(r.created_at) === lastMonth) lastMonthTotal += amt;
    const p = plans.get(r.product_id) ?? { count: 0, amount: 0 };
    p.count++; p.amount += amt; plans.set(r.product_id, p);
    const m = months.get(month(r.created_at)) ?? { count: 0, amount: 0 };
    m.count++; m.amount += amt; months.set(month(r.created_at), m);
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    currency,
    total: round(total),
    count: rows.length,
    thisMonth: round(monthTotal),
    lastMonth: round(lastMonthTotal),
    otherCurrency,
    noPrice,
    estimated,
    plans: Array.from(plans, ([product, v]) => ({ product, count: v.count, amount: round(v.amount) })).sort((a, b) => b.amount - a.amount || b.count - a.count),
    months: Array.from(months, ([m, v]) => ({ month: m, count: v.count, amount: round(v.amount) })).sort((a, b) => a.month.localeCompare(b.month)).slice(-12),
  };
}
