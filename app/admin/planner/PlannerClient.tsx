'use client';

/**
 * Social content planner (owner-only). Plan posts on a calendar, then send
 * them to Buffer, which publishes them at the scheduled time. Same token as
 * the analytics dashboard; all data lives behind /api/social/*.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { countHashtags, limitHashtags, TIKTOK_MAX_TAGS } from '@/lib/social/hashtags';
import Link from 'next/link';
import {
  ArrowLeft, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Image as ImageIcon, LayoutGrid,
  Copy, Download, Loader2, Plus, Send, Share2, Sparkles, Trash2, Video, X,
  Undo2,
} from 'lucide-react';
import type { BufferChannel, PlannedMedia, PlannedPost, PlannerSettings, PostStatus } from '@/lib/social/types';
import type { PublishedPost } from '@/lib/social/blog';
import BlogView from './BlogView';
import SoundPanel from './SoundPanel';
import WeekSound from './WeekSound';
import { MonthPlan, TikTokList } from './MonthPlan';
import { undoPosted } from '@/lib/social/monthPlan';
import { APPS, FORMATS, GRID, SLOTS, type AppId, type Slot } from '@/lib/social/strategy';

const TOKEN_KEY = 'sb_analytics_token';
const TZ = 'America/New_York';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_STYLE: Record<PostStatus, { label: string; chip: string; dot: string }> = {
  idea: { label: 'Idea', chip: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  ready: { label: 'Ready', chip: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
  scheduled: { label: 'Scheduled', chip: 'bg-violet-50 text-violet-700', dot: 'bg-violet-500' },
  posted: { label: 'Posted', chip: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  failed: { label: 'Needs attention', chip: 'bg-red-50 text-red-700', dot: 'bg-red-500' },
};

/* ── Eastern-time helpers (activity data and planning use ET) ──────────── */
const etParts = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short',
});
function inET(d: Date) {
  const p = Object.fromEntries(etParts.formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute, dow: DAYS.indexOf(p.weekday) };
}
/** The instant when it's y-m-d h:min in Eastern time. */
function fromET(y: number, m: number, d: number, h: number, min = 0): Date {
  const guess = Date.UTC(y, m - 1, d, h, min);
  const p = inET(new Date(guess));
  const asIfUTC = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min);
  return new Date(guess - (asIfUTC - guess));
}
const dayKeyET = (d: Date) => { const p = inET(d); return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; };
const fmtHour = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const TIME_APPS = { sonobuddy: 'SonoBuddy', prep: 'Registry Prep', ai: 'SonoBuddy AI' } as const;
/** Posts saved before posts had an app/format: inferred from their series. */
const appOf = (p: PlannedPost): AppId => p.app ?? 'reference';
const formatOf = (p: PlannedPost): string | undefined =>
  p.format ?? (p.series === 'Notes' ? 'notes' : p.series === 'Group chat' ? 'chat' : p.series === 'Demo video' ? 'demo' : undefined);
/** Busiest weekday/hour between 7 AM and 10 PM, once there's enough activity to mean something. */
function peakOf(h: Record<string, number>) {
  const total = Object.values(h).reduce((a, b) => a + b, 0);
  if (total < 100) return null;
  let best: { dow: number; h: number; n: number } | null = null;
  for (const [k, n] of Object.entries(h)) {
    const [dow, hr] = k.split('-').map(Number);
    if (hr >= 7 && hr <= 22 && (!best || n > best.n)) best = { dow, h: hr, n };
  }
  return best;
}
const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET';

