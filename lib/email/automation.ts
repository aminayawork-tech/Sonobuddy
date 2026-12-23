import { randomBytes } from 'crypto';
import { redisCommand, redisPipeline } from '@/lib/redis';
import {
  ALL, cleanAudience, cleanDraft, emailHash, loadMembers, newCampaignId, postalAddress, resolveAudience,
  saveCampaign, sendAll, sendCampaign, suppressed, type Audience, type Member,
} from './server';
import { AUTOMATIONS, type AutomationId } from './templates';

type Cfg = { url: string; token: string };
const DAY = 86_400_000;

/** Today's date in US Eastern time (YYYY-MM-DD), which is what "send on" dates mean. */
export const todayET = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());

// ── Saved emails (the library) ───────────────────────────────────────────────

export interface SavedEmail {
  id: string;
  name: string;
  subject: string;
  body: string;
  audience: Audience;
  status: 'draft' | 'scheduled' | 'sent';
  /** YYYY-MM-DD (US Eastern) when scheduled; sent that morning. */
  sendOn?: string;
  sentAt?: string;
  sentCount?: number;
  createdAt: string;
  updatedAt: string;
}

const LIB = 'email:library';

export async function listEmails(redis: Cfg): Promise<SavedEmail[]> {
  const flat = ((await redisCommand(redis, ['HGETALL', LIB])) as string[] | null) ?? [];
  const out: SavedEmail[] = [];
  for (let i = 1; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch { /* skip */ } }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getEmail(redis: Cfg, id: string): Promise<SavedEmail | null> {
  const raw = (await redisCommand(redis, ['HGET', LIB, id])) as string | null;
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

/** Create or update a saved email's content. Sent emails are kept as a record and can't be edited. */
export async function saveEmail(redis: Cfg, input: Partial<SavedEmail>): Promise<SavedEmail> {
  const now = new Date().toISOString();
  const id = typeof input.id === 'string' && /^e[a-z0-9]{6,20}$/.test(input.id) ? input.id : `e${randomBytes(6).toString('hex')}`;
  const prev = await getEmail(redis, id);
  if (prev?.status === 'sent') throw new Error('This email was already sent. Duplicate it to send it again.');
  const e: SavedEmail = {
    id,
    name: (typeof input.name === 'string' ? input.name.trim().slice(0, 80) : '') || prev?.name || 'Untitled email',
    subject: typeof input.subject === 'string' ? input.subject.slice(0, 150) : prev?.subject ?? '',
    body: typeof input.body === 'string' ? input.body.slice(0, 20_000) : prev?.body ?? '',
    audience: input.audience ? cleanAudience(input.audience) : prev?.audience ?? ALL,
    status: prev?.status ?? 'draft',
    sendOn: prev?.sendOn,
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };
  await redisCommand(redis, ['HSET', LIB, id, JSON.stringify(e)]);
  return e;
}

export async function deleteEmail(redis: Cfg, id: string) {
  await redisCommand(redis, ['HDEL', LIB, id]);
}

export async function scheduleEmail(redis: Cfg, id: string, sendOn: string | null): Promise<SavedEmail> {
  const e = await getEmail(redis, id);
  if (!e) throw new Error('Email not found.');
  if (e.status === 'sent') throw new Error('This email was already sent.');
  if (sendOn) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(sendOn) || sendOn < todayET()) throw new Error('Pick today or a later date.');
    if (!cleanDraft(e)) throw new Error('Add a subject and a message first.');
    if (!postalAddress()) throw new Error('Add your mailing address first (EMAIL_POSTAL_ADDRESS in Vercel).');
  }
  const next: SavedEmail = { ...e, status: sendOn ? 'scheduled' : 'draft', sendOn: sendOn ?? undefined, updatedAt: new Date().toISOString() };
  await redisCommand(redis, ['HSET', LIB, id, JSON.stringify(next)]);
  return next;
}

/** Send a saved email now to its audience, and keep it in the library as sent. */
export async function sendSavedEmail(redis: Cfg, id: string, members?: Member[]) {
  const e = await getEmail(redis, id);
  if (!e) throw new Error('Email not found.');
  if (e.status === 'sent') throw new Error('This email was already sent.');
  const draft = cleanDraft(e);
  if (!draft) throw new Error('Add a subject and a message first.');
  // Mark it first so an overlapping run can't send it twice.
  const lock = await redisCommand(redis, ['SET', `email:sending:${id}`, '1', 'NX', 'EX', '900']);
  if (lock !== 'OK') throw new Error('This email is already being sent.');
  try {
    const { reach, skippedUnsubscribed } = await resolveAudience(redis, e.audience, members);
    const r = await sendCampaign(redis, draft, e.audience, { reach, skipped: skippedUnsubscribed });
    const done: SavedEmail = { ...e, status: 'sent', sendOn: undefined, sentAt: new Date().toISOString(), sentCount: r.sent, updatedAt: new Date().toISOString() };
    await redisCommand(redis, ['HSET', LIB, id, JSON.stringify(done)]);
    return r;
  } finally {
    await redisCommand(redis, ['DEL', `email:sending:${id}`]);
  }
}

