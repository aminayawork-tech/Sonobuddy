import { FULL_PRICE, REGULAR_SALE_PRICE, salePriceOn } from '@/lib/sale';
import type { Traffic } from './TrafficSources';

/**
 * Builds a Markdown analytics report across every surface, for downloading
 * and sharing (e.g. pasting into a chat for analysis). Counts only: no
 * session ids, no personal data.
 */

interface Pair { name: string; count: number }
interface MonthTotals { month: string; label: string; views: number; taps: number; sessions: number }
export interface InsightsForExport {
  surface: string;
  dayCount: number;
  range: { from: string; to: string } | null;
  totals: { views: number; taps: number; sessions: number };
  topPages: Pair[];
  topArticles: Pair[];
  named: Pair[];
  purchasesByDay?: { day: string; full: number; sale: number }[];
  months: MonthTotals[];
  monthOverMonth: { deltaPct: { views: number | null; taps: number | null; sessions: number | null } | null } | null;
  traffic?: Traffic | null;
  searchMisses?: Pair[];
  searchMissWhere?: Pair[];
}
export interface DayForExport {
  day: string;
  surface: string;
  sessionCount: number;
  routes: Pair[];
  views: Pair[];
  named: Pair[];
  searchMisses: Pair[];
  journeys: { path: string[] }[];
}

const LABELS: Record<string, string> = {
  ios: 'iOS app', android: 'Android app', web: 'Website', iostest: 'iOS TestFlight (test data)', androidtest: 'Android tests and Google robots',
};

const cell = (v: string | number) => String(v).replace(/\|/g, '/').replace(/\n/g, ' ');
const table = (head: string[], rows: (string | number)[][]) =>
  rows.length === 0
    ? '_None recorded._\n'
    : `| ${head.join(' | ')} |\n| ${head.map(() => '---').join(' | ')} |\n${rows.map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n')}\n`;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10}%` : '–');
const money = (n: number) => `$${n.toFixed(2)}`;

function getter(named: Pair[]) {
  return (...names: string[]) => names.reduce((s, n) => s + (named.find((x) => x.name === n)?.count ?? 0), 0);
}

function revenueOf(i: InsightsForExport) {
  const get = getter(i.named);
  const full = get('paywall:completed:purchase');
  const sale = get('paywall:completed:purchaseDiscount');
  // Same as the dashboard: each sale at that day's sale price ($4.99 on Black
  // Friday), or the regular sale price when per-day data is missing.
  const saleRevenue = i.purchasesByDay && i.purchasesByDay.length > 0
    ? i.purchasesByDay.reduce((s, d) => s + d.sale * salePriceOn(d.day), 0)
    : sale * REGULAR_SALE_PRICE;
  return { full, sale, count: full + sale, revenue: full * FULL_PRICE + saleRevenue };
}

function funnel(named: Pair[], base: [string, string | string[]], steps: [string, string | string[]][]) {
  const get = getter(named);
  const n = (e: string | string[]) => (Array.isArray(e) ? get(...e) : get(e));
  const b = n(base[1]);
  if (b === 0) return '_No activity recorded._\n';
  return table(['Step', 'Count', '% of first step'], [
    [base[0], b, '100%'],
    ...steps.map(([label, e]) => [label.trim(), n(e), pct(n(e), b)] as (string | number)[]),
  ]);
}

function surfaceSection(i: InsightsForExport): string {
  const out: string[] = [];
  const r = revenueOf(i);
  out.push(`## ${LABELS[i.surface] ?? i.surface}\n`);
  out.push(`Data from ${i.range ? `${i.range.from} to ${i.range.to}` : '–'} (${i.dayCount} days with data).\n`);
  out.push(table(['Metric', 'Value'], [
    ['Sessions (sum of daily unique)', i.totals.sessions],
    ['Screen views', i.totals.views],
    ['Taps', i.totals.taps],
    ['Purchases', r.count],
    ['Revenue before store cut', money(r.revenue)],
  ]));

  out.push('### By month\n');
  out.push(table(['Month', 'Sessions', 'Views', 'Taps'], [...i.months].reverse().map((m) => [m.label, m.sessions, m.views, m.taps])));
  const d = i.monthOverMonth?.deltaPct;
  if (d) out.push(`Latest month vs previous: sessions ${d.sessions ?? 'new'}%, views ${d.views ?? 'new'}%, taps ${d.taps ?? 'new'}%.\n`);

  if (r.count > 0 || (i.purchasesByDay?.length ?? 0) > 0) {
    out.push('### Purchases\n');
    out.push(table(['Price', 'Purchases'], [[`Full price (${money(FULL_PRICE)})`, r.full], ['Sale price ($6.99 / $4.99 Black Friday)', r.sale]]));
    out.push(table(['Day', 'Full price', 'Sale price', 'Sale price each'], (i.purchasesByDay ?? []).map((p) => [p.day, p.full, p.sale, money(salePriceOn(p.day))])));
  }

  out.push('### Paywall funnel\n');
  out.push(funnel(i.named, ['Saw paywall', 'paywall:shown'], [
    ['Tapped unlock (taps, not people)', ['paywall:purchase', 'paywall:discount-purchase']],
    ['Completed purchase', ['paywall:completed:purchase', 'paywall:completed:purchaseDiscount']],
    ['Tapped restore', 'paywall:restore'],
    ['Restore completed', 'paywall:completed:restore'],
    ['Dismissed', 'paywall:dismissed'],
  ]));
  const results = i.named.filter((n) => n.name.startsWith('paywall:result:')).sort((a, b) => b.count - a.count);
  out.push('### What happened after tapping Unlock or Restore\n');
  out.push('Recorded from Dec 2026 builds on: cancelled = closed the store sheet; error = store reported a problem (with its code); timeout = no answer from the store; restore-none = nothing to restore.\n');
  out.push(table(['Result', 'Count'], results.map((r) => [r.name.replace('paywall:result:', ''), r.count])));
  const triggers = i.named.filter((n) => n.name.startsWith('paywall:trigger:')).sort((a, b) => b.count - a.count);
  out.push('### What opened the paywall\n');
  out.push(table(['Locked feature', 'Count'], triggers.map((t) => [t.name.replace('paywall:trigger:', ''), t.count])));

  out.push('### Share to save\n');
  out.push(funnel(i.named, ['Offer shown', 'paywall:discount-offer-shown'], [
    ['Declined to share', 'paywall:offer-declined'],
    ['Tapped share', 'paywall:share-tapped'],
    ['Share completed', 'paywall:share-completed'],
    ['Tapped discounted unlock', 'paywall:discount-purchase'],
    ['Completed at discount', 'paywall:completed:purchaseDiscount'],
  ]));

  out.push('### Onboarding\n');
  out.push(funnel(i.named, ['Screen 1', 'onboarding:screen-1'], [
    ['Screen 2', 'onboarding:screen-2'],
    ['Screen 3', 'onboarding:screen-3'],
    ['Screen 4', 'onboarding:screen-4'],
    ['Screen 5 (offer)', 'onboarding:screen-5'],
    ['Tapped unlock on offer', 'onboarding:offer-purchase'],
    ['Completed', 'onboarding:completed'],
    ['Skipped', 'onboarding:skipped'],
  ]));

  const promo = i.named.filter((n) => /^(sonopass|sonobuddyai|review):/.test(n.name)).sort((a, b) => a.name.localeCompare(b.name));
  out.push('### Cross-promotion and rating prompt\n');
  out.push(table(['Event', 'Count'], promo.map((p) => [p.name, p.count])));

  out.push('### Most tapped pages\n');
  out.push(table(['Page', 'Taps'], i.topPages.map((p) => [p.name, p.count])));
  out.push('### Most viewed articles\n');
  out.push(table(['Article', 'Views'], i.topArticles.map((p) => [p.name, p.count])));

  out.push('### Searches with no results\n');
  const where = i.searchMissWhere ?? [];
  if (where.length > 0) {
    out.push(table(['Search box (page)', 'Search', 'Count'], where.map((w) => {
      const k = w.name.indexOf('|');
      return [w.name.slice(0, k), w.name.slice(k + 1), w.count];
    })));
    out.push('Searches before the box was recorded (term only):\n');
  }
  out.push(table(['Search', 'Count'], (i.searchMisses ?? []).map((m) => [m.name, m.count])));

  if (i.traffic) {
    for (const [label, w] of [['last 30 days', i.traffic.last30], ['all time', i.traffic.all]] as const) {
      out.push(`### Traffic sources, ${label}\n`);
      out.push(table(['Source', 'Type', 'Campaign', 'Visits', 'App Store taps', 'Google Play taps'],
        w.rows.map((t) => [t.source, t.medium || 'none', t.campaign || '–', t.visits, t.ios, t.android])));
    }
    out.push('### Landing pages by source (30 days)\n');
    out.push(table(['Source', 'Landing page', 'Visits'], i.traffic.last30.landing.map((l) => [l.source, l.page, l.count])));
  }

  out.push('### All recorded events\n');
  out.push(table(['Event', 'Count'], [...i.named].sort((a, b) => a.name.localeCompare(b.name)).map((n) => [n.name, n.count])));
  return out.join('\n');
}

