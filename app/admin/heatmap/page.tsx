'use client';

import SuiteDashboard, { type SuiteAppId } from '@/components/admin/SuiteDashboard';
import { useCallback, useEffect, useRef, useState } from 'react';
import TrafficSources, { type Traffic } from './TrafficSources';
import ReferenceAll from './ReferenceAll';
import { buildReport, type InsightsForExport } from './exportReport';
import { todayLocalStr } from '@/lib/date';
import { FULL_PRICE, REGULAR_SALE_PRICE, salePriceOn } from '@/lib/sale';
import { net, STORE_CUT } from '@/lib/storeCut';
import MonthlyRevenueChart, { type MonthPoint } from '@/components/admin/MonthlyRevenueChart';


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
  androidtest: 'Android tests (test purchases and Google robots)',
  web: 'the website',
};
function surfaceLabel(surface: string): string {
  return SURFACE_LABELS[surface] ?? surface;
}

const STORE_NAMES: Record<string, string> = { ios: 'Apple', android: 'Google', iostest: 'Apple', androidtest: 'Google' };
const TEST_NOTE: Record<string, string> = { iostest: ' (sandbox, not real money)', androidtest: ' (test purchases, not real money)' };
const storeWho = (surface: string) => (STORE_NAMES[surface] ? `${STORE_NAMES[surface]}'s` : "the store's");
/** "$49.99 in sales, minus Google's 15%" */
function salesAfterCut(surface: string, gross: number): string {
  return `$${gross.toFixed(2)} in sales, minus ${storeWho(surface)} ${STORE_CUT * 100}%${TEST_NOTE[surface] ?? ''}`;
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
  sessionsByDay?: { day: string; sessions: number; views: number }[];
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
  searchMissWhere?: Pair[];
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

type SuiteChoice = 'sonobuddy' | SuiteAppId;
const SUITE: { id: SuiteChoice; label: string }[] = [
  { id: 'sonobuddy', label: 'SonoBuddy' },
  { id: 'prep', label: 'Registry Prep' },
  { id: 'ai', label: 'SonoBuddy AI' },
];
const SUITE_KEY = 'sb_analytics_app';

export default function HeatmapAdminPage() {
  // null until the saved token has been read, so the sign-in box doesn't flash on every page.
  const [token, setToken] = useState<string | null>(null);
  // Which app of the suite is shown. SonoBuddy uses this page's own data;
  // the others come from their own analytics through /api/suite.
  const [suiteApp, setSuiteApp] = useState<SuiteChoice>('sonobuddy');
  useEffect(() => {
    try { const v = localStorage.getItem(SUITE_KEY); if (v === 'prep' || v === 'ai') setSuiteApp(v); } catch { /* ignore */ }
  }, []);
  const pickSuite = (v: SuiteChoice) => { setSuiteApp(v); try { localStorage.setItem(SUITE_KEY, v); } catch { /* ignore */ } };
  const other = suiteApp !== 'sonobuddy';
  // What's typed in the sign-in box. Only checked when Sign in is pressed —
  // checking on every keystroke counted each partial entry as a wrong
  // attempt and tripped the lockout.
  const [draft, setDraft] = useState('');
  // iOS, not web, by default — purchases only ever happen in a native app
  // (StoreKit/Play Billing don't exist on the website), so every
  // revenue-relevant section (paywall funnel, price test, completed sales)
  // read as empty by default even on a day with a real sale, unless this was
  // flipped by hand.
  const [surface, setSurface] = useState('all');
  const [day, setDay] = useState(() => todayLocalStr());
  const [route, setRoute] = useState<string | null>(null);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showHeat, setShowHeat] = useState(true);
  // Show the screen as a free or Pro user saw it (lock badges, upsells).
  const [previewAs, setPreviewAs] = useState<'free' | 'pro'>('free');
  const [vw, setVw] = useState<string | null>(null);
  const [frameH, setFrameH] = useState(844);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  // Shrink the phone preview to the space available (narrow phones).
  const [fitScale, setFitScale] = useState(1);
  const fitObserver = useRef<ResizeObserver | null>(null);
  const fitRef = useCallback((el: HTMLDivElement | null) => {
    fitObserver.current?.disconnect();
    if (!el) return;
    const update = () => setFitScale(Math.min(1, el.clientWidth / PHONE_W));
    update();
    fitObserver.current = new ResizeObserver(update);
    fitObserver.current.observe(el);
  }, []);

  useEffect(() => {
    try {
      setToken(localStorage.getItem(TOKEN_KEY) || '');
    } catch { setToken(''); /* storage blocked */ }
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      // "All" has its own overview (ReferenceAll); this request still signs in
      // and checks the token, using the iPhone app's day data.
      const params = new URLSearchParams({ day, surface: surface === 'all' ? 'ios' : surface });
      if (route) params.set('route', route);
      if (vw) params.set('vw', vw);
      // Token goes in a header, never the query string — query strings leak
      // into server logs, browser history, and referrer headers.
      const res = await fetch(`${API}?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
        referrerPolicy: 'no-referrer',
      });
      if (res.status === 401 || res.status === 429) {
        // Back to the sign-in box. Forget a wrong token so it isn't retried on
        // every refresh; a lockout (429) is temporary, so a saved token stays.
        if (res.status === 401) { try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } }
        setToken('');
        setData(null);
        setInsights(null);
        setError(res.status === 429
          ? 'Too many attempts. Wait 15 minutes, then try again.'
          : 'That token didn’t work. Check it and try again.');
        return;
      }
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
    if (!token || surface === 'all') return;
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

  // Export: every surface's all-time data plus the selected day, as one
  // Markdown file to download and share for analysis.
  const [exporting, setExporting] = useState(false);
  // Pro perk: SonoBuddy AI offer codes, per store.
  type GiftStats = { left: number; claimed: number; soonestExpiry: string | null; latestExpiry: string | null };
  const [gifts, setGifts] = useState<{ ios: GiftStats; android: GiftStats } | null>(null);
  const [giftMsg, setGiftMsg] = useState<string | null>(null);
  const [giftForm, setGiftForm] = useState({ platform: 'ios', expires: '', holdBack: true });
  const [giftFile, setGiftFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const loadGifts = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/gift/admin/', { headers: { Authorization: `Bearer ${token}` }, referrerPolicy: 'no-referrer' });
      if (res.ok) setGifts(await res.json());
    } catch { /* shown as unknown */ }
  }, [token]);
  useEffect(() => { if (token) void loadGifts(); }, [loadGifts, token]);
  const uploadGifts = useCallback(async () => {
    if (!token || !giftFile || !giftForm.expires) { setGiftMsg('Pick the store, the expiry date and the code file.'); return; }
    setUploading(true);
    setGiftMsg(null);
    try {
      // App Store CSV: "CODE,redeem link" per line. Play CSV: one code per line
      // (a header line is skipped because it isn't code-shaped).
      const text = await giftFile.text();
      let codes = text.split(/\r?\n/).map((l) => l.split(',')[0].trim().replace(/^"|"$/g, '')).filter((c) => /^[A-Za-z0-9-]{6,40}$/.test(c));
      if (giftForm.holdBack) codes = codes.slice(1);
      const res = await fetch('/api/gift/admin/', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        referrerPolicy: 'no-referrer',
        body: JSON.stringify({ platform: giftForm.platform, expires: giftForm.expires, codes }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `Upload failed (${res.status})`);
      setGiftMsg(`Added ${body.added} codes${body.skipped ? ` (${body.skipped} already uploaded)` : ''}${giftForm.holdBack ? '. The first code in the file was held back for your own test.' : '.'}`);
      setGiftFile(null);
      await loadGifts();
    } catch (e) {
      setGiftMsg(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [token, giftFile, giftForm, loadGifts]);

  const exportReport = useCallback(async () => {
    if (!token) return;
    setExporting(true);
    try {
      const surfaces = ['ios', 'android', 'web'];
      const all: InsightsForExport[] = [];
      for (const sf of surfaces) {
        const res = await fetch(`${INSIGHTS_API}?surface=${sf}`, {
          headers: { Authorization: `Bearer ${token}` },
          referrerPolicy: 'no-referrer',
        });
        if (!res.ok) throw new Error(`Export failed (${res.status})`);
        const body = await res.json();
        if (body.dayCount > 0) all.push(body);
      }
      const md = buildReport(all, data);
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `sonobuddy-analytics-${todayLocalStr()}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) {
      setInsightsError(e instanceof Error ? e.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  }, [token, data]);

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
    // The screen finishes rendering after the frame's load event (access
    // check, data, images), so measure again as it settles. A height taken
    // too early cuts the screen short and misplaces heat further down.
    const measure = () => {
      try {
        const doc = frameRef.current?.contentDocument;
        const h = doc ? Math.max(doc.body?.scrollHeight ?? 0, doc.documentElement?.scrollHeight ?? 0) : 0;
        if (h && h > 200) setFrameH(Math.min(h, 12000));
      } catch {
        // Cross-origin would throw; same-origin here, so this is just defensive.
      }
    };
    measure();
    [400, 1200, 2500].forEach((ms) => setTimeout(measure, ms));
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
    ['$6.99 exit offer shown', 'paywall:exit-offer-shown'],
    ['  → tapped unlock', 'paywall:exit-offer-purchase'],
    ['  → declined', 'paywall:exit-offer-declined'],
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
    ['Screen 5', 'onboarding:screen-5'],
    ['Screen 6 (offer)', 'onboarding:screen-6'],
    ['  → tapped unlock', 'onboarding:offer-purchase'],
    ['  → saw $6.99 exit offer', 'onboarding:exit-offer-shown'],
    ['  → bought at $6.99', 'onboarding:exit-offer-purchase'],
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

  // Which detail panel is open (null = overview only).
  const [panel, setPanel] = useState<Panel | null>(null);
  // Revenue toggle: the all-time cards, or revenue month over month as a chart.
  const [revView, setRevView] = useState<'overview' | 'monthly'>('overview');
  const revenueByMonth: MonthPoint[] = (() => {
    const by = new Map<string, MonthPoint>();
    for (const d of insights?.purchasesByDay ?? []) {
      const m = d.day.slice(0, 7);
      const p = by.get(m) ?? { month: m, gross: 0, count: 0 };
      p.gross += d.full * FULL_PRICE + d.sale * salePriceOn(d.day);
      p.count += d.full + d.sale;
      by.set(m, p);
    }
    return Array.from(by.values());
  })();
  const purchaseCount = priceComparison.reduce((s, p) => s + p.count, 0);
  const revenue = priceComparison.reduce((s, p) => s + p.revenue, 0);
  const mom = insights?.monthOverMonth ?? null;
  const monthsAsc = insights ? [...insights.months].reverse().slice(-6) : [];
  const maxMonthViews = monthsAsc.reduce((m, x) => Math.max(m, x.views), 0);
  const paywallConv = (() => {
    const shown = allTimeFunnel[0]?.count ?? 0;
    const done = allTimeFunnel.find((f) => f.label.includes('completed'))?.count ?? 0;
    return shown ? Math.round((done / shown) * 1000) / 10 : null;
  })();
  const isStore = surface === 'ios' || surface === 'android';

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-slate-800">
      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-5 h-16 flex items-center gap-1.5 sm:gap-4">
          <button type="button" onClick={() => { pickSuite('sonobuddy'); window.scrollTo({ top: 0 }); }} aria-label="SonoBuddy analytics home"
            className="flex items-center gap-2.5 mr-auto min-w-0 rounded-xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" className="hidden min-[380px]:block w-7 h-7 sm:w-8 sm:h-8 rounded-[9px] sm:rounded-[10px] shrink-0" />
            <p className="hidden sm:block text-[17px] font-black tracking-tight whitespace-nowrap">
              <span className="text-slate-900">Sono</span><span className="text-sky-500">Buddy</span>
              <span className="hidden sm:inline text-slate-400 font-semibold"> Analytics</span>
            </p>
          </button>
          <select
            value={suiteApp}
            onChange={(e) => pickSuite(e.target.value as SuiteChoice)}
            aria-label="Which app"
            className="shrink-0 rounded-full border border-slate-200 bg-white pl-2.5 sm:pl-3 pr-1.5 sm:pr-2 py-1.5 text-[12px] sm:text-[13px] font-semibold text-slate-800 max-w-[118px] sm:max-w-[150px]"
          >
            {SUITE.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
          <a href="/admin/website/" className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 text-[12px] sm:text-[13px] font-semibold text-slate-700 hover:bg-slate-50">
            Website
          </a>
          <a href="/admin/email/" className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 text-[12px] sm:text-[13px] font-semibold text-slate-700 hover:bg-slate-50">Email</a>
          <a href="/admin/planner/" className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 text-[12px] sm:text-[13px] font-semibold text-slate-700 hover:bg-slate-50">
            Planner
          </a>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-5 py-6 sm:py-8">
        {token === null ? null : !token ? (
          <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 p-8 mt-10 shadow-sm">
            <h1 className="text-xl font-black text-slate-900 mb-1">Sign in</h1>
            <p className="text-sm text-slate-500 mb-4">Enter your access token.</p>
            <form
              onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setError(null); setToken(draft.trim()); } }}
            >
              <input
                type="password"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Access token"
                autoComplete="current-password"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-base mb-3"
              />
              <button
                type="submit"
                disabled={!draft.trim() || loading}
                className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold rounded-xl py-3 text-sm"
              >
                {loading ? 'Checking…' : 'Sign in'}
              </button>
            </form>
            {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
          </div>
        ) : other ? (
          <SuiteDashboard app={suiteApp as SuiteAppId} token={token} />
        ) : (
          <>
            {/* App title with its surfaces (same layout as the other apps' view) */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <h1 className="text-[22px] font-black tracking-tight text-slate-900 mr-auto">SonoBuddy</h1>
              <div className="hidden md:inline-flex rounded-full bg-white border border-slate-200 p-1">
                {SURFACES.map((sf) => (
                  <button
                    key={sf.id}
                    onClick={() => { setSurface(sf.id); setRoute(null); }}
                    className={`px-3 py-1.5 rounded-full text-[13px] font-semibold transition-colors ${surface === sf.id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    {sf.label}
                  </button>
                ))}
              </div>
              <select
                value={surface}
                onChange={(e) => { setSurface(e.target.value); setRoute(null); }}
                aria-label="App or website"
                className="md:hidden shrink-0 rounded-full border border-slate-200 bg-white pl-3 pr-2 py-1.5 text-sm font-semibold"
              >
                {SURFACES.map((sf) => <option key={sf.id} value={sf.id}>{sf.label}</option>)}
              </select>
              <button
                onClick={() => void exportReport()}
                disabled={exporting}
                title="Download a Markdown report of all data"
                className="shrink-0 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 font-semibold rounded-full px-4 py-1.5 text-[13px]"
              >
                {exporting ? 'Exporting…' : 'Export'}
              </button>
              <button
                onClick={() => { void load(); void loadInsights(); }}
                className="shrink-0 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-full px-4 py-1.5 text-[13px]"
              >
                {loading || insightsLoading ? 'Loading…' : 'Refresh'}
              </button>
            </div>
            {surface === 'all' ? (
              <ReferenceAll token={token} api={INSIGHTS_API} onPick={(sf) => { setSurface(sf); setRoute(null); }} />
            ) : (
            <>
            <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
              <div>
                <h2 className="text-[20px] font-black tracking-tight text-slate-900">Overview</h2>
                <p className="text-sm text-slate-500">
                  All time for {surfaceLabel(surface)}
                  {insights?.range ? ` · ${insights.range.from} – ${insights.range.to}` : ''}. Click any card for details.
                </p>
              </div>
              {insightsError && <p className="text-red-600 text-sm">{insightsError}</p>}
            </div>

            {/* ── All-time overview ─────────────────────────────────── */}
            {isStore && (
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-[13px] font-semibold text-slate-700">{revView === 'monthly' ? 'Revenue month over month' : 'All time'}</p>
                <div className="inline-flex rounded-full bg-white border border-slate-200 p-1" role="tablist" aria-label="Revenue view">
                  {([['overview', 'Overview'], ['monthly', 'Revenue by month']] as const).map(([id, l]) => (
                    <button key={id} role="tab" aria-selected={revView === id} onClick={() => setRevView(id)}
                      className={`px-3 py-1 rounded-full text-[12px] font-semibold ${revView === id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}>{l}</button>
                  ))}
                </div>
              </div>
            )}
            {isStore && revView === 'monthly' && (
              <div className="bg-white rounded-3xl border border-slate-200 p-5 mb-4">
                <MonthlyRevenueChart points={revenueByMonth} color="#0284C7" />
              </div>
            )}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <Card dark onOpen={isStore ? () => setPanel('purchases') : undefined}>
                <Label dark>You keep · all time</Label>
                <p className="text-[28px] sm:text-[34px] font-black tracking-tight tabular-nums mt-1">${net(revenue).toFixed(2)}</p>
                <p className="text-xs text-slate-400 mt-1">{salesAfterCut(surface, revenue)}</p>
              </Card>
              <Card onOpen={isStore ? () => setPanel('purchases') : undefined}>
                <Label>Purchases · all time</Label>
                <p className="text-[28px] sm:text-[34px] font-black tracking-tight tabular-nums text-slate-900 mt-1">{purchaseCount}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {isStore ? `${insights?.purchasesByDay?.length ?? 0} days with sales · view by day` : 'Purchases happen in the apps'}
                </p>
              </Card>
              <Card onOpen={() => setPanel('months')}>
                <Label>Sessions · {mom?.current.label ?? 'this month'}</Label>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-[28px] sm:text-[34px] font-black tracking-tight tabular-nums text-slate-900">{mom?.current.sessions ?? 0}</p>
                  <Delta pct={mom?.deltaPct?.sessions ?? null} />
                </div>
                <p className="text-xs text-slate-500 mt-1">{mom?.current.views ?? 0} views · {mom?.current.taps ?? 0} taps</p>
              </Card>
              <Card onOpen={() => setPanel('months')}>
                <Label>Views by month</Label>
                <div className="flex items-end gap-1.5 h-16 mt-3">
                  {monthsAsc.length === 0 ? <p className="text-xs text-slate-400">No data yet</p> : monthsAsc.map((m) => (
                    <div key={m.month} className="flex-1 flex flex-col items-center gap-1" title={`${m.label}: ${m.views} views`}>
                      <div className="w-full rounded-md bg-sky-500/85" style={{ height: `${maxMonthViews ? Math.max(6, (m.views / maxMonthViews) * 56) : 6}px` }} />
                      <span className="text-[10px] text-slate-400">{m.label.slice(0, 3)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-4 mb-10">
              <Card onOpen={() => setPanel('funnels')}>
                <Label>Paywall conversion</Label>
                <div className="flex items-baseline gap-2 mt-1">
                  <p className="text-[28px] sm:text-[34px] font-black tracking-tight tabular-nums text-slate-900">{paywallConv === null ? '—' : `${paywallConv}%`}</p>
                  <p className="text-xs text-slate-500">of paywall views bought</p>
                </div>
                <MiniFunnel rows={allTimeFunnel.filter((f) => !f.label.includes('restore') && !(f.label.includes('completed') && allTimeFunnel.indexOf(f) > 2))} />
              </Card>

              <Card onOpen={() => setPanel('traffic')}>
                <Label>Traffic sources · 30 days</Label>
                {!insights?.traffic ? (
                  <p className="text-sm text-slate-500 mt-3">Website only. Switch to <b>Website</b> to see where visitors come from.</p>
                ) : (
                  <MiniBars
                    rows={insights.traffic.last30.rows.slice(0, 5).map((r) => ({ name: r.source + (r.campaign ? ` · ${r.campaign}` : ''), count: r.visits }))}
                    empty="No visits recorded yet."
                  />
                )}
              </Card>

              <Card onOpen={() => setPanel('pages')}>
                <Label>Top pages · all time</Label>
                <MiniBars rows={(insights?.topPages ?? []).slice(0, 5)} mono empty="No taps recorded yet." />
              </Card>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 -mt-6 mb-10">
              <Card onOpen={() => setPanel('gifts')}>
                <Label>Pro gift codes · SonoBuddy AI</Label>
                {!gifts ? <p className="text-sm text-slate-500 mt-2">Loading…</p> : (
                  <div className="mt-2 space-y-1 text-sm">
                    {(['ios', 'android'] as const).map((p) => (
                      <p key={p} className="flex justify-between gap-3">
                        <span className="text-slate-500">{p === 'ios' ? 'App Store' : 'Google Play'}</span>
                        <span className={`tabular-nums font-semibold ${gifts[p].left < 50 ? 'text-amber-600' : 'text-slate-900'}`}>{gifts[p].left} left · {gifts[p].claimed} given</span>
                      </p>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* ── Selected day ──────────────────────────────────────── */}
            <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
              <div>
                <h2 className="text-[22px] font-black tracking-tight text-slate-900">Day</h2>
                <p className="text-sm text-slate-500">One day of {surfaceLabel(surface)}. Offline taps arrive when the app reconnects.</p>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="date"
                  value={day}
                  max={todayLocalStr()}
                  onChange={(e) => { if (e.target.value) { setDay(e.target.value); setRoute(null); setVw(null); } }}
                  className="flex-1 sm:flex-none bg-white border border-slate-200 rounded-full px-4 py-2 text-sm font-semibold"
                />
                {data && data.days.length > 0 && (
                  <select
                    value={data.days.includes(day) ? day : ''}
                    onChange={(e) => { if (e.target.value) { setDay(e.target.value); setRoute(null); setVw(null); } }}
                    className="bg-white border border-slate-200 rounded-full px-3 py-2 text-sm"
                    title="Days with data"
                  >
                    {!data.days.includes(day) && <option value="">Days with data</option>}
                    {data.days.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                )}
              </div>
            </div>

            {data && (data.futureDays?.length ?? 0) > 0 && (
              <div className="mb-4 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3 text-xs">
                <p className="text-amber-800 flex-1 min-w-[240px]">
                  {data.futureDays!.length} future date{data.futureDays!.length === 1 ? '' : 's'} ({data.futureDays!.join(', ')}) came from a device with its clock set ahead.
                </p>
                <button
                  onClick={() => void clearFutureDays(data.futureDays!)}
                  disabled={clearingFuture}
                  className="px-3 py-1.5 rounded-full border border-amber-300 text-amber-800 hover:bg-amber-100 disabled:opacity-50 font-semibold"
                >
                  {clearingFuture ? 'Clearing…' : 'Clear future dates'}
                </button>
              </div>
            )}

            {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

            {data && (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <Card><Label>Sessions</Label><Big>{data.sessionCount}</Big></Card>
                  <Card><Label>Screen views</Label><Big>{totalViews}</Big></Card>
                  <Card><Label>Taps</Label><Big>{totalTaps}</Big></Card>
                  <Card dark={!!todaySales && todaySales.count > 0}>
                    <Label dark={!!todaySales && todaySales.count > 0}>Sales · {day}</Label>
                    <Big>{todaySales?.count ?? 0}</Big>
                    <p className={`text-xs mt-1 ${todaySales && todaySales.count > 0 ? 'text-slate-400' : 'text-slate-500'}`}>${net(todaySales?.revenue ?? 0).toFixed(2)} after {storeWho(surface)} {STORE_CUT * 100}%{TEST_NOTE[surface] ?? ''}</p>
                  </Card>
                </div>

                <div className="grid lg:grid-cols-3 gap-4">
                  <Card onOpen={() => setPanel('heatmap')} className="lg:row-span-2">
                    <Label>Screens · tap heatmap</Label>
                    <p className="text-xs text-slate-500 mb-3">views / taps · click to see the heatmap</p>
                    {screenRows.length === 0 ? <p className="text-sm text-slate-500">Nothing recorded for this day.</p> : (
                      <ul className="space-y-1.5">
                        {screenRows.slice(0, 9).map((r) => (
                          <li key={r.name} className="flex items-center justify-between gap-3 text-sm">
                            <span className="font-mono text-xs truncate text-slate-700">{r.name}</span>
                            <span className="tabular-nums text-xs shrink-0"><span className="text-slate-900 font-semibold">{r.views}</span><span className="text-slate-300"> / </span><span className="text-slate-500">{r.taps}</span></span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>

                  <Card onOpen={() => setPanel('dayFunnels')}>
                    <Label>Paywall today</Label>
                    <MiniFunnel rows={funnel.filter((f) => !f.label.includes('restore') && !(f.label.includes('completed') && funnel.indexOf(f) > 2))} empty="No paywall activity this day." />
                    {paywallTriggers.length > 0 && (
                      <p className="text-xs text-slate-500 mt-3">Top trigger: <span className="font-semibold text-slate-700">{paywallTriggers[0].name}</span> ({paywallTriggers[0].count})</p>
                    )}
                  </Card>

                  <Card onOpen={() => setPanel('searches')}>
                    <Label>Searches with no results</Label>
                    {data.searchMisses.length === 0 ? <p className="text-sm text-slate-500 mt-2">None recorded.</p> : (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {missRows(data).slice(0, 10).map((m) => (
                          <span key={`${m.box}|${m.term}`} className="bg-slate-100 rounded-full pl-2.5 pr-1 py-1 text-xs text-slate-700 inline-flex items-center gap-1.5">
                            {m.term} <span className="text-slate-400">{m.count}</span>
                            {m.box && <span className="bg-white text-slate-500 rounded-full px-1.5 py-px text-[10px] font-semibold">{m.box}</span>}
                          </span>
                        ))}
                      </div>
                    )}
                  </Card>

                  <Card onOpen={() => setPanel('journeys')} className="lg:col-span-2">
                    <Label>Journeys</Label>
                    {data.journeys.length === 0 ? <p className="text-sm text-slate-500 mt-2">No journeys yet.</p> : (
                      <ul className="space-y-2 mt-3">
                        {data.journeys.slice(0, 3).map((j) => (
                          <li key={j.session} className="text-[11px] font-mono text-slate-600 truncate">
                            {j.path.join('  →  ')}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                </div>

                <div className="flex justify-end mt-6">
                  <button
                    onClick={reset}
                    disabled={resetting}
                    className="text-xs px-3 py-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    title="Delete all recorded data for this day and surface"
                  >
                    {resetting ? 'Clearing…' : `Clear ${day} (${surface})`}
                  </button>
                </div>
              </>
            )}
            </>
            )}
          </>
        )}
      </main>

      {/* ── Detail panels ─────────────────────────────────────────── */}
      <Drawer open={panel === 'purchases'} title="Purchases by day" onClose={() => setPanel(null)}>
        <p className="text-sm text-slate-500 mb-4">
          Compare with {surface === 'android' ? 'Play Console → Order management' : 'App Store Connect → Sales and Trends'}.
          If one was your own test purchase, “Move 1 to test” takes it out of the real numbers. It can be moved back from the {surface === 'android' ? 'Android test purchases' : 'iOS TestFlight'} view.
        </p>
        <Rows rows={priceComparison.map((p) => ({ name: p.label, value: `${p.count} · $${p.revenue.toFixed(2)}` }))} empty="No completed purchases yet." />
        <ul className="divide-y divide-slate-100 mt-5">
          {(insights?.purchasesByDay ?? []).flatMap((p) => ([
            ['full', 'Full price ($9.99)', p.full],
            ['sale', `Sale price ($${salePriceOn(p.day).toFixed(2)})`, p.sale],
          ] as const).filter(([, , n]) => n > 0).map(([kind, label, n]) => (
            <li key={`${p.day}:${kind}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-sm">
              <span className="tabular-nums text-slate-700 w-24">{p.day}</span>
              <span className="text-slate-500 flex-1 min-w-[140px]">{label}</span>
              <span className="tabular-nums font-bold text-slate-900 w-8 text-right">{n}</span>
              <button
                onClick={() => void movePurchase(p.day, kind)}
                disabled={moving !== null}
                className="text-xs font-semibold text-amber-700 border border-amber-300 hover:bg-amber-50 disabled:opacity-50 rounded-full px-3 py-1.5"
              >
                {moving === `${p.day}:${kind}` ? 'Moving…' : 'Move 1 to test'}
              </button>
            </li>
          )))}
        </ul>
      </Drawer>

      <Drawer open={panel === 'months'} title="Month over month" onClose={() => setPanel(null)}>
        <ul className="space-y-2">
          {(insights?.months ?? []).map((m, i) => (
            <li key={m.month} className={`rounded-2xl px-4 py-3 ${i === 0 ? 'bg-sky-50' : 'bg-slate-50'}`}>
              <p className="text-xs font-semibold text-slate-500 mb-1">{m.label}</p>
              <p className="text-sm text-slate-700 flex gap-5">
                <span><b className="text-slate-900">{m.views}</b> views</span>
                <span><b className="text-slate-900">{m.taps}</b> taps</span>
                <span><b className="text-slate-900">{m.sessions}</b> sessions</span>
              </p>
            </li>
          ))}
        </ul>
        {mom?.deltaPct && (
          <p className="text-sm mt-4 flex gap-4">
            {(['views', 'taps', 'sessions'] as const).map((k) => <span key={k} className="flex items-center gap-1">{k} <Delta pct={mom.deltaPct![k]} /></span>)}
          </p>
        )}
      </Drawer>

      <Drawer open={panel === 'funnels'} title="Funnels · all time" onClose={() => setPanel(null)}>
        <Section title="Paywall"><Rows rows={funnelRows(allTimeFunnel)} empty="No paywall activity yet." /></Section>
        <Section title="After tapping Unlock / Restore">
          <Rows rows={(insights?.named ?? []).filter((n) => n.name.startsWith('paywall:result:')).sort((a, b) => b.count - a.count).map((n) => ({ name: n.name.replace('paywall:result:', ''), value: n.count }))} empty="Recorded from the next app builds on." />
        </Section>
        <Section title="Price test"><Rows rows={priceComparison.map((p) => ({ name: p.label, value: `${p.count} · $${p.revenue.toFixed(2)}` }))} empty="No completed purchases yet." /></Section>
        <Section title="Share to save $3"><Rows rows={funnelRows(allTimeShareFunnel)} empty="No share offers yet." /></Section>
        <Section title="Onboarding"><Rows rows={funnelRows(allTimeOnboardingFunnel)} empty="No onboarding activity yet." /></Section>
      </Drawer>

      <Drawer open={panel === 'traffic'} title="Traffic sources" wide onClose={() => setPanel(null)}>
        <TrafficSources traffic={insights?.traffic} />
      </Drawer>

      <Drawer open={panel === 'gifts'} title="Pro gift codes" onClose={() => setPanel(null)}>
        <p className="text-sm text-slate-500 mb-4">
          One-time SonoBuddy AI Pro codes (1 month free) handed out to SonoBuddy Pro members, one per phone.
          Codes stop being given out 14 days before they expire.
        </p>
        <Rows rows={(['ios', 'android'] as const).map((p) => ({
          name: p === 'ios' ? 'App Store' : 'Google Play',
          value: gifts ? `${gifts[p].left} left · ${gifts[p].claimed} given${gifts[p].latestExpiry ? ` · expires ${gifts[p].soonestExpiry}${gifts[p].latestExpiry !== gifts[p].soonestExpiry ? `–${gifts[p].latestExpiry}` : ''}` : ''}` : '…',
        }))} />
        <Section title="Upload a batch">
          <div className="space-y-3 bg-white rounded-2xl border border-slate-200/80 p-4">
            <label className="block text-sm">
              <span className="text-slate-600">Store</span>
              <select value={giftForm.platform} onChange={(e) => setGiftForm({ ...giftForm, platform: e.target.value })} className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-base">
                <option value="ios">App Store (iPhone)</option>
                <option value="android">Google Play (Android)</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-slate-600">Codes expire on (as set in the store)</span>
              <input type="date" value={giftForm.expires} onChange={(e) => setGiftForm({ ...giftForm, expires: e.target.value })} className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-base" />
            </label>
            <label className="block text-sm">
              <span className="text-slate-600">Code file (CSV)</span>
              <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={(e) => setGiftFile(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm" />
            </label>
            <label className="flex items-start gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={giftForm.holdBack} onChange={(e) => setGiftForm({ ...giftForm, holdBack: e.target.checked })} className="mt-1" />
              Hold back the first code in the file for my own test redemption
            </label>
            <button onClick={() => void uploadGifts()} disabled={uploading} className="w-full bg-slate-900 text-white font-semibold rounded-xl py-3 text-sm disabled:opacity-50">
              {uploading ? 'Uploading…' : 'Upload codes'}
            </button>
            {giftMsg && <p className="text-sm text-slate-700">{giftMsg}</p>}
          </div>
        </Section>
      </Drawer>

      <Drawer open={panel === 'pages'} title="Pages · all time" onClose={() => setPanel(null)}>
        <Section title="Most tapped pages"><Rows mono rows={(insights?.topPages ?? []).map((p) => ({ name: p.name, value: p.count }))} empty="No taps yet." /></Section>
        <Section title="Most viewed articles"><Rows mono rows={(insights?.topArticles ?? []).map((p) => ({ name: p.name, value: p.count }))} empty="No article views yet." /></Section>
      </Drawer>

      <Drawer open={panel === 'dayFunnels'} title={`Paywall & onboarding · ${day}`} onClose={() => setPanel(null)}>
        <Section title="Paywall funnel"><Rows rows={funnelRows(funnel)} empty="No paywall activity this day." /></Section>
        <Section title="Paywall triggered by"><Rows mono rows={paywallTriggers.map((t) => ({ name: t.name, value: t.count }))} empty="No paywall activity this day." /></Section>
        <Section title="Share to save $3"><Rows rows={funnelRows(shareFunnel)} empty="No share offers this day." /></Section>
        <Section title="Onboarding"><Rows rows={funnelRows(onboardingFunnel)} empty="No onboarding this day." /></Section>
        <Section title="Jobs">
          <Rows rows={jobsStats ? [
            { name: 'Page views', value: jobsStats.views },
            { name: 'Taps', value: jobsStats.taps },
            { name: '→ Hit paywall', value: jobsStats.paywallFromJobs },
          ] : []} empty="No Jobs activity this day." />
        </Section>
      </Drawer>

      <Drawer open={panel === 'searches'} title={`Searches with no results · ${day}`} onClose={() => setPanel(null)}>
        <p className="text-sm text-slate-500 mb-4">
          What people looked for and didn&apos;t find, grouped by the search box they used. Often a misspelling
          (worth matching) or a topic worth adding.
        </p>
        {data && missRows(data).length === 0 && <p className="text-sm text-slate-500">None recorded.</p>}
        {data && Array.from(groupBy(missRows(data), (m) => m.box || 'Search box not recorded')).map(([box, rows]) => (
          <Section key={box} title={box}>
            <Rows rows={rows.map((m) => ({ name: m.term, value: m.count }))} />
          </Section>
        ))}
      </Drawer>

      <Drawer open={panel === 'journeys'} title={`Journeys · ${day}`} wide onClose={() => setPanel(null)}>
        <ul className="space-y-2">
          {(data?.journeys ?? []).slice(0, 40).map((j) => (
            <li key={j.session} className="bg-slate-50 rounded-xl px-3 py-2.5 flex items-start gap-3">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0">
                {j.path.map((step, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    {i > 0 && <span className="text-slate-300">&rarr;</span>}
                    <button onClick={() => { setRoute(step); setPanel('heatmap'); }} className="font-mono text-[11px] text-sky-700 hover:underline">{step}</button>
                  </span>
                ))}
              </div>
              <span className="ml-auto text-[11px] text-slate-400 tabular-nums shrink-0">{j.path.length}</span>
            </li>
          ))}
        </ul>
      </Drawer>

      <Drawer open={panel === 'heatmap'} title={`Tap heatmap · ${day}`} wide onClose={() => setPanel(null)}>
        {data && (
          <div className="grid grid-cols-1 xl:grid-cols-[240px_390px_minmax(220px,1fr)] gap-8 items-start [&>*]:min-w-0">
            {/* Screens */}
            <section>
              <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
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
                          route === r.name ? 'bg-sky-50 text-sky-700' : 'bg-slate-50 hover:bg-slate-100'
                        }`}
                      >
                        <span className="font-mono truncate text-xs">{r.name}</span>
                        <span className="tabular-nums text-xs shrink-0">
                          <span className="text-slate-800">{r.views}</span>
                          <span className="text-slate-400"> / </span>
                          <span className="text-slate-500">{r.taps}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-slate-400 mt-2">views / taps</p>
            </section>

            {/* The screen, with heat on top */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {route ? `Screen · ${route}` : 'Screen'}
                </h2>
                {route && (
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    {data.viewports.length > 0 && (
                      <select
                        value={data.vw}
                        onChange={(e) => setVw(e.target.value)}
                        title="Screen width the taps came from"
                        className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs"
                      >
                        {data.viewports.map((v) => (
                          <option key={v} value={v}>
                            {v === '480' ? 'Phone' : v === '768' ? 'Tablet' : `Desktop ${v}`}
                          </option>
                        ))}
                      </select>
                    )}
                    <div className="inline-flex rounded-full bg-slate-100 p-0.5" title="Show the screen as a free or Pro user saw it">
                      {(['free', 'pro'] as const).map((v) => (
                        <button
                          key={v}
                          onClick={() => setPreviewAs(v)}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${previewAs === v ? 'bg-slate-900 text-white' : 'text-slate-500'}`}
                        >
                          {v === 'free' ? 'Free' : 'Pro'}
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-500">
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
                // Scaled to fit the panel, so a phone narrower than the 390px
                // preview never has to scroll sideways. Heat scales with it.
                <div ref={fitRef} className="w-full max-w-[390px]" style={{ height: frameH * fitScale }}>
                <div
                  className="relative rounded-2xl overflow-hidden border border-slate-200 bg-white origin-top-left"
                  style={{ width: PHONE_W, transform: fitScale < 1 ? `scale(${fitScale})` : undefined }}
                >
                  <iframe
                    ref={frameRef}
                    key={`${url}:${previewAs}`}
                    src={`${url}?sbpreview=${previewAs}`}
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
                </div>
              )}
              {route && url && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-xs text-slate-500">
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
                    <span className="text-amber-600">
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
            <section className="space-y-6">
              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-3">Controls tapped</h2>
                {!route ? <p className="text-slate-500 text-sm">Select a screen.</p> : data.elements.length === 0 ? (
                  <p className="text-slate-500 text-sm">No control data for this screen.</p>
                ) : (
                  <Rows rows={data.elements.slice(0, 30).map((el) => ({ name: el.name, value: el.count }))} />
                )}
              </div>
              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-3">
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
                        <li key={b} className="bg-slate-50 px-3 py-2 rounded-lg text-sm">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-slate-700">{b === '10' ? '<25' : b}% read</span>
                            <span className="tabular-nums text-slate-500">{count}</span>
                          </div>
                          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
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
                <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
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
                          className="w-full flex items-center justify-between gap-3 bg-slate-50 hover:bg-slate-100 px-3 py-2 rounded-lg text-sm"
                        >
                          <span className="font-mono text-xs truncate">{d.name}</span>
                          <span className="tabular-nums text-slate-500">{d.count}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        )}
      </Drawer>
    </div>
  );
}

type Panel = 'purchases' | 'months' | 'funnels' | 'traffic' | 'pages' | 'dayFunnels' | 'searches' | 'journeys' | 'heatmap' | 'gifts';

const SURFACES = [
  { id: 'all', label: 'All' },
  { id: 'ios', label: 'iOS' },
  { id: 'android', label: 'Android' },
  { id: 'web', label: 'Website' },
  { id: 'iostest', label: 'iOS test' },
  { id: 'androidtest', label: 'Android test + robots' },
];

const SEARCH_BOXES: Record<string, string> = {
  '/home': 'Home search',
  '/measurements': 'Measurements',
  '/protocols': 'Protocols',
  '/calculators': 'Calculators',
  '/pathologies': 'Pathologies',
  '/articles': 'Articles',
  '/jobs': 'Jobs',
};

/**
 * No-result searches with the search box they came from. Days before the box
 * was recorded only have the term, so those show without a box.
 */
function missRows(d: { searchMisses: Pair[]; searchMissWhere?: Pair[] }) {
  const rows = (d.searchMissWhere ?? []).map((p) => {
    const i = p.name.indexOf('|');
    const path = p.name.slice(0, i);
    return { term: p.name.slice(i + 1), box: SEARCH_BOXES[path] ?? path, count: p.count };
  });
  // Whatever part of a term's count has no box recorded (searches from
  // before boxes were tracked) is kept, unlabeled, rather than dropped.
  for (const p of d.searchMisses) {
    const placed = rows.filter((r) => r.term === p.name).reduce((s, r) => s + r.count, 0);
    if (p.count > placed) rows.push({ term: p.name, box: '', count: p.count - placed });
  }
  return rows.sort((a, b) => b.count - a.count);
}

function groupBy<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const it of items) { const k = key(it); m.set(k, [...(m.get(k) ?? []), it]); }
  return m;
}

function funnelRows(rows: { label: string; count: number; pct: number | null }[]) {
  return rows.map((f) => ({ name: f.label, value: f.pct === null ? f.count : `${f.count} · ${f.pct}%` }));
}

function Card({ children, onOpen, dark, className = '' }: { children: React.ReactNode; onOpen?: () => void; dark?: boolean; className?: string }) {
  const base = `flex flex-col justify-start items-stretch text-left rounded-3xl p-4 sm:p-5 border min-w-0 transition-all ${dark ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200/80'} ${className}`;
  if (!onOpen) return <div className={base}>{children}</div>;
  return (
    <button type="button" onClick={onOpen} className={`${base} relative group hover:shadow-[0_10px_30px_-12px_rgba(15,23,42,0.25)] hover:-translate-y-0.5`}>
      <span className={`absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center text-sm transition-colors ${dark ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-sky-500 group-hover:text-white'}`} aria-hidden>↗</span>
      {children}
    </button>
  );
}

function Label({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return <p className={`text-[11px] font-semibold uppercase tracking-wide pr-8 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{children}</p>;
}

function Big({ children }: { children: React.ReactNode }) {
  return <p className="text-[26px] sm:text-[30px] font-black tracking-tight tabular-nums mt-1">{children}</p>;
}

function Delta({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-xs font-semibold text-slate-400">new</span>;
  const up = pct >= 0;
  return <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${up ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>{up ? '+' : ''}{pct}%</span>;
}

function MiniBars({ rows, mono, empty }: { rows: { name: string; count: number }[]; mono?: boolean; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-slate-500 mt-3">{empty}</p>;
  const max = rows.reduce((m, r) => Math.max(m, r.count), 0) || 1;
  return (
    <ul className="space-y-2.5 mt-3">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="flex items-center justify-between gap-3 text-sm mb-1">
            <span className={`truncate text-slate-700 ${mono ? 'font-mono text-xs' : 'font-medium'}`}>{r.name}</span>
            <span className="tabular-nums text-slate-900 font-semibold text-xs">{r.count}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full bg-sky-500" style={{ width: `${(r.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function MiniFunnel({ rows, empty = 'No activity yet.' }: { rows: { label: string; count: number; pct: number | null }[]; empty?: string }) {
  if (rows.length === 0) return <p className="text-sm text-slate-500 mt-2">{empty}</p>;
  const base = rows[0].count || 1;
  return (
    <ul className="space-y-2 mt-3">
      {rows.slice(0, 4).map((f, i) => (
        <li key={`${f.label}-${i}`} className="flex items-center gap-3">
          <span className="w-28 shrink-0 text-xs text-slate-600 truncate">{f.label.trim()}</span>
          <div className="flex-1 h-5 rounded-md bg-slate-100 overflow-hidden">
            <div className={`h-full rounded-md ${i === 0 ? 'bg-slate-900' : 'bg-sky-500'}`} style={{ width: `${Math.max(2, (f.count / base) * 100)}%` }} />
          </div>
          <span className="w-10 text-right text-xs tabular-nums font-semibold text-slate-900">{f.count}</span>
        </li>
      ))}
    </ul>
  );
}

function Rows({ rows, mono, empty = 'Nothing yet.' }: { rows: { name: string; value: string | number }[]; mono?: boolean; empty?: string }) {
  if (rows.length === 0) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden">
      {rows.map((r, i) => (
        <li key={`${r.name}-${i}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm bg-white">
          <span className={`truncate text-slate-700 ${mono ? 'font-mono text-xs' : ''}`}>{r.name}</span>
          <span className="tabular-nums text-slate-900 font-semibold shrink-0">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">{title}</h3>
      {children}
    </section>
  );
}

/** Slide-over panel for a card's full details. Esc or the backdrop closes it. */
function Drawer({ open, title, onClose, wide, children }: { open: boolean; title: string; onClose: () => void; wide?: boolean; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative h-full w-full ${wide ? 'max-w-6xl' : 'max-w-xl'} bg-[#F8FAFC] shadow-2xl flex flex-col drawer-in`}>
        <div className="flex items-center justify-between px-4 sm:px-6 h-16 border-b border-slate-200 bg-white shrink-0">
          <h2 className="text-lg font-black tracking-tight text-slate-900">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-lg">×</button>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
