'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import TrafficSources, { type Traffic } from './TrafficSources';
import { todayLocalStr } from '@/lib/date';
import { FULL_PRICE, REGULAR_SALE_PRICE, salePriceOn } from '@/lib/sale';

/**
 * Tap analytics viewer. Client-only so it survives the static export, and
 * token-gated at the API rather than here — the page itself is just a shell.
 *
 * The heat is overlaid on the live page rendered in an iframe at phone width.
 * That works because the iOS and Android apps are these same pages inside a
 * webview, so a 390px rendering is a faithful stand-in for the app screen.
 */

const SURFACE_LABELS: Record<string, string> = {
  ios: 'the iOS app',
  android: 'the Android app',
  iostest: 'iOS TestFlight builds',
  androidtest: 'Android test purchases',
  web: 'the website',
};
function surfaceLabel(surface: string): string {
  return SURFACE_LABELS[surface] ?? surface;
}

const STORE_CUT_LABELS: Record<string, string> = {
  ios: "Apple's cut",
  android: "Google's cut",
  iostest: "Apple's cut — sandbox, not real money",
  androidtest: "Google's cut — test purchases, not real money",
};
function storeCutLabel(surface: string): string {
  return STORE_CUT_LABELS[surface] ?? "the store's cut";
}

const GRID_COLS = 20;
const BAND_PX = 20;
const PHONE_W = 390;
const API = '/api/events/summary/';
const INSIGHTS_API = '/api/events/insights/';
const TOKEN_KEY = 'sb_analytics_token';

interface Pair { name: string; count: number }
interface Journey { session: string; path: string[] }
interface MonthTotals { month: string; label: string; views: number; taps: number; sessions: number }
interface Insights {
  surface: string;
  dayCount: number;
  range: { from: string; to: string } | null;
  totals: { views: number; taps: number; sessions: number };
  topPages: Pair[];
  topArticles: Pair[];
  named: Pair[];
  purchasesByDay?: { day: string; full: number; sale: number }[];
  traffic?: Traffic | null;
  months: MonthTotals[];
  monthOverMonth: {
    current: MonthTotals;
    previous: MonthTotals | null;
    deltaPct: { views: number | null; taps: number | null; sessions: number | null } | null;
  } | null;
}
interface Summary {
  day: string;
  surface: string;
  route: string | null;
  days: string[];
  futureDays?: string[];
  routes: Pair[];
  views: Pair[];
  named: Pair[];
  searchMisses: Pair[];
  deadRoutes: Pair[];
  deadCells: Pair[];
  scroll: Pair[];
  viewports: string[];
  vw: string;
  heatRoute: string | null;
  sessionCount: number;
  journeys: Journey[];
  elements: Pair[];
  cells: Pair[];
  pageCells: Pair[];
}

/**
 * Routes with a real page behind them. Anything else — a dynamic route, or a
 * stale entry for a page that no longer exists — would render a 404 inside
 * the frame, which reads as a broken dashboard rather than missing data.
 */
const PREVIEWABLE = new Set([
  '/home',
  '/measurements',
  '/protocols',
  '/calculators',
  '/pathologies',
  '/articles',
  '/app',
  '/',
  '/blog',
  '/privacy',
]);

function previewUrl(route: string): string | null {
  if (PREVIEWABLE.has(route)) return route === '/' ? '/' : `${route}/`;
  // Concrete article and protocol pages are real, renderable pages — only the
  // collapsed [slug] form has nothing single to show.
  if (route.includes('[')) return null;
  if (/^\/(blog|articles|protocols)\/[^/]+$/.test(route)) return `${route}/`;
  return null;
}

