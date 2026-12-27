import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { getPost, getSettings, savePost } from '@/lib/social/store';
import { createScheduledPost, getChannels, getOrganizationId, uploadFromUrl } from '@/lib/social/buffer';

export const dynamic = 'force-dynamic';
// Buffer may take a while to fetch a video.
export const maxDuration = 60;

/** Send one planned post to Buffer for its date and time: {id}. */
export async function POST(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  let id: unknown;
  try { ({ id } = await req.json()); } catch { /* handled below */ }
  if (typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400, headers: noStore });

  const post = await getPost(g.cfg, id);
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404, headers: noStore });
  if (!post.dueAt || Date.parse(post.dueAt) < Date.now() + 2 * 60 * 1000) {
    return NextResponse.json({ error: 'Pick a date and time at least a few minutes from now' }, { status: 400, headers: noStore });
  }
  if ((post.sourceMedia ?? post.media).some((m) => m.type === 'video') && !post.audio?.renderedAt) {
    return NextResponse.json({ error: 'Videos need sound first: add a voiceover or music and make the video with sound' }, { status: 400, headers: noStore });
  }
  if (!post.caption.trim() && post.media.length === 0) {
    return NextResponse.json({ error: 'Add a caption or media first' }, { status: 400, headers: noStore });
  }

  const settings = await getSettings(g.cfg);
  const wanted = post.channels.length ? post.channels : settings.defaultChannels;
  // Wide (16:9) videos are YouTube videos: they go to YouTube only, whatever the defaults are.
  const wide = post.media.some((m) => m.wide);
  if (!wanted.length && !wide) return NextResponse.json({ error: 'Choose at least one account to post to' }, { status: 400, headers: noStore });

  const results = { ...(post.buffer ?? {}) };
  try {
    const org = await getOrganizationId();
    const all = await getChannels(org);
    const channels = wide
      ? all.filter((c) => c.service === 'youtube' && (!post.channels.length || post.channels.includes(c.id)))
      : all.filter((c) => wanted.includes(c.id));
    if (!channels.length) return NextResponse.json({ error: wide ? 'Connect a YouTube channel in Buffer to post this video' : 'Choose at least one account to post to' }, { status: 400, headers: noStore });
    // Skip accounts this exact post is already scheduled on, so a retry never double-posts.
    const todo = channels.filter((c) => !(results[c.id]?.ok));
    if (todo.length) {
      // Buffer downloads the files from the live site.
      const origin = process.env.SOCIAL_MEDIA_ORIGIN || 'https://www.sonobuddy.com';
      const assetIds: string[] = [];
      for (const m of post.media) assetIds.push(await uploadFromUrl(m.url.startsWith('/') ? origin + m.url : m.url, org));
      // Instagram's feed rejects 9:16 images, so the older tall Notes cards go there in their 4:5 size.
      const forInstagram = post.media.map((m) => m.url.replace(/^\/social\/(notes-\d+-[^/]+)\.png$/, '/social/notes-ig/$1.jpg'));
      let instagramIds = assetIds;
      if (todo.some((c) => c.service === 'instagram') && forInstagram.some((u, i) => u !== post.media[i].url)) {
        instagramIds = [];
        for (const u of forInstagram) instagramIds.push(await uploadFromUrl(u.startsWith('/') ? origin + u : u, org));
      }
      for (const ch of todo) {
        const at = new Date().toISOString();
        try {
          const postId = await createScheduledPost({ channel: ch, text: post.caption, dueAt: post.dueAt, media: post.media, assetIds: ch.service === 'instagram' ? instagramIds : assetIds, title: post.title });
          results[ch.id] = { ok: true, postId, at };
        } catch (e) {
          results[ch.id] = { ok: false, error: e instanceof Error ? e.message : 'Buffer error', at };
        }
      }
    }
    const sent = wanted.map((c) => results[c]).filter(Boolean);
    post.buffer = results;
    post.status = sent.length && sent.every((r) => r.ok) ? 'scheduled' : 'failed';
  } catch (e) {
    post.status = 'failed';
    post.buffer = { ...results, _all: { ok: false, error: e instanceof Error ? e.message : 'Buffer error', at: new Date().toISOString() } };
  }
  post.updatedAt = new Date().toISOString();
  await savePost(g.cfg, post);
  return NextResponse.json({ post }, { headers: noStore });
}
