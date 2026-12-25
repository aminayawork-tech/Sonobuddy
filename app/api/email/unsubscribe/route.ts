import { NextRequest, NextResponse } from 'next/server';
import { redisConfig } from '@/lib/redis';
import { unsubscribe, validUnsubscribe } from '@/lib/email/server';
import { BRANDS, cleanApp, type Brand } from '@/lib/email/apps';

export const dynamic = 'force-dynamic';

const page = (BRAND: Brand, title: string, body: string, status = 200) =>
  new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{margin:0;background:#F3F5F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND.ink}}
main{max-width:440px;margin:12vh auto 0;padding:0 16px}.card{background:#fff;border:1px solid #E2E8F0;border-radius:18px;padding:28px 24px}
.brand{font-weight:800;font-size:18px;margin:0 0 14px}.brand b{color:${BRAND.color}}h1{font-size:21px;margin:0 0 8px}p{font-size:15px;line-height:1.55;color:#475569;margin:0 0 18px}
button{background:${BRAND.color};color:#fff;border:0;border-radius:999px;font-weight:700;font-size:15px;padding:12px 22px;cursor:pointer}button:focus-visible{outline:3px solid #0F172A;outline-offset:2px}</style></head>
<body><main><p class="brand">Sono<b>Buddy</b> <span style="color:${BRAND.muted};font-weight:600">${BRAND.wordmark}</span></p><div class="card">${body}</div></main></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } }
  );

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function params(req: NextRequest) {
  const u = new URL(req.url);
  const app = cleanApp(u.searchParams.get('a'));
  return { email: (u.searchParams.get('e') ?? '').trim().toLowerCase(), token: u.searchParams.get('t') ?? '', app, BRAND: BRANDS[app] };
}

const invalid = (BRAND: Brand) => page(BRAND, 'Link not valid', '<h1>This link isn’t valid</h1><p>It may have been cut off. Use the unsubscribe link at the bottom of the email, or reply to the email and we’ll take you off the list.</p>', 400);

/**
 * Opening the link asks for a tap, so email scanners that follow links
 * don't unsubscribe people by accident. Mail apps' own unsubscribe button
 * posts directly (RFC 8058).
 */
export async function GET(req: NextRequest) {
  const { email, token, app, BRAND } = params(req);
  if (!email || !validUnsubscribe(email, token, app)) return invalid(BRAND);
  return page(BRAND, 'Unsubscribe', `<h1>Unsubscribe from ${BRAND.name} emails?</h1><p>${esc(email)} will stop getting tips and updates from us. Account emails, like password resets, still arrive.</p>
<form method="post"><button type="submit">Unsubscribe</button></form>`);
}

export async function POST(req: NextRequest) {
  const { email, token, app, BRAND } = params(req);
  if (!email || !validUnsubscribe(email, token, app)) return invalid(BRAND);
  const cfg = redisConfig();
  if (!cfg) return page(BRAND, 'Try again later', '<h1>Something went wrong</h1><p>Please try again in a minute, or reply to any of our emails and we’ll take you off the list.</p>', 503);
  try {
    await unsubscribe(cfg, email, app);
  } catch {
    return page(BRAND, 'Try again later', '<h1>Something went wrong</h1><p>Please try again in a minute, or reply to any of our emails and we’ll take you off the list.</p>', 503);
  }
  return page(BRAND, 'Unsubscribed', `<h1>You’re unsubscribed</h1><p>${esc(email)} won’t get any more tips or updates from ${BRAND.name}. Changed your mind? Reply to any of our emails.</p>`);
}
