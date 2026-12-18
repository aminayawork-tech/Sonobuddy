'use client';

/**
 * Sound for a whole week at once: picks a music track that fits each planned
 * post's format, then turns each post into a video with that music (images
 * play as a slideshow), the same as "Make video with sound" on one post.
 * Videos are recorded in this browser in real time (about 20 s each).
 */

import { useRef, useState } from 'react';
import { upload, uploadPresigned } from '@vercel/blob/client';
import { Loader2, Music2, Square, Video } from 'lucide-react';
import type { PlannedPost, PostAudio } from '@/lib/social/types';
import { renderWithSound } from './renderSound';

interface Track { id: string; name: string; url: string }

/** Which starter track suits each format. */
export const MUSIC_FOR: Record<string, string> = {
  qotd: 'Lo-fi study', challenge: 'Upbeat pop', physics: 'Lo-fi study', studytip: 'Chill acoustic', plan: 'Chill acoustic',
  myth: 'Trap beat', values: 'Lo-fi study', tip: 'Chill acoustic', checklist: 'Lo-fi study', redflag: 'Soft piano',
  structure: 'Upbeat pop', artifact: 'Lo-fi study', fix: 'Playful', imagetip: 'Chill acoustic',
  notes: 'Playful', chat: 'Playful', demo: 'Upbeat pop', jobs: 'Upbeat pop',
};

const isBrief = (p: PlannedPost) => p.id.startsWith('brief-') && p.media.length === 0;

export default function WeekSound({ token, posts, savePost, flash }: {
  token: string;
  posts: PlannedPost[];
  savePost: (p: PlannedPost) => Promise<PlannedPost>;
  flash: (m: string) => void;
}) {
  const [busy, setBusy] = useState<null | 'music' | 'video'>(null);
  const [status, setStatus] = useState('');
  const stop = useRef(false);

  const weekOut = Date.now() + 8 * 24 * 3600 * 1000;
  const week = posts
    .filter((p) => p.dueAt && Date.parse(p.dueAt) > Date.now() && Date.parse(p.dueAt) < weekOut)
    .filter((p) => (p.status === 'idea' || p.status === 'ready') && !isBrief(p))
    .sort((a, b) => a.dueAt!.localeCompare(b.dueAt!));
  const needMusic = week.filter((p) => !p.audio?.trackUrl && !p.audio?.voiceUrl);
  const needVideo = week.filter((p) => !p.audio?.renderedAt);

  const audioInfo = async (): Promise<{ tracks: Track[]; blobMode: 'token' | 'oidc' | null; blob: boolean }> => {
    const res = await fetch('/api/social/audio/', { headers: { Authorization: `Bearer ${token}` }, referrerPolicy: 'no-referrer' });
    const b = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(b.error || 'Couldn’t load the music library');
    return b;
  };

  const trackFor = (tracks: Track[], p: PlannedPost, i: number) => {
    const want = MUSIC_FOR[p.format ?? ''];
    return tracks.find((t) => t.name === want) ?? tracks[i % tracks.length];
  };

  const withMusic = (p: PlannedPost, t: Track): PlannedPost => ({
    ...p, audio: { musicVolume: 0.8, voiceVolume: 1, ...(p.audio ?? {}), trackId: t.id, trackUrl: t.url, trackName: t.name, renderedAt: undefined },
  });

  const pickMusic = async () => {
    setBusy('music');
    try {
      const { tracks } = await audioInfo();
      if (!tracks.length) { flash('No music yet. Open any post → Sound → create the starter tracks first.'); return; }
      let n = 0;
      for (let i = 0; i < needMusic.length; i++) { const p = needMusic[i]; await savePost(withMusic(p, trackFor(tracks, p, i))); n++; }
      flash(n ? `Added music to ${n} posts. Open any post to hear or change it.` : 'Every post this week already has sound.');
    } catch (e) { flash(e instanceof Error ? e.message : 'Couldn’t add music'); }
    finally { setBusy(null); }
  };

  const makeVideos = async () => {
    setBusy('video');
    stop.current = false;
    let done = 0, failed = 0, lastError = '';
    try {
      const { tracks, blobMode, blob } = await audioInfo();
      if (!blob) { flash('File storage isn’t connected yet.'); return; }
      if (!tracks.length) { flash('No music yet. Open any post → Sound → create the starter tracks first.'); return; }
      const list = needVideo;
      for (let i = 0; i < list.length; i++) {
        const original = list[i];
        if (stop.current) break;
        const p = original.audio?.trackUrl || original.audio?.voiceUrl ? original : withMusic(original, trackFor(tracks, original, i));
        const audio = p.audio as PostAudio;
        setStatus(`Video ${i + 1} of ${list.length}: ${p.title}`);
        try {
          const { blob: file, ext } = await renderWithSound({
            media: p.sourceMedia ?? p.media, audio,
            onProgress: (f) => setStatus(`Video ${i + 1} of ${list.length}: ${p.title} · ${Math.round(f * 100)}%`),
          });
          setStatus(`Video ${i + 1} of ${list.length}: ${p.title} · uploading`);
          const res = await (blobMode === 'oidc' ? uploadPresigned : upload)(`social/rendered/${p.id}-${Date.now().toString(36)}.${ext}`, file, {
            access: 'public', handleUploadUrl: '/api/social/upload/', clientPayload: token, multipart: file.size > 4_000_000,
          });
          await savePost({ ...p, media: [{ url: res.url, type: 'video' }], sourceMedia: p.sourceMedia ?? p.media, audio: { ...audio, renderedAt: new Date().toISOString() } });
          done++;
        } catch (e) { failed++; lastError = e instanceof Error ? e.message : String(e); console.error('video failed', p.id, e); }
      }
      flash(`${done} video${done === 1 ? '' : 's'} made${failed ? `, ${failed} failed (${lastError.slice(0, 120)})` : ''}${stop.current ? ' (stopped)' : ''}.`);
    } catch (e) { flash(e instanceof Error ? e.message : 'Couldn’t make the videos'); }
    finally { setBusy(null); setStatus(''); }
  };

  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Sound for the next 7 days</p>
      <p className="text-sm text-slate-500">
        {week.length === 0 ? 'Plan some posts first.' : `${week.length} planned · ${week.length - needMusic.length} with music · ${week.length - needVideo.length} videos made.`}
        {' '}TikTok and Reels reach more people with sound.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button onClick={pickMusic} disabled={busy !== null || !needMusic.length}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white text-slate-700 text-sm font-semibold px-4 py-2 disabled:opacity-40 hover:bg-slate-50">
          {busy === 'music' ? <Loader2 size={15} className="animate-spin" /> : <Music2 size={15} />} Pick music for each post
        </button>
        <button onClick={makeVideos} disabled={busy !== null || !needVideo.length}
          className="inline-flex items-center gap-1.5 rounded-full bg-sky-500 text-white text-sm font-semibold px-4 py-2 disabled:opacity-40">
          {busy === 'video' ? <Loader2 size={15} className="animate-spin" /> : <Video size={15} />} Make videos ({needVideo.length})
        </button>
        {busy === 'video' && (
          <button onClick={() => { stop.current = true; }} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 text-slate-600 text-sm font-semibold px-3 py-2">
            <Square size={13} /> Stop after this one
          </button>
        )}
      </div>
      {busy === 'video' && (
        <p className="mt-2 text-[13px] text-slate-600">{status} <span className="text-slate-400">· Keep this tab open and in front. About 20 seconds per video.</span></p>
      )}
    </div>
  );
}
