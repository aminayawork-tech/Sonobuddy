import { NextRequest, NextResponse } from 'next/server';
import { gate, noStore } from '@/lib/social/gate';
import { STARTER_TRACKS, blobMode, blobReady, blobVarNames, deleteTrack, elevenKey, listTracks, listVoices, makeTrack, makeVoiceover } from '@/lib/social/audio';

export const dynamic = 'force-dynamic';
// Composing music can take a while.
export const maxDuration = 60;

/** What's connected, the track library and the available voices. */
export async function GET(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const [tracks, voices] = await Promise.all([listTracks(g.cfg), listVoices().catch(() => [])]);
  return NextResponse.json({ eleven: !!elevenKey(), blob: blobReady(), blobMode: blobMode(), blobVars: blobReady() ? [] : blobVarNames(), tracks, voices, starters: STARTER_TRACKS }, { headers: noStore });
}

/** {action:'music', name, prompt, seconds} or {action:'voice', text, voiceId}. */
export async function POST(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400, headers: noStore }); }
  try {
    if (b.action === 'music') {
      const prompt = typeof b.prompt === 'string' ? b.prompt.trim() : '';
      if (!prompt) return NextResponse.json({ error: 'Describe the music' }, { status: 400, headers: noStore });
      const track = await makeTrack(g.cfg, typeof b.name === 'string' ? b.name : '', prompt, Number(b.seconds) || 20);
      return NextResponse.json({ track }, { headers: noStore });
    }
    if (b.action === 'voice') {
      const text = typeof b.text === 'string' ? b.text.trim() : '';
      if (!text) return NextResponse.json({ error: 'Write the voiceover script first' }, { status: 400, headers: noStore });
      const url = await makeVoiceover(text, String(b.voiceId ?? ''));
      return NextResponse.json({ url }, { headers: noStore });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400, headers: noStore });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 502, headers: noStore });
  }
}

export async function DELETE(req: NextRequest) {
  const g = await gate(req);
  if (g.error) return g.error;
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400, headers: noStore });
  await deleteTrack(g.cfg, id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
