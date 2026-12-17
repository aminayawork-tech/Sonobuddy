import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { bufferKey, getChannels, getOrganizationId } from '@/lib/social/buffer';

export const dynamic = 'force-dynamic';

/** Whether Buffer is connected, and the channels (social accounts) it can post to. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  if (!bufferKey()) return NextResponse.json({ connected: false, channels: [] }, { headers: noStore });
  try {
    const channels = await getChannels(await getOrganizationId());
    return NextResponse.json({ connected: true, channels }, { headers: noStore });
  } catch (e) {
    return NextResponse.json({ connected: false, channels: [], error: e instanceof Error ? e.message : 'Buffer error' }, { headers: noStore });
  }
}