function daySection(d: DayForExport): string {
  const out: string[] = [`## Selected day: ${d.day} (${LABELS[d.surface] ?? d.surface})\n`];
  const views = new Map(d.views.map((v) => [v.name, v.count]));
  const taps = new Map(d.routes.map((r) => [r.name, r.count]));
  const pages = Array.from(new Set([...Array.from(views.keys()), ...Array.from(taps.keys())]))
    .map((p) => [p, views.get(p) ?? 0, taps.get(p) ?? 0] as [string, number, number])
    .sort((a, b) => b[1] - a[1] || b[2] - a[2]);
  out.push(`${d.sessionCount} sessions.\n`);
  out.push(table(['Screen', 'Views', 'Taps'], pages));
  out.push('### Searches with no results\n');
  out.push(table(['Search', 'Count'], d.searchMisses.map((m) => [m.name, m.count])));
  out.push('### Sample journeys (screen paths, longest first)\n');
  out.push(d.journeys.length ? d.journeys.slice(0, 15).map((j, n) => `${n + 1}. ${j.path.join(' → ')}`).join('\n') + '\n' : '_None recorded._\n');
  return out.join('\n');
}

export function buildReport(all: InsightsForExport[], day: DayForExport | null): string {
  const now = new Date();
  const head = [
    '# SonoBuddy analytics export',
    '',
    `Generated ${now.toISOString().slice(0, 16).replace('T', ' ')} UTC. Counts only; no personal data or session ids.`,
    '',
    '## Summary',
    '',
    table(['Surface', 'Days', 'Sessions', 'Views', 'Taps', 'Purchases', 'Revenue before store cut', 'Paywall → purchase'],
      all.map((i) => {
        const r = revenueOf(i);
        const shown = getter(i.named)('paywall:shown');
        return [LABELS[i.surface] ?? i.surface, i.dayCount, i.totals.sessions, i.totals.views, i.totals.taps, r.count, money(r.revenue), pct(r.count, shown)];
      })),
  ].join('\n');
  return [head, ...all.map(surfaceSection), day ? daySection(day) : ''].join('\n\n');
}
