import { redisCommand } from '@/lib/redis';
import { seedPosts } from './seed';
import { PACKS } from './packs';
import { CAPTIONS, CAPTIONS_VERSION } from './captions';
import { MUSIC_VERSION, withMusic } from './music';
import type { PlannedPost, PlannerSettings } from './types';

type Cfg = { url: string; token: string };

// One hash of posts (id → JSON) plus a small settings blob. A planner holds a
// few hundred posts at most, so reading the whole hash is fine.
const POSTS = 'social:posts';
const SEEDED = 'social:seeded';
const SETTINGS = 'social:settings';
const PACKS_KEY = 'social:packs';
const CAPTIONS_KEY = 'social:captions-version';
const MUSIC_KEY = 'social:music-version';

const DEFAULT_SETTINGS: PlannerSettings = { defaultChannels: [], fallbackTime: '19:00' };

export async function listPosts(cfg: Cfg): Promise<PlannedPost[]> {
  // First visit: load the starter content once. The flag means deleting
  // every post later doesn't bring the starters back.
  const seeded = await redisCommand(cfg, ['SET', SEEDED, '1', 'NX']);
  if (seeded === 'OK') {
    const posts = seedPosts(new Date().toISOString());
    const args = posts.flatMap((p) => [p.id, JSON.stringify(p)]);
    if (args.length) await redisCommand(cfg, ['HSET', POSTS, ...args]);
  }
  // New content packs: add their posts once (HSETNX keeps any edits already made).
  for (const pack of PACKS) {
    if ((await redisCommand(cfg, ['SADD', PACKS_KEY, pack.id])) === 1) {
      for (const p of pack.posts(new Date().toISOString())) {
        const oldId = pack.replaces?.[p.id];
        const old = oldId ? await getPost(cfg, oldId) : null;
        // Swap in place, keeping the slot, while the old post hasn't gone to Buffer yet.
        if (old && oldId && (old.status === 'idea' || old.status === 'ready')) {
          await redisCommand(cfg, ['HSET', POSTS, p.id, JSON.stringify({ ...p, dueAt: old.dueAt, channels: old.channels, status: old.status })]);
          await redisCommand(cfg, ['HDEL', POSTS, oldId]);
        } else {
          await redisCommand(cfg, ['HSETNX', POSTS, p.id, JSON.stringify(p)]);
        }
      }
    }
  }
  await refreshCaptions(cfg);
  await addMusic(cfg);
  const flat = (await redisCommand(cfg, ['HGETALL', POSTS])) as string[] | null;
  const out: PlannedPost[] = [];
  for (let i = 1; flat && i < flat.length; i += 2) {
    try { out.push(JSON.parse(flat[i])); } catch { /* skip a corrupt entry */ }
  }
  return out;
}

/**
 * New caption set: replace a ready-made post's caption only if it's still the
 * original generated one (so your own edits stay) and it hasn't gone to Buffer.
 */
async function refreshCaptions(cfg: Cfg) {
  if ((await redisCommand(cfg, ['GET', CAPTIONS_KEY])) === CAPTIONS_VERSION) return;
  const now = new Date().toISOString();
  const original = new Map<string, string>();
  for (const p of seedPosts(now)) original.set(p.id, p.caption);
  for (const pack of PACKS) for (const p of pack.posts(now)) original.set(p.id, p.caption);
  for (const [id, caption] of Object.entries(CAPTIONS)) {
    const raw = (await redisCommand(cfg, ['HGET', POSTS, id])) as string | null;
    if (!raw) continue;
    let post: PlannedPost;
    try { post = JSON.parse(raw); } catch { continue; }
    if (post.status === 'scheduled' || post.status === 'posted') continue;
    if (post.caption !== original.get(id)) continue;
    await redisCommand(cfg, ['HSET', POSTS, id, JSON.stringify({ ...post, caption })]);
  }
  await redisCommand(cfg, ['SET', CAPTIONS_KEY, CAPTIONS_VERSION]);
}

/** One time per music version: put the music version of each video in the planner, with its credit. */
async function addMusic(cfg: Cfg) {
  if ((await redisCommand(cfg, ['GET', MUSIC_KEY])) === MUSIC_VERSION) return;
  const now = new Date().toISOString();
  const flat = (await redisCommand(cfg, ['HGETALL', POSTS])) as string[] | null;
  for (let i = 1; flat && i < flat.length; i += 2) {
    let next: PlannedPost | null;
    try { next = withMusic(JSON.parse(flat[i]), now); } catch { continue; }
    if (!next) continue;
    // Updating the same post replaces it; a new post never overwrites one that's there.
    await redisCommand(cfg, [next.id === flat[i - 1] ? 'HSET' : 'HSETNX', POSTS, next.id, JSON.stringify(next)]);
  }
  await redisCommand(cfg, ['SET', MUSIC_KEY, MUSIC_VERSION]);
}

export async function getPost(cfg: Cfg, id: string): Promise<PlannedPost | null> {
  const raw = (await redisCommand(cfg, ['HGET', POSTS, id])) as string | null;
  return raw ? (JSON.parse(raw) as PlannedPost) : null;
}