// ── Automatic emails ─────────────────────────────────────────────────────────

export interface AutomationConfig { enabled: boolean; subject: string; body: string; enabledAt?: string }

const AUTO = 'email:auto';
const STATS = 'email:auto:sent';
const PRO_SEEN = 'email:auto:proseen';
const PRO_SEEDED = 'email:auto:proseeded';
/** One automatic email per person every few days, so nobody gets several in a row. */
const COOLDOWN_DAYS = 3;

export async function automationConfigs(redis: Cfg): Promise<Record<AutomationId, AutomationConfig>> {
  const flat = ((await redisCommand(redis, ['HGETALL', AUTO])) as string[] | null) ?? [];
  const saved: Record<string, AutomationConfig> = {};
  for (let i = 0; i < flat.length; i += 2) { try { saved[flat[i]] = JSON.parse(flat[i + 1]); } catch { /* skip */ } }
  return Object.fromEntries(AUTOMATIONS.map((a) => [a.id, saved[a.id] ?? { enabled: false, subject: a.subject, body: a.body }])) as Record<AutomationId, AutomationConfig>;
}

export async function saveAutomation(redis: Cfg, id: AutomationId, input: Partial<AutomationConfig>) {
  if (!AUTOMATIONS.some((a) => a.id === id)) throw new Error('Unknown automatic email.');
  const cur = (await automationConfigs(redis))[id];
  const enabled = typeof input.enabled === 'boolean' ? input.enabled : cur.enabled;
  if (enabled && !postalAddress()) throw new Error('Add your mailing address first (EMAIL_POSTAL_ADDRESS in Vercel).');
  const next: AutomationConfig = {
    enabled,
    subject: typeof input.subject === 'string' ? input.subject.slice(0, 150) : cur.subject,
    body: typeof input.body === 'string' ? input.body.slice(0, 20_000) : cur.body,
    // Switching on starts the clock, so people who signed up before don't all get a welcome.
    enabledAt: enabled ? (cur.enabled && cur.enabledAt ? cur.enabledAt : new Date().toISOString()) : undefined,
  };
  if (enabled && !cleanDraft(next)) throw new Error('Add a subject and a message first.');
  await redisCommand(redis, ['HSET', AUTO, id, JSON.stringify(next)]);
  return next;
}

export async function automationTotals(redis: Cfg): Promise<Record<string, number>> {
  const flat = ((await redisCommand(redis, ['HGETALL', STATS])) as string[] | null) ?? [];
  const out: Record<string, number> = {};
  for (let i = 0; i < flat.length; i += 2) out[flat[i]] = Number(flat[i + 1]) || 0;
  return out;
}

const dayOf = (iso: string | null) => (iso ? iso.slice(0, 10) : 'never');

/**
 * Who each automatic email is due for today, as [person, once-only key].
 * The key makes each email go to a person once (or once per inactive stretch / exam date).
 */
