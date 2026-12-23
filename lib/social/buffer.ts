import type { BufferChannel, PlannedMedia } from './types';
import { limitHashtags } from './hashtags';

/**
 * Minimal client for Buffer's API (https://developers.buffer.com): GraphQL at
 * api.buffer.com for channels and posts, and uploads.buffer.com for media.
 * The key lives only in the BUFFER_API_KEY environment variable on the server.
 */

const API = 'https://api.buffer.com';
const UPLOADS = 'https://uploads.buffer.com/uploads/url';

export function bufferKey(): string | null {
  return process.env.BUFFER_API_KEY || null;
}

async function gql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const key = bufferKey();
  if (!key) throw new Error('Buffer is not connected (BUFFER_API_KEY is not set)');
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
  });
  if (res.status === 401) throw new Error('Buffer rejected the API key. Check BUFFER_API_KEY in Vercel.');
  if (res.status === 429) throw new Error('Buffer rate limit reached. Try again in a few minutes.');
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(`Buffer request failed (${res.status})`);
  if (body.errors?.length) throw new Error(`Buffer: ${body.errors.map((e: { message: string }) => e.message).join('; ')}`);
  return body.data as T;
}

export async function getOrganizationId(): Promise<string> {
  const d = await gql<{ account: { organizations: { id: string; name: string }[] } }>(
    'query GetOrganizations { account { organizations { id name } } }',
  );
  const org = d.account?.organizations?.[0];
  if (!org) throw new Error('No Buffer organization found on this account');
  return org.id;
}

export async function getChannels(organizationId: string): Promise<BufferChannel[]> {
  const d = await gql<{ channels: { id: string; name: string; displayName?: string | null; service: string; avatar?: string | null }[] }>(
    'query GetChannels($input: ChannelsInput!) { channels(input: $input) { id name displayName service avatar } }',
    { input: { organizationId } },
  );
  return (d.channels ?? []).map((c) => ({ id: c.id, name: c.displayName || c.name, service: String(c.service).toLowerCase(), avatar: c.avatar }));
}

/** Have Buffer fetch a public file and return its asset id once it's ready. */
export async function uploadFromUrl(url: string, organizationId: string): Promise<string> {
  const key = bufferKey();
  if (!key) throw new Error('Buffer is not connected');
  const name = url.split('/').pop() || 'media';
  const res = await fetch(UPLOADS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, Prefer: 'wait=30' },
    body: JSON.stringify({ url, metadata: { name, organizationId } }),
    cache: 'no-store',
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.id) throw new Error(`Buffer couldn't fetch ${name} (${res.status}${body?.message ? `: ${body.message}` : ''})`);
  if (res.status === 200 || body.status === 'ready') return body.id as string;
  // 202: still processing. Poll with backoff (5s, 10s, 20s…), within the request's time budget.
  let wait = 5000;
  for (let spent = 0; spent < 45000; spent += wait, wait = Math.min(wait * 2, 20000)) {
    await new Promise((r) => setTimeout(r, wait));
    const d = await gql<{ assets: { edges: { node: { id: string; status: string } }[] } }>(
      'query Assets($input: AssetsInput!) { assets(input: $input) { edges { node { id status } } } }',
      { input: { organizationId, ids: [body.id] } },
    );
    const status = d.assets?.edges?.[0]?.node?.status;
    if (status === 'ready') return body.id as string;
    if (status && status !== 'processing') throw new Error(`Buffer couldn't process ${name} (${status})`);
  }
  throw new Error(`Buffer is still processing ${name}. Try scheduling again in a minute.`);
}

/** Per-network settings Buffer requires (Instagram must say post vs reel). */
function metadataFor(service: string, media: PlannedMedia[], title: string, text = '') {
  const video = media.some((m) => m.type === 'video');
  if (service === 'instagram') return { instagram: { type: video ? 'reel' : 'post', shouldShareToFeed: true } };
  if (service === 'tiktok' && !video && media.length) return { tiktok: { title: title.slice(0, 90) } };
  // YouTube needs a title and category. Vertical videos go up as Shorts, wide ones as regular videos.
  if (service === 'youtube') {
    // The video title viewers see: the caption's first line without hashtags, else the post name.
    const first = text.split('\n')[0].replace(/#\S+/g, '').replace(/\s+/g, ' ').trim();
    return { youtube: { title: (first || title || 'SonoBuddy').slice(0, 100), categoryId: '27', type: media.some((m) => m.wide) ? 'regularVideo' : 'short', privacy: 'public', madeForKids: false, notifySubscribers: true } };
  }
  return undefined;
}

export interface BufferPostState {
  status: 'draft' | 'error' | 'needs_approval' | 'scheduled' | 'sending' | 'sent' | string;
  error?: string;
  link?: string;
  sentAt?: string;
}

/** What actually happened to a post Buffer was given: sent (with its link), still waiting, or an error. */
export async function getPostState(id: string): Promise<BufferPostState> {
  const d = await gql<{ post: { status: string; sentAt?: string | null; externalLink?: string | null; error?: { message: string } | null } | null }>(
    'query GetPost($input: PostInput!) { post(input: $input) { status sentAt externalLink error { message } } }',
    { input: { id } },
  );
  const p = d.post;
  if (!p) return { status: 'error', error: 'This post no longer exists in Buffer (it may have been deleted there).' };
  return { status: p.status, error: p.error?.message || undefined, link: p.externalLink || undefined, sentAt: p.sentAt || undefined };
}

export async function createScheduledPost(opts: {
  channel: BufferChannel;
  text: string;
  dueAt: string;
  media: PlannedMedia[];
  assetIds: string[];
  title: string;
}): Promise<string> {
  const assets = opts.media.map((m, i) => (m.type === 'video' ? { video: { id: opts.assetIds[i] } } : { image: { id: opts.assetIds[i] } }));
  const input: Record<string, unknown> = {
    channelId: opts.channel.id,
    // TikTok rejects more than 5 hashtags; other networks get the caption as written.
    text: opts.channel.service === 'tiktok' ? limitHashtags(opts.text) : opts.text,
    mode: 'customScheduled',
    dueAt: opts.dueAt,
    schedulingType: 'automatic',
    needsApproval: false,
    assets,
  };
  const metadata = metadataFor(opts.channel.service, opts.media, opts.title, opts.text);
  if (metadata) input.metadata = metadata;
  const d = await gql<{ createPost: { __typename: string; post?: { id: string }; message?: string } }>(
    `mutation CreatePost($input: CreatePostInput!) {
      createPost(input: $input) {
        __typename
        ... on PostActionSuccess { post { id } }
        ... on MutationError { message }
      }
    }`,
    { input },
  );
  const r = d.createPost;
  if (r?.post?.id) return r.post.id;
  throw new Error(r?.message || `Buffer didn't schedule the post (${r?.__typename ?? 'no response'})`);
}
