import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { redisCommand, redisPipeline } from '@/lib/redis';
import { rpc } from '@/lib/suite/remote';
import { BRAND, renderEmail } from './template';

type Cfg = { url: string; token: string };

export const SITE = 'https://www.sonobuddy.com';

/** One row from Prep's email_audience() function (see AUDIENCE_SQL). */
export interface Member {
  user_id: string;
  email: string;
  name: string | null;
  plan: string;
  pro: boolean;
  exam_focus: string | null;
  exam_date: string | null;
  signed_up: string;
  last_active: string | null;
}

export interface Audience {
  plan: 'all' | 'free' | 'pro';
  /** Registry id (exam_focus), or 'all'. */
  registry: string;
  /** Only people who signed up in the last N days (0 = any time). */
  signedUpWithin: number;
  /** Only people who haven't been active for at least N days (0 = anyone). */
  inactiveFor: number;
}

export const ALL: Audience = { plan: 'all', registry: 'all', signedUpWithin: 0, inactiveFor: 0 };

export function cleanAudience(a: Partial<Audience> | undefined): Audience {
  const n = (v: unknown) => Math.max(0, Math.min(3650, Math.floor(Number(v) || 0)));
  return {
    plan: a?.plan === 'free' || a?.plan === 'pro' ? a.plan : 'all',
    registry: typeof a?.registry === 'string' && /^[a-z0-9_-]{1,40}$/i.test(a.registry) ? a.registry : 'all',
    signedUpWithin: n(a?.signedUpWithin),
    inactiveFor: n(a?.inactiveFor),
  };
}

export function describeAudience(a: Audience): string {
  const parts = [a.plan === 'all' ? 'All Prep users' : a.plan === 'pro' ? 'Pro users' : 'Free users'];
  if (a.registry !== 'all') parts.push(`studying ${a.registry.toUpperCase()}`);
  if (a.signedUpWithin) parts.push(`signed up in the last ${a.signedUpWithin} days`);
  if (a.inactiveFor) parts.push(`inactive ${a.inactiveFor}+ days`);
  return parts.join(', ');
}

const DAY = 86_400_000;

export function matches(m: Member, a: Audience, now = Date.now()): boolean {
  if (a.plan === 'pro' && !m.pro) return false;
  if (a.plan === 'free' && m.pro) return false;
  if (a.registry !== 'all' && (m.exam_focus ?? '') !== a.registry) return false;
  if (a.signedUpWithin && now - Date.parse(m.signed_up) > a.signedUpWithin * DAY) return false;
  if (a.inactiveFor) {
    const last = Date.parse(m.last_active ?? m.signed_up);
    if (now - last < a.inactiveFor * DAY) return false;
  }
  return true;
}

/** Everyone Prep can email. Throws 'missing-function' until AUDIENCE_SQL has been run in Supabase. */
export async function loadMembers(redis: Cfg): Promise<Member[]> {
  try {
    const rows = await rpc<Member[]>('prep', redis, 'email_audience', {});
    return (rows ?? []).filter((r) => r && typeof r.email === 'string' && r.email.includes('@'));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/email_audience|could not find the function|PGRST202|404/i.test(msg)) throw new Error('missing-function');
    throw e;
  }
}

// ── Unsubscribe ──────────────────────────────────────────────────────────────

const norm = (email: string) => email.trim().toLowerCase();
/** Stored as a hash, so the list of unsubscribed people isn't a list of addresses. */
export const emailHash = (email: string) => createHash('sha256').update(`sbmail:${norm(email)}`).digest('hex').slice(0, 32);

function signingKey(): string {
  const k = process.env.EMAIL_SIGNING_SECRET || process.env.ANALYTICS_TOKEN;
  if (!k) throw new Error('No signing secret');
  return k;
}
const sign = (email: string) => createHmac('sha256', signingKey()).update(`unsub:${norm(email)}`).digest('base64url').slice(0, 32);

