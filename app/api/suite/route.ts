import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { missingVars, remoteConfig, rpc, type SuiteApp } from '@/lib/suite/remote';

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
 * GET /api/suite/?app=prep|ai&kind=overview|days|day&platform=all|web|ios|android&day=YYYY-MM-DD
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
