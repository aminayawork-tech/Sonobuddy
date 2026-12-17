import { redisCommand } from '@/lib/redis';

/** Blog posts planned in the content planner (separate from the published articles in content/blog). */
export type BlogStatus = 'idea' | 'drafting' | 'ready' | 'published';
export type BlogApp = 'reference' | 'prep' | 'ai';

export interface BlogPlan {
  id: string;
  title: string;
  /** Search phrase the post should rank for. */
  keyword: string;
  /** Which app the post promotes. */
  app: BlogApp;
  status: BlogStatus;
  /** Planned publish day (YYYY-MM-DD, Eastern), or null while unplanned. */
  publishDate: string | null;
  /** Outline or full draft in Markdown. */
  draft: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublishedPost { slug: string; title: string; date: string; tags: string[]; app: BlogApp }

type Cfg = { url: string; token: string };
const KEY = 'blog:plans';

export async function listPlans(cfg: Cfg): Promise<BlogPlan[]> {
  const flat = (await redisCommand(cfg, ['HGETALL', KEY])) as string[] | null;
  const out: BlogPlan[] = [];
  for (let i = 1; flat && i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch { /* skip */ } }
  return out;
}

export async function getPlan(cfg: Cfg, id: string): Promise<BlogPlan | null> {
  const raw = (await redisCommand(cfg, ['HGET', KEY, id])) as string | null;
  return raw ? JSON.parse(raw) : null;
}

export async function savePlan(cfg: Cfg, p: BlogPlan) { await redisCommand(cfg, ['HSET', KEY, p.id, JSON.stringify(p)]); }
export async function deletePlan(cfg: Cfg, id: string) { await redisCommand(cfg, ['HDEL', KEY, id]); }

export function cleanPlan(input: unknown, existing: BlogPlan | null): BlogPlan | null {
  if (!input || typeof input !== 'object') return null;
  const b = input as Record<string, unknown>;
  const str = (v: unknown, max: number, fallback = '') => (typeof v === 'string' ? v.slice(0, max) : fallback);
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? `blog-${Date.now().toString(36)}`,
    title: str(b.title, 200, existing?.title) || 'Untitled post',
    keyword: str(b.keyword, 120, existing?.keyword),
    app: (['reference', 'prep', 'ai'] as const).includes(b.app as BlogApp) ? (b.app as BlogApp) : existing?.app ?? 'reference',
    status: (['idea', 'drafting', 'ready', 'published'] as const).includes(b.status as BlogStatus) ? (b.status as BlogStatus) : existing?.status ?? 'idea',
    publishDate: typeof b.publishDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.publishDate) ? b.publishDate : b.publishDate === null ? null : existing?.publishDate ?? null,
    draft: str(b.draft, 60000, existing?.draft),
    notes: str(b.notes, 4000, existing?.notes),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}
