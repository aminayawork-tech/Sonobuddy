'use client';

/**
 * Makes a social video with sound in the browser: draws the post's images as a
 * slideshow (each with a slow push-in and a short crossfade) or plays its video
 * onto a 1080×1920 canvas, mixes the music
 * track and voiceover with Web Audio (music dips under the voice), and records
 * both with MediaRecorder. Recording runs in real time, so a 20-second post
 * takes about 20 seconds, and the tab needs to stay in front while it runs.
 */

import type { PlannedMedia, PostAudio } from '@/lib/social/types';

const W = 1080, H = 1920, FPS = 30;

export function recordingFormat(): { mime: string; ext: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const options: [string, 'mp4' | 'webm'][] = [
    // H.264/AAC MP4 first (Chrome, Safari, Edge): what TikTok and Instagram like best.
    ['video/mp4;codecs="avc1.42E01E,mp4a.40.2"', 'mp4'],
    ['video/mp4;codecs=avc1,mp4a', 'mp4'],
    // Otherwise WebM, which Buffer and TikTok accept. A bare "video/mp4" is
    // skipped: some browsers would put VP9 inside it, which platforms reject.
    ['video/webm;codecs=vp9,opus', 'webm'],
    ['video/webm;codecs=vp8,opus', 'webm'],
    ['video/webm', 'webm'],
  ];
  for (const [mime, ext] of options) if (MediaRecorder.isTypeSupported(mime)) return { mime, ext };
  return null;
}

async function decode(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  const res = await fetch(url, { mode: 'cors' });
  if (!res.ok) throw new Error(`Couldn’t load audio (${res.status})`);
  return ctx.decodeAudioData(await res.arrayBuffer());
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Couldn’t load the image'));
    img.src = url;
  });
}

function loadVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.crossOrigin = 'anonymous';
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.onloadeddata = () => resolve(v);
    v.onerror = () => reject(new Error('Couldn’t load the video'));
    v.src = url;
  });
}

/** Cover-fit a source of size sw × sh into the canvas, scaled by zoom around the centre. */
function drawCover(g: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, zoom = 1) {
  const s = Math.max(W / sw, H / sh) * zoom;
  const dw = sw * s, dh = sh * s;
  g.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
}

export interface RenderInput {
  /** One video, or one or more images shown in order (e.g. question → answer). */
  media: PlannedMedia | PlannedMedia[];
  audio: PostAudio;
  /** For images: how long the video should be (defaults to the track or voice length, 6–60 s). */
  seconds?: number;
  onProgress?: (fraction: number) => void;
}

export async function renderWithSound({ media: input, audio, seconds, onProgress }: RenderInput): Promise<{ blob: Blob; ext: 'mp4' | 'webm'; seconds: number }> {
  const list = Array.isArray(input) ? input : [input];
  const media = list.find((m) => m.type === 'video') ?? list[0];
  if (!media) throw new Error('This post has no image or video');
  const fmt = recordingFormat();
  if (!fmt) throw new Error('This browser can’t record video. Use Chrome or Safari on a computer.');
  if (!audio.trackUrl && !audio.voiceUrl) throw new Error('Pick a music track or make a voiceover first');

  const ac = new AudioContext();
  const dest = ac.createMediaStreamDestination();
  const [music, voice] = await Promise.all([
    audio.trackUrl ? decode(ac, audio.trackUrl) : Promise.resolve(null),
    audio.voiceUrl ? decode(ac, audio.voiceUrl) : Promise.resolve(null),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);

  let draw: (t: number) => void;
  let duration: number;
  let video: HTMLVideoElement | null = null;
  if (media.type === 'video') {
    video = await loadVideo(media.url);
    duration = video.duration;
    draw = () => drawCover(g, video!, video!.videoWidth, video!.videoHeight);
  } else {
    const imgs = await Promise.all(list.filter((m) => m.type === 'image').map((m) => loadImage(m.url)));
    const n = imgs.length;
    const natural = voice ? voice.duration + 1.5 : music ? music.duration : 5 + 4 * n;
    duration = Math.max(6, Math.min(60, seconds ?? natural));
    // Slides share the time; the last one (usually the answer) gets a double share.
    const unit = duration / (n + 1);
    const startOf = (i: number) => i * unit;
    const lengthOf = (i: number) => (i === n - 1 ? 2 * unit : unit);
    const FADE = Math.min(0.35, unit / 4);
    // Slow push-in so a still card feels alive.
    const slide = (i: number, t: number, alpha: number) => {
      const img = imgs[i];
      g.globalAlpha = alpha;
      drawCover(g, img, img.naturalWidth, img.naturalHeight, 1 + 0.04 * Math.min(1, (t - startOf(i)) / lengthOf(i)));
      g.globalAlpha = 1;
    };
    draw = (t) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      const i = Math.min(n - 1, Math.floor(t / unit));
      slide(i, t, 1);
      const next = i + 1;
      if (next < n) {
        const into = t - (startOf(next) - FADE);
        if (into > 0) slide(next, t, Math.min(1, into / FADE));
      }
    };
  }
  if (!isFinite(duration) || duration <= 0) throw new Error('Couldn’t read the video length');

  // Mix: music under the voice, fading out at the end.
  const start = ac.currentTime + 0.25;
  const end = start + duration;
  if (music) {
    const src = ac.createBufferSource();
    src.buffer = music;
    src.loop = music.duration < duration;
    const gain = ac.createGain();
    const level = audio.musicVolume * (voice ? 0.35 : 1);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.6);
    gain.gain.setValueAtTime(level, Math.max(start + 0.6, end - 1.2));
    gain.gain.linearRampToValueAtTime(0, end);
    src.connect(gain).connect(dest);
    src.start(start); src.stop(end);
  }
  if (voice) {
    const src = ac.createBufferSource();
    src.buffer = voice;
    const gain = ac.createGain();
    gain.gain.value = audio.voiceVolume;
    src.connect(gain).connect(dest);
    src.start(start + 0.4);
  }

  const stream = new MediaStream([...canvas.captureStream(FPS).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const rec = new MediaRecorder(stream, { mimeType: fmt.mime, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 160_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });

  draw(0);
  rec.start(250);
  if (video) { video.currentTime = 0; await video.play(); }
  const t0 = performance.now() + 250;
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = Math.max(0, (performance.now() - t0) / 1000);
      draw(Math.min(t, duration));
      onProgress?.(Math.min(1, t / duration));
      if (t >= duration + 0.3) resolve(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  video?.pause();
  stream.getTracks().forEach((t) => t.stop());
  await ac.close();
  return { blob: new Blob(chunks, { type: fmt.mime.split(';')[0] }), ext: fmt.ext, seconds: duration };
}
