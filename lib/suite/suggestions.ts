import type { Platform, Recent } from './recent';

/**
 * "What to fix next" on the app dashboards: plain-language suggestions worked
 * out from the last seven days. Each needs enough visits to mean something,
 * and states the numbers it came from.
 */

export interface Suggestion { id: string; tone: 'problem' | 'improve' | 'good'; title: string; why: string; todo?: string }
interface Country { country: string; sessions: number }

const PLATFORM_NAME: Record<Platform, string> = { web: 'the website', ios: 'iPhone', android: 'Android' };
const ORDER = { problem: 0, improve: 1, good: 2 };
const n = (x: number) => x.toLocaleString('en-US');
const times = (x: number) => (x === 1 ? 'once' : x === 2 ? 'twice' : `${n(x)} times`);
const dayName = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const pct = (a: number, b: number) => (b ? a / b : 0);

/** The platform (with at least 20 visits) where the smallest share of visits opened `screen`. */
function weakest(r: Recent, screen: string) {
  const rows = (Object.entries(r.byPlatform) as [Platform, Recent['week']][]).filter(([, t]) => t.journeys >= 20);
  if (rows.length < 2) return null;
  return rows.sort((a, b) => pct(a[1].visits[screen] ?? 0, a[1].journeys) - pct(b[1].visits[screen] ?? 0, b[1].journeys))[0];
}

export function suggestionsFor(app: 'prep' | 'ai', r: Recent, countries: Country[] | null | undefined, regionName: (cc: string) => string): Suggestion[] {
  const out: Suggestion[] = [];
  const { week, before } = r;

  // Sign-up links that failed.
  const bad = week.visits['/auth/error'] ?? 0;
  const badBefore = before.visits['/auth/error'] ?? 0;
  if (bad) {
    out.push({
      id: 'link-errors', tone: 'problem',
      title: `${n(bad)} ${bad === 1 ? 'visit' : 'visits'} hit the “Link expired” page`,
      why: `The week before it was ${n(badBefore)}. The last one was ${dayName(r.lastSeen['/auth/error'])}.`,
      todo: 'If new ones keep coming, sign up with a fresh email and check that the link works.',
    });
  } else if (badBefore) {
    out.push({ id: 'link-errors', tone: 'good', title: 'No failed sign-up links this week', why: `The week before, ${n(badBefore)} ${badBefore === 1 ? 'visit' : 'visits'} hit the “Link expired” page.` });
  }

  // Pricing screens that don't sell. The website has no in-app purchases.
  for (const p of ['android', 'ios'] as const) {
    const t = r.byPlatform[p]?.paywall;
    if (t && t.views >= 30 && t.purchased === 0) {
      out.push({
        id: `no-sales-${p}`, tone: 'problem',
        title: `${PLATFORM_NAME[p]}: prices shown ${times(t.views)}, nothing sold`,
        why: t.unlock ? `Someone tapped to buy ${times(t.unlock)}.` : 'Nobody tapped to buy.',
        todo: `Open the ${PLATFORM_NAME[p]} app and check that every plan and price shows. Next, let people try something free before they see prices.`,
      });
    }
  }

  // The main thing each app is for.
  const core = app === 'ai' ? { screen: '/scan', verb: 'open Scan' } : { screen: '/lessons/lesson', verb: 'open a lesson' };
  const did = week.visits[core.screen] ?? 0;
  if (week.journeys >= 30 && pct(did, week.journeys) < 0.5) {
    const w = weakest(r, core.screen);
    out.push({
      id: 'core', tone: 'improve',
      title: `Only ${n(did)} of ${n(week.journeys)} visits ${core.verb}`,
      why: w ? `It’s lowest on ${PLATFORM_NAME[w[0]]}: ${n(w[1].visits[core.screen] ?? 0)} of ${n(w[1].journeys)}.` : 'Most people leave before they see what the app does.',
      todo: app === 'ai' ? 'Let people run the demo scan before they make an account.' : 'Put the free lesson first on the home screen.',
    });
  }

  if (app === 'ai') {
    const scans = week.visits['/scan'] ?? 0;
    const results = week.visits['/results'] ?? 0;
    if (scans >= 15 && pct(results, scans) < 0.7) {
      out.push({
        id: 'results', tone: 'improve',
        title: `${n(scans - Math.min(scans, results))} of ${n(scans)} visits that open Scan don’t reach a result`,
        why: 'They may not have an image ready, or they stop at sign-up.',
        todo: 'Make the demo scan easy to spot on the Scan screen.',
      });
    }
  }

  // Almost nobody sees what Pro offers.
  const phones = (r.byPlatform.ios?.sessions ?? 0) + (r.byPlatform.android?.sessions ?? 0);
  if (phones >= 50 && pct(week.paywall.views, phones) < 0.05) {
    out.push({
      id: 'no-paywall', tone: 'improve',
      title: week.paywall.views ? `Prices were shown only ${times(week.paywall.views)} this week` : 'Nobody saw your prices this week',
      why: `That’s from ${n(phones)} visits in the phone apps.`,
      todo: 'Show what Pro adds after someone’s first result.',
    });
  }

  // Visits from countries where the price may be too high.
  const known = countries ?? [];
  const total = known.reduce((a, c) => a + c.sessions, 0);
  const us = known.find((c) => c.country === 'US')?.sessions ?? 0;
  if (total >= 60 && pct(us, total) < 0.3) {
    const top = known.filter((c) => c.country !== 'US').sort((a, b) => b.sessions - a.sessions).slice(0, 3).map((c) => regionName(c.country));
    out.push({
      id: 'countries', tone: 'improve',
      title: `${Math.round((1 - us / total) * 100)}% of visits come from outside the US`,
      why: `Most are from ${top.slice(0, -1).join(', ')} and ${top[top.length - 1]}, since country counting began.`,
      todo: 'Set lower prices for those countries in App Store Connect and Play Console.',
    });
  }

  // Visits, week over week.
  if (before.sessions >= 30) {
    const change = Math.round((week.sessions / before.sessions - 1) * 100);
    if (change <= -15) {
      out.push({ id: 'visits', tone: 'improve', title: `Visits are down ${-change}%`, why: `${n(week.sessions)} this week, ${n(before.sessions)} the week before.`, todo: 'Post more short videos this week. They bring people to the store pages.' });
    } else if (change >= 15) {
      out.push({ id: 'visits', tone: 'good', title: `Visits are up ${change}%`, why: `${n(week.sessions)} this week, ${n(before.sessions)} the week before.` });
    }
  }

  return out.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);
}
