import { NextRequest, NextResponse } from 'next/server';
import { redisConfig } from '@/lib/redis';
import { analyticsDayKey } from '@/lib/date';
import { isGoogleTestDevice } from '@/lib/google-test-devices';

export const runtime = 'edge';

// The iOS app's origin is the sono-web:// custom scheme, so every call here
// is cross-origin. The client posts text/plain to stay a CORS "simple
// request" and avoid a preflight, but the response still needs these headers.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

const MAX_EVENTS = 500;
// Keep six months of daily counters; older days expire automatically.
const RETENTION_SECONDS = 60 * 60 * 24 * 180;

interface TapEvent {
  type?: unknown;
  surface?: unknown;
  route?: unknown;
  path?: unknown;
  label?: unknown;
  cell?: unknown;
  pcell?: unknown;
  vw?: unknown;
  ts?: unknown;
  session?: unknown;
}

function clean(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim().slice(0, max);
  return s.length > 0 ? s : null;
}

/** Eastern-time day bucket (see lib/date.ts), so counts can be trended and expired per day. */
const dayKey = analyticsDayKey;

// Weekday + hour in US Eastern time ("2-19" = Tuesday 7 PM), for the content
// planner's best-time-to-post view.
const hourFormatter = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hourCycle: 'h23' });
const DOW: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function hourKey(ts: number): string {
  const parts = hourFormatter.formatToParts(new Date(ts));
  const wd = DOW[parts.find((x) => x.type === 'weekday')?.value ?? ''] ?? 0;
  const h = Number(parts.find((x) => x.type === 'hour')?.value ?? 0) % 24;
  return `${wd}-${h}`;
}

const TRAIL_MAX = 40;

// Named events also counted per country: enough to see paywall views and
// purchases by country, without multiplying every counter by country.
const COUNTRY_EVENTS = new Set(['paywall:shown', 'paywall:completed:purchase', 'paywall:completed:purchaseDiscount']);

// Keys this warm instance has already given a TTL, so a busy key isn't sent
// EXPIRE again while the same server instance keeps handling taps.
const ttlDone = new Set<string>();
function remember(key: string) {
  if (ttlDone.size > 5000) ttlDone.clear();
  ttlDone.add(key);
}

/** Merge a batch's writes so each key/field costs one command. Order of list pushes is kept. */
function coalesce(cmds: string[][]): string[][] {
  const incr = new Map<string, Map<string, number>>();
  const sets = new Map<string, Set<string>>();
  const lists = new Map<string, string[]>();
  for (const [op, key, a, b] of cmds) {
    if (op === 'HINCRBY') {
      const h = incr.get(key) ?? new Map<string, number>();
      h.set(a, (h.get(a) ?? 0) + Number(b));
      incr.set(key, h);
    } else if (op === 'SADD') {
      const m = sets.get(key) ?? new Set<string>();
      m.add(a);
      sets.set(key, m);
    } else if (op === 'RPUSH') {
      const l = lists.get(key) ?? [];
      l.push(a);
      lists.set(key, l);
    }
  }
  const out: string[][] = [];
  incr.forEach((h, key) => h.forEach((n, field) => out.push(['HINCRBY', key, field, String(n)])));
  sets.forEach((m, key) => out.push(['SADD', key, ...Array.from(m)]));
  lists.forEach((l, key) => out.push(['RPUSH', key, ...l.slice(-TRAIL_MAX)]));
  return out;
}

