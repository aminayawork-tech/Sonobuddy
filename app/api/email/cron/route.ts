import { NextRequest, NextResponse } from 'next/server';
import { redisConfig } from '@/lib/redis';
import { loadMembers } from '@/lib/email/server';
import { runAutomations, runScheduled } from '@/lib/email/automation';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/**
 * Every morning (Vercel Cron, see vercel.json; ~9 AM US Eastern): send the
 * emails scheduled for today, then today's automatic emails.
 * Protected by CRON_SECRET, which Vercel sends as a bearer token.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const cfg = redisConfig();
  if (!cfg) return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  try {
    const members = await loadMembers(cfg);
    const scheduled = await runScheduled(cfg, members);
    const automatic = await runAutomations(cfg, { members });
    return NextResponse.json({ ok: true, scheduled, automatic });
  } catch (e) {
    console.error('Email cron failed:', e);
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
