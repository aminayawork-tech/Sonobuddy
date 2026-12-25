import { NextRequest, NextResponse } from 'next/server';
import { redisConfig } from '@/lib/redis';
import { loadMembers } from '@/lib/email/server';
import { runAutomations, runScheduled, sentCount } from '@/lib/email/automation';
import { EMAIL_APPS } from '@/lib/email/apps';
import { missingVars } from '@/lib/suite/remote';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/**
 * Every morning (Vercel Cron, see vercel.json; ~9 AM US Eastern): for each
 * app (Registry Prep, then SonoBuddy AI), send the emails scheduled for
 * today, then today's automatic emails. The apps share one daily allowance.
 * Protected by CRON_SECRET, which Vercel sends as a bearer token.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const cfg = redisConfig();
  if (!cfg) return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  let budget = Math.max(1, Number(process.env.EMAIL_DAILY_LIMIT) || 90);
  const results: Record<string, unknown> = {};
  let failed = false;
  for (const app of EMAIL_APPS) {
    if (missingVars(app).length) { results[app] = { skipped: 'not connected' }; continue; }
    try {
      const members = await loadMembers(cfg, app);
      const scheduled = await runScheduled(cfg, members, app);
      const automatic = budget > 0 ? await runAutomations(cfg, { members, app, budget }) : { skipped: 'daily limit reached' };
      if ('sent' in automatic) budget -= sentCount(automatic);
      results[app] = { scheduled, automatic };
    } catch (e) {
      // One app failing (e.g. its setup SQL not run yet) doesn't stop the other.
      console.error(`Email cron failed for ${app}:`, e);
      results[app] = { error: e instanceof Error ? e.message : 'Failed' };
      failed = true;
    }
  }
  return NextResponse.json({ ok: !failed, ...results }, { status: failed ? 500 : 200 });
}
