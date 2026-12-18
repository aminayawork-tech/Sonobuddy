import { put } from '@vercel/blob';
import { redisCommand } from '@/lib/redis';

/**
 * Sound for social posts: instrumental tracks from ElevenLabs Music and
 * voiceovers from ElevenLabs text-to-speech, stored in Vercel Blob so the
 * planner can mix them into videos and Buffer can download the results.
 * Needs ELEVENLABS_API_KEY (paid plan for music) and a Blob store
 * (BLOB_READ_WRITE_TOKEN, added by Vercel when the store is connected).
 */

type Cfg = { url: string; token: string };
const API = 'https://api.elevenlabs.io';
const TRACKS = 'social:tracks';

export interface Track { id: string; name: string; prompt: string; url: string; seconds: number; createdAt: string }
export interface Voice { id: string; name: string; preview: string | null; labels: Record<string, string> }

export const elevenKey = () => process.env.ELEVENLABS_API_KEY || null;
/**
 * The Blob store's read-write token. Vercel names it BLOB_READ_WRITE_TOKEN unless a
 * custom prefix was chosen when connecting the store, so accept any *_READ_WRITE_TOKEN
 * holding a Blob token.
 */
export function blobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
  for (const [k, v] of Object.entries(process.env)) if (k.endsWith('READ_WRITE_TOKEN') && v?.startsWith('vercel_blob_rw_')) return v;
  return undefined;
}
/**
 * How this deployment reaches its Blob store: a read-write token (older stores), or
 * Vercel's built-in sign-in (OIDC) with BLOB_STORE_ID, which newer stores use instead.
 */
export const blobMode = (): 'token' | 'oidc' | null => (blobToken() ? 'token' : process.env.BLOB_STORE_ID ? 'oidc' : null);
export const blobReady = () => blobMode() !== null;
/** Names (never values) of variables that look Blob-related, to explain a missing store. */
export const blobVarNames = () => Object.keys(process.env).filter((k) => /BLOB|READ_WRITE_TOKEN/.test(k)).sort();

/** Starter library: instrumental, social-length, no artist names (ElevenLabs refuses copyrighted prompts). */
export const STARTER_TRACKS: { name: string; prompt: string }[] = [
  { name: 'Lo-fi study', prompt: 'Warm lo-fi hip hop beat, mellow keys, soft vinyl crackle, relaxed and positive, instrumental, for a short social video' },
  { name: 'Upbeat pop', prompt: 'Bright upbeat pop instrumental, catchy synth hook, claps, energetic, 118 bpm, feel-good, for a short social video' },
  { name: 'Chill acoustic', prompt: 'Calm acoustic guitar with light percussion, warm and friendly, instrumental' },
  { name: 'Soft piano', prompt: 'Soft inspiring piano with gentle strings, hopeful, instrumental' },
  { name: 'Playful', prompt: 'Playful quirky pizzicato strings and light percussion, comedic and lighthearted, instrumental' },
  { name: 'Trap beat', prompt: 'Confident modern trap beat, punchy 808s and crisp hi-hats, no vocals, instrumental' },
];

async function eleven(path: string, body: unknown, query = ''): Promise<ArrayBuffer> {
  const key = elevenKey();
  if (!key) throw new Error('ElevenLabs isn’t connected. Add ELEVENLABS_API_KEY in Vercel.');
  const res = await fetch(`${API}${path}${query}`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    let msg = t.slice(0, 300);
    try { const j = JSON.parse(t); msg = j?.detail?.message || j?.detail?.status || (typeof j?.detail === 'string' ? j.detail : '') || msg; } catch { /* plain text */ }
    if (res.status === 401) throw new Error('ElevenLabs rejected the API key. Check ELEVENLABS_API_KEY in Vercel.');
    if (res.status === 402 || /plan|subscription|paid/i.test(msg)) throw new Error(`ElevenLabs: ${msg || 'this needs a paid plan'}`);
    throw new Error(`ElevenLabs error (${res.status}): ${msg}`);
  }
  return res.arrayBuffer();
}

async function store(path: string, data: ArrayBuffer, contentType: string): Promise<string> {
  if (!blobReady()) throw new Error('No file storage yet. In Vercel, open Storage → Create → Blob and connect it to this project.');
  const { url } = await put(path, Buffer.from(data), { access: 'public', contentType, addRandomSuffix: true, ...(blobToken() ? { token: blobToken() } : {}) });
  return url;
}

export async function listTracks(cfg: Cfg): Promise<Track[]> {
  const flat = (await redisCommand(cfg, ['HGETALL', TRACKS])) as string[] | null;
  const out: Track[] = [];
  for (let i = 1; flat && i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch { /* skip */ } }
  return out.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function deleteTrack(cfg: Cfg, id: string) { await redisCommand(cfg, ['HDEL', TRACKS, id]); }

/** Compose an instrumental track and add it to the library. */
export async function makeTrack(cfg: Cfg, name: string, prompt: string, seconds: number): Promise<Track> {
  const secs = Math.max(5, Math.min(60, Math.round(seconds)));
  const audio = await eleven('/v1/music', { prompt, music_length_ms: secs * 1000, force_instrumental: true }, '?output_format=mp3_44100_128');
  const id = `trk-${Date.now().toString(36)}`;
  const url = await store(`social/audio/${id}.mp3`, audio, 'audio/mpeg');
  const t: Track = { id, name: name.slice(0, 60) || 'Track', prompt: prompt.slice(0, 500), url, seconds: secs, createdAt: new Date().toISOString() };
  await redisCommand(cfg, ['HSET', TRACKS, id, JSON.stringify(t)]);
  return t;
}

/** Speak a script with one of the account's voices; returns the stored MP3's URL. */
export async function makeVoiceover(text: string, voiceId: string): Promise<string> {
  if (!/^[A-Za-z0-9]{8,40}$/.test(voiceId)) throw new Error('Pick a voice');
  const audio = await eleven(`/v1/text-to-speech/${voiceId}`, { text: text.slice(0, 2500), model_id: 'eleven_multilingual_v2' }, '?output_format=mp3_44100_128');
  return store(`social/voice/${Date.now().toString(36)}.mp3`, audio, 'audio/mpeg');
}

export async function listVoices(): Promise<Voice[]> {
  const key = elevenKey();
  if (!key) return [];
  const res = await fetch(`${API}/v2/voices?page_size=60&sort=name&sort_direction=asc`, { headers: { 'xi-api-key': key }, cache: 'no-store' });
  if (!res.ok) return [];
  const body = await res.json().catch(() => null) as { voices?: { voice_id: string; name: string; preview_url?: string | null; labels?: Record<string, string> }[] } | null;
  return (body?.voices ?? []).map((v) => ({ id: v.voice_id, name: v.name, preview: v.preview_url ?? null, labels: v.labels ?? {} }));
}