export function unsubscribeUrl(email: string): string {
  return `${SITE}/api/email/unsubscribe/?e=${encodeURIComponent(norm(email))}&t=${sign(email)}`;
}

export function validUnsubscribe(email: string, token: string): boolean {
  const a = Buffer.from(sign(email));
  const b = Buffer.from(token || '');
  return a.length === b.length && timingSafeEqual(a, b);
}

const UNSUB = 'email:unsub';

export async function unsubscribe(redis: Cfg, email: string) {
  await redisCommand(redis, ['SADD', UNSUB, emailHash(email)]);
}

/** Which of these addresses have unsubscribed (or bounced or complained). */
export async function suppressed(redis: Cfg, emails: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  for (let i = 0; i < emails.length; i += 500) {
    const chunk = emails.slice(i, i + 500);
    const res = (await redisCommand(redis, ['SMISMEMBER', UNSUB, ...chunk.map(emailHash)])) as number[] | null;
    (res ?? []).forEach((r, j) => { if (Number(r) === 1) out.add(norm(chunk[j])); });
  }
  return out;
}

// ── Sending ──────────────────────────────────────────────────────────────────

export function postalAddress(): string | null {
  const a = (process.env.EMAIL_POSTAL_ADDRESS ?? '').trim();
  return a || null;
}

export interface Draft { subject: string; body: string }

export function cleanDraft(d: Partial<Draft> | undefined): Draft | null {
  const subject = typeof d?.subject === 'string' ? d.subject.trim().slice(0, 150) : '';
  const body = typeof d?.body === 'string' ? d.body.trim().slice(0, 20_000) : '';
  return subject && body ? { subject, body } : null;
}

interface Recipient { email: string; name: string | null }

function message(d: Draft, r: Recipient, campaign: string, address: string) {
  const unsub = unsubscribeUrl(r.email);
  const { subject, html, text } = renderEmail({ subject: d.subject, body: d.body, name: r.name, unsubscribeUrl: unsub, address });
  return {
    from: BRAND.from,
    reply_to: BRAND.replyTo,
    to: [r.email],
    subject,
    html,
    text,
    // One-click unsubscribe from the mail app's own button (Gmail, Apple Mail).
    headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    tags: [{ name: 'campaign', value: campaign }],
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Send through Resend's batch API (100 per call). Returns Resend's email ids, in order; null for a failed chunk. */
export async function sendAll(d: Draft, recipients: Recipient[], campaign: string, address: string): Promise<{ ids: (string | null)[]; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set');
  const ids: (string | null)[] = [];
  let error: string | undefined;
  for (let i = 0; i < recipients.length; i += 100) {
    const chunk = recipients.slice(i, i + 100);
    const res = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(chunk.map((r) => message(d, r, campaign, address))),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      error = body?.message || `Resend error ${res.status}`;
      console.error('Resend batch failed:', res.status, error);
      ids.push(...chunk.map(() => null));
      // A rejected key or exhausted quota will fail every chunk the same way.
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        ids.push(...recipients.slice(i + 100).map(() => null));
        break;
      }
    } else {
      const data: { id?: string }[] = Array.isArray(body?.data) ? body.data : [];
      ids.push(...chunk.map((_, j) => data[j]?.id ?? null));
    }
    if (i + 100 < recipients.length) await sleep(600); // Resend allows a couple of requests a second
  }
  return { ids, error };
}

// ── Campaign history ─────────────────────────────────────────────────────────

export interface Campaign {
  id: string;
  subject: string;
  audience: string;
  sentAt: string;
  recipients: number;
  failed: number;
  skippedUnsubscribed: number;
}

export const EVENTS = ['delivered', 'opened', 'clicked', 'bounced', 'complained'] as const;
export type EventName = (typeof EVENTS)[number];

const LIST = 'email:campaigns';
const KEEP = 60 * 60 * 24 * 365; // a year