/** One pipelined round trip. Null if Upstash refused the request or any command in it. */
async function pipeline(cfg: { url: string; token: string }, cmds: string[][]): Promise<unknown[] | null> {
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!res.ok) {
    console.error('Upstash pipeline failed:', res.status, await res.text());
    return null;
  }
  // Upstash answers 200 even when individual commands fail (a plan limit,
  // for one), with { error } in place of { result } for those commands.
  const body = (await res.json()) as { result?: unknown; error?: string }[];
  const failed = Array.isArray(body) ? body.find((r) => r?.error) : { error: 'Unexpected response' };
  if (failed) {
    console.error('Upstash command failed:', failed.error);
    return null;
  }
  return body.map((r) => r.result);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: NextRequest) {
  try {
    // Sent as text/plain to dodge the preflight, so parse it ourselves.
    const body = JSON.parse(await req.text());
    const events: TapEvent[] = Array.isArray(body?.events) ? body.events : [];

    if (events.length === 0 || events.length > MAX_EVENTS) {
      return NextResponse.json({ error: 'Invalid batch' }, { status: 400, headers: CORS });
    }

    const cfg = redisConfig();

    // Not configured yet: accept and discard. Returning ok is deliberate —
    // a client that never gets a success response would retry the same batch
    // forever and grow its offline queue until the cap.
    if (!cfg) {
      return NextResponse.json({ ok: true, stored: false }, { headers: CORS });
    }

    // Build one pipelined batch of counter increments. A heatmap only needs
    // counts per cell and per control, so storing raw events would cost far
    // more and buy nothing.
    const cmds: string[][] = [];
    const days = new Set<string>();
    // Country of the request, from Vercel's edge (a 2-letter code). Only the
    // country is kept, never the IP or city, to see where users are for
    // country pricing. Empty when Vercel doesn't send it (local dev).
    const rawCountry = req.headers.get('x-vercel-ip-country') ?? '';
    const country = /^[A-Z]{2}$/.test(rawCountry) ? rawCountry : '';

    // Google Play's own test phones go to the Android test bucket.
    const testDevice = isGoogleTestDevice((req.headers.get('x-forwarded-for') ?? '').split(',')[0]);

    for (const e of events) {
      const sentSurface = clean(e.surface, 12);
      const surface = testDevice && sentSurface === 'android' ? 'androidtest' : sentSurface;
      const route = clean(e.route, 120);
      // Fall back to route for events sent by app builds that predate `path`.
      const path = clean(e.path, 160) ?? route;
      const label = clean(e.label, 60);
      const cell = clean(e.cell, 8);
      const pcell = clean(e.pcell, 10);
      // Timestamps come from the device clock. A phone set to a future date
      // (e.g. to preview a sale) would otherwise file taps under days that
      // haven't happened yet, so cap at server time. Past timestamps are kept:
      // offline taps are legitimately queued and sent later.
      const now = Date.now();
      const ts = typeof e.ts === 'number' && isFinite(e.ts) ? Math.min(e.ts, now) : now;
      const vw = typeof e.vw === 'number' && isFinite(e.vw) ? Math.round(e.vw) : 0;
      if (!surface || !route) continue;

      const day = dayKey(ts);
      days.add(day);
      const session = clean(e.session, 24);

      if (e.type === 'searchmiss' && label) {
        // Queries that found nothing — the content gap list.
        cmds.push(['HINCRBY', `searchmiss:${day}:${surface}`, label, '1']);
        // Which search box it was typed in (the page it's on), so the
        // dashboard can tell the Home search from each section's search.
        cmds.push(['HINCRBY', `searchmisswhere:${day}:${surface}`, `${path}|${label}`.slice(0, 200), '1']);
        continue;
      }

      if (e.type === 'source' && label && /^[a-z0-9._-]+\|[a-z0-9._-]*\|[a-z0-9._-]*$/.test(label)) {
        // Where a website visit came from ("source|medium|campaign"), and
        // which page it landed on.
        cmds.push(['HINCRBY', `sources:${day}:${surface}`, label, '1']);
        cmds.push(['HINCRBY', `sourcelanding:${day}:${surface}`, `${label}>${path}`.slice(0, 200), '1']);
        continue;
      }
      if (e.type === 'goal' && label && /^[a-z0-9._-]+\|[a-z0-9._-]*\|[a-z0-9._-]*\|(ios|android)$/.test(label)) {
        // App Store / Google Play taps, credited to the visit's source.
        cmds.push(['HINCRBY', `sourcegoals:${day}:${surface}`, label, '1']);
        continue;
      }
      if (e.type === 'event' && label) {
        // Named milestones (paywall funnel steps and similar).
        cmds.push(['HINCRBY', `named:${day}:${surface}`, label, '1']);
        if (country && COUNTRY_EVENTS.has(label)) {
          cmds.push(['HINCRBY', `ctrynamed:${day}:${surface}`, `${country}|${label}`, '1']);
        }
        continue;
      }

      if (e.type === 'scroll' && label && /^\d{1,3}$/.test(label)) {
        // How far down the screen was read, bucketed to 25s.
        cmds.push(['HINCRBY', `scroll:${day}:${surface}:${path}`, label, '1']);
        continue;
      }

      if (e.type === 'dead') {
        // Taps that hit nothing interactive — a frustration signal.
        cmds.push(['HINCRBY', `deadroutes:${day}:${surface}`, path!, '1']);
        if (pcell && /^\d{1,2},\d{1,3}$/.test(pcell)) {
          cmds.push(['HINCRBY', `dead:${day}:${surface}:${vw}:${route}`, pcell, '1']);
        }
        continue;
      }

      if (e.type === 'view') {
        // Screen opens, tracked separately from taps so a screen that is read
        // but never touched still registers as used.
        cmds.push(['HINCRBY', `views:${day}:${surface}`, path!, '1']);
        // Activity by weekday and hour: one small rolling hash per surface.
        if (surface === 'ios' || surface === 'android' || surface === 'web') {
          cmds.push(['HINCRBY', `hours:${surface}`, hourKey(ts), '1']);
        }
        if (session) {
          cmds.push(['SADD', `sessions:${day}:${surface}`, session]);
          if (country) cmds.push(['SADD', `ctrysess:${day}:${surface}`, `${country}|${session}`]);
          // The ordered path through the app for this session. Trimmed so a
          // long session can't grow without bound.
          const trailKey = `trail:${day}:${surface}:${session}`;
          cmds.push(['RPUSH', trailKey, path!]);
        }
        continue;
      }

      if (cell && /^\d{1,2},\d{1,2}$/.test(cell)) {
        cmds.push(['HINCRBY', `heat:${day}:${surface}:${vw}:${route}`, cell, '1']);
      }
      // Page-relative heat, keyed separately from the viewport grid — this is
      // what gets overlaid on a rendering of the real page.
      if (pcell && /^\d{1,2},\d{1,3}$/.test(pcell)) {
        cmds.push(['HINCRBY', `page:${day}:${surface}:${vw}:${route}`, pcell, '1']);
        // Record which viewport widths actually have heat, so the dashboard
        // can offer them instead of guessing one and showing an empty overlay.
        cmds.push(['SADD', `vws:${day}:${surface}:${route}`, String(vw)]);
      }
      if (label) {
        cmds.push(['HINCRBY', `elem:${day}:${surface}:${route}`, label, '1']);
      }
      cmds.push(['HINCRBY', `routes:${day}:${surface}`, path!, '1']);
    }

    if (cmds.length === 0) {
      return NextResponse.json({ ok: true, stored: false }, { headers: CORS });
    }

    // Track which days have data so the viewer can enumerate them without
    // a SCAN across the keyspace.
    Array.from(days).forEach((day) => cmds.push(['SADD', 'days', day]));

    // Upstash bills per command, so fold the batch down first: repeated
    // increments of one field become a single HINCRBY, and repeated set/list
    // writes to one key become a single SADD/RPUSH. Trimming and expiry are
    // decided after the writes (below), from what the writes report back.
    const writes = coalesce(cmds);

    const results = await pipeline(cfg, writes);
    if (!results) {
      // 502 so the client keeps the batch queued and retries later.
      return NextResponse.json({ error: 'Store unavailable' }, { status: 502, headers: CORS });
    }

    // Follow-up commands, sent only when needed:
    // - EXPIRE NX on keys this batch created, so storage stays bounded. A key
    //   is new only if a write created its first field/member/element, which
    //   the write's result shows. Keys that already existed got their TTL
    //   when they were created, so resending it every batch was pure cost.
    // - LTRIM on session trails that have grown past 40 steps.
    const follow: string[][] = [];
    writes.forEach((c, i) => {
      const [op, key] = c;
      const r = Number(results[i]);
      if (op === 'RPUSH' && r > TRAIL_MAX) follow.push(['LTRIM', key, String(-TRAIL_MAX), '-1']);
      if (key.startsWith('hours:') || (key !== 'days' && ttlDone.has(key))) return;
      const created =
        (op === 'HINCRBY' && r === Number(c[3])) ||
        (op === 'RPUSH' && r === c.length - 2) ||
        (op === 'SADD' && r > 0);
      if (!created) return;
      // The day index is small; give it a rolling window rather than NX so it
      // outlives the counters it points at.
      follow.push(key === 'days' ? ['EXPIRE', key, String(RETENTION_SECONDS)] : ['EXPIRE', key, String(RETENTION_SECONDS), 'NX']);
      if (key !== 'days') remember(key);
    });
    if (follow.length) await pipeline(cfg, follow); // best effort: the counts are already stored

    return NextResponse.json({ ok: true, stored: true, count: events.length }, { headers: CORS });
  } catch (err) {
    console.error('Events route error:', err);
    return NextResponse.json({ error: 'Bad request' }, { status: 400, headers: CORS });
  }
}
