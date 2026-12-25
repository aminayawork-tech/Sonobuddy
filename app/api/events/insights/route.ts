import { NextRequest, NextResponse } from 'next/server';
import { redisConfig, redisPipeline } from '@/lib/redis';
import { authorize } from '@/lib/analytics-auth';
import { analyticsDayKey } from '@/lib/date';

export const runtime = 'edge';

/**
 * Cross-day overview: top pages, top articles, and this-month-vs-last-month
 * totals. The day-by-day dashboard answers "what happened on this day" —
 * this answers "what's true overall," which needs every day's counters
 * summed rather than one day's.
 *
 * All of it comes from one Upstash pipeline call. Up to ~180 days exist at
 * once (the retention window on daily counters), and batching them into a
 * single round trip keeps this fast regardless of how many of those days
 * have data.
 */

interface Pair { name: string; count: number }

function toPairs(flat: unknown): Pair[] {
  if (!Array.isArray(flat)) return [];
  const out: Pair[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    out.push({ name: String(flat[i]), count: Number(flat[i + 1]) || 0 });
  }
  return out;
}

function mergeCounts(target: Map<string, number>, pairs: Pair[]): void {
  for (const p of pairs) target.set(p.name, (target.get(p.name) ?? 0) + p.count);
}

function topN(map: Map<string, number>, n: number): Pair[] {
  return Array.from(map, ([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

/** "2026-09" for a "2026-09-13"-shaped day string. */
function monthOf(day: string): string {
  return day.slice(0, 7);
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return current > 0 ? null : 0; // null = "new", not a % of zero
  return Math.round(((current - previous) / previous) * 100);
}

export async function GET(req: NextRequest) {
  const expected = process.env.ANALYTICS_TOKEN;
  const cfg = redisConfig();
  if (!expected || !cfg) {
    return NextResponse.json({ error: 'Analytics not configured' }, { status: 503 });
  }

  const auth = await authorize(req, cfg, expected);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const surface = req.nextUrl.searchParams.get('surface') || 'ios';

  try {
    const daysRaw = await redisPipeline(cfg, [['SMEMBERS', 'days']]);
    const today = analyticsDayKey(Date.now());
    const allDays = (Array.isArray(daysRaw[0]) ? (daysRaw[0] as unknown[]).map(String) : [])
      .filter((d) => d <= today) // future-dated days come from a device clock set ahead
      .sort();

    if (allDays.length === 0) {
      return NextResponse.json(
        { surface, days: [], totals: { views: 0, taps: 0, sessions: 0 }, topPages: [], topArticles: [], named: [], months: [] },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // One command per day per counter type, all in a single round trip.
    const routesCmds = allDays.map((d) => ['HGETALL', `routes:${d}:${surface}`]);
    const viewsCmds = allDays.map((d) => ['HGETALL', `views:${d}:${surface}`]);
    const namedCmds = allDays.map((d) => ['HGETALL', `named:${d}:${surface}`]);
    const sessionKeysCmds = allDays.map((d) => ['SCARD', `sessions:${d}:${surface}`]);
    const missCmds = allDays.map((d) => ['HGETALL', `searchmiss:${d}:${surface}`]);
    const missWhereCmds = allDays.map((d) => ['HGETALL', `searchmisswhere:${d}:${surface}`]);
    // Traffic sources only exist for the website; skip the reads elsewhere.
    const webOnly = surface === 'web';
    const sourcesCmds = webOnly ? allDays.map((d) => ['HGETALL', `sources:${d}:${surface}`]) : [];
    const goalsCmds = webOnly ? allDays.map((d) => ['HGETALL', `sourcegoals:${d}:${surface}`]) : [];
    const landingCmds = webOnly ? allDays.map((d) => ['HGETALL', `sourcelanding:${d}:${surface}`]) : [];

    const [routesResults, viewsResults, namedResults, sessionCounts, sourcesResults, goalsResults, landingResults] = await Promise.all([
      redisPipeline(cfg, routesCmds),
      redisPipeline(cfg, viewsCmds),
      redisPipeline(cfg, namedCmds),
      redisPipeline(cfg, sessionKeysCmds),
      webOnly ? redisPipeline(cfg, sourcesCmds) : Promise.resolve([] as unknown[]),
      webOnly ? redisPipeline(cfg, goalsCmds) : Promise.resolve([] as unknown[]),
      webOnly ? redisPipeline(cfg, landingCmds) : Promise.resolve([] as unknown[]),
    ]);
    // Countries: unique sessions ("CC|session" members) and paywall events
    // ("CC|event") per day, recorded from Dec 2026 on.
    const [ctrySessResults, ctryNamedResults] = await Promise.all([
      redisPipeline(cfg, allDays.map((d) => ['SMEMBERS', `ctrysess:${d}:${surface}`])),
      redisPipeline(cfg, allDays.map((d) => ['HGETALL', `ctrynamed:${d}:${surface}`])),
    ]);
    const ctry = new Map<string, { sessions: number; paywall: number; purchases: number }>();
    const row = (c: string) => { const r = ctry.get(c) ?? { sessions: 0, paywall: 0, purchases: 0 }; ctry.set(c, r); return r; };
    allDays.forEach((_, i) => {
      const members = Array.isArray(ctrySessResults[i]) ? (ctrySessResults[i] as unknown[]) : [];
      for (const m of members) row(String(m).split('|')[0]).sessions += 1;
      for (const p of toPairs(ctryNamedResults[i])) {
        const [c, ev] = p.name.split('|');
        if (ev === 'paywall:shown') row(c).paywall += p.count;
        else row(c).purchases += p.count;
      }
    });
    const countries = Array.from(ctry, ([country, r]) => ({ country, ...r }))
      .sort((a, b) => b.sessions - a.sessions || b.paywall - a.paywall);

    // Searches that found nothing, all time (term, and "page|term" for the
    // search box it was typed in, recorded from Dec 2026 on).
    const [missResults, missWhereResults] = await Promise.all([
      redisPipeline(cfg, missCmds),
      redisPipeline(cfg, missWhereCmds),
    ]);
    const allMisses = new Map<string, number>();
    const allMissWhere = new Map<string, number>();
    allDays.forEach((_, i) => {
      mergeCounts(allMisses, toPairs(missResults[i]));
      mergeCounts(allMissWhere, toPairs(missWhereResults[i]));
    });

    // Traffic sources summed over the last 7 days, 30 days and all time.
    // Visits and store taps are both keyed "source|medium|campaign" (store
    // taps add "|ios" or "|android"), so they line up row by row.
    const windowStart = (n: number) => analyticsDayKey(Date.now() - (n - 1) * 86_400_000);
    const trafficWindow = (from: string | null) => {
      const visits = new Map<string, number>();
      const ios = new Map<string, number>();
      const android = new Map<string, number>();
      const landing = new Map<string, number>();
      allDays.forEach((d, i) => {
        if (from && d < from) return;
        mergeCounts(visits, toPairs(sourcesResults[i]));
        for (const g of toPairs(goalsResults[i])) {
          const parts = g.name.split('|');
          const store = parts.pop();
          const key = parts.join('|');
          const target = store === 'ios' ? ios : android;
          target.set(key, (target.get(key) ?? 0) + g.count);
        }
        mergeCounts(landing, toPairs(landingResults[i]));
      });
      const keys = new Set([...Array.from(visits.keys()), ...Array.from(ios.keys()), ...Array.from(android.keys())]);
      const rows = Array.from(keys, (key) => {
        const [source, medium, campaign] = key.split('|');
        return {
          source, medium: medium ?? '', campaign: campaign ?? '',
          visits: visits.get(key) ?? 0,
          ios: ios.get(key) ?? 0,
          android: android.get(key) ?? 0,
        };
      }).sort((a, b) => b.visits - a.visits || (b.ios + b.android) - (a.ios + a.android));
      const pages = Array.from(landing, ([name, count]) => {
        const [key, page] = name.split('>');
        return { source: key.split('|')[0], page: page ?? '', count };
      }).sort((a, b) => b.count - a.count).slice(0, 25);
      return { rows, landing: pages };
    };
    const traffic = webOnly
      ? { last7: trafficWindow(windowStart(7)), last30: trafficWindow(windowStart(30)), all: trafficWindow(null) }
      : null;

    // Per-day breakdown, so month buckets can be built without re-fetching.
    const perDay = allDays.map((day, i) => ({
      day,
      routes: toPairs(routesResults[i]),
      views: toPairs(viewsResults[i]),
      named: toPairs(namedResults[i]),
      sessions: Number(sessionCounts[i]) || 0,
    }));

    // All-time totals and top lists. Named events (paywall/onboarding/share
    // steps) are summed the same way rather than top-N'd — the dashboard
    // needs every counter by exact name to rebuild funnels, not a ranking.
    const allTaps = new Map<string, number>();
    const allViews = new Map<string, number>();
    const allNamed = new Map<string, number>();
    let totalTaps = 0;
    let totalViews = 0;
    let totalSessions = 0;
    for (const d of perDay) {
      mergeCounts(allTaps, d.routes);
      mergeCounts(allViews, d.views);
      mergeCounts(allNamed, d.named);
      totalTaps += d.routes.reduce((s, p) => s + p.count, 0);
      totalViews += d.views.reduce((s, p) => s + p.count, 0);
      totalSessions += d.sessions;
    }

    // Articles are keyed by their real path (see the events route), so
    // filtering to /blog/ and /articles/ out of the same view counts gives
    // per-article rankings for free — no separate storage needed.
    const articleViews = new Map<string, number>();
    Array.from(allViews.entries()).forEach(([name, count]) => {
      if (name.startsWith('/blog/') || name.startsWith('/articles/')) {
        articleViews.set(name, (articleViews.get(name) ?? 0) + count);
      }
    });

    // Bucket by calendar month for month-over-month. Uses whichever months
    // actually have data rather than assuming "this month" and "last month"
    // both do — a young dataset may only have one.
    const monthMap = new Map<string, { views: number; taps: number; sessions: number }>();
    for (const d of perDay) {
      const ym = monthOf(d.day);
      const bucket = monthMap.get(ym) ?? { views: 0, taps: 0, sessions: 0 };
      bucket.views += d.views.reduce((s, p) => s + p.count, 0);
      bucket.taps += d.routes.reduce((s, p) => s + p.count, 0);
      bucket.sessions += d.sessions; // approximate: sums daily uniques, does not dedupe across days
      monthMap.set(ym, bucket);
    }
    const months = Array.from(monthMap, ([ym, totals]) => ({
      month: ym,
      label: monthLabel(ym),
      ...totals,
    })).sort((a, b) => (a.month < b.month ? 1 : -1)); // most recent first

    const [current, previous] = months;
    const monthOverMonth = current
      ? {
          current,
          previous: previous ?? null,
          deltaPct: previous
            ? {
                views: pctChange(current.views, previous.views),
                taps: pctChange(current.taps, previous.taps),
                sessions: pctChange(current.sessions, previous.sessions),
              }
            : null,
        }
      : null;

    // Days with a completed purchase, so the dashboard can list them and
    // let a test purchase be moved out of the real numbers.
    const purchasesByDay = perDay
      .map((d) => {
        const get = (n: string) => d.named.find((x) => x.name === n)?.count ?? 0;
        return { day: d.day, full: get('paywall:completed:purchase'), sale: get('paywall:completed:purchaseDiscount') };
      })
      .filter((d) => d.full > 0 || d.sale > 0)
      .reverse(); // most recent first

    return NextResponse.json(
      {
        surface,
        purchasesByDay,
        // Last 60 days, oldest first, for the sessions-per-day chart.
        sessionsByDay: perDay.slice(-60).map((d) => ({ day: d.day, sessions: d.sessions, views: d.views.reduce((s, v) => s + v.count, 0) })),
        dayCount: allDays.length,
        range: { from: allDays[0], to: allDays[allDays.length - 1] },
        totals: { views: totalViews, taps: totalTaps, sessions: totalSessions },
        topPages: topN(allTaps, 15),
        topArticles: topN(articleViews, 15),
        named: Array.from(allNamed, ([name, count]) => ({ name, count })),
        months,
        monthOverMonth,
        traffic,
        countries,
        searchMisses: topN(allMisses, 60),
        searchMissWhere: topN(allMissWhere, 60),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Insights route error:', err);
    return NextResponse.json({ error: 'Read failed' }, { status: 502 });
  }
}
