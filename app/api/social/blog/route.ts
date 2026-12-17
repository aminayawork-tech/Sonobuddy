import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { cleanPlan, deletePlan, getPlan, listPlans, savePlan } from '@/lib/social/blog';

export const dynamic = 'force-dynamic';

/** Planned blog posts. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  return NextResponse.json({ plans: await listPlans(g.cfg) }, { headers: noStore });
}

/** Create or update a plan: {plan}. */
export async function POST(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  let body: { plan?: { id?: unknown } };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400, headers: noStore }); }
  const existing = typeof body.plan?.id === 'string' && body.plan.id ? await getPlan(g.cfg, body.plan.id) : null;
  const plan = cleanPlan(body.plan, existing);
  if (!plan) return NextResponse.json({ error: 'Bad request' }, { status: 400, headers: noStore });
  await savePlan(g.cfg, plan);
  return NextResponse.json({ plan }, { headers: noStore });
}

export async function DELETE(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400, headers: noStore });
  await deletePlan(g.cfg, id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
