import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { cleanPost, deletePost, getPost, getSettings, listPosts, savePost, saveSettings } from '@/lib/social/store';

export const dynamic = 'force-dynamic';

/** All planned posts plus planner settings. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const [posts, settings] = await Promise.all([listPosts(g.cfg), getSettings(g.cfg)]);
  // Buffer publishes at the scheduled time; once that has passed, show it as posted.
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const p of posts) {
    if (p.status === 'scheduled' && p.dueAt && Date.parse(p.dueAt) < cutoff) {
      p.status = 'posted';
      await savePost(g.cfg, p);
    }
  }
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
