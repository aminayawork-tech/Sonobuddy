import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { missingVars } from '@/lib/suite/remote';
import { BRANDS, cleanApp } from '@/lib/email/apps';
import {
  audienceSql, campaignRecipients, cleanAudience, cleanDraft, describeAudience, listCampaigns, loadMembers, postalAddress,
  resolveAudience, sendAll, type Member,
} from '@/lib/email/server';
import {
  automationConfigs, automationTotals, deleteEmail, getEmail, listEmails, runAutomations, saveAutomation,
  saveEmail, scheduleEmail, sendSavedEmail, todayET,
} from '@/lib/email/automation';
import type { AutomationId } from '@/lib/email/templates';

export const dynamic = 'force-dynamic';
// A large send runs Resend batches back to back.
export const maxDuration = 300;

const json = (b: unknown, status = 200) => NextResponse.json(b, { status, headers: noStore });
/** A usable address, lowercased, or undefined. */
const cleanTo = (v: unknown) => {
  const to = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) ? to : undefined;
};
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Setup status, the email library, automatic emails, and past sends. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const app = cleanApp(req.nextUrl.searchParams.get('app'));
  const missing = [
    ...(process.env.RESEND_API_KEY ? [] : ['RESEND_API_KEY']),
    ...(postalAddress() ? [] : ['EMAIL_POSTAL_ADDRESS']),
    ...missingVars(app),
  ];
  let members: Member[] | null = null;
  let audienceError: string | null = null;
  let needsFunction = false;
  if (!missingVars(app).length) {
    try {
      members = await loadMembers(g.cfg, app);
    } catch (e) {
      if (msg(e) === 'missing-function') needsFunction = true;
      else audienceError = msg(e);
    }
  }
  const registries = members
    ? Array.from(members.reduce((m, x) => (x.exam_focus ? m.set(x.exam_focus, (m.get(x.exam_focus) ?? 0) + 1) : m), new Map<string, number>()))
        .sort((a, b) => b[1] - a[1])
        .map(([id, count]) => ({ id, count }))
    : [];
  const [campaigns, emails, configs, totals, preview] = await Promise.all([
    listCampaigns(g.cfg, app).catch(() => []),
    listEmails(g.cfg, app).catch(() => []),
    automationConfigs(g.cfg, app),
    automationTotals(g.cfg, app).catch(() => ({})),
    members ? runAutomations(g.cfg, { dryRun: true, members, app }).catch(() => null) : Promise.resolve(null),
  ]);
  return json({
    app,
    from: BRANDS[app].from,
    missing,
    needsFunction,
    sql: needsFunction ? audienceSql(app) : undefined,
    audienceError,
    total: members?.length ?? null,
    registries,
    campaigns,
    emails,
    automations: { configs, totals, due: preview?.due ?? {} },
    today: todayET(),
    webhook: !!process.env.RESEND_WEBHOOK_SECRET,
  });
}

/**
 * actions:
 *  count        { audience }                       → how many people it reaches
 *  test         { draft: {subject, body}, to }     → one copy to an address you choose
 *  saveEmail    { email }                          → create or update a saved email
 *  deleteEmail  { id }
 *  sendEmail    { id, expect }                     → send a saved email now
 *  schedule     { id, sendOn: 'YYYY-MM-DD'|null }  → send that morning (null = unschedule)
 *  saveAutomation { id, enabled?, subject?, body? }
 *  runAutomations {}                               → run today's automatic emails now
 *  recipients   { campaign }                       → who one send went to, and who opened
 */
export async function POST(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const b = await req.json().catch(() => ({}));
  const action = String(b?.action ?? '');
  const app = cleanApp(b?.app);
  try {
    switch (action) {
      case 'test': {
        const draft = cleanDraft(b.draft);
        const to = typeof b.to === 'string' ? b.to.trim().toLowerCase() : '';
        if (!draft) return json({ error: 'Add a subject and a message first.' }, 400);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return json({ error: 'Enter the email address to send the test to.' }, 400);
        const address = postalAddress() ?? '(Your mailing address goes here: set EMAIL_POSTAL_ADDRESS in Vercel)';
        // Sent exactly as people will get it: a "[Test]" subject reads as spam to filters.
        const { ids, error } = await sendAll(draft, [{ email: to, name: null }], 'test', address, app);
        if (!ids[0]) return json({ error: error || 'Resend didn’t accept the email.' }, 502);
        return json({ ok: true });
      }
      case 'count': {
        const audience = cleanAudience(b.audience);
        const { reach, skippedUnsubscribed } = await resolveAudience(g.cfg, audience, undefined, app);
        return json({ count: reach.length, unsubscribed: skippedUnsubscribed, description: describeAudience(audience, app) });
      }
      case 'saveEmail':
        return json({ email: await saveEmail(g.cfg, b.email ?? {}, app) });
      case 'deleteEmail':
        await deleteEmail(g.cfg, String(b.id ?? ''), app);
        return json({ ok: true });
      case 'schedule':
        return json({ email: await scheduleEmail(g.cfg, String(b.id ?? ''), b.sendOn ? String(b.sendOn) : null, app, cleanTo(b.copyTo)) });
      case 'sendEmail': {
        const e = await getEmail(g.cfg, String(b.id ?? ''), app);
        if (!e) return json({ error: 'Email not found.' }, 404);
        if (!postalAddress()) return json({ error: 'Add your mailing address first (EMAIL_POSTAL_ADDRESS in Vercel). The law requires it in marketing email.' }, 400);
        const members = await loadMembers(g.cfg, app);
        const { reach } = await resolveAudience(g.cfg, e.audience, members, app);
        if (!reach.length) return json({ error: 'Nobody matches this email’s audience.' }, 400);
        // The confirm step showed a number; refuse if the audience changed a lot since.
        const expect = Number(b.expect);
        if (!Number.isFinite(expect) || Math.abs(reach.length - expect) > Math.max(5, expect * 0.1)) {
          return json({ error: `The audience is now ${reach.length} people. Check it and confirm again.`, count: reach.length }, 409);
        }
        const r = await sendSavedEmail(g.cfg, e.id, members, app, cleanTo(b.copyTo));
        if (r.count && r.failed === r.count) return json({ error: r.error || 'Resend didn’t accept the emails.' }, 502);
        return json({ ok: true, sent: r.sent, failed: r.failed, error: r.error, copied: r.copied });
      }
      case 'saveAutomation':
        return json({ config: await saveAutomation(g.cfg, String(b.id ?? '') as AutomationId, b, app) });
      case 'recipients': {
        const list = await campaignRecipients(g.cfg, String(b.campaign ?? ''), app);
        if (!list) return json({ recipients: null });
        // Add first names where the person is still in the audience list.
        const names = new Map<string, string | null>();
        try { for (const m of await loadMembers(g.cfg, app)) names.set(m.email.trim().toLowerCase(), m.name); } catch { /* names are optional */ }
        return json({ recipients: list.map((r) => ({ ...r, name: names.get(r.email) ?? null })) });
      }
      case 'runAutomations':
        return json({ result: await runAutomations(g.cfg, { app }) });
      default:
        return json({ error: 'Unknown action' }, 400);
    }
  } catch (e) {
    const m = msg(e);
    return json({ error: m === 'missing-function' ? 'Run the setup SQL in Supabase first.' : m }, 400);
  }
}
