import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { missingVars } from '@/lib/suite/remote';
import {
  AUDIENCE_SQL, cleanAudience, cleanDraft, describeAudience, listCampaigns, loadMembers, matches,
  newCampaignId, postalAddress, saveCampaign, sendAll, suppressed, unsubscribeUrl, type Member,
} from '@/lib/email/server';

export const dynamic = 'force-dynamic';
// A large send runs Resend batches back to back.
export const maxDuration = 300;

const json = (b: unknown, status = 200) => NextResponse.json(b, { status, headers: noStore });

/** What's set up, the registries people study, and past emails. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const missing = [
    ...(process.env.RESEND_API_KEY ? [] : ['RESEND_API_KEY']),
    ...(postalAddress() ? [] : ['EMAIL_POSTAL_ADDRESS']),
    ...missingVars('prep').map((v) => v),
  ];
  let members: Member[] | null = null;
  let audienceError: string | null = null;
  let needsFunction = false;
  if (!missingVars('prep').length) {
    try {
      members = await loadMembers(g.cfg);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg === 'missing-function') needsFunction = true;
      else audienceError = msg;
    }
  }
  const registries = members
    ? Array.from(members.reduce((m, x) => (x.exam_focus ? m.set(x.exam_focus, (m.get(x.exam_focus) ?? 0) + 1) : m), new Map<string, number>()))
        .sort((a, b) => b[1] - a[1])
        .map(([id, count]) => ({ id, count }))
    : [];
  const campaigns = await listCampaigns(g.cfg).catch(() => []);
  return json({
    missing,
    needsFunction,
    sql: needsFunction ? AUDIENCE_SQL : undefined,
    audienceError,
    total: members?.length ?? null,
    registries,
    campaigns,
    webhook: !!process.env.RESEND_WEBHOOK_SECRET,
  });
}

/**
 * actions:
 *  count  { audience }                 → how many people it reaches
 *  test   { draft, to }                → send one copy to an address you choose
 *  send   { draft, audience, expect }  → send to everyone in the audience
 */
export async function POST(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const b = await req.json().catch(() => ({}));
  const action = String(b?.action ?? '');

  if (action === 'test') {
    const draft = cleanDraft(b.draft);
    const to = typeof b.to === 'string' ? b.to.trim().toLowerCase() : '';
    if (!draft) return json({ error: 'Add a subject and a message first.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return json({ error: 'Enter the email address to send the test to.' }, 400);
    const address = postalAddress() ?? '(Your mailing address goes here: set EMAIL_POSTAL_ADDRESS in Vercel)';
    const { ids, error } = await sendAll({ ...draft, subject: `[Test] ${draft.subject}` }, [{ email: to, name: null }], 'test', address);
    if (!ids[0]) return json({ error: error || 'Resend didn’t accept the email.' }, 502);
    return json({ ok: true });
  }

  if (action !== 'count' && action !== 'send') return json({ error: 'Unknown action' }, 400);

  const audience = cleanAudience(b.audience);
  let members: Member[];
  try {
    members = await loadMembers(g.cfg);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return json({ error: msg === 'missing-function' ? 'Run the setup SQL in Supabase first.' : msg }, 503);
  }
  const now = Date.now();
  const picked = members.filter((m) => matches(m, audience, now));
  // One email per address, even if an address appears twice.
  const unique = Array.from(new Map(picked.map((m) => [m.email.trim().toLowerCase(), m])).values());
  const off = await suppressed(g.cfg, unique.map((m) => m.email));
  const reach = unique.filter((m) => !off.has(m.email.trim().toLowerCase()));

  if (action === 'count') {
    return json({ count: reach.length, unsubscribed: unique.length - reach.length, description: describeAudience(audience) });
  }

  // send
  const draft = cleanDraft(b.draft);
  if (!draft) return json({ error: 'Add a subject and a message first.' }, 400);
  const address = postalAddress();
  if (!address) return json({ error: 'Add your mailing address first (EMAIL_POSTAL_ADDRESS in Vercel). The law requires it in marketing email.' }, 400);
  if (!reach.length) return json({ error: 'Nobody matches that audience.' }, 400);
  // The confirm step showed a number; refuse if the audience changed a lot since.
  const expect = Number(b.expect);
  if (!Number.isFinite(expect) || Math.abs(reach.length - expect) > Math.max(5, expect * 0.1)) {
    return json({ error: `The audience is now ${reach.length} people. Check it and confirm again.`, count: reach.length }, 409);
  }
  // Fail fast on a broken signing setup rather than mid-send.
  unsubscribeUrl('check@example.com');

  const id = newCampaignId();
  const { ids, error } = await sendAll(draft, reach.map((m) => ({ email: m.email, name: m.name })), id, address);
  const failed = ids.filter((x) => !x).length;
  await saveCampaign(g.cfg, {
    id,
    subject: draft.subject,
    audience: describeAudience(audience),
    sentAt: new Date().toISOString(),
    recipients: reach.length - failed,
    failed,
    skippedUnsubscribed: unique.length - reach.length,
  }, ids);
  if (failed === reach.length) return json({ error: error || 'Resend didn’t accept the emails.' }, 502);
  return json({ ok: true, sent: reach.length - failed, failed, error });
}