function due(id: AutomationId, m: Member, cfg: AutomationConfig, now: number, today: string, proSeen: Set<string> | null): string | null {
  const signed = Date.parse(m.signed_up);
  const last = Date.parse(m.last_active ?? m.signed_up);
  const idle = (now - last) / DAY;
  switch (id) {
    case 'welcome':
      return cfg.enabledAt && signed >= Date.parse(cfg.enabledAt) && now - signed <= 3 * DAY ? m.user_id : null;
    case 'upgraded':
      return proSeen && m.pro && !proSeen.has(m.user_id) ? m.user_id : null;
    case 'exam': {
      if (!m.exam_date) return null;
      const days = (Date.parse(`${m.exam_date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / DAY;
      return days >= 7 && days <= 14 ? `${m.user_id}:${m.exam_date}` : null;
    }
    case 'nudge7':
      return idle >= 7 && idle < 30 ? `${m.user_id}:${dayOf(m.last_active)}` : null;
    case 'nudge3':
      return !m.pro && now - signed >= 3 * DAY && idle >= 3 && idle < 7 ? `${m.user_id}:${dayOf(m.last_active)}` : null;
  }
}

export interface RunResult { sent: Record<string, number>; due: Record<string, number>; skippedLimit: number; error?: string }

/**
 * Work out who each automatic email is due for and (unless dryRun) send it.
 * Runs every morning from the cron, or on demand from the dashboard.
 */
export async function runAutomations(redis: Cfg, opts: { dryRun?: boolean; members?: Member[] } = {}): Promise<RunResult> {
  const configs = await automationConfigs(redis);
  const active = AUTOMATIONS.filter((a) => configs[a.id].enabled);
  const result: RunResult = { sent: {}, due: {}, skippedLimit: 0 };
  if (!active.length) return result;
  const address = postalAddress();
  if (!address && !opts.dryRun) return { ...result, error: 'EMAIL_POSTAL_ADDRESS is not set' };

  const members = opts.members ?? (await loadMembers(redis));
  const now = Date.now();
  const today = todayET();

  // Pro "seen" list: on the first run everyone already Pro is recorded, so only new upgrades get thanked.
  let proSeen: Set<string> | null = null;
  if (configs.upgraded.enabled) {
    const seeded = await redisCommand(redis, ['GET', PRO_SEEDED]);
    if (seeded) proSeen = new Set(((await redisCommand(redis, ['SMEMBERS', PRO_SEEN])) as string[] | null) ?? []);
    else if (!opts.dryRun) {
      const pros = members.filter((m) => m.pro).map((m) => m.user_id);
      if (pros.length) await redisCommand(redis, ['SADD', PRO_SEEN, ...pros]);
      await redisCommand(redis, ['SET', PRO_SEEDED, '1']);
    }
  }

  const off = await suppressed(redis, members.map((m) => m.email));
  const eligible = members.filter((m) => !off.has(m.email.trim().toLowerCase()));

  // Pick at most one automatic email per person, in priority order.
  const picks = new Map<AutomationId, { m: Member; key: string }[]>();
  const taken = new Set<string>();
  const candidates: { a: AutomationId; m: Member; key: string }[] = [];
  for (const a of active) {
    for (const m of eligible) {
      if (taken.has(m.user_id)) continue;
      const key = due(a.id, m, configs[a.id], now, today, proSeen);
      if (key) candidates.push({ a: a.id, m, key });
    }
    // A person due for a higher-priority email isn't considered for lower ones today.
    for (const c of candidates) if (c.a === a.id) taken.add(c.m.user_id);
  }
  if (!candidates.length) return result;

  // Drop anything already sent (once-only keys) and anyone emailed automatically in the last few days.
  const sentFlags = await redisPipeline(redis, candidates.map((c) => ['EXISTS', `email:auto:done:${c.a}:${c.key}`]));
  const cool = await redisPipeline(redis, candidates.map((c) => ['EXISTS', `email:auto:cool:${emailHash(c.m.email)}`]));
  candidates.forEach((c, i) => {
    if (Number(sentFlags[i]) === 1) return;
    // Thank-yous and welcomes go out regardless of the cooldown; nudges respect it.
    if (Number(cool[i]) === 1 && (c.a === 'nudge3' || c.a === 'nudge7' || c.a === 'exam')) return;
    const list = picks.get(c.a) ?? [];
    list.push({ m: c.m, key: c.key });
    picks.set(c.a, list);
  });
  picks.forEach((list, a) => { result.due[a] = list.length; });
  if (opts.dryRun) return result;

  // Stay under the email provider's daily allowance (Resend's free plan: 100 a day).
  let budget = Math.max(1, Number(process.env.EMAIL_DAILY_LIMIT) || 90);
  for (const a of active) {
    const list = picks.get(a.id);
    if (!list?.length) continue;
    const batch = list.slice(0, budget);
    result.skippedLimit += list.length - batch.length;
    if (!batch.length) continue;
    budget -= batch.length;
    const cfg = configs[a.id];
    const campaign = newCampaignId();
    const { ids, error } = await sendAll({ subject: cfg.subject, body: cfg.body }, batch.map((x) => ({ email: x.m.email, name: x.m.name })), campaign, address!);
    if (error) result.error = error;
    const ok = batch.filter((_, i) => ids[i]);
    const cmds: string[][] = [];
    for (const x of ok) {
      cmds.push(['SET', `email:auto:done:${a.id}:${x.key}`, '1', 'EX', String(400 * 24 * 3600)]);
      cmds.push(['SET', `email:auto:cool:${emailHash(x.m.email)}`, '1', 'EX', String(COOLDOWN_DAYS * 24 * 3600)]);
      if (a.id === 'upgraded') cmds.push(['SADD', PRO_SEEN, x.m.user_id]);
    }
    if (ok.length) cmds.push(['HINCRBY', STATS, a.id, String(ok.length)]);
    if (cmds.length) await redisPipeline(redis, cmds);
    await saveCampaign(redis, {
      id: campaign,
      subject: cfg.subject,
      audience: `Automatic: ${a.name}`,
      sentAt: new Date().toISOString(),
      recipients: ok.length,
      failed: batch.length - ok.length,
      skippedUnsubscribed: 0,
    }, ids, batch.map((x) => x.m.email));
    result.sent[a.id] = ok.length;
  }

  return result;
}

/** Send every scheduled email whose date has come. */
export async function runScheduled(redis: Cfg, members?: Member[]) {
  const today = todayET();
  const dueNow = (await listEmails(redis)).filter((e) => e.status === 'scheduled' && e.sendOn && e.sendOn <= today);
  const out: { id: string; sent?: number; error?: string }[] = [];
  for (const e of dueNow) {
    try {
      const r = await sendSavedEmail(redis, e.id, members);
      out.push({ id: e.id, sent: r.sent });
    } catch (err) {
      out.push({ id: e.id, error: err instanceof Error ? err.message : String(err) });
    }
  }
  return out;
}
