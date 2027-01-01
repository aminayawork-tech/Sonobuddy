/**
 * The last two weeks of an app's analytics, one row per day, so the dashboard
 * can show this week next to the week before. Built from the same per-day
 * report the "Day" card uses.
 */

export type Platform = 'web' | 'ios' | 'android';
export interface DayReport { sessions: number; views: number; paywall: Record<string, number>; journeys: string[][] }
export interface WeekTotals {
  sessions: number;
  /** Screen views, by screen. */
  screens: Record<string, number>;
  /** Visits that opened the screen at least once. */
  visits: Record<string, number>;
  /** Visits with at least one screen view. */
  journeys: number;
  paywall: { views: number; unlock: number; purchased: number };
}
export interface Recent {
  week: WeekTotals;
  before: WeekTotals;
  byPlatform: Partial<Record<Platform, WeekTotals>>;
  /** Last day each screen was opened, within the two weeks. */
  lastSeen: Record<string, string>;
}

const empty = (): WeekTotals => ({ sessions: 0, screens: {}, visits: {}, journeys: 0, paywall: { views: 0, unlock: 0, purchased: 0 } });

function add(t: WeekTotals, d: DayReport) {
  t.sessions += d.sessions ?? 0;
  for (const k of ['views', 'unlock', 'purchased'] as const) t.paywall[k] += Number(d.paywall?.[k] ?? 0);
  for (const j of d.journeys ?? []) {
    if (!j.length) continue;
    t.journeys++;
    for (const s of j) t.screens[s] = (t.screens[s] ?? 0) + 1;
    for (const s of Array.from(new Set(j))) t.visits[s] = (t.visits[s] ?? 0) + 1;
  }
}

/** The last `n` days, newest first, as YYYY-MM-DD (UTC, like the apps record them). */
export const lastDays = (n: number, now = new Date()) =>
  Array.from({ length: n }, (_, i) => new Date(now.getTime() - i * 864e5).toISOString().slice(0, 10));

/** `rows` covers 14 days; the newest seven are this week. */
export function summarizeRecent(days: string[], rows: { day: string; platform: Platform; report: DayReport }[]): Recent {
  const thisWeek = new Set(days.slice(0, 7));
  const out: Recent = { week: empty(), before: empty(), byPlatform: {}, lastSeen: {} };
  for (const { day, platform, report } of rows) {
    if (thisWeek.has(day)) {
      add(out.week, report);
      add((out.byPlatform[platform] ??= empty()), report);
    } else add(out.before, report);
    for (const s of (report.journeys ?? []).flat()) if (day > (out.lastSeen[s] ?? '')) out.lastSeen[s] = day;
  }
  return out;
}