export default function HeatmapAdminPage() {
  const [token, setToken] = useState('');
  // iOS, not web, by default — purchases only ever happen in a native app
  // (StoreKit/Play Billing don't exist on the website), so every
  // revenue-relevant section (paywall funnel, price test, completed sales)
  // read as empty by default even on a day with a real sale, unless this was
  // flipped by hand.
  const [surface, setSurface] = useState('ios');
  const [day, setDay] = useState(() => todayLocalStr());
  const [route, setRoute] = useState<string | null>(null);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showHeat, setShowHeat] = useState(true);
  const [vw, setVw] = useState<string | null>(null);
  const [frameH, setFrameH] = useState(844);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(TOKEN_KEY);
      if (saved) setToken(saved);
    } catch { /* storage blocked */ }
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ day, surface });
      if (route) params.set('route', route);
      if (vw) params.set('vw', vw);
      // Token goes in a header, never the query string — query strings leak
      // into server logs, browser history, and referrer headers.
      const res = await fetch(`${API}?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
        referrerPolicy: 'no-referrer',
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Request failed (${res.status})`);
      }
      setData(await res.json());
      try { localStorage.setItem(TOKEN_KEY, token); } catch { /* ignore */ }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [token, day, surface, route, vw]);

  useEffect(() => { if (token) void load(); }, [load, token]);

  // Cross-day overview — independent of the selected day, so it only needs
  // to refetch when the token or surface changes, not on every day click.
  const [insights, setInsights] = useState<Insights | null>(null);
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);

  const loadInsights = useCallback(async () => {
    if (!token) return;
    setInsightsLoading(true);
    setInsightsError(null);
    try {
      const res = await fetch(`${INSIGHTS_API}?surface=${surface}`, {
        headers: { Authorization: `Bearer ${token}` },
        referrerPolicy: 'no-referrer',
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Request failed (${res.status})`);
      }
      setInsights(await res.json());
    } catch (e) {
      setInsightsError(e instanceof Error ? e.message : 'Failed to load');
      setInsights(null);
    } finally {
      setInsightsLoading(false);
    }
  }, [token, surface]);

  useEffect(() => { if (token) void loadInsights(); }, [loadInsights, token]);

  const [resetting, setResetting] = useState(false);
  const [moving, setMoving] = useState<string | null>(null);
  const [clearingFuture, setClearingFuture] = useState(false);

  /**
   * Remove days dated in the future (taps from a device whose clock was set
   * ahead), across every surface, so they can't mix into those dates' real
   * numbers when the dates arrive.
   */
  const clearFutureDays = useCallback(async (days: string[]) => {
    if (!token || days.length === 0) return;
    if (!window.confirm(`Delete analytics recorded under ${days.length} future date(s): ${days.join(', ')}? These came from a device with its clock set ahead. This cannot be undone.`)) return;
    setClearingFuture(true);
    setError(null);
    const surfaces = ['web', 'ios', 'android', 'iostest', 'androidtest'];
    try {
      for (const d of days) {
        for (let i = 0; i < surfaces.length; i++) {
          const sf = surfaces[i];
          const forget = i === surfaces.length - 1 ? '&forget=1' : '';
          const res = await fetch(`/api/events/reset/?day=${d}&surface=${sf}${forget}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            referrerPolicy: 'no-referrer',
          });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error || `Clearing ${d} failed (${res.status})`);
          }
        }
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Clearing failed');
    } finally {
      setClearingFuture(false);
    }
  }, [token, load]);

  /**
   * Move one recorded purchase into the test bucket (or back, with undo).
   * For reconciling with App Store Connect / Play Console when a test
   * purchase was counted as a real sale.
   */
  const movePurchase = useCallback(async (d: string, kind: 'full' | 'sale', undo = false) => {
    if (!token || (surface !== 'ios' && surface !== 'android')) return;
    setMoving(`${d}:${kind}`);
    setInsightsError(null);
    try {
      const res = await fetch('/api/events/purchases/', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        referrerPolicy: 'no-referrer',
        body: JSON.stringify({ day: d, surface, kind, undo }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `Update failed (${res.status})`);
      await loadInsights();
      if (d === day) await load();
    } catch (e) {
      setInsightsError(e instanceof Error ? e.message : 'Update failed');
    } finally {
      setMoving(null);
    }
  }, [token, surface, day, load, loadInsights]);

  /** Wipe a day so test traffic can't be mistaken for real usage. */
  const reset = useCallback(async () => {
    if (!token) return;
    if (!window.confirm(`Delete all ${surface} analytics for ${day}? This cannot be undone.`)) return;
    setResetting(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/reset/?day=${day}&surface=${surface}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        referrerPolicy: 'no-referrer',
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `Reset failed (${res.status})`);
      setRoute(null);
      setVw(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reset failed');
    } finally {
      setResetting(false);
    }
  }, [token, day, surface, load]);

  /** Grow the iframe to the full document height so nothing needs scrolling. */
  const onFrameLoad = useCallback(() => {
    try {
      const doc = frameRef.current?.contentDocument;
      const h = doc?.body?.scrollHeight;
      if (h && h > 200) setFrameH(Math.min(h, 12000));
    } catch {
      // Cross-origin would throw; same-origin here, so this is just defensive.
    }
  }, []);

  const url = route ? previewUrl(route) : null;
  const maxPage = data?.pageCells.reduce((m, c) => Math.max(m, c.count), 0) ?? 0;
  const totalTaps = data?.routes.reduce((s, r) => s + r.count, 0) ?? 0;
  const totalViews = data?.views.reduce((s, r) => s + r.count, 0) ?? 0;

  // Paywall steps in funnel order, each as a share of how many saw it.
  const funnel = (() => {
    if (!data) return [] as { label: string; count: number; pct: number | null }[];
    const get = (n: string) => data.named.find((x) => x.name === n)?.count ?? 0;
    const shown = get('paywall:shown');
    const step = (label: string, count: number, isBase = false) => ({
      label,
      count,
      pct: isBase || shown === 0 ? null : Math.round((count / shown) * 100),
    });
    if (shown === 0 && data.named.length === 0) return [];
    return [
      step('Saw paywall', shown, true),
      // The Unlock button fires the full-price or the sale-price purchase
      // depending on FLASH_SALE_ACTIVE, so count both — counting only the
      // full-price events showed 0 taps and 0 sales during the $6.99 sale.
      step('Tapped unlock', get('paywall:purchase') + get('paywall:discount-purchase')),
      step('  → completed', get('paywall:completed:purchase') + get('paywall:completed:purchaseDiscount')),
      step('Tapped restore', get('paywall:restore')),
      step('  → completed', get('paywall:completed:restore')),
      step('Dismissed', get('paywall:dismissed')),
    ];
  })();

  // Onboarding never changes route — it's an overlay on /home — so its steps
  // only exist as named events, the same mechanism as the paywall funnel.
  const onboardingFunnel = (() => {
    if (!data) return [] as { label: string; count: number; pct: number | null }[];
    const get = (n: string) => data.named.find((x) => x.name === n)?.count ?? 0;
    const shown = get('onboarding:screen-1');
    if (shown === 0) return [];
    const step = (label: string, count: number, isBase = false) => ({
      label,
      count,
      pct: isBase || shown === 0 ? null : Math.round((count / shown) * 100),
    });
    return [
      step('Screen 1', shown, true),
      step('Screen 2', get('onboarding:screen-2')),
      step('Screen 3', get('onboarding:screen-3')),
      step('Screen 4', get('onboarding:screen-4')),
      step('Screen 5 (offer)', get('onboarding:screen-5')),
      step('  → tapped unlock', get('onboarding:offer-purchase')),
      step('Completed', get('onboarding:completed')),
      step('Skipped', get('onboarding:skipped')),
    ];
  })();

  // Which locked feature actually sent someone to the paywall — the paywall
  // screen itself is identical everywhere, so this is the only place that
  // shows what people were doing right before they considered buying.
  const paywallTriggers = (() => {
    if (!data) return [];
    return data.named
      .filter((n) => n.name.startsWith('paywall:trigger:'))
      .map((n) => ({ name: n.name.replace('paywall:trigger:', ''), count: n.count }))
      .sort((a, b) => b.count - a.count);
  })();

  // Jobs doesn't get its own named events — it flows through the same
  // generic route views/taps as every other screen — so without this it's
  // easy to miss in the "Screens" list for a feature this new and this
  // directly tied to revenue (gated behind the same paywall as everything
  // else, see "Paywall triggered by" below).
  const jobsStats = (() => {
    if (!data) return null;
    const views = data.views.find((v) => v.name === '/jobs')?.count ?? 0;
    const taps = data.routes.find((r) => r.name === '/jobs')?.count ?? 0;
    const paywallFromJobs = paywallTriggers.find((t) => t.name === 'jobs')?.count ?? 0;
    if (views === 0 && taps === 0) return null;
    return { views, taps, paywallFromJobs };
  })();

  // Purchases for just the selected day — the all-time headline stat above
  // answers "did I ever sell anything," this answers "did today's traffic
  // convert," which is what actually needs checking day to day.
  const todaySales = (() => {
    if (!data) return null;
    const get = (n: string) => data.named.find((x) => x.name === n)?.count ?? 0;
    const fullPrice = get('paywall:completed:purchase');
    const salePrice = get('paywall:completed:purchaseDiscount');
    const count = fullPrice + salePrice;
    const revenue = fullPrice * FULL_PRICE + salePrice * salePriceOn(day);
    return { count, revenue };
  })();

  // Share-to-save: how many people offered the discount actually share, and
  // how many of those go on to buy at $6.99. Counted against the offer
  // itself, not against total paywall views — most people never hit X.
  const shareFunnel = (() => {
    if (!data) return [] as { label: string; count: number; pct: number | null }[];
    const get = (n: string) => data.named.find((x) => x.name === n)?.count ?? 0;
    const offered = get('paywall:discount-offer-shown');
    if (offered === 0) return [];
    const step = (label: string, count: number, isBase = false) => ({
      label,
      count,
      pct: isBase || offered === 0 ? null : Math.round((count / offered) * 100),
    });
    return [
      step('Offer shown', offered, true),
      step('Declined to share', get('paywall:offer-declined')),
      step('Tapped share', get('paywall:share-tapped')),
      step('Share completed', get('paywall:share-completed')),
      step('Tapped $6.99 unlock', get('paywall:discount-purchase')),
      step('  → completed', get('paywall:completed:purchaseDiscount')),
      step('Declined at $6.99', get('paywall:discount-declined')),
    ];
  })();

  // Same three funnels as above, but summed across every day on record
  // instead of just the selected one — "how many people total declined the
  // offer" needs all-time counts, not one day's.
  type FunnelRow = { label: string; count: number; pct: number | null };
  function buildFunnel(
    named: Pair[], baseEvent: string, baseLabel: string,
    rows: [label: string, event: string | string[]][],
  ): FunnelRow[] {
    const getOne = (n: string) => named.find((x) => x.name === n)?.count ?? 0;
    const get = (n: string | string[]) =>
      Array.isArray(n) ? n.reduce((sum, e) => sum + getOne(e), 0) : getOne(n);
    const base = get(baseEvent);
    if (base === 0) return [];
    return [
      { label: baseLabel, count: base, pct: null },
      ...rows.map(([label, event]) => {
        const count = get(event);
        return { label, count, pct: Math.round((count / base) * 100) };
      }),
    ];
  }
  const allTimeFunnel = insights ? buildFunnel(insights.named, 'paywall:shown', 'Saw paywall', [
    ['Tapped unlock', ['paywall:purchase', 'paywall:discount-purchase']],
    ['  → completed', ['paywall:completed:purchase', 'paywall:completed:purchaseDiscount']],
    ['Tapped restore', 'paywall:restore'],
    ['  → completed', 'paywall:completed:restore'],
    ['Dismissed', 'paywall:dismissed'],
  ]) : [];
  const allTimeShareFunnel = insights ? buildFunnel(insights.named, 'paywall:discount-offer-shown', 'Offer shown', [
    ['Declined to share', 'paywall:offer-declined'],
    ['Tapped share', 'paywall:share-tapped'],
    ['Share completed', 'paywall:share-completed'],
    ['Tapped $6.99 unlock', 'paywall:discount-purchase'],
    ['  → completed', 'paywall:completed:purchaseDiscount'],
    ['Declined at $6.99', 'paywall:discount-declined'],
  ]) : [];
  const allTimeOnboardingFunnel = insights ? buildFunnel(insights.named, 'onboarding:screen-1', 'Screen 1', [
    ['Screen 2', 'onboarding:screen-2'],
    ['Screen 3', 'onboarding:screen-3'],
    ['Screen 4', 'onboarding:screen-4'],
    ['Screen 5 (offer)', 'onboarding:screen-5'],
    ['  → tapped unlock', 'onboarding:offer-purchase'],
    ['Completed', 'onboarding:completed'],
    ['Skipped', 'onboarding:skipped'],
  ]) : [];
  // Full price ($9.99) vs sale price ($6.99) completions, summed across both
  // purchase entry points (main paywall and the onboarding offer screen) and
  // both the direct flash-sale button and the share-to-save flow — this is
  // the one place that answers "which price actually converts better,"
  // which neither funnel above shows on its own since they're scoped to a
  // single entry point or flow.
  const priceComparison = insights ? (() => {
    const get = (n: string) => insights.named.find((x) => x.name === n)?.count ?? 0;
    const fullPrice = get('paywall:completed:purchase');
    const salePrice = get('paywall:completed:purchaseDiscount');
    if (fullPrice === 0 && salePrice === 0) return [];
    return [
      { label: 'Full price ($9.99) purchases', count: fullPrice, revenue: fullPrice * FULL_PRICE },
      // Sale revenue per day, since the Black Friday window sold at $4.99.
      {
        label: 'Sale price ($6.99 / $4.99 Black Friday) purchases',
        count: salePrice,
        revenue: insights.purchasesByDay
          ? insights.purchasesByDay.reduce((sum, d) => sum + d.sale * salePriceOn(d.day), 0)
          : salePrice * REGULAR_SALE_PRICE,
      },
    ];
  })() : [];

  // Merge views and taps into one list so a screen that was opened but never
  // touched still appears — that gap is exactly what taps alone hide.
  const screenRows = (() => {
    if (!data) return [];
    const byRoute = new Map<string, { name: string; views: number; taps: number }>();
    for (const v of data.views) byRoute.set(v.name, { name: v.name, views: v.count, taps: 0 });
    for (const t of data.routes) {
      const row = byRoute.get(t.name) ?? { name: t.name, views: 0, taps: 0 };
      row.taps = t.count;
      byRoute.set(t.name, row);
    }
    return Array.from(byRoute.values()).sort((a, b) => (b.views - a.views) || (b.taps - a.taps));
  })();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 px-5 py-10">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-black tracking-tight text-white mb-1">Tap Analytics</h1>
        <p className="text-slate-400 text-sm mb-8">
          Where people tap, shown on the real screen. Offline taps queue on device and
          appear once the app reconnects, so recent numbers may lag.
        </p>

        <div className="flex flex-wrap gap-3 mb-8">
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Access token"
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm min-w-[200px]"
          />
          <select
            value={surface}
            onChange={(e) => { setSurface(e.target.value); setRoute(null); }}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm"
          >
            <option value="web">Website</option>
            <option value="ios">iOS app</option>
            <option value="android">Android app</option>
            <option value="iostest">iOS TestFlight (test data)</option>
            <option value="androidtest">Android test purchases</option>
          </select>
          <input
            type="date"
            value={day}
            max={todayLocalStr()}
            onChange={(e) => { if (e.target.value) { setDay(e.target.value); setRoute(null); setVw(null); } }}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm [color-scheme:dark]"
          />
          <button
            onClick={() => void load()}
            className="bg-sky-500 text-white font-semibold rounded-lg px-4 py-2 text-sm"
          >
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>

        {/* Cross-day overview — independent of the day picker below */}
        {token && (
          <section className="mb-10 pb-10 border-b border-slate-800">
            <h2 className="text-lg font-black tracking-tight text-white mb-1">Insights</h2>
            <p className="text-slate-400 text-xs mb-5">
              Across every day on record for {surfaceLabel(surface)}
              {insights?.range ? ` (${insights.range.from} – ${insights.range.to})` : ''}.
            </p>

            {insightsLoading && !insights && (
              <p className="text-slate-500 text-sm">Loading…</p>
            )}
            {insightsError && (
              <p className="text-red-400 text-sm">{insightsError}</p>
            )}

            {insights && insights.dayCount === 0 && (
              <p className="text-slate-500 text-sm">No data recorded yet for this surface.</p>
            )}

            {insights && insights.dayCount > 0 && (
              <>
                {/* Headline purchase stat — the "Price test" tile below has
                    the same numbers, but as one of six equal-weight cards
                    it's easy to miss. This is the one place that answers
                    "did I sell anything" at a glance, always visible (even
                    at $0) rather than only appearing once there's a sale. */}
                <div className="mb-6 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-5 py-4 flex flex-wrap items-center gap-x-10 gap-y-3">
                  <div>
                    <p className="text-emerald-400 text-[11px] font-semibold uppercase tracking-wide mb-1">
                      Purchases · all time
                    </p>
                    <p className="text-3xl font-black text-white tabular-nums">
                      {priceComparison.reduce((s, p) => s + p.count, 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-emerald-400 text-[11px] font-semibold uppercase tracking-wide mb-1">
                      Revenue · all time (before {storeCutLabel(surface)})
                    </p>
                    <p className="text-3xl font-black text-white tabular-nums">
                      ${priceComparison.reduce((s, p) => s + p.revenue, 0).toFixed(2)}
                    </p>
                  </div>
                  {priceComparison.reduce((s, p) => s + p.count, 0) === 0 && (
                    <p className="text-slate-400 text-xs">
                      No completed purchases yet for {surfaceLabel(surface)} — try the iOS or Android surface if you expected a sale to show here.
                    </p>
                  )}
                </div>

                {/* Reconcile with the store: every day with a recorded sale,
                    and a way to move a test purchase out of the real count. */}
                {(surface === 'ios' || surface === 'android') && (insights.purchasesByDay?.length ?? 0) > 0 && (
                  <div className="mb-6 bg-slate-900 border border-slate-800 rounded-xl px-5 py-4">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                      Purchases by day
                    </h3>
                    <p className="text-slate-500 text-xs mb-3">
                      Compare with {surface === 'android' ? 'Play Console → Order management' : 'App Store Connect → Sales and Trends'}.
                      If one of these was your own test purchase, use “Move to test” to take it out of the real numbers.
                      It goes to the {surface === 'android' ? 'Android test purchases' : 'iOS TestFlight (test data)'} view, so it can be moved back.
                    </p>
                    <ul className="divide-y divide-slate-800">
                      {insights.purchasesByDay!.flatMap((p) => ([
                        ['full', 'Full price ($9.99)', p.full],
                        ['sale', `Sale price ($${salePriceOn(p.day).toFixed(2)})`, p.sale],
                      ] as const).filter(([, , n]) => n > 0).map(([kind, label, n]) => (
                        <li key={`${p.day}:${kind}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 text-sm">
                          <span className="tabular-nums text-slate-300 w-24">{p.day}</span>
                          <span className="text-slate-400 flex-1 min-w-[140px]">{label}</span>
                          <span className="tabular-nums font-bold text-white w-8 text-right">{n}</span>
                          <button
                            onClick={() => void movePurchase(p.day, kind)}
                            disabled={moving !== null}
                            className="text-xs font-semibold text-amber-300 border border-amber-500/40 hover:bg-amber-500/10 disabled:opacity-50 rounded-lg px-3 py-1.5"
                          >
                            {moving === `${p.day}:${kind}` ? 'Moving…' : 'Move 1 to test'}
                          </button>
                        </li>
                      )))}
                    </ul>
                  </div>
                )}

                <div className="grid lg:grid-cols-3 gap-6">
                {/* Month over month */}
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Month over month
                  </h3>
                  {insights.monthOverMonth ? (
                    <div className="space-y-2">
                      <div className="bg-slate-900 rounded-lg px-3 py-2.5">
                        <p className="text-xs text-slate-500 mb-1">{insights.monthOverMonth.current.label}</p>
                        <div className="flex items-baseline gap-4 text-sm">
                          <span>{insights.monthOverMonth.current.views} <span className="text-slate-500 text-xs">views</span></span>
                          <span>{insights.monthOverMonth.current.taps} <span className="text-slate-500 text-xs">taps</span></span>
                          <span>{insights.monthOverMonth.current.sessions} <span className="text-slate-500 text-xs">sessions</span></span>
                        </div>
                      </div>
                      {insights.monthOverMonth.previous ? (
                        <>
                          <div className="bg-slate-900/50 rounded-lg px-3 py-2.5">
                            <p className="text-xs text-slate-500 mb-1">{insights.monthOverMonth.previous.label}</p>
                            <div className="flex items-baseline gap-4 text-sm text-slate-400">
                              <span>{insights.monthOverMonth.previous.views} views</span>
                              <span>{insights.monthOverMonth.previous.taps} taps</span>
                              <span>{insights.monthOverMonth.previous.sessions} sessions</span>
                            </div>
                          </div>
                          {insights.monthOverMonth.deltaPct && (
                            <div className="flex gap-3 text-xs pt-1">
                              {(['views', 'taps', 'sessions'] as const).map((k) => {
                                const pct = insights.monthOverMonth!.deltaPct![k];
                                const positive = pct !== null && pct >= 0;
                                return (
                                  <span
                                    key={k}
                                    className={pct === null ? 'text-slate-500' : positive ? 'text-emerald-400' : 'text-red-400'}
                                  >
                                    {k} {pct === null ? 'new' : `${positive ? '+' : ''}${pct}%`}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-slate-500 text-xs">No prior month to compare against yet.</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-slate-500 text-sm">Not enough data yet.</p>
                  )}
                </div>

                {/* Top pages */}
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Most tapped pages · all time
                  </h3>
                  {insights.topPages.length === 0 ? (
                    <p className="text-slate-500 text-sm">No taps recorded yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {insights.topPages.map((p) => (
                        <li
                          key={p.name}
                          className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                        >
                          <span className="font-mono text-xs truncate">{p.name}</span>
                          <span className="tabular-nums text-slate-300 shrink-0">{p.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Traffic sources (website) */}
                <div className="lg:col-span-3">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Traffic sources · where website visitors come from
                  </h3>
                  <TrafficSources traffic={insights.traffic} />
                </div>

                {/* Top articles */}
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Most viewed articles · all time
                  </h3>
                  {insights.topArticles.length === 0 ? (
                    <p className="text-slate-500 text-sm">No article views recorded yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {insights.topArticles.map((a) => (
                        <li
                          key={a.name}
                          className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                        >
                          <span className="font-mono text-xs truncate">{a.name}</span>
                          <span className="tabular-nums text-slate-300 shrink-0">{a.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Paywall funnel, all time */}
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Paywall funnel · all time
                  </h3>
                  {allTimeFunnel.length === 0 ? (
                    <p className="text-slate-500 text-sm">No paywall activity recorded yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {allTimeFunnel.map((f) => (
                        <li
                          key={f.label}
                          className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                        >
                          <span>{f.label}</span>
                          <span className="tabular-nums text-slate-300">
                            {f.count}
                            {f.pct !== null && <span className="text-slate-500 text-xs"> · {f.pct}%</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Full price vs sale price completions, all time — the
                    direct answer to "did the $9.99 test convert better or
                    worse than the usual $6.99 sale." */}
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Price test · all time
                  </h3>
                  {priceComparison.length === 0 ? (
                    <p className="text-slate-500 text-sm">No completed purchases recorded yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {priceComparison.map((p) => (
                        <li
                          key={p.label}
                          className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                        >
                          <span>{p.label}</span>
                          <span className="tabular-nums text-slate-300">
                            {p.count}
                            <span className="text-slate-500 text-xs"> · ${p.revenue.toFixed(2)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Share-to-save funnel, all time — answers "how many people
                    total decline the discount offer." */}
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Share to save $3 · all time
                  </h3>
                  {allTimeShareFunnel.length === 0 ? (
                    <p className="text-slate-500 text-sm">No share offers recorded yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {allTimeShareFunnel.map((f) => (
                        <li
                          key={f.label}
                          className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                        >
                          <span>{f.label}</span>
                          <span className="tabular-nums text-slate-300">
                            {f.count}
                            {f.pct !== null && <span className="text-slate-500 text-xs"> · {f.pct}%</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Onboarding funnel, all time */}
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Onboarding · all time
                  </h3>
                  {allTimeOnboardingFunnel.length === 0 ? (
                    <p className="text-slate-500 text-sm">No onboarding activity recorded yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {allTimeOnboardingFunnel.map((f) => (
                        <li
                          key={f.label}
                          className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                        >
                          <span>{f.label}</span>
                          <span className="tabular-nums text-slate-300">
                            {f.count}
                            {f.pct !== null && <span className="text-slate-500 text-xs"> · {f.pct}%</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                </div>
              </>
            )}
          </section>
        )}

        {data && (data.futureDays?.length ?? 0) > 0 && (
          <div className="mb-6 -mt-4 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 flex flex-wrap items-center gap-3 text-xs">
            <p className="text-amber-200 flex-1 min-w-[240px]">
              {data.futureDays!.length} future date{data.futureDays!.length === 1 ? '' : 's'} ({data.futureDays!.join(', ')}) have
              data from a device with its clock set ahead. They&apos;re hidden here; clear them so they don&apos;t mix into
              those days&apos; real numbers.
            </p>
            <button
              onClick={() => void clearFutureDays(data.futureDays!)}
              disabled={clearingFuture}
              className="px-3 py-1.5 rounded-lg border border-amber-500/50 text-amber-200 hover:bg-amber-500/10 disabled:opacity-50 font-semibold"
            >
              {clearingFuture ? 'Clearing…' : 'Clear future dates'}
            </button>
          </div>
        )}

        {data && data.days.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 mb-6 -mt-4">
            <label className="flex items-center gap-2 text-xs text-slate-500">
              <span className="uppercase tracking-wide">Days with data</span>
              <select
                value={data.days.includes(day) ? day : ''}
                onChange={(e) => { if (e.target.value) { setDay(e.target.value); setRoute(null); setVw(null); } }}
                className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300"
              >
                {!data.days.includes(day) && <option value="">— pick a day —</option>}
                {data.days.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </label>
            <button
              onClick={reset}
              disabled={resetting}
              className="ml-auto text-xs px-3 py-1 rounded-full border border-red-900 text-red-400 hover:bg-red-950 disabled:opacity-50 transition-colors"
              title="Delete all recorded data for this day and surface"
            >
              {resetting ? 'Clearing…' : `Clear ${day} (${surface})`}
            </button>
          </div>
        )}

        {/* Sales for just the selected day, separate from the all-time
            headline above — the one place that answers "did today's
            traffic convert," which is what to check against App Store
            Connect's or Play Console's own per-day numbers when something
            looks off. */}
        {data && todaySales && (
          <div className="mb-6 -mt-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-5 py-4 flex flex-wrap items-center gap-x-10 gap-y-3">
            <div>
              <p className="text-emerald-400 text-[11px] font-semibold uppercase tracking-wide mb-1">
                Purchases · {day}
              </p>
              <p className="text-3xl font-black text-white tabular-nums">{todaySales.count}</p>
            </div>
            <div>
              <p className="text-emerald-400 text-[11px] font-semibold uppercase tracking-wide mb-1">
                Revenue · {day} (before {storeCutLabel(surface)})
              </p>
              <p className="text-3xl font-black text-white tabular-nums">${todaySales.revenue.toFixed(2)}</p>
            </div>
            {todaySales.count === 0 && (
              <p className="text-slate-400 text-xs">
                No completed purchases recorded for this day/surface — check {surface === 'android' ? "Play Console's own per-day order report" : "App Store Connect's own per-day Sales report"} if you expected one here.
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="bg-red-950 border border-red-800 text-red-300 rounded-lg px-4 py-3 text-sm mb-6">
            {error}
          </div>
        )}

        {!token && <p className="text-slate-500 text-sm">Enter your access token to load data.</p>}

        {data && (
          <div className="grid lg:grid-cols-[280px_1fr_260px] gap-8 items-start">
            {/* Screens */}
            <section>
              <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                Screens
              </h2>
              <p className="text-xs text-slate-500 mb-3">
                {data.sessionCount} sessions · {totalViews} views · {totalTaps} taps
              </p>
              {screenRows.length === 0 ? (
                <p className="text-slate-500 text-sm">Nothing recorded for this day.</p>
              ) : (
                <ul className="space-y-1">
                  {screenRows.map((r) => (
                    <li key={r.name}>
                      <button
                        onClick={() => { setRoute(r.name); setVw(null); }}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                          route === r.name ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-900 hover:bg-slate-800'
                        }`}
                      >
                        <span className="font-mono truncate text-xs">{r.name}</span>
                        <span className="tabular-nums text-xs shrink-0">
                          <span className="text-slate-200">{r.views}</span>
                          <span className="text-slate-600"> / </span>
                          <span className="text-slate-500">{r.taps}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-slate-600 mt-2">views / taps</p>
            </section>

            {/* The screen, with heat on top */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {route ? `Screen · ${route}` : 'Screen'}
                </h2>
                {route && (
                  <div className="flex items-center gap-3">
                    {data.viewports.length > 0 && (
                      <select
                        value={data.vw}
                        onChange={(e) => setVw(e.target.value)}
                        title="Screen width the taps came from"
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                      >
                        {data.viewports.map((v) => (
                          <option key={v} value={v}>
                            {v === '480' ? 'Phone' : v === '768' ? 'Tablet' : `Desktop ${v}`}
                          </option>
                        ))}
                      </select>
                    )}
                    <label className="flex items-center gap-2 text-xs text-slate-400">
                      <input
                        type="checkbox"
                        checked={showHeat}
                        onChange={(e) => setShowHeat(e.target.checked)}
                      />
                      Show heat
                    </label>
                  </div>
                )}
              </div>

              {!route ? (
                <p className="text-slate-500 text-sm">Select a screen on the left.</p>
              ) : !url ? (
                <p className="text-slate-500 text-sm">
                  No single page to render for <span className="font-mono">{route}</span> —
                  it is either a dynamic route covering many pages, or not a real screen.
                  Control counts are still shown on the right.
                </p>
              ) : (
                <div
                  className="relative rounded-2xl overflow-hidden border border-slate-700 bg-white"
                  style={{ width: PHONE_W }}
                >
                  <iframe
                    ref={frameRef}
                    src={url}
                    onLoad={onFrameLoad}
                    title={`Preview of ${route}`}
                    width={PHONE_W}
                    height={frameH}
                    style={{ border: 0, display: 'block' }}
                    // Rendered for reference only — clicks belong to the overlay.
                    scrolling="no"
                  />
                  {showHeat && (
                    <div
                      className="absolute inset-0"
                      style={{ pointerEvents: 'none' }}
                      aria-hidden
                    >
                      {data.pageCells.map((c) => {
                        const [colStr, bandStr] = c.name.split(',');
                        const col = Number(colStr);
                        const band = Number(bandStr);
                        if (!isFinite(col) || !isFinite(band)) return null;
                        const intensity = maxPage ? c.count / maxPage : 0;
                        const size = 44 + intensity * 46;
                        const x = ((col + 0.5) / GRID_COLS) * PHONE_W;
                        const y = (band + 0.5) * BAND_PX;
                        return (
                          <div
                            key={c.name}
                            title={`${c.count} taps`}
                            style={{
                              position: 'absolute',
                              left: x - size / 2,
                              top: y - size / 2,
                              width: size,
                              height: size,
                              borderRadius: '50%',
                              background: `radial-gradient(circle, rgba(239,68,68,${0.25 + intensity * 0.55}) 0%, rgba(245,158,11,${0.18 + intensity * 0.35}) 45%, rgba(14,165,233,0) 75%)`,
                            }}
                          />
                        );
                      })}
                      {data.deadCells.map((c) => {
                        const [colStr, bandStr] = c.name.split(',');
                        const col = Number(colStr);
                        const band = Number(bandStr);
                        if (!isFinite(col) || !isFinite(band)) return null;
                        const x = ((col + 0.5) / GRID_COLS) * PHONE_W;
                        const y = (band + 0.5) * BAND_PX;
                        return (
                          <div
                            key={`dead-${c.name}`}
                            title={`${c.count} taps on nothing`}
                            style={{
                              position: 'absolute',
                              left: x - 7,
                              top: y - 7,
                              width: 14,
                              height: 14,
                              borderRadius: '50%',
                              border: '2px solid rgba(148,163,184,0.9)',
                              background: 'rgba(15,23,42,0.35)',
                            }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              {route && url && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-xs text-slate-400">
                  <span className="flex items-center gap-2">
                    <span
                      className="inline-block w-5 h-5 rounded-full shrink-0"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(239,68,68,0.8) 0%, rgba(245,158,11,0.45) 45%, rgba(14,165,233,0) 75%)',
                      }}
                    />
                    Tap on a link or button — bigger and brighter means more taps
                  </span>
                  <span className="flex items-center gap-2">
                    <span
                      className="inline-block w-3.5 h-3.5 rounded-full shrink-0"
                      style={{
                        border: '2px solid rgba(148,163,184,0.9)',
                        background: 'rgba(15,23,42,0.35)',
                      }}
                    />
                    Tap that hit nothing interactive
                  </span>
                  <span className="text-slate-500">Hover any mark for its count.</span>
                  {data.heatRoute && data.heatRoute !== route && (
                    <span className="text-amber-500/80">
                      Positions pooled across{' '}
                      <span className="font-mono">{data.heatRoute}</span> — every page of this
                      type shares one layout. Reading depth below is for this page alone.
                    </span>
                  )}
                </div>
              )}

              {route && url && maxPage === 0 && (
                <p className="text-slate-500 text-sm mt-3">
                  No tap positions recorded at this screen width. Taps are grouped by the
                  width they happened at — if you tested on a desktop browser, narrow the
                  window below 480px (or use device emulation) so they land in the phone
                  bucket that matches this preview.
                </p>
              )}
            </section>

            {/* Onboarding funnel, what drove people to the paywall, share-to-save, Jobs */}
            <section className="lg:col-span-3 grid md:grid-cols-2 xl:grid-cols-4 gap-6">
              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                  Onboarding
                </h2>
                <p className="text-xs text-slate-500 mb-3">
                  The intro screens shown on first launch — where people finish or bail.
                </p>
                {onboardingFunnel.length === 0 ? (
                  <p className="text-slate-500 text-sm">No onboarding activity this day.</p>
                ) : (
                  <ul className="space-y-1">
                    {onboardingFunnel.map((f) => (
                      <li
                        key={f.label}
                        className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                      >
                        <span>{f.label}</span>
                        <span className="tabular-nums text-slate-300">
                          {f.count}
                          {f.pct !== null && (
                            <span className="text-slate-500 text-xs"> · {f.pct}%</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                  Paywall triggered by
                </h2>
                <p className="text-xs text-slate-500 mb-3">
                  Which locked feature someone was using right before hitting the paywall.
                </p>
                {paywallTriggers.length === 0 ? (
                  <p className="text-slate-500 text-sm">No paywall activity this day.</p>
                ) : (
                  <ul className="space-y-1">
                    {paywallTriggers.map((t) => (
                      <li
                        key={t.name}
                        className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                      >
                        <span className="font-mono">{t.name}</span>
                        <span className="tabular-nums text-slate-300">{t.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                  Share to save $3
                </h2>
                <p className="text-xs text-slate-500 mb-3">
                  Of the people offered the discount for sharing, how many actually did.
                </p>
                {shareFunnel.length === 0 ? (
                  <p className="text-slate-500 text-sm">No share offers shown this day.</p>
                ) : (
                  <ul className="space-y-1">
                    {shareFunnel.map((f) => (
                      <li
                        key={f.label}
                        className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                      >
                        <span>{f.label}</span>
                        <span className="tabular-nums text-slate-300">
                          {f.count}
                          {f.pct !== null && (
                            <span className="text-slate-500 text-xs"> · {f.pct}%</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                  Jobs
                </h2>
                <p className="text-xs text-slate-500 mb-3">
                  The job board — gated behind the same paywall as everything else.
                </p>
                {!jobsStats ? (
                  <p className="text-slate-500 text-sm">No Jobs activity this day.</p>
                ) : (
                  <ul className="space-y-1">
                    <li className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm">
                      <span>Page views</span>
                      <span className="tabular-nums text-slate-300">{jobsStats.views}</span>
                    </li>
                    <li className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm">
                      <span>Taps</span>
                      <span className="tabular-nums text-slate-300">{jobsStats.taps}</span>
                    </li>
                    <li className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm">
                      <span>→ Hit paywall</span>
                      <span className="tabular-nums text-slate-300">{jobsStats.paywallFromJobs}</span>
                    </li>
                  </ul>
                )}
              </div>
            </section>

            {/* Paywall funnel, reading depth, dead taps */}
            <section className="lg:col-span-3 grid md:grid-cols-3 gap-6">
              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                  Paywall funnel
                </h2>
                {funnel.length === 0 ? (
                  <p className="text-slate-500 text-sm">No paywall activity this day.</p>
                ) : (
                  <ul className="space-y-1">
                    {funnel.map((f) => (
                      <li
                        key={f.label}
                        className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                      >
                        <span>{f.label}</span>
                        <span className="tabular-nums text-slate-300">
                          {f.count}
                          {f.pct !== null && (
                            <span className="text-slate-500 text-xs"> · {f.pct}%</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                  Reading depth {route ? `· ${route}` : ''}
                </h2>
                {!route ? (
                  <p className="text-slate-500 text-sm">Select a screen.</p>
                ) : data.scroll.length === 0 ? (
                  <p className="text-slate-500 text-sm">No depth data for this screen.</p>
                ) : (
                  <ul className="space-y-1">
                    {['10', '25', '50', '75', '100'].map((b) => {
                      const hit = data.scroll.find((x) => x.name === b);
                      const count = hit?.count ?? 0;
                      const total = data.scroll.reduce((s2, x) => s2 + x.count, 0) || 1;
                      return (
                        <li key={b} className="bg-slate-900 px-3 py-2 rounded-lg text-sm">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-slate-300">{b === '10' ? '<25' : b}% read</span>
                            <span className="tabular-nums text-slate-400">{count}</span>
                          </div>
                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-sky-500"
                              style={{ width: `${Math.round((count / total) * 100)}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                  Dead taps
                </h2>
                <p className="text-xs text-slate-500 mb-3">
                  Taps that hit nothing interactive — often something that looks tappable
                  but isn&apos;t. Shown as grey rings on the screen.
                </p>
                {data.deadRoutes.length === 0 ? (
                  <p className="text-slate-500 text-sm">None recorded.</p>
                ) : (
                  <ul className="space-y-1">
                    {data.deadRoutes.map((d) => (
                      <li key={d.name}>
                        <button
                          onClick={() => setRoute(d.name)}
                          className="w-full flex items-center justify-between gap-3 bg-slate-900 hover:bg-slate-800 px-3 py-2 rounded-lg text-sm"
                        >
                          <span className="font-mono text-xs truncate">{d.name}</span>
                          <span className="tabular-nums text-slate-400">{d.count}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Searches that found nothing */}
            <section className="lg:col-span-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                Searches with no results
              </h2>
              <p className="text-xs text-slate-500 mb-3">
                What people looked for and didn&apos;t find — a direct list of content worth
                adding. Successful searches are not recorded.
              </p>
              {data.searchMisses.length === 0 ? (
                <p className="text-slate-500 text-sm">None recorded.</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {data.searchMisses.slice(0, 40).map((q) => (
                    <li
                      key={q.name}
                      className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full text-sm"
                    >
                      <span>{q.name}</span>
                      <span className="tabular-nums text-slate-500 text-xs">{q.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Journeys */}
            <section className="lg:col-span-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                Journeys
              </h2>
              <p className="text-xs text-slate-500 mb-3">
                The path each session took through the app, longest first.
              </p>
              {data.journeys.length === 0 ? (
                <p className="text-slate-500 text-sm">
                  No journeys yet. These are recorded from this deploy onward.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.journeys.slice(0, 20).map((j) => (
                    <li
                      key={j.session}
                      className="bg-slate-900 rounded-lg px-3 py-2.5 flex items-start gap-3"
                    >
                      <span className="text-[10px] font-mono text-slate-600 shrink-0 mt-1 w-14 truncate">
                        {j.session}
                      </span>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0">
                        {j.path.map((step, i) => (
                          <span key={i} className="flex items-center gap-1.5">
                            {i > 0 && <span className="text-slate-700">&rarr;</span>}
                            <button
                              onClick={() => setRoute(step)}
                              className="font-mono text-[11px] text-sky-300/80 hover:text-sky-300"
                            >
                              {step}
                            </button>
                          </span>
                        ))}
                      </div>
                      <span className="ml-auto text-[11px] text-slate-500 tabular-nums shrink-0">
                        {j.path.length}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Controls */}
            <section>
              <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-3">
                Controls tapped
              </h2>
              {!route ? (
                <p className="text-slate-500 text-sm">Select a screen.</p>
              ) : data.elements.length === 0 ? (
                <p className="text-slate-500 text-sm">No control data for this screen.</p>
              ) : (
                <ul className="space-y-1">
                  {data.elements.slice(0, 30).map((el) => (
                    <li
                      key={el.name}
                      className="flex items-center justify-between gap-3 bg-slate-900 px-3 py-2 rounded-lg text-sm"
                    >
                      <span className="truncate">{el.name}</span>
                      <span className="tabular-nums text-slate-400 shrink-0">{el.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