export function newCampaignId(): string {
  const t = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  return `c${t}${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Record a send. `to` lines up with `ids` (one address per message), so the
 * Sent tab can show who each message went to and whether they opened it.
 */
export async function saveCampaign(redis: Cfg, c: Campaign, ids: (string | null)[], to: string[] = []) {
  const cmds: string[][] = [
    ['SET', `email:campaign:${c.id}`, JSON.stringify(c), 'EX', String(KEEP)],
    ['LPUSH', LIST, c.id],
    ['LTRIM', LIST, '0', '99'],
  ];
  // Email id → campaign, so delivery and open events can be counted per campaign.
  for (const id of ids) if (id) cmds.push(['SET', `email:msg:${id}`, c.id, 'EX', String(60 * 60 * 24 * 90)]);
  // Email id → address, for the per-person list.
  const pairs = ids.flatMap((id, i) => (id && to[i] ? [id, norm(to[i])] : []));
  for (let i = 0; i < pairs.length; i += 400) cmds.push(['HSET', `email:c:${c.id}:to`, ...pairs.slice(i, i + 400)]);
  if (pairs.length) cmds.push(['EXPIRE', `email:c:${c.id}:to`, String(KEEP)]);
  for (let i = 0; i < cmds.length; i += 500) await redisPipeline(redis, cmds.slice(i, i + 500));
}

export async function listCampaigns(redis: Cfg): Promise<(Campaign & Record<EventName, number>)[]> {
  const ids = ((await redisCommand(redis, ['LRANGE', LIST, '0', '29'])) as string[] | null) ?? [];
  if (!ids.length) return [];
  const raw = await redisPipeline(redis, ids.map((id) => ['GET', `email:campaign:${id}`]));
  const counts = await redisPipeline(redis, ids.flatMap((id) => EVENTS.map((e) => ['SCARD', `email:c:${id}:${e}`])));
  return ids
    .map((id, i) => {
      try {
        const c = JSON.parse(String(raw[i])) as Campaign;
        const n = Object.fromEntries(EVENTS.map((e, j) => [e, Number(counts[i * EVENTS.length + j]) || 0])) as Record<EventName, number>;
        return { ...c, ...n };
      } catch {
        return null;
      }
    })
    .filter((c): c is Campaign & Record<EventName, number> => !!c);
}

/** Record a Resend event against its campaign; bounces and complaints also stop future email to that address. */
export async function recordEvent(redis: Cfg, type: string, emailId: string, to: string[]) {
  const e = type.replace(/^email\./, '') as EventName;
  if (!EVENTS.includes(e)) return;
  if ((e === 'bounced' || e === 'complained') && to.length) {
    await redisCommand(redis, ['SADD', UNSUB, ...to.map(emailHash)]);
  }
  const campaign = (await redisCommand(redis, ['GET', `email:msg:${emailId}`])) as string | null;
  if (!campaign) return; // a test send, or a message older than 90 days
  await redisPipeline(redis, [
    ['SADD', `email:c:${campaign}:${e}`, emailId],
    ['EXPIRE', `email:c:${campaign}:${e}`, String(KEEP)],
  ]);
}

/**
 * Run once in SonoBuddy Registry Prep's Supabase (SQL editor). It lets admin
 * accounts, including the analytics reader account, list who can be emailed.
 * Read-only; test and admin accounts are left out.
 */
export const AUDIENCE_SQL = `-- SonoBuddy analytics: who can be emailed (admins only, read-only)
create or replace function public.email_audience()
returns table (
  user_id uuid, email text, name text, plan text, pro boolean,
  exam_focus text, exam_date date, signed_up timestamptz, last_active timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query
  select
    u.id,
    u.email::text,
    coalesce(p.display_name, u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')::text,
    coalesce(e.plan, 'free')::text,
    (coalesce(e.plan, 'free') <> 'free' and coalesce(e.status, 'active') = 'active'
      and (e.expires_at is null or e.expires_at > now())),
    p.exam_focus::text,
    p.exam_date,
    u.created_at,
    greatest(u.last_sign_in_at, up.updated_at,
      (select max(d.last_seen_at) from public.devices d where d.user_id = u.id))
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.entitlements e on e.user_id = u.id
  left join public.user_progress up on up.user_id = u.id
  where u.email is not null
    and u.email_confirmed_at is not null
    and u.deleted_at is null
    and not exists (select 1 from public.admins a where a.user_id = u.id);
end;
$$;

revoke all on function public.email_audience() from public, anon;
grant execute on function public.email_audience() to authenticated;
`;

/** Who an audience reaches right now: matching members, one per address, minus unsubscribes. */
export async function resolveAudience(redis: Cfg, audience: Audience, members?: Member[]) {
  const all = members ?? (await loadMembers(redis));
  const now = Date.now();
  const unique = Array.from(new Map(all.filter((m) => matches(m, audience, now)).map((m) => [norm(m.email), m])).values());
  const off = await suppressed(redis, unique.map((m) => m.email));
  const reach = unique.filter((m) => !off.has(norm(m.email)));
  return { reach, skippedUnsubscribed: unique.length - reach.length };
}

/** Send a draft to everyone an audience reaches and record it in the history. */
export async function sendCampaign(redis: Cfg, draft: Draft, audience: Audience, opts: { label?: string; reach?: Member[]; skipped?: number } = {}) {
  const address = postalAddress();
  if (!address) throw new Error('Add your mailing address first (EMAIL_POSTAL_ADDRESS in Vercel).');
  const r = opts.reach ? { reach: opts.reach, skippedUnsubscribed: opts.skipped ?? 0 } : await resolveAudience(redis, audience);
  if (!r.reach.length) return { sent: 0, failed: 0, count: 0 };
  const id = newCampaignId();
  const { ids, error } = await sendAll(draft, r.reach.map((m) => ({ email: m.email, name: m.name })), id, address);
  const failed = ids.filter((x) => !x).length;
  await saveCampaign(redis, {
    id,
    subject: draft.subject,
    audience: opts.label ?? describeAudience(audience),
    sentAt: new Date().toISOString(),
    recipients: r.reach.length - failed,
    failed,
    skippedUnsubscribed: r.skippedUnsubscribed,
  }, ids, r.reach.map((m) => m.email));
  return { sent: r.reach.length - failed, failed, count: r.reach.length, error, ids };
}

export interface RecipientStatus { email: string; delivered: boolean; opened: boolean; clicked: boolean; bounced: boolean }

/** Everyone one send went to, with what happened to their copy. Null for sends made before this was recorded. */
export async function campaignRecipients(redis: Cfg, campaign: string): Promise<RecipientStatus[] | null> {
  const flat = ((await redisCommand(redis, ['HGETALL', `email:c:${campaign}:to`])) as string[] | null) ?? [];
  if (!flat.length) return null;
  const sets = await redisPipeline(redis, EVENTS.map((e) => ['SMEMBERS', `email:c:${campaign}:${e}`]));
  const has = Object.fromEntries(EVENTS.map((e, i) => [e, new Set((sets[i] as string[] | null) ?? [])])) as Record<EventName, Set<string>>;
  const out: RecipientStatus[] = [];
  for (let i = 0; i < flat.length; i += 2) {
    const id = flat[i];
    out.push({
      email: flat[i + 1],
      delivered: has.delivered.has(id),
      opened: has.opened.has(id) || has.clicked.has(id),
      clicked: has.clicked.has(id),
      bounced: has.bounced.has(id) || has.complained.has(id),
    });
  }
  return out.sort((a, b) => Number(b.clicked) - Number(a.clicked) || Number(b.opened) - Number(a.opened) || a.email.localeCompare(b.email));
}
