'use client';

/**
 * Sound for a post: pick a music track from the library (or compose one with
 * ElevenLabs), add an ElevenLabs voiceover, then make a video with the sound
 * mixed in. The finished video replaces the post's media (the original is
 * kept, so it can be re-made or undone). Videos must have sound before they
 * can be scheduled.
 */

import { useEffect, useRef, useState } from 'react';
import { upload, uploadPresigned } from '@vercel/blob/client';
import { Loader2, Mic, Music2, Pause, Play, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import type { PlannedPost, PostAudio } from '@/lib/social/types';
import { renderWithSound } from './renderSound';

interface Track { id: string; name: string; prompt: string; url: string; seconds: number }
interface Voice { id: string; name: string; preview: string | null; labels: Record<string, string> }
interface AudioInfo { eleven: boolean; blob: boolean; blobMode?: 'token' | 'oidc' | null; blobVars?: string[]; tracks: Track[]; voices: Voice[]; starters: { name: string; prompt: string }[] }

let cached: AudioInfo | null = null;

const DEFAULT_AUDIO: PostAudio = { musicVolume: 0.8, voiceVolume: 1 };

/** Sound settings that change the rendered video (everything but the render stamp). */
const soundKey = (a?: PostAudio) => JSON.stringify(a ? { ...a, renderedAt: undefined } : null);

export default function SoundPanel({ token, post, set, locked }: {
  token: string; post: PlannedPost; set: (patch: Partial<PlannedPost>) => void; locked: boolean;
}) {
  const [info, setInfo] = useState<AudioInfo | null>(cached);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [newPrompt, setNewPrompt] = useState('');
  const [newName, setNewName] = useState('');
  const [renderedKey, setRenderedKey] = useState(() => (post.audio?.renderedAt ? soundKey(post.audio) : ''));
  const audio = { ...DEFAULT_AUDIO, ...(post.audio ?? {}) };
  const source = (post.sourceMedia ?? post.media)[0];
  const isVideo = source?.type === 'video';

  const call = async (init?: RequestInit, qs = '') => {
    const res = await fetch(`/api/social/audio/${qs}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
      referrerPolicy: 'no-referrer',
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
    return body;
  };

  useEffect(() => {
    if (cached) return;
    call().then((b) => { cached = b; setInfo(b); }).catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setAudio = (patch: Partial<PostAudio>) => set({ audio: { ...audio, ...patch } });

  const makeTrack = async (name: string, prompt: string) => {
    const { track } = await call({ method: 'POST', body: JSON.stringify({ action: 'music', name, prompt, seconds: 20 }) });
    // Functional update: when several tracks are composed in a row, each one is added to
    // the latest list rather than replacing the previous track.
    setInfo((cur) => { const next = { ...cur!, tracks: [...cur!.tracks.filter((x) => x.id !== track.id), track] }; cached = next; return next; });
    return track as Track;
  };

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label); setError(null);
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong'); } finally { setBusy(null); setProgress(0); }
  };

  if (!info) return <p className="text-sm text-slate-500 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Loading sound options…</p>;

  const missing = [!info.eleven && 'ELEVENLABS_API_KEY (ElevenLabs, paid plan for music)', !info.blob && 'a Vercel Blob store (Storage → Create → Blob, connect to this project)'].filter(Boolean);
  if (missing.length) {
    return (
      <div className="rounded-xl bg-amber-50 p-3 text-[13px] text-amber-900">
        <p className="font-semibold">To add music and voiceovers, connect:</p>
        <ul className="list-disc pl-5 mt-1 space-y-0.5">{missing.map((m) => <li key={String(m)}>{m}</li>)}</ul>
        {!info.blob && (
          <p className="mt-1">
            {info.blobVars?.length
              ? <>This deployment has {info.blobVars.join(', ')}, but no Blob read-write token. Reconnect the store to this project (all environments).</>
              : <>This deployment has no Blob variables at all. Check the store is connected to this project, then redeploy.</>}
          </p>
        )}
        <p className="mt-1">Then redeploy and reopen the planner.</p>
      </div>
    );
  }

  const stale = !!post.audio?.renderedAt && renderedKey !== soundKey(post.audio);
  const hasSound = !!(audio.trackUrl || audio.voiceUrl);

  return (
    <div className="space-y-4">
      {error && <p className="rounded-xl bg-red-50 text-red-700 text-[13px] px-3 py-2">{error}</p>}

      {/* Music */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 flex items-center gap-1.5"><Music2 size={13} /> Music</p>
        {info.tracks.length === 0 ? (
          <button disabled={!!busy || locked} onClick={() => run('starters', async () => { for (const s of info.starters) await makeTrack(s.name, s.prompt); })}
            className="w-full rounded-xl border border-dashed border-slate-300 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 inline-flex items-center justify-center gap-2">
            {busy === 'starters' ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
            {busy === 'starters' ? 'Composing starter tracks… (about a minute)' : `Create ${info.starters.length} starter tracks with ElevenLabs`}
          </button>
        ) : (
          <div className="space-y-1.5">
            <TrackRow name="No music" selected={!audio.trackUrl} onPick={() => !locked && setAudio({ trackId: undefined, trackUrl: undefined, trackName: undefined })} />
            {info.tracks.map((t) => (
              <TrackRow key={t.id} name={t.name} sub={`${t.seconds}s`} url={t.url} selected={audio.trackId === t.id}
                onPick={() => !locked && setAudio({ trackId: t.id, trackUrl: t.url, trackName: t.name })} />
            ))}
          </div>
        )}
        {!locked && info.tracks.length > 0 && (() => {
          const have = new Set(info.tracks.map((t) => t.name));
          const missing = info.starters.filter((st) => !have.has(st.name));
          return missing.length > 0 && (
            <button disabled={!!busy} onClick={() => run('starters', async () => { for (const st of missing) await makeTrack(st.name, st.prompt); })}
              className="mt-2 mr-3 text-[13px] font-semibold text-sky-700 disabled:opacity-50 inline-flex items-center gap-1.5">
              {busy === 'starters' ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              {busy === 'starters' ? 'Composing… (about a minute)' : `Add the other ${missing.length} starter track${missing.length === 1 ? '' : 's'}`}
            </button>
          );
        })()}
        {!locked && info.tracks.length > 0 && (
          <details className="mt-2">
            <summary className="text-[13px] font-semibold text-sky-700 cursor-pointer">Compose a new track</summary>
            <div className="mt-2 space-y-2">
              <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Name, e.g. Upbeat Friday" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <textarea value={newPrompt} onChange={(e) => setNewPrompt(e.target.value)} rows={2} placeholder="Describe it, e.g. bouncy ukulele and claps, happy, instrumental"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <button disabled={!!busy || !newPrompt.trim()} onClick={() => run('track', async () => {
                const t = await makeTrack(newName.trim() || 'New track', newPrompt.trim());
                setAudio({ trackId: t.id, trackUrl: t.url, trackName: t.name }); setNewPrompt(''); setNewName('');
              })} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-white text-[13px] font-semibold px-3.5 py-1.5 disabled:opacity-40">
                {busy === 'track' ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />} {busy === 'track' ? 'Composing…' : 'Compose (20 s)'}
              </button>
            </div>
          </details>
        )}
        {audio.trackUrl && (
          <label className="mt-2 flex items-center gap-2 text-[12px] text-slate-600">Music volume
            <input type="range" min={0} max={1} step={0.05} value={audio.musicVolume} disabled={locked} onChange={(e) => setAudio({ musicVolume: Number(e.target.value) })} className="flex-1 accent-sky-500" />
          </label>
        )}
      </div>

      {/* Voiceover */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 flex items-center gap-1.5"><Mic size={13} /> Voiceover {isVideo && <span className="normal-case font-normal text-slate-400">(recommended for videos)</span>}</p>
        <textarea value={audio.voiceText ?? ''} disabled={locked} rows={3}
          onChange={(e) => setAudio({ voiceText: e.target.value, voiceUrl: undefined })}
          placeholder={isVideo ? 'What the voice says over the video, e.g. “Every image in 20 protocols has a labeled guide…”' : 'Optional: a short line read over the card'}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select value={audio.voiceId ?? ''} disabled={locked} onChange={(e) => setAudio({ voiceId: e.target.value || undefined, voiceUrl: undefined })}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] max-w-[60%]">
            <option value="">Choose a voice…</option>
            {info.voices.map((v) => <option key={v.id} value={v.id}>{v.name}{v.labels.accent ? ` · ${v.labels.accent}` : ''}{v.labels.gender ? ` · ${v.labels.gender}` : ''}</option>)}
          </select>
          {audio.voiceId && info.voices.find((v) => v.id === audio.voiceId)?.preview && (
            <PlayButton url={info.voices.find((v) => v.id === audio.voiceId)!.preview!} label="Hear voice" />
          )}
          <button disabled={!!busy || locked || !audio.voiceId || !(audio.voiceText ?? '').trim()} onClick={() => run('voice', async () => {
            const { url } = await call({ method: 'POST', body: JSON.stringify({ action: 'voice', text: audio.voiceText, voiceId: audio.voiceId }) });
            setAudio({ voiceUrl: url });
          })} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 text-white text-[13px] font-semibold px-3.5 py-1.5 disabled:opacity-40">
            {busy === 'voice' ? <Loader2 size={14} className="animate-spin" /> : <Mic size={14} />} {busy === 'voice' ? 'Recording…' : audio.voiceUrl ? 'Re-record' : 'Make voiceover'}
          </button>
          {audio.voiceUrl && <PlayButton url={audio.voiceUrl} label="Play voiceover" />}
        </div>
        {audio.voiceUrl && (
          <label className="mt-2 flex items-center gap-2 text-[12px] text-slate-600">Voice volume
            <input type="range" min={0} max={1} step={0.05} value={audio.voiceVolume} disabled={locked} onChange={(e) => setAudio({ voiceVolume: Number(e.target.value) })} className="flex-1 accent-sky-500" />
          </label>
        )}
      </div>

      {/* Render */}
      {!locked && source && (
        <div className="rounded-xl bg-slate-50 p-3 space-y-2">
          {stale && <p className="text-[13px] text-amber-700">The sound changed since the video was made. Make it again so the post uses the new sound.</p>}
          {post.audio?.renderedAt && !stale && <p className="text-[13px] text-emerald-700">This post’s video has its sound. The preview on the left plays it.</p>}
          <div className="flex flex-wrap gap-2">
            <button disabled={!!busy || !hasSound} onClick={() => run('render', async () => {
              const { blob, ext } = await renderWithSound({ media: post.sourceMedia ?? post.media, audio, onProgress: setProgress });
              setBusy('upload');
              const res = await (info.blobMode === 'oidc' ? uploadPresigned : upload)(`social/rendered/${(post.id || 'post')}-${Date.now().toString(36)}.${ext}`, blob, {
                access: 'public', handleUploadUrl: '/api/social/upload/', clientPayload: token, multipart: blob.size > 4_000_000,
              });
              const stamped = { ...audio, renderedAt: new Date().toISOString() };
              set({ media: [{ url: res.url, type: 'video' }], sourceMedia: post.sourceMedia ?? post.media, audio: stamped });
              setRenderedKey(soundKey(stamped));
            })} className="inline-flex items-center gap-1.5 rounded-full bg-sky-500 text-white text-[13px] font-semibold px-4 py-2 disabled:opacity-40">
              {busy === 'render' || busy === 'upload' ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {busy === 'render' ? `Making video… ${Math.round(progress * 100)}%` : busy === 'upload' ? 'Saving…' : post.audio?.renderedAt ? 'Make video again' : 'Make video with sound'}
            </button>
            {post.sourceMedia && (
              <button disabled={!!busy} onClick={() => set({ media: post.sourceMedia!, sourceMedia: undefined, audio: { ...audio, renderedAt: undefined } })}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white text-[13px] font-semibold px-3.5 py-2">
                <RotateCcw size={14} /> Back to the original
              </button>
            )}
          </div>
          {busy === 'render' && <p className="text-[12px] text-slate-500">Recording in real time: keep this tab open and in front until it finishes.</p>}
          {!hasSound && <p className="text-[12px] text-slate-500">Pick a track or make a voiceover first.</p>}
        </div>
      )}
    </div>
  );
}

function TrackRow({ name, sub, url, selected, onPick }: { name: string; sub?: string; url?: string; selected: boolean; onPick: () => void }) {
  return (
    <div className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 ${selected ? 'border-sky-400 bg-sky-50' : 'border-slate-200'}`}>
      <button type="button" onClick={onPick} className="flex-1 flex items-center gap-2 text-left">
        <span className={`w-4 h-4 rounded-full border-2 ${selected ? 'border-sky-500 bg-sky-500 shadow-[inset_0_0_0_2px_white]' : 'border-slate-300'}`} />
        <span className="text-sm font-semibold text-slate-800">{name}</span>
        {sub && <span className="text-[12px] text-slate-400">{sub}</span>}
      </button>
      {url && <PlayButton url={url} label={`Play ${name}`} />}
    </div>
  );
}

let playing: HTMLAudioElement | null = null;
function PlayButton({ url, label }: { url: string; label: string }) {
  const [on, setOn] = useState(false);
  const [t, setT] = useState(0);
  const ref = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => { ref.current?.pause(); }, []);
  const fmt = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  return (
    <span className="shrink-0 flex items-center gap-1.5">
      {on && <span className="text-[11px] tabular-nums text-slate-500">{fmt(t)}{ref.current && isFinite(ref.current.duration) ? ` / ${fmt(ref.current.duration)}` : ''}</span>}
      <button type="button" aria-label={on ? 'Pause' : label} onClick={() => {
        if (!ref.current) {
          const a = new Audio(url);
          a.onended = () => { setOn(false); setT(0); };
          a.onpause = () => setOn(false);
          a.ontimeupdate = () => setT(a.currentTime);
          ref.current = a;
        }
        if (on) { ref.current.pause(); return; }
        if (playing && playing !== ref.current) playing.pause();
        playing = ref.current; ref.current.currentTime = 0; void ref.current.play(); setOn(true);
      }} className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50">
        {on ? <Pause size={14} /> : <Play size={14} />}
      </button>
    </span>
  );
}
