import type { BufferChannel, PlannedPost } from './types';
import { JAN_NOTES, noteSlug } from './packs/janNotes';

/**
 * The January plan: one Notes card a day (Instagram only) plus a few videos a
 * week (Instagram and YouTube). TikTok is left out of every post because it's
 * uploaded by hand. Pure functions: nothing is saved here.
 */
export const PLAN_END = '2027-01-31';

/** Vertical videos in the order they should go out: the most relatable first, each app mixed in. */
const VIDEO_ORDER = [
  'basics-gallbladder', 'basics-leg-veins', 'basics-thyroid', 'basics-kidney', 'basics-aorta', 'basics-ovary',
  'story-wrong', 'explainer-why-hard-short', 'story-bat', 'three-apps-video', 'story-zoo', 'blogvid-day',
  'story-lying', 'problem-scan-time', 'story-static', 'blogvid-shortage', 'story-cracks', 'problem-ai-read',
  'problem-knobology', 'problem-prep-cost-2', 'blogvid-benefits', 'demo-knobology-guides', 'blogvid-registries',
  'problem-memorize', 'blogvid-pancreas', 'ai-demo-walkthrough', 'problem-protocols', 'blogvid-credentials',
  'problem-jobs', 'blogvid-first-trimester', 'blogvid-scrotal', 'explainer-work-from-home', 'explainer-work-abroad',
  'demo-articles-jobs', 'blogvid-pediatric', 'blogvid-veterinary',
];

export interface PlanItem { post: PlannedPost; day: string; hour: number; kind: 'note' | 'video' }
export interface MonthPlanResult {
  items: PlanItem[];
  /** Unsent posts in these weeks that would leave the calendar (they stay in All posts). */
  moved: PlannedPost[];
  fromData: boolean;
}

export const isUnsent = (p: PlannedPost) => p.status === 'idea' || p.status === 'ready';
/** Take back "posted" on a post marked by hand. null tells the server to clear the mark. */
export function undoPosted(p: PlannedPost): PlannedPost {
  const sent = Object.values(p.buffer ?? {});
  const status = sent.length ? (sent.some((r) => r.ok) ? 'scheduled' : 'failed') : p.dueAt ? 'ready' : 'idea';
  return { ...p, status, postedManually: null };
}
const dowOf = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();
const nextDay = (day: string) => new Date(Date.parse(`${day}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);

/** The accounts for each kind of post. TikTok is never one of them. */
export function planChannels(channels: BufferChannel[], defaults: string[]) {
  const insta = channels.filter((c) => c.service === 'instagram').map((c) => c.id);
  const others = channels.filter((c) => defaults.includes(c.id) && c.service !== 'tiktok' && c.service !== 'instagram').map((c) => c.id);
  return { note: insta, video: [...insta, ...others] };
}

/** Best hour for the note, and the best hour at least 4 hours away for the video, from app activity ("dow-hour"). */
export function planHours(hours: Record<string, number>, dow: number, fromData: boolean): { note: number; video: number } {
  if (!fromData) return { note: 19, video: 12 };
  const best = (ok: (h: number) => boolean, fallback: number) => {
    let at = fallback, max = 0;
    for (let h = 7; h <= 21; h++) { const n = hours[`${dow}-${h}`] ?? 0; if (ok(h) && n > max) { max = n; at = h; } }
    return at;
  };
  const note = best(() => true, 19);
  return { note, video: best((h) => Math.abs(h - note) >= 4, note >= 16 ? 12 : 19) };
}

export function buildMonthPlan(opts: {
  posts: PlannedPost[]; hours: Record<string, number>; today: string; perWeek: number; dayOf: (iso: string) => string;
}): MonthPlanResult {
  const { posts, hours, today, perWeek, dayOf } = opts;
  const fromData = Object.values(hours).reduce((a, b) => a + b, 0) >= 300;
  const byId = new Map(posts.map((p) => [p.id, p]));
  const start = nextDay(today);
  const items: PlanItem[] = [];

  // Already with Buffer or posted: those days keep what they have.
  const fixed = posts.filter((p) => p.dueAt && !isUnsent(p));
  const fixedOn = (day: string, video: boolean) =>
    fixed.some((p) => dayOf(p.dueAt!) === day && p.media.some((m) => m.type === 'video' && !m.wide) === video && (video || p.format === 'notes' || p.series === 'Notes'));

  // A video counts as used when it, or its music version, was sent or posted.
  const queue = VIDEO_ORDER.flatMap((id) => {
    const versions = [byId.get(`${id}-music`), byId.get(id)].filter((p): p is PlannedPost => !!p);
    if (!versions.length || versions.some((p) => !isUnsent(p) || p.tiktokPosted)) return [];
    const ok = versions.find((p) => p.audio?.renderedAt);
    return ok ? [ok] : [];
  });

  // Video days: the busiest weekdays in the data, or an even spread.
  const score = (dow: number) => Array.from({ length: 24 }, (_, h) => hours[`${dow}-${h}`] ?? 0).reduce((a, b) => a + b, 0);
  const spread: Record<number, number[]> = { 3: [2, 4, 0], 5: [1, 2, 3, 4, 0], 7: [0, 1, 2, 3, 4, 5, 6] };
  const videoDays = fromData ? [0, 1, 2, 3, 4, 5, 6].sort((a, b) => score(b) - score(a)).slice(0, perWeek) : spread[perWeek] ?? spread[3];

  const cards = new Map(JAN_NOTES.map((c) => [c.day, byId.get(noteSlug(c))]));
  for (let day = start; day <= PLAN_END; day = nextDay(day)) {
    const at = planHours(hours, dowOf(day), fromData);
    const note = cards.get(day);
    if (note && isUnsent(note) && !fixedOn(day, false)) items.push({ post: note, day, hour: at.note, kind: 'note' });
    if (videoDays.includes(dowOf(day)) && queue.length && !fixedOn(day, true)) items.push({ post: queue.shift()!, day, hour: at.video, kind: 'video' });
  }

  items.sort((a, b) => a.day.localeCompare(b.day) || a.hour - b.hour);
  const planned = new Set(items.map((i) => i.post.id));
  const moved = posts.filter((p) => {
    if (!p.dueAt || !isUnsent(p) || planned.has(p.id)) return false;
    const d = dayOf(p.dueAt);
    return d >= start && d <= PLAN_END;
  });
  return { items, moved, fromData };
}

/** Videos on the plan to upload to TikTok by hand: due by tomorrow, and not done yet. Images never appear here. */
export function tiktokTodo(posts: PlannedPost[], channels: BufferChannel[], today: string, dayOf: (iso: string) => string): PlannedPost[] {
  const tiktok = new Set(channels.filter((c) => c.service === 'tiktok').map((c) => c.id));
  const weekAgo = new Date(Date.parse(`${today}T12:00:00Z`) - 7 * 86400000).toISOString().slice(0, 10);
  return posts.filter((p) => {
    if (!p.dueAt || p.tiktokPosted || p.postedManually || !p.channels.length || p.channels.some((c) => tiktok.has(c))) return false;
    if (!p.media.some((m) => m.type === 'video' && !m.wide)) return false;
    const d = dayOf(p.dueAt);
    return d >= weekAgo && d <= nextDay(today);
  }).sort((a, b) => a.dueAt!.localeCompare(b.dueAt!));
}
