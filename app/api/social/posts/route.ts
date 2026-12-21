import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { bufferKey, getPostState } from '@/lib/social/buffer';
import type { PlannedPost } from '@/lib/social/types';
import { cleanPost, deletePost, getPost, getSettings, listPosts, savePost, saveSettings } from '@/lib/social/store';

export const dynamic = 'force-dynamic';

/** All planned posts plus planner settings. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const [posts, settings] = await Promise.all([listPosts(g.cfg), getSettings(g.cfg)]);
  // After the publish time, ask Buffer what really happened instead of
  // assuming it went out: a post only shows as Posted once Buffer says it was
  // sent, and shows Needs attention with Buffer's error if it failed.
  await verifyWithBuffer(g.cfg, posts);
  return NextResponse.json({ posts, settings }, { headers: noStore });
}

/** Create or update a post: {post}. Or update settings: {settings}. */
export async function POST(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  let body: { post?: unknown; settings?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400, headers: noStore }); }

  if (body.settings && typeof body.settings === 'object') {
    const s = body.settings as Record<string, unknown>;
    const cur = await getSettings(g.cfg);
    const next = {
      defaultChannels: Array.isArray(s.defaultChannels) ? s.defaultChannels.filter((c): c is string => typeof c === 'string').slice(0, 20) : cur.defaultChannels,
      fallbackTime: typeof s.fallbackTime === 'string' && /^\d{2}:\d{2}$/.test(s.fallbackTime) ? s.fallbackTime : cur.fallbackTime,
    };
    await saveSettings(g.cfg, next);
    return NextResponse.json({ settings: next }, { headers: noStore });
  }

  const incomingId = (body.post as { id?: unknown } | undefined)?.id;
  const existing = typeof incomingId === 'string' ? await getPost(g.cfg, incomingId) : null;
  const post = cleanPost(body.post, existing);
  if (!post) return NextResponse.json({ error: 'Bad request' }, { status: 400, headers: noStore });
  // Editing a scheduled post's time or text doesn't change Buffer's copy; send it back to ready.
  if (existing?.status === 'scheduled' && (post.dueAt !== existing.dueAt || post.caption !== existing.caption) && post.status === 'scheduled') {
    post.status = 'ready';
  }
  await savePost(g.cfg, post);
  return NextResponse.json({ post }, { headers: noStore });
}

export async function DELETE(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400, headers: noStore });
  await deletePost(g.cfg, id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}

type Cfg = Parameters<typeof savePost>[0];

async function verifyWithBuffer(cfg: Cfg, posts: PlannedPost[]) {
  if (!bufferKey()) return;
  const now = Date.now();
  const due = posts.filter((p) => !p.postedManually && (p.status === 'scheduled' || p.status === 'posted') && p.dueAt && Date.parse(p.dueAt) < now - 5 * 60 * 1000
    && Object.values(p.buffer ?? {}).some((r) => r.ok && r.postId && r.state !== 'sent' && r.state !== 'error'
      // Re-ask at most every 10 minutes per post.
      && (!r.checkedAt || Date.parse(r.checkedAt) < now - 10 * 60 * 1000)));
  for (const p of due.slice(0, 15)) {
    const results = { ...(p.buffer ?? {}) };
    for (const [ch, r] of Object.entries(results)) {
      if (!r.ok || !r.postId || r.state === 'sent' || r.state === 'error') continue;
      try {
        const st = await getPostState(r.postId);
        const at = new Date().toISOString();
        if (st.status === 'sent') results[ch] = { ...r, state: 'sent', link: st.link, checkedAt: at };
        else if (st.status === 'error' || st.error) results[ch] = { ...r, ok: false, state: 'error', error: st.error || 'Buffer could not publish this post', checkedAt: at };
        else results[ch] = { ...r, state: 'waiting', checkedAt: at };
      } catch { /* Buffer unreachable: try again next time */ }
    }
    const rs = Object.entries(results).filter(([k]) => k !== '_all').map(([, r]) => r);
    p.buffer = results;
    if (rs.some((r) => r.state === 'error')) p.status = 'failed';
    else if (rs.length && rs.every((r) => r.state === 'sent')) p.status = 'posted';
    else p.status = 'scheduled';
    await savePost(cfg, p);
  }
}
