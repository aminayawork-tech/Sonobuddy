import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { redisConfig } from '@/lib/redis';
import { recordEvent } from '@/lib/email/server';

export const dynamic = 'force-dynamic';

/**
 * Resend delivery events (delivered, opened, clicked, bounced, complained).
 * Resend signs each one (Svix format) with the webhook's signing secret,
 * stored in Vercel as RESEND_WEBHOOK_SECRET.
 */
function verified(secret: string, id: string, ts: string, sigs: string, body: string): boolean {
  if (!id || !ts || !sigs) return false;
  // Reject replays older than five minutes.
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = Buffer.from(createHmac('sha256', key).update(`${id}.${ts}.${body}`).digest('base64'));
  return sigs.split(' ').some((s) => {
    const v = Buffer.from(s.split(',')[1] ?? '');
    return v.length === expected.length && timingSafeEqual(v, expected);
  });
}

export async function POST(req: NextRequest) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  const cfg = redisConfig();
  if (!secret || !cfg) return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  const body = await req.text();
  const ok = verified(secret, req.headers.get('svix-id') ?? '', req.headers.get('svix-timestamp') ?? '', req.headers.get('svix-signature') ?? '', body);
  if (!ok) return NextResponse.json({ error: 'Bad signature' }, { status: 401 });
  try {
    const evt = JSON.parse(body) as { type?: string; data?: { email_id?: string; to?: string[] | string } };
    const to = Array.isArray(evt.data?.to) ? evt.data!.to : evt.data?.to ? [evt.data.to] : [];
    if (evt.type && evt.data?.email_id) await recordEvent(cfg, evt.type, evt.data.email_id, to);
  } catch (e) {
    console.error('Email webhook error:', e);
    // 500 makes Resend retry later.
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