/** datetime-local value in ET for an ISO time, and back. */
const toInput = (iso: string | null) => {
  if (!iso) return '';
  const p = inET(new Date(iso));
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}T${String(p.h).padStart(2, '0')}:${String(p.min).padStart(2, '0')}`;
};
const fromInput = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(v);
  return m ? fromET(+m[1], +m[2], +m[3], +m[4], +m[5]).toISOString() : null;
};

export default function PlannerClient({ published }: { published: PublishedPost[] }) {
  // null until the saved token has been read, so the sign-in box doesn't flash on every page.
  const [token, setToken] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [posts, setPosts] = useState<PlannedPost[]>([]);
  const [settings, setSettings] = useState<PlannerSettings>({ defaultChannels: [], fallbackTime: '19:00' });
  const [buffer, setBuffer] = useState<{ connected: boolean; channels: BufferChannel[]; error?: string } | null>(null);
  // Activity by weekday/hour per app; the planner can use one app or all combined.
  const [appHours, setAppHours] = useState<Record<string, Record<string, number>>>({});
  const [timeSource, setTimeSource] = useState<'all' | 'sonobuddy' | 'prep' | 'ai'>('all');
  useEffect(() => { try { const v = localStorage.getItem('sb_planner_times'); if (v === 'sonobuddy' || v === 'prep' || v === 'ai') setTimeSource(v); } catch { /* ignore */ } }, []);
  const pickTimes = (v: 'all' | 'sonobuddy' | 'prep' | 'ai') => { setTimeSource(v); try { localStorage.setItem('sb_planner_times', v); } catch { /* ignore */ } };
  const hours = useMemo(() => {
    if (timeSource !== 'all') return appHours[timeSource] ?? {};
    const sum: Record<string, number> = {};
    for (const h of Object.values(appHours)) for (const k in h) sum[k] = (sum[k] ?? 0) + h[k];
    return sum;
  }, [appHours, timeSource]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'calendar' | 'library'>('calendar');
  const [area, setArea] = useState<'social' | 'blog'>('social');
  useEffect(() => { try { if (localStorage.getItem('sb_planner_area') === 'blog') setArea('blog'); } catch { /* ignore */ } }, []);
  // Back from "Connect Google": open the Blog tab and say how it went.
  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get('google');
    if (!g) return;
    setArea('blog');
    setToast(g === 'connected' ? 'Google connected. Search Console data is loading.' : 'Google sign-in didn’t finish. Try Connect Google again.');
    setTimeout(() => setToast(null), 5000);
    window.history.replaceState(null, '', window.location.pathname);
  }, []);
  const pickArea = (a: 'social' | 'blog') => { setArea(a); try { localStorage.setItem('sb_planner_area', a); } catch { /* ignore */ } };
  const [editing, setEditing] = useState<PlannedPost | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { try { setToken(localStorage.getItem(TOKEN_KEY) || ''); } catch { setToken(''); } }, []);

  const api = useCallback(async (path: string, init?: RequestInit) => {
    const res = await fetch(path, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
      referrerPolicy: 'no-referrer',
    });
    const body = await res.json().catch(() => ({}));
    // Wrong token: ask again. A temporary lockout (429) keeps it and shows the error.
    if (res.status === 401) {
      try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
      setToken('');
    }
    if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
    return body;
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [p, b, h] = await Promise.all([api('/api/social/posts/'), api('/api/social/buffer/'), api('/api/social/best-times/')]);
      setPosts(p.posts);
      setSettings(p.settings);
      setBuffer(b);
      setAppHours(h.apps || { sonobuddy: h.hours || {} });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [api, token]);
  useEffect(() => { void load(); }, [load]);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3500); };

  const savePost = useCallback(async (p: PlannedPost) => {
    const { post } = await api('/api/social/posts/', { method: 'POST', body: JSON.stringify({ post: p }) });
    setPosts((all) => [...all.filter((x) => x.id !== post.id), post]);
    return post as PlannedPost;
  }, [api]);

  const removePost = useCallback(async (id: string) => {
    await api(`/api/social/posts/?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    setPosts((all) => all.filter((x) => x.id !== id));
  }, [api]);

  const schedule = useCallback(async (p: PlannedPost) => {
    setBusy(p.id);
    try {
      const saved = await savePost(p);
      const { post } = await api('/api/social/schedule/', { method: 'POST', body: JSON.stringify({ id: saved.id }) });
      setPosts((all) => [...all.filter((x) => x.id !== post.id), post]);
      if (editing?.id === post.id) setEditing(post);
      flash(post.status === 'scheduled' ? `Scheduled in Buffer for ${fmtWhen(post.dueAt)}` : 'Buffer couldn’t schedule it. See the details in the post.');
      return post as PlannedPost;
    } catch (e) {
      flash(e instanceof Error ? e.message : 'Scheduling failed');
      return null;
    } finally {
      setBusy(null);
    }
  }, [api, savePost, editing]);

  /* ── Best times ── */
  const totalViews = Object.values(hours).reduce((a, b) => a + b, 0);
  const enoughData = totalViews >= 300;
  const fallbackHour = Number(settings.fallbackTime.split(':')[0]) || 19;
  const bestHourFor = useCallback((dow: number) => {
    if (!enoughData) return fallbackHour;
    let best = fallbackHour, max = -1;
    for (let h = 7; h <= 22; h++) { const n = hours[`${dow}-${h}`] ?? 0; if (n > max) { max = n; best = h; } }
    return best;
  }, [hours, enoughData, fallbackHour]);
  const topSlots = useMemo(() => Object.entries(hours)
    .map(([k, n]) => ({ dow: +k.split('-')[0], h: +k.split('-')[1], n }))
    .filter((s) => s.h >= 7 && s.h <= 22)
    .sort((a, b) => b.n - a.n).slice(0, 3), [hours]);
  const maxCell = Math.max(1, ...Object.values(hours));

  /* ── Plan ahead: give unplanned posts the next best slots ── */
  const [perWeek, setPerWeek] = useState(21);
  /** "3 a day": fill the next two weeks from the strategy grid, one post per app per day. */
  const planGrid = async () => {
    const pool = posts.filter((p) => (p.status === 'idea' || p.status === 'ready') && !p.dueAt).sort((a, b) => a.id.localeCompare(b.id));
    const hoursFor = (app: AppId) => appHours[app === 'reference' ? 'sonobuddy' : app] ?? {};
    const at = (app: AppId, slot: Slot, dow: number) => {
      const h = hoursFor(app), w = SLOTS[slot];
      const total = Object.values(h).reduce((a, b) => a + b, 0);
      if (total >= 300) {
        let best = -1, bh = w.from;
        for (let x = w.from; x <= w.to; x++) { const n = h[`${dow}-${x}`] ?? 0; if (n > best) { best = n; bh = x; } }
        return [bh, 0] as const;
      }
      const [hh, mm] = (dow === 0 || dow === 6 ? w.weekend : w.weekday).split(':').map(Number);
      return [hh, mm] as const;
    };
    setBusy('plan');
    let used = 0, briefs = 0;
    try {
      for (let i = 1; i <= 14; i++) {
        const day = new Date(Date.now() + i * 24 * 3600 * 1000);
        const d = inET(day), key = dayKeyET(day), row = GRID[d.dow];
        const onDay = posts.filter((p) => p.dueAt && dayKeyET(new Date(p.dueAt)) === key);
        // An empty brief only holds the slot until real content for it exists.
        const isBrief = (p: PlannedPost) => p.id.startsWith('brief-') && p.media.length === 0;
        for (const slot of ['morning', 'midday', 'evening'] as Slot[]) {
          const [app, fmts] = row[slot];
          if (onDay.some((p) => appOf(p) === app && !isBrief(p))) continue;   // this app already posts that day
          const brief = onDay.find((p) => appOf(p) === app && isBrief(p));
          const [hh, mm] = at(app, slot, d.dow);
          const dueAt = fromET(d.y, d.m, d.d, hh, mm).toISOString();
          const idx = fmts.map((f) => pool.findIndex((p) => appOf(p) === app && formatOf(p) === f)).find((k) => k >= 0);
          if (idx !== undefined) {
            const [p] = pool.splice(idx, 1);
            await savePost({ ...p, dueAt: brief?.dueAt ?? dueAt, status: 'ready' });
            if (brief) {
              await api(`/api/social/posts/?id=${encodeURIComponent(brief.id)}`, { method: 'DELETE' });
              setPosts((all) => all.filter((x) => x.id !== brief.id));
            }
            used++;
          } else {
            const f = fmts[0];
            const id = `brief-${key}-${slot}`;
            if (brief || posts.some((p) => p.id === id)) continue;
            await savePost({
              ...newPost(), id, app, format: f, dueAt, status: 'idea',
              title: `${FORMATS[f].label} · ${APPS[app].name}`, series: FORMATS[f].label,
              caption: `[Brief: ${FORMATS[f].brief}]\n\n${APPS[app].cta}\n\n${APPS[app].tags}`,
            });
            briefs++;
          }
        }
      }
      flash(`Planned 2 weeks: ${used} posts from your library, ${briefs} briefs to fill.`);
    } catch (e) {
      flash(e instanceof Error ? e.message : 'Planning failed');
    } finally {
      setBusy(null);
    }
  };

  /** Take everything not yet sent to Buffer off the calendar (posts go back to the library; empty briefs are removed). */
  const clearCalendar = async () => {
    const dated = posts.filter((p) => p.dueAt && (p.status === 'idea' || p.status === 'ready' || p.status === 'failed'));
    const kept = posts.filter((p) => p.dueAt && (p.status === 'scheduled' || p.status === 'posted')).length;
    if (!dated.length) { flash('The calendar has nothing to clear.'); return; }
    if (!confirm(`Clear ${dated.length} post${dated.length === 1 ? '' : 's'} from the calendar? They go back to your library.${kept ? ` ${kept} already sent to Buffer stay as they are.` : ''}`)) return;
    setBusy('clear');
    try {
      for (const p of dated) {
        if (p.id.startsWith('brief-') && p.media.length === 0) {
          await api(`/api/social/posts/?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' });
          setPosts((all) => all.filter((x) => x.id !== p.id));
        } else {
          await savePost({ ...p, dueAt: null, status: 'idea' });
        }
      }
      flash(`Cleared ${dated.length} posts.${kept ? ` ${kept} sent to Buffer were left; delete those in Buffer if needed.` : ''}`);
    } catch (e) {
      flash(e instanceof Error ? e.message : 'Clearing failed');
    } finally {
      setBusy(null);
    }
  };

  const planAhead = async () => {
    if (perWeek === 21) return planGrid();
    const unplanned = posts.filter((p) => (p.status === 'idea' || p.status === 'ready') && !p.dueAt);
    if (!unplanned.length) { flash('Every post already has a date.'); return; }
    // Alternate series so the feed mixes formats.
    const bySeries = new Map<string, PlannedPost[]>();
    for (const p of unplanned.sort((a, b) => a.id.localeCompare(b.id))) bySeries.set(p.series, [...(bySeries.get(p.series) ?? []), p]);
    const queue: PlannedPost[] = [];
    while (Array.from(bySeries.values()).some((l) => l.length)) for (const l of Array.from(bySeries.values())) { const x = l.shift(); if (x) queue.push(x); }
    // Posting days: the busiest weekdays in the data, or a default spread.
    const dayScore = (dow: number) => Array.from({ length: 24 }, (_, h) => hours[`${dow}-${h}`] ?? 0).reduce((a, b) => a + b, 0);
    const defaults: Record<number, number[]> = { 3: [1, 3, 5], 5: [1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
    const days = enoughData ? [0, 1, 2, 3, 4, 5, 6].sort((a, b) => dayScore(b) - dayScore(a)).slice(0, perWeek) : defaults[perWeek];
    const taken = new Set(posts.filter((p) => p.dueAt).map((p) => dayKeyET(new Date(p.dueAt!))));
    setBusy('plan');
    try {
      let cursor = new Date(Date.now() + 24 * 3600 * 1000);
      let assigned = 0;
      for (let i = 0; i < 400 && queue.length; i++, cursor = new Date(cursor.getTime() + 24 * 3600 * 1000)) {
        const p = inET(cursor);
        if (!days.includes(p.dow) || taken.has(dayKeyET(cursor))) continue;
        const when = fromET(p.y, p.m, p.d, bestHourFor(p.dow), 0);
        const post = queue.shift()!;
        await savePost({ ...post, dueAt: when.toISOString(), status: 'ready' });
        taken.add(dayKeyET(cursor));
        assigned++;
      }
      flash(`Planned ${assigned} posts. Review them, then send them to Buffer.`);
    } catch (e) {
      flash(e instanceof Error ? e.message : 'Planning failed');
    } finally {
      setBusy(null);
    }
  };

  const upcomingReady = posts.filter((p) => p.status === 'ready' && p.dueAt && Date.parse(p.dueAt) > Date.now() + 5 * 60 * 1000);
  const scheduleNextWeek = async () => {
    const weekOut = Date.now() + 8 * 24 * 3600 * 1000;
    const batch = upcomingReady.filter((p) => Date.parse(p.dueAt!) < weekOut).sort((a, b) => a.dueAt!.localeCompare(b.dueAt!));
    if (!batch.length) { flash('Nothing ready in the next 7 days.'); return; }
    let ok = 0;
    for (const p of batch) { const r = await schedule(p); if (r?.status === 'scheduled') ok++; }
    flash(`${ok} of ${batch.length} posts scheduled in Buffer.`);
  };

  /* ── Login ── */
  if (token === null) return <div className="min-h-screen bg-[#F3F5F8]" />;
  if (!token) {
    return (
      <div className="min-h-screen bg-[#F3F5F8] flex items-center justify-center px-4">
        <form
          className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
          onSubmit={(e) => { e.preventDefault(); const t = tokenInput.trim(); if (!t) return; setError(null); try { localStorage.setItem(TOKEN_KEY, t); } catch { /* ignore */ } setToken(t); }}
        >
          <p className="text-lg font-black tracking-tight"><span>Sono</span><span className="text-sky-500">Buddy</span> Planner</p>
          <p className="text-sm text-slate-500">Use the same access token as the analytics dashboard.</p>
          <input type="password" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Access token" autoComplete="current-password"
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-200" />
          <button className="w-full rounded-xl bg-slate-900 text-white font-semibold py-2.5 text-sm">Open planner</button>
          {error && <p className="text-red-600 text-sm">{error === 'Unauthorized' ? 'That token didn’t work. Check it and try again.' : error}</p>}
        </form>
      </div>
    );
  }

  const channelsById = new Map((buffer?.channels ?? []).map((c) => [c.id, c]));

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-slate-800">
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-5 h-16 flex items-center gap-3">
          <Link href="/admin/heatmap/" className="text-slate-400 hover:text-slate-700" aria-label="Back to analytics"><ArrowLeft size={18} /></Link>
          <Link href="/admin/heatmap/" className="text-[17px] font-black tracking-tight mr-auto whitespace-nowrap rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500">
            <span className="text-slate-900">Sono</span><span className="text-sky-500">Buddy</span>
            <span className="text-slate-400 font-semibold"> Planner</span>
          </Link>
          <div className="inline-flex rounded-full bg-slate-100 p-1">
            {(['social', 'blog'] as const).map((a) => (
              <button key={a} onClick={() => pickArea(a)}
                className={`px-3 py-1 rounded-full text-[13px] font-semibold ${area === a ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}>
                {a === 'social' ? 'Social' : 'Blog'}
              </button>
            ))}
          </div>
          {area === 'social' && <BufferChip buffer={buffer} />}
          {area === 'social' && (
            <button onClick={() => setEditing(newPost())} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-white text-[13px] font-semibold px-3.5 py-2">
              <Plus size={15} /> <span className="hidden sm:inline">New post</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-5 py-6 space-y-6">
        {area === 'blog' ? <BlogView token={token} published={published} /> : (<>
        {error && <p className="rounded-xl bg-red-50 text-red-700 text-sm px-4 py-3">{error}</p>}
        {buffer && !buffer.connected && <ConnectBuffer error={buffer.error} />}

        <div className="grid lg:grid-cols-3 gap-4">
          {/* Plan ahead */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 lg:col-span-2">
            <div className="flex items-center gap-2"><Sparkles size={16} className="text-sky-500" /><h2 className="font-bold text-slate-900">Plan ahead</h2></div>
            <p className="text-sm text-slate-500 mt-1">
              Gives every unplanned post a date at your best time, mixing formats. Then send the next week to Buffer in one go.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm text-slate-600">Posts per week</span>
              {[3, 5, 7, 21].map((n) => (
                <button key={n} onClick={() => setPerWeek(n)} className={`rounded-full px-3 py-1.5 text-sm font-semibold border ${perWeek === n ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>{n === 21 ? '3 a day' : n}</button>
              ))}
              <button onClick={planAhead} disabled={busy !== null} className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-sky-500 text-white text-sm font-semibold px-4 py-2 disabled:opacity-50">
                {busy === 'plan' ? <Loader2 size={15} className="animate-spin" /> : <CalendarDays size={15} />} Plan my posts
              </button>
              <button onClick={clearCalendar} disabled={busy !== null}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white text-slate-700 text-sm font-semibold px-4 py-2 disabled:opacity-50 hover:bg-slate-50">
                {busy === 'clear' ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} Clear calendar
              </button>
              <button onClick={scheduleNextWeek} disabled={busy !== null || !buffer?.connected || !upcomingReady.length}
                className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 text-white text-sm font-semibold px-4 py-2 disabled:opacity-40">
                <Send size={15} /> Send next 7 days to Buffer
              </button>
            </div>
            <Counts posts={posts} />
            <WeekSound token={token} posts={posts} savePost={savePost} flash={flash} />
            {buffer?.connected && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">Post to these accounts by default</p>
                <ChannelPicker channels={buffer.channels} value={settings.defaultChannels}
                  onChange={async (defaultChannels) => {
                    setSettings((s) => ({ ...s, defaultChannels }));
                    await api('/api/social/posts/', { method: 'POST', body: JSON.stringify({ settings: { defaultChannels } }) });
                  }} />
              </div>
            )}
          </section>

          {/* Best times */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center gap-2"><Clock size={16} className="text-sky-500" /><h2 className="font-bold text-slate-900">Best times to post</h2></div>
            <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Whose activity">
              {(['all', 'sonobuddy', 'prep', 'ai'] as const).filter((a) => a === 'all' || a in appHours).map((a) => (
                <button key={a} role="tab" aria-selected={timeSource === a} onClick={() => pickTimes(a)}
                  className={`rounded-full px-2.5 py-1 text-[12px] font-semibold border ${timeSource === a ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>
                  {a === 'all' ? 'All apps' : TIME_APPS[a]}
                </button>
              ))}
            </div>
            {Object.keys(appHours).length > 1 && (
              <ul className="mt-2 space-y-0.5 text-[12px] text-slate-500">
                {Object.entries(appHours).map(([a, h]) => {
                  const best = peakOf(h);
                  return <li key={a}><span className="font-semibold text-slate-700">{TIME_APPS[a as keyof typeof TIME_APPS]}</span> peak: {best ? `${DAYS[best.dow]} ${fmtHour(best.h)}` : 'not enough data yet'}</li>;
                })}
              </ul>
            )}
            {enoughData ? (
              <>
                <p className="text-sm text-slate-500 mt-1">When people use {timeSource === 'all' ? 'your apps' : TIME_APPS[timeSource]} most (Eastern time).</p>
                <ol className="mt-3 space-y-1.5">
                  {topSlots.map((s, i) => (
                    <li key={`${s.dow}-${s.h}`} className="flex items-center gap-2 text-sm">
                      <span className="w-5 text-slate-400 tabular-nums">{i + 1}</span>
                      <span className="font-semibold text-slate-900">{DAYS[s.dow]} {fmtHour(s.h)}</span>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="text-sm text-slate-500 mt-1">
                Collecting app activity by hour. Until there’s enough, posts are planned for {fmtHour(fallbackHour)} ET.
              </p>
            )}
            <TimeGrid hours={hours} maxCell={maxCell} onPlan={(dueAt) => setEditing({ ...newPost(), dueAt })} />
            <p className="mt-1.5 flex justify-between text-[10px] text-slate-400 pl-3"><span>7 AM</span><span>3 PM</span><span>10 PM</span></p>
          </section>
        </div>

        <MonthPlan posts={posts} hours={hours} channels={buffer?.channels ?? []} defaultChannels={settings.defaultChannels} disabled={busy !== null || loading}
          savePost={savePost} removePost={removePost} flash={flash} />
        <TikTokList posts={posts} channels={buffer?.channels ?? []} savePost={savePost} flash={flash} download={downloadMedia} fileName={fileName} />

        <div className="flex items-center gap-2">
          {([['calendar', 'Calendar', CalendarDays], ['library', 'All posts', LayoutGrid]] as const).map(([id, label, Icon]) => (
            <button key={id} onClick={() => setView(id)} className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${view === id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'}`}>
              <Icon size={14} /> {label}
            </button>
          ))}
          {loading && <Loader2 size={16} className="animate-spin text-slate-400 ml-2" />}
        </div>

        {view === 'calendar'
          ? <Calendar posts={posts} onOpen={setEditing} onNew={(dueAt) => setEditing({ ...newPost(), dueAt })} channelsById={channelsById}
              library={posts.filter((p) => !p.dueAt && (p.status === 'idea' || p.status === 'ready'))}
              onPick={async (p, dueAt) => { try { await savePost({ ...p, dueAt, status: 'ready' }); flash(`Added “${p.title}” at ${fmtWhen(dueAt)}`); } catch (e) { flash(e instanceof Error ? e.message : 'Could not add it'); } }} />
          : <Library posts={posts} onOpen={setEditing} />}
      </>)}
      </main>

      {editing && (
        <Editor
          token={token}
          key={editing.id}
          post={editing}
          channels={buffer?.channels ?? []}
          channelsById={channelsById}
          defaultChannels={settings.defaultChannels}
          connected={!!buffer?.connected}
          busy={busy === editing.id}
          onClose={() => setEditing(null)}
          onSave={async (p) => { try { await savePost(p); setEditing(null); flash('Saved'); } catch (e) { flash(e instanceof Error ? e.message : 'Save failed'); } }}
          onSchedule={schedule}
          onDelete={async (p) => {
            if (!confirm('Delete this post from the planner? If it’s already scheduled, also delete it in Buffer.')) return;
            await api(`/api/social/posts/?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' });
            setPosts((all) => all.filter((x) => x.id !== p.id));
            setEditing(null);
          }}
        />
      )}

      {toast && <div role="status" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-slate-900 text-white text-sm px-4 py-3 shadow-lg max-w-[90vw]">{toast}</div>}
    </div>
  );
}

function newPost(): PlannedPost {
  const now = new Date().toISOString();
  return { id: '', title: '', series: 'Other', caption: '', media: [], channels: [], dueAt: null, status: 'idea', createdAt: now, updatedAt: now };
}

function BufferChip({ buffer }: { buffer: { connected: boolean; channels: BufferChannel[] } | null }) {
  if (!buffer) return null;
  return buffer.connected ? (
    <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[12px] font-semibold px-3 py-1.5">
      <Check size={13} /> Buffer · {buffer.channels.length} account{buffer.channels.length === 1 ? '' : 's'}
    </span>
  ) : (
    <span className="hidden sm:inline-flex items-center rounded-full bg-amber-50 text-amber-700 text-[12px] font-semibold px-3 py-1.5">Buffer not connected</span>
  );
}

function ConnectBuffer({ error }: { error?: string }) {
  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
      <h2 className="font-bold text-slate-900">Connect Buffer to publish</h2>
      {error ? <p className="text-sm text-red-700 mt-1">{error}</p> : <p className="text-sm text-slate-600 mt-1">You can plan now. To publish, add your Buffer API key:</p>}
      <ol className="mt-2 text-sm text-slate-600 list-decimal pl-5 space-y-1">
        <li>In Buffer, open Settings → API and create a key.</li>
        <li>In Vercel, open the SonoBuddy project → Settings → Environment Variables and add <code className="text-[12px] bg-white px-1 rounded">BUFFER_API_KEY</code> for Production.</li>
        <li>Redeploy, then reload this page.</li>
      </ol>
    </section>
  );
}

function Counts({ posts }: { posts: PlannedPost[] }) {
  const n = (s: PostStatus) => posts.filter((p) => p.status === s).length;
  const unplanned = posts.filter((p) => !p.dueAt && (p.status === 'idea' || p.status === 'ready')).length;
  return (
    <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2">
      {[['Unplanned', unplanned], ['Ready', n('ready')], ['Scheduled', n('scheduled')], ['Posted', n('posted')], ['Needs attention', n('failed')]].map(([label, v]) => (
        <div key={label} className="rounded-xl bg-slate-50 px-3 py-2">
          <p className="text-[11px] text-slate-500">{label}</p>
          <p className="text-xl font-black tabular-nums text-slate-900">{v}</p>
        </div>
      ))}
    </div>
  );
}

function Thumb({ post, className = '' }: { post: PlannedPost; className?: string }) {
  const m = post.media[0];
  if (!m) return <div className={`bg-slate-100 flex items-center justify-center text-slate-300 ${className}`}><ImageIcon size={18} /></div>;
  return m.type === 'video' ? (
    <div className={`relative bg-slate-900 ${className}`}>
      <video src={`${m.url}#t=2`} muted playsInline preload="metadata" className="w-full h-full object-cover" />
      <Video size={14} className="absolute bottom-1 right-1 text-white drop-shadow" />
    </div>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={m.url} alt="" loading="lazy" className={`object-cover object-top ${className}`} />
  );
}

function StatusChip({ status }: { status: PostStatus }) {
  const s = STATUS_STYLE[status];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.chip}`}><span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />{s.label}</span>;
}

const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });

function Calendar({ posts, onOpen, onNew, channelsById, library, onPick }: {
  posts: PlannedPost[]; onOpen: (p: PlannedPost) => void; onNew: (dueAt: string) => void; channelsById: Map<string, BufferChannel>;
  library: PlannedPost[]; onPick: (p: PlannedPost, dueAt: string) => Promise<void>;
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [openDay, setOpenDay] = useState<string | null>(null);
  // Four weeks starting this week's Sunday (ET), shifted by whole weeks.
  const start = useMemo(() => {
    const t = inET(new Date());
    return fromET(t.y, t.m, t.d - t.dow + weekOffset * 7, 12);
  }, [weekOffset]);
  const days = Array.from({ length: 28 }, (_, i) => new Date(start.getTime() + i * 24 * 3600 * 1000));
  const byDay = new Map<string, PlannedPost[]>();
  for (const p of posts) if (p.dueAt) { const k = dayKeyET(new Date(p.dueAt)); byDay.set(k, [...(byDay.get(k) ?? []), p]); }
  byDay.forEach((l) => l.sort((a, b) => a.dueAt!.localeCompare(b.dueAt!)));
  const today = dayKeyET(new Date());
  const label = (d: Date) => d.toLocaleDateString('en-US', { timeZone: TZ, month: 'short', day: 'numeric' });
  const SHOW = 3;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
      <div className="flex items-center justify-between mb-3 px-1">
        <p className="font-bold text-slate-900">{label(days[0])} – {label(days[27])}</p>
        <div className="flex gap-1">
          <button onClick={() => setWeekOffset((w) => w - 4)} className="p-1.5 rounded-lg hover:bg-slate-100" aria-label="Previous 4 weeks"><ChevronLeft size={18} /></button>
          <button onClick={() => setWeekOffset(0)} className="px-2.5 py-1 rounded-lg text-sm font-semibold hover:bg-slate-100">Today</button>
          <button onClick={() => setWeekOffset((w) => w + 4)} className="p-1.5 rounded-lg hover:bg-slate-100" aria-label="Next 4 weeks"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="hidden md:grid grid-cols-7 gap-px text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
        {DAYS.map((d) => <span key={d} className="px-2">{d}</span>)}
      </div>
      <div className="grid md:grid-cols-7 gap-2">
        {days.map((d) => {
          const k = dayKeyET(d);
          const list = byDay.get(k) ?? [];
          return (
            <div key={k} role="button" tabIndex={0} aria-label={`${label(d)}: ${list.length} post${list.length === 1 ? '' : 's'}`}
              onClick={() => setOpenDay(k)} onKeyDown={(e) => { if (e.key === 'Enter') setOpenDay(k); }}
              className={`rounded-xl border min-h-[116px] p-1.5 cursor-pointer hover:border-sky-300 ${k === today ? 'border-sky-300 bg-sky-50/40' : 'border-slate-100'} ${list.length === 0 ? 'hidden md:block' : ''}`}>
              <p className={`flex items-center justify-between text-[12px] font-semibold px-1 ${k === today ? 'text-sky-600' : 'text-slate-500'}`}>
                <span><span className="md:hidden">{DAYS[inET(d).dow]} </span>{label(d)}</span>
                {list.length > 1 && <span className="rounded-full bg-slate-100 text-slate-600 px-1.5 text-[11px] tabular-nums">{list.length}</span>}
              </p>
              <div className="mt-1 space-y-1">
                {list.slice(0, SHOW).map((p) => (
                  <button key={p.id} onClick={(e) => { e.stopPropagation(); onOpen(p); }} className="w-full flex items-center gap-2 rounded-lg p-1 hover:bg-slate-50 text-left">
                    <Thumb post={p} className="w-7 h-11 rounded-md shrink-0" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                        <span className={`inline-block w-1.5 h-1.5 rounded-full ${APPS[appOf(p)].dot}`} title={APPS[appOf(p)].name} />{fmtTime(p.dueAt!)}
                        {p.status !== 'ready' && <span className={`ml-auto rounded-full px-1 text-[10px] ${STATUS_STYLE[p.status].chip}`}>{STATUS_STYLE[p.status].label}</span>}
                      </span>
                      <span className="block text-[12px] font-semibold text-slate-800 leading-tight line-clamp-2">{p.title}</span>
                    </span>
                  </button>
                ))}
                {list.length > SHOW && <p className="text-[12px] font-semibold text-sky-600 px-1">+{list.length - SHOW} more</p>}
              </div>
            </div>
          );
        })}
      </div>
      {posts.every((p) => !p.dueAt) && <p className="text-sm text-slate-500 px-1 pt-3">Nothing on the calendar yet. Use “Plan my posts” or open a post to give it a date.</p>}

      {openDay && (
        <DayPanel
          dayKey={openDay}
          posts={byDay.get(openDay) ?? []}
          channelsById={channelsById}
          library={library}
          onPick={onPick}
          onClose={() => setOpenDay(null)}
          onOpen={(p) => { setOpenDay(null); onOpen(p); }}
          onNew={() => {
            const [y, m, dd] = openDay.split('-').map(Number);
            setOpenDay(null);
            onNew(fromET(y, m, dd, 19, 0).toISOString());
          }}
        />
      )}
    </section>
  );
}

/** Everything scheduled on one day, in time order. */
function DayPanel({ dayKey, posts, channelsById, library, onPick, onClose, onOpen, onNew }: {
  dayKey: string; posts: PlannedPost[]; channelsById: Map<string, BufferChannel>;
  library: PlannedPost[]; onPick: (p: PlannedPost, dueAt: string) => Promise<void>;
  onClose: () => void; onOpen: (p: PlannedPost) => void; onNew: () => void;
}) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const weekend = [0, 6].includes(new Date(Date.UTC(y, m - 1, d)).getUTCDay());
  const [slot, setSlot] = useState<Slot>('evening');
  const [time, setTime] = useState(SLOTS.evening.weekday);
  const [pickApp, setPickApp] = useState<AppId | 'all'>('all');
  const [picking, setPicking] = useState<string | null>(null);
  const choose = (sl: Slot) => { setSlot(sl); setTime(weekend ? SLOTS[sl].weekend : SLOTS[sl].weekday); };
  const choices = library.filter((p) => pickApp === 'all' || appOf(p) === pickApp)
    .sort((a, b) => Number(isNew(b)) - Number(isNew(a)) || Number(b.media.length > 0) - Number(a.media.length > 0) || a.title.localeCompare(b.title));
  const title = fromET(y, m, d, 12).toLocaleDateString('en-US', { timeZone: TZ, weekday: 'long', month: 'long', day: 'numeric' });
  return (
    <div className="fixed inset-0 z-40 bg-slate-900/40 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div role="dialog" aria-label={`Posts on ${title}`} onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[85vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl">
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 h-14 flex items-center gap-3">
          <p className="font-bold text-slate-900 mr-auto">{title}</p>
          <span className="text-[13px] text-slate-500">{posts.length} post{posts.length === 1 ? '' : 's'}</span>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100"><X size={18} /></button>
        </div>
        <ol className="p-3 space-y-2">
          {posts.length === 0 && <li className="text-sm text-slate-500 px-2 py-4">Nothing scheduled this day yet.</li>}
          {posts.map((p) => {
            const accounts = (p.channels.length ? p.channels : Object.keys(p.buffer ?? {}).filter((k) => k !== '_all'))
              .map((id) => channelsById.get(id)?.name).filter(Boolean).join(', ');
            return (
              <li key={p.id}>
                <button onClick={() => onOpen(p)} className="w-full flex items-center gap-3 rounded-2xl border border-slate-200 p-2.5 hover:bg-slate-50 text-left">
                  <Thumb post={p} className="w-12 h-20 rounded-lg shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-black tabular-nums text-slate-900">{fmtTime(p.dueAt!)} <span className="text-[12px] font-semibold text-slate-400">ET</span></span>
                    <span className="block text-[14px] font-semibold text-slate-800 leading-snug truncate">{p.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${APPS[appOf(p)].chip}`}>{APPS[appOf(p)].name}</span>
                      <StatusChip status={p.status} />
                      <span className="text-[12px] text-slate-500">{FORMATS[formatOf(p) ?? '']?.label ?? p.series}</span>
                      {accounts && <span className="text-[12px] text-slate-500 truncate">· {accounts}</span>}
                    </span>
                  </span>
                  <ChevronRight size={18} className="text-slate-300 shrink-0" />
                </button>
              </li>
            );
          })}
        </ol>
        <div className="px-3 pb-4 border-t border-slate-100 pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 px-1">Pick from your library</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
            {(['morning', 'midday', 'evening'] as Slot[]).map((sl) => (
              <button key={sl} onClick={() => choose(sl)}
                className={`rounded-full px-2.5 py-1 text-[12px] font-semibold border ${slot === sl ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>{SLOTS[sl].label}</button>
            ))}
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time (Eastern)" className="rounded-full border border-slate-200 px-2.5 py-1 text-[12px]" />
            <span className="text-[12px] text-slate-400">ET</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 px-1">
            {(['all', 'reference', 'prep', 'ai'] as const).map((a) => (
              <button key={a} onClick={() => setPickApp(a)}
                className={`rounded-full px-2.5 py-1 text-[12px] font-semibold border ${pickApp === a ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-200 text-slate-600'}`}>{a === 'all' ? 'All apps' : APPS[a].name}</button>
            ))}
          </div>
          {choices.length === 0 ? <p className="text-sm text-slate-500 px-1 py-3">Nothing unplanned in your library{pickApp !== 'all' ? ' for this app' : ''}.</p> : (
            <ul className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[38vh] overflow-y-auto pr-1">
              {choices.map((p) => (
                <li key={p.id}>
                  <button disabled={!!picking} onClick={async () => {
                    const [hh, mm] = (time || '20:00').split(':').map(Number);
                    setPicking(p.id);
                    await onPick(p, fromET(y, m, d, hh, mm).toISOString());
                    setPicking(null);
                  }} className="w-full text-left rounded-xl border border-slate-200 overflow-hidden hover:border-sky-400 disabled:opacity-50">
                    <Thumb post={p} className="w-full aspect-[9/16]" />
                    <span className="block px-1.5 py-1">
                      <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${APPS[appOf(p)].dot}`} />
                      <span className="text-[11px] font-semibold text-slate-700 leading-tight line-clamp-2">{picking === p.id ? 'Adding…' : p.title}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button onClick={onNew} className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border border-dashed border-slate-300 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <Plus size={15} /> Or start a new post on this day
          </button>
        </div>
      </div>
    </div>
  );
}

/** Loaded in the last week and not planned yet: listed first, with a "New" tag. */
const isNew = (p: PlannedPost) =>
  !p.dueAt && (p.status === 'idea' || p.status === 'ready') && Date.now() - Date.parse(p.createdAt) < 7 * 86400000;

function Library({ posts, onOpen }: { posts: PlannedPost[]; onOpen: (p: PlannedPost) => void }) {
  const [status, setStatus] = useState<PostStatus | 'all'>('all');
  const [series, setSeries] = useState('all');
  const [app, setApp] = useState<AppId | 'all'>('all');
  const allSeries = Array.from(new Set(posts.map((p) => p.series))).sort();
  const list = posts
    .filter((p) => (status === 'all' || p.status === status) && (series === 'all' || p.series === series) && (app === 'all' || appOf(p) === app))
    .sort((a, b) => Number(isNew(b)) - Number(isNew(a))
      || (a.dueAt ?? '9').localeCompare(b.dueAt ?? '9')
      // No date yet: newest first.
      || (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || a.id.localeCompare(b.id));
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select value={status} onChange={(e) => setStatus(e.target.value as PostStatus | 'all')} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm">
          <option value="all">All statuses</option>
          {(Object.keys(STATUS_STYLE) as PostStatus[]).map((s) => <option key={s} value={s}>{STATUS_STYLE[s].label}</option>)}
        </select>
        <select value={app} onChange={(e) => setApp(e.target.value as AppId | 'all')} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm">
          <option value="all">All apps</option>
          {(Object.keys(APPS) as AppId[]).map((a) => <option key={a} value={a}>{APPS[a].name}</option>)}
        </select>
        <select value={series} onChange={(e) => setSeries(e.target.value)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm">
          <option value="all">All formats</option>
          {allSeries.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="text-sm text-slate-500 self-center">{list.length} posts</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {list.map((p) => (
          <button key={p.id} onClick={() => onOpen(p)} className="text-left bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
            <Thumb post={p} className="w-full aspect-[9/16]" />
            <div className="p-2.5 space-y-1">
              <span className="flex flex-wrap items-center gap-1">
                <StatusChip status={p.status} />
                {isNew(p) && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">New</span>}
              </span>
              <p className="text-[13px] font-semibold text-slate-900 leading-tight line-clamp-2">{p.title}</p>
              <p className="text-[11px] text-slate-500">{p.dueAt ? fmtWhen(p.dueAt) : p.series}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function ChannelPicker({ channels, value, onChange }: { channels: BufferChannel[]; value: string[]; onChange: (v: string[]) => void }) {
  if (!channels.length) return <p className="text-sm text-slate-500">No accounts connected in Buffer yet.</p>;
  const hasYouTube = channels.some((c) => c.service === 'youtube');
  return (
    <div className="flex flex-wrap gap-2 items-center">
      {!hasYouTube && (
        <a href="https://publish.buffer.com/channels/connect" target="_blank" rel="noopener noreferrer"
          className="order-last inline-flex items-center gap-1.5 rounded-full border border-dashed border-red-300 text-red-600 px-3 py-1.5 text-[12px] font-semibold hover:bg-red-50">
          + Connect YouTube in Buffer
        </a>
      )}
      {channels.map((c) => {
        const on = value.includes(c.id);
        return (
          <button key={c.id} type="button" onClick={() => onChange(on ? value.filter((x) => x !== c.id) : [...value, c.id])}
            className={`inline-flex items-center gap-2 rounded-full border pl-1 pr-3 py-1 text-[13px] font-semibold ${on ? 'border-sky-400 bg-sky-50 text-sky-800' : 'border-slate-200 text-slate-600'}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.avatar ? <img src={c.avatar} alt="" className="w-6 h-6 rounded-full" /> : <span className="w-6 h-6 rounded-full bg-slate-200" />}
            {c.name} <span className="text-slate-400 font-normal capitalize">{c.service}</span>
            {on && <Check size={13} />}
          </button>
        );
      })}
    </div>
  );
}

function Editor(p: {
  token: string;
  post: PlannedPost; channels: BufferChannel[]; channelsById: Map<string, BufferChannel>; defaultChannels: string[]; connected: boolean; busy: boolean;
  onClose: () => void; onSave: (p: PlannedPost) => void; onSchedule: (p: PlannedPost) => void; onDelete: (p: PlannedPost) => void;
}) {
  const [d, setD] = useState<PlannedPost>(p.post);
  const [mediaUrl, setMediaUrl] = useState('');
  const set = (patch: Partial<PlannedPost>) => setD((x) => ({ ...x, ...patch }));
  const isNew = !p.post.id;
  const results = Object.entries(d.buffer ?? {});
  const willUse = d.channels.length ? d.channels : p.defaultChannels;
  const locked = d.status === 'scheduled' || d.status === 'posted';
  // Videos never go out silent: they need music or a voiceover mixed in first.
  const needsSound = (d.sourceMedia ?? d.media).some((m) => m.type === 'video') && !d.audio?.renderedAt;

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/40 flex justify-end" onClick={p.onClose}>
      <div className="w-full max-w-2xl h-full bg-white overflow-y-auto" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit post">
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 h-14 flex items-center gap-3 z-10">
          <p className="font-bold text-slate-900 mr-auto truncate">{isNew ? 'New post' : d.title}</p>
          <StatusChip status={d.status} />
          <button onClick={p.onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="p-5 grid sm:grid-cols-[180px_1fr] gap-5">
          <div className="space-y-2">
            {d.media.length ? d.media.map((m, i) => (
              <div key={i} className="relative">
                {m.type === 'video'
                  ? <video src={m.url} controls playsInline className="w-full rounded-xl bg-slate-900 aspect-[9/16]" />
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img src={m.url} alt="" className="w-full rounded-xl border border-slate-200" />}
                {!locked && <button onClick={() => set({ media: d.media.filter((_, j) => j !== i) })} className="absolute top-1.5 right-1.5 bg-white/90 rounded-full p-1" aria-label="Remove media"><X size={14} /></button>}
                <button onClick={() => void downloadMedia(m, fileName(d, m, i))}
                  className="mt-1 w-full inline-flex items-center justify-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 py-1.5 text-[12px] font-semibold text-slate-700">
                  <Download size={13} /> Download {m.type === 'video' ? 'video' : 'image'}
                </button>
              </div>
            )) : <div className="aspect-[9/16] rounded-xl bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-slate-300"><ImageIcon size={22} /></div>}
            {!locked && (
              <div className="flex gap-1">
                <input value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="Image or video URL" className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[12px]" />
                <button onClick={() => { const u = mediaUrl.trim(); if (!/^(https:\/\/|\/)/.test(u)) return; set({ media: [...d.media, { url: u, type: /\.(mp4|mov|m4v|webm)(\?|$)/i.test(u) ? 'video' : 'image' }] }); setMediaUrl(''); }}
                  className="rounded-lg bg-slate-100 px-2 text-[12px] font-semibold">Add</button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Name (only you see this)</span>
              <input value={d.title} onChange={(e) => set({ title: e.target.value })} disabled={locked} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">App</span>
                <select value={appOf(d)} disabled={locked} onChange={(e) => set({ app: e.target.value as AppId })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white disabled:bg-slate-50">
                  {(Object.keys(APPS) as AppId[]).map((a) => <option key={a} value={a}>{APPS[a].name}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Format</span>
                <select value={formatOf(d) ?? ''} disabled={locked} onChange={(e) => set({ format: e.target.value || undefined, series: FORMATS[e.target.value]?.label ?? d.series })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white disabled:bg-slate-50">
                  <option value="">Other</option>
                  {Object.entries(FORMATS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
                </select>
              </label>
            </div>
            {d.id.startsWith('brief-') && d.media.length === 0 && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                This is a brief from the weekly plan. Ask Claude for this {FORMATS[formatOf(d) ?? '']?.label.toLowerCase() ?? 'post'} and it will be added here, or add your own image or video on the left.
              </p>
            )}
            <label className="block">
              <span className="flex justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500">Caption <span className="normal-case font-normal tabular-nums">{d.caption.length} / 2,200</span></span>
              <textarea value={d.caption} onChange={(e) => set({ caption: e.target.value })} disabled={locked} rows={8} maxLength={2200} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm leading-relaxed disabled:bg-slate-50" />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Publish at (Eastern time)</span>
              <input type="datetime-local" value={toInput(d.dueAt)} onChange={(e) => set({ dueAt: fromInput(e.target.value) })} disabled={locked}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50" />
            </label>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">Accounts</p>
              {p.connected ? (
                <>
                  <ChannelPicker channels={p.channels} value={d.channels} onChange={(channels) => !locked && set({ channels })} />
                  {!d.channels.length && <p className="text-[12px] text-slate-500 mt-1.5">{willUse.length ? `Uses your default accounts (${willUse.map((id) => p.channelsById.get(id)?.name ?? '?').join(', ')}).` : 'Pick at least one account, or set defaults on the planner.'}</p>}
                </>
              ) : <p className="text-sm text-slate-500">Connect Buffer to choose accounts.</p>}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">Sound</p>
              <SoundPanel token={p.token} post={d} set={set} locked={locked} />
            </div>
            {!locked && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={d.status === 'ready'} onChange={(e) => set({ status: e.target.checked ? 'ready' : 'idea' })} />
                Ready to post (included in “Send next 7 days to Buffer”)
              </label>
            )}

            {results.length > 0 && (
              <div className="rounded-xl bg-slate-50 p-3 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Buffer</p>
                {results.map(([ch, r]) => (
                  <p key={ch} className={`text-[13px] ${r.ok ? 'text-emerald-700' : 'text-red-700'}`}>
                    {ch === '_all' ? '' : `${p.channelsById.get(ch)?.name ?? 'Account'}: `}
                    {!r.ok ? r.error
                      : r.state === 'sent' ? (r.link ? <a href={r.link} target="_blank" rel="noopener noreferrer" className="underline font-semibold">Live, open post ↗</a> : 'Sent')
                      : r.state === 'waiting' ? <span className="text-amber-700">Publish time passed, Buffer hasn’t sent it yet</span>
                      : 'Scheduled'}
                  </p>
                ))}
                {d.status === 'failed' && <p className="text-[12px] text-slate-600">Didn’t go live? Use “Post it yourself” below, or fix the account in Buffer and try again.</p>}
                {d.status === 'scheduled' && <p className="text-[12px] text-slate-500">To change a scheduled post, edit or delete it in Buffer.</p>}
              </div>
            )}

            {(d.media.length > 0 || d.caption.trim()) && <PostYourself post={d} onPosted={() => p.onSave({ ...d, status: 'posted', postedManually: new Date().toISOString() })} onUndo={() => p.onSave(undoPosted(d))} />}

            <div className="flex flex-wrap gap-2 pt-2">
              {!locked && (
                <button onClick={() => p.onSchedule(d)} disabled={p.busy || !p.connected || !d.dueAt || needsSound}
                  className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 text-white text-sm font-semibold px-4 py-2 disabled:opacity-40">
                  {p.busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} {d.status === 'failed' ? 'Try again in Buffer' : 'Schedule in Buffer'}
                </button>
              )}
              {!locked && <button onClick={() => p.onSave(d)} className="rounded-full bg-slate-900 text-white text-sm font-semibold px-4 py-2">Save</button>}
              {!isNew && (
                <button onClick={() => p.onDelete(d)} className="ml-auto inline-flex items-center gap-1.5 rounded-full text-red-600 text-sm font-semibold px-3 py-2 hover:bg-red-50">
                  <Trash2 size={15} /> Delete
                </button>
              )}
            </div>
            {!p.connected && <p className="text-[12px] text-slate-500">Scheduling turns on once Buffer is connected.</p>}
            {needsSound && !locked && <p className="text-[12px] text-amber-700">Videos need sound: add a voiceover or music above, then “Make video with sound”.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Posting by hand ─────────────────────────────────────────────────────────
   For when Buffer can't publish (TikTok often holds API posts as drafts or
   private), and for YouTube long videos: download the media, copy the
   caption, upload in the app, then mark the post as posted. */

function fileName(post: PlannedPost, m: PlannedMedia, i: number) {
  const ext = (m.url.split('?')[0].match(/\.([a-z0-9]{2,4})$/i)?.[1] ?? (m.type === 'video' ? 'mp4' : 'png')).toLowerCase();
  const base = (post.title || 'sonobuddy-post').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'sonobuddy-post';
  return `${base}${post.media.length > 1 ? `-${i + 1}` : ''}.${ext}`;
}

async function fetchFile(m: PlannedMedia, name: string): Promise<File> {
  const res = await fetch(m.url);
  if (!res.ok) throw new Error(`Couldn’t fetch the file (${res.status})`);
  const blob = await res.blob();
  return new File([blob], name, { type: blob.type || (m.type === 'video' ? 'video/mp4' : 'image/png') });
}

async function downloadMedia(m: PlannedMedia, name: string) {
  try {
    const file = await fetchFile(m, name);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  } catch {
    // Cross-site file the browser won't fetch: open it so it can be saved from there.
    window.open(m.url, '_blank', 'noopener');
  }
}

function PostYourself({ post, onPosted, onUndo }: { post: PlannedPost; onPosted: () => void; onUndo: () => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function';

  const tooManyTags = countHashtags(post.caption) > TIKTOK_MAX_TAGS;
  async function copyCaption(forTikTok = false) {
    const text = forTikTok ? limitHashtags(post.caption) : post.caption;
    try { await navigator.clipboard.writeText(text); setMsg(forTikTok ? `Caption copied with ${TIKTOK_MAX_TAGS} hashtags for TikTok` : 'Caption copied'); } catch { setMsg('Couldn’t copy. Select the caption above and copy it.'); }
  }
  async function share() {
    setSharing(true);
    setMsg(null);
    try {
      const files = await Promise.all(post.media.map((m, i) => fetchFile(m, fileName(post, m, i))));
      const data: ShareData = { files, text: post.caption };
      if (!navigator.canShare(data)) { setMsg('This browser can’t share files. Use Download instead.'); return; }
      // TikTok and YouTube often drop shared text, so copy the caption first.
      try { await navigator.clipboard.writeText(limitHashtags(post.caption)); } catch { /* still share */ }
      await navigator.share(data);
      setMsg(`Caption is copied (${TIKTOK_MAX_TAGS} hashtags, TikTok's limit): paste it in TikTok or YouTube.`);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setMsg(e instanceof Error ? e.message : 'Sharing failed');
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Post it yourself</p>
      <p className="text-[12px] text-slate-500 leading-snug">
        Download or share the media, paste the caption in TikTok, YouTube or Instagram, then mark it posted.
        Long videos go up in YouTube Studio (studio.youtube.com).
      </p>
      <div className="flex flex-wrap gap-2">
        {post.caption.trim() && (
          <button onClick={() => void copyCaption()} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[13px] font-semibold px-3 py-1.5"><Copy size={14} /> Copy caption</button>
        )}
        {tooManyTags && (
          <button onClick={() => void copyCaption(true)} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[13px] font-semibold px-3 py-1.5"><Copy size={14} /> Copy for TikTok ({TIKTOK_MAX_TAGS} tags)</button>
        )}
        {post.media.map((m, i) => (
          <button key={i} onClick={() => void downloadMedia(m, fileName(post, m, i))} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[13px] font-semibold px-3 py-1.5">
            <Download size={14} /> {post.media.length > 1 ? `File ${i + 1}` : `Download ${m.type}`}
          </button>
        ))}
        {post.media[0]?.url.startsWith('/social/notes-ig/') && (
          <button onClick={() => { const tall = { ...post.media[0], url: post.media[0].url.replace('/notes-ig/', '/') }; void downloadMedia(tall, `tall-${fileName(post, tall, 0)}`); }}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[13px] font-semibold px-3 py-1.5"><Download size={14} /> Tall size (stories, TikTok)</button>
        )}
        {canShareFiles && post.media.length > 0 && (
          <button onClick={() => void share()} disabled={sharing} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[13px] font-semibold px-3 py-1.5 disabled:opacity-50">
            {sharing ? <Loader2 size={14} className="animate-spin" /> : <Share2 size={14} />} Share to app
          </button>
        )}
        {post.status !== 'posted' && post.id && (
          <button onClick={onPosted} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white text-[13px] font-semibold px-3 py-1.5"><Check size={14} /> Mark as posted</button>
        )}
        {post.status === 'posted' && post.postedManually && (
          <button onClick={onUndo} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 text-[13px] font-semibold px-3 py-1.5"><Undo2 size={14} /> Not posted, undo</button>
        )}
      </div>
      {msg && <p className="text-[12px] text-slate-600">{msg}</p>}
    </div>
  );
}

/** Next time it is weekday `dow` at `h`:00 in Eastern time (at least an hour from now). */
function nextSlot(dow: number, h: number): string {
  const now = inET(new Date());
  for (let add = 0; add < 8; add++) {
    const base = new Date(Date.UTC(now.y, now.m - 1, now.d + add, 12));
    const p = inET(base);
    if (p.dow !== dow) continue;
    const at = fromET(p.y, p.m, p.d, h);
    if (at.getTime() > Date.now() + 60 * 60 * 1000) return at.toISOString();
  }
  const p = inET(new Date(Date.now() + 7 * 86400000));
  return fromET(p.y, p.m, p.d, h).toISOString();
}

/** Weekday × hour activity grid: hover or tap a cell for its count, then plan a post there. */
function TimeGrid({ hours, maxCell, onPlan }: { hours: Record<string, number>; maxCell: number; onPlan: (dueAt: string) => void }) {
  const [sel, setSel] = useState<{ d: number; h: number; pinned: boolean } | null>(null);
  const total = Object.values(hours).reduce((a, n) => a + n, 0);
  const n = sel ? hours[`${sel.d}-${sel.h}`] ?? 0 : 0;
  return (
    <div className="mt-3">
      <div className="min-h-[40px] mb-1.5 flex items-center justify-between gap-2">
        {sel ? (
          <>
            <p className="text-[13px] text-slate-700">
              <span className="font-semibold text-slate-900">{DAYS[sel.d]} {fmtHour(sel.h)}</span> · {n.toLocaleString()} activity
              {total > 0 && <span className="text-slate-400"> ({Math.round((n / total) * 1000) / 10}% of the week)</span>}
            </p>
            <button onClick={() => onPlan(nextSlot(sel.d, sel.h))} className="shrink-0 inline-flex items-center gap-1 rounded-full bg-slate-900 text-white text-[12px] font-semibold px-3 py-1.5">
              <Plus size={13} /> Post then
            </button>
          </>
        ) : (
          <p className="text-[12px] text-slate-400">Hover or tap a square to see its activity and plan a post at that time.</p>
        )}
      </div>
      <div className="grid gap-[2px]" style={{ gridTemplateColumns: 'auto repeat(16, minmax(0, 1fr))' }} aria-label="Activity by weekday and hour, 7 AM to 10 PM"
        onMouseLeave={() => setSel((x) => (x?.pinned ? x : null))}>
        {[0, 1, 2, 3, 4, 5, 6].map((d) => (
          <div key={d} className="contents">
            <span className="text-[10px] text-slate-400 pr-1 leading-[14px]">{DAYS[d][0]}</span>
            {Array.from({ length: 16 }, (_, i) => i + 7).map((h) => {
              const v = hours[`${d}-${h}`] ?? 0;
              const on = sel?.d === d && sel?.h === h;
              return (
                <button key={h} type="button" aria-label={`${DAYS[d]} ${fmtHour(h)}: ${v}`}
                  onMouseEnter={() => setSel((x) => (x?.pinned ? x : { d, h, pinned: false }))}
                  onClick={() => setSel(on && sel?.pinned ? null : { d, h, pinned: true })}
                  className={`h-[14px] rounded-[3px] ${on ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                  style={{ background: v ? `rgba(14,165,233,${0.15 + 0.85 * (v / maxCell)})` : '#F1F5F9' }} />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