export async function savePost(cfg: Cfg, post: PlannedPost): Promise<void> {
  await redisCommand(cfg, ['HSET', POSTS, post.id, JSON.stringify(post)]);
}

export async function deletePost(cfg: Cfg, id: string): Promise<void> {
  await redisCommand(cfg, ['HDEL', POSTS, id]);
}

export async function getSettings(cfg: Cfg): Promise<PlannerSettings> {
  const raw = (await redisCommand(cfg, ['GET', SETTINGS])) as string | null;
  try { return { ...DEFAULT_SETTINGS, ...(raw ? JSON.parse(raw) : {}) }; } catch { return DEFAULT_SETTINGS; }
}

export async function saveSettings(cfg: Cfg, s: PlannerSettings): Promise<void> {
  await redisCommand(cfg, ['SET', SETTINGS, JSON.stringify(s)]);
}

const okUrl = (v: unknown) => typeof v === 'string' && (v.startsWith('https://') || v.startsWith('/')) ? v.slice(0, 500) : undefined;
function cleanMedia(list: unknown[]) {
  return list
    .filter((m): m is { url: string; type: string; wide?: unknown } => !!m && typeof (m as { url?: unknown }).url === 'string')
    // `wide` keeps a YouTube video off the vertical-video accounts, so it has to survive a save.
    .map((m) => ({ url: m.url.slice(0, 500), type: m.type === 'video' ? ('video' as const) : ('image' as const), ...(m.wide === true ? { wide: true } : {}) }))
    .filter((m) => m.url.startsWith('/') || m.url.startsWith('https://'))
    .slice(0, 10);
}
function cleanAudio(v: unknown, existing?: PlannedPost['audio']): PlannedPost['audio'] {
  if (v === null) return undefined;
  if (!v || typeof v !== 'object') return existing;
  const a = v as Record<string, unknown>;
  const str = (x: unknown, max: number) => (typeof x === 'string' && x ? x.slice(0, max) : undefined);
  const vol = (x: unknown, d: number) => (typeof x === 'number' && isFinite(x) ? Math.max(0, Math.min(1, x)) : d);
  return {
    trackId: str(a.trackId, 60), trackUrl: okUrl(a.trackUrl), trackName: str(a.trackName, 80),
    voiceText: str(a.voiceText, 2500), voiceId: str(a.voiceId, 60), voiceUrl: okUrl(a.voiceUrl),
    musicVolume: vol(a.musicVolume, 0.8), voiceVolume: vol(a.voiceVolume, 1),
    renderedAt: str(a.renderedAt, 40),
  };
}

/** Keep only fields the planner owns, with sane limits, from an untrusted body. */
export function cleanPost(input: unknown, existing: PlannedPost | null): PlannedPost | null {
  if (!input || typeof input !== 'object') return null;
  const b = input as Record<string, unknown>;
  const now = new Date().toISOString();
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
  const id = existing?.id ?? (str(b.id, 80).replace(/[^a-z0-9-]/gi, '') || `post-${Date.now().toString(36)}`);
  const media = Array.isArray(b.media)
    ? cleanMedia(b.media)
    : existing?.media ?? [];
  const channels = Array.isArray(b.channels) ? b.channels.filter((c): c is string => typeof c === 'string').slice(0, 20) : existing?.channels ?? [];
  const dueAt = typeof b.dueAt === 'string' && !isNaN(Date.parse(b.dueAt)) ? new Date(b.dueAt).toISOString() : b.dueAt === null ? null : existing?.dueAt ?? null;
  const status = ['idea', 'ready', 'scheduled', 'posted', 'failed'].includes(b.status as string)
    ? (b.status as PlannedPost['status'])
    : existing?.status ?? 'idea';
  return {
    id,
    title: str(b.title, 120) || existing?.title || 'Untitled post',
    series: str(b.series, 40) || existing?.series || 'Other',
    app: (['reference', 'prep', 'ai'] as const).includes(b.app as 'reference') ? (b.app as PlannedPost['app']) : existing?.app,
    format: typeof b.format === 'string' && /^[a-z]{2,20}$/.test(b.format) ? b.format : existing?.format,
    caption: typeof b.caption === 'string' ? b.caption.slice(0, 2200) : existing?.caption ?? '',
    media,
    channels,
    dueAt,
    status,
    buffer: existing?.buffer,
    postedManually: typeof b.postedManually === 'string' && !Number.isNaN(Date.parse(b.postedManually)) ? b.postedManually : b.postedManually === null ? undefined : existing?.postedManually,
    tiktokPosted: typeof b.tiktokPosted === 'string' && !Number.isNaN(Date.parse(b.tiktokPosted)) ? b.tiktokPosted : b.tiktokPosted === null ? undefined : existing?.tiktokPosted,
    audio: cleanAudio(b.audio, existing?.audio),
    sourceMedia: Array.isArray(b.sourceMedia) ? cleanMedia(b.sourceMedia) : b.sourceMedia === null ? undefined : existing?.sourceMedia,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}
