'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import clsx from 'clsx';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Eye, Ruler, Settings2, Tag, X } from 'lucide-react';
import type { KeyImage } from '@/data/protocols';
import { IMAGE_GUIDES } from '@/data/imageGuides';
import { GUIDE_CANVAS, renderVascular } from './vascularSim';
import { renderScene, type CalloutOut } from './engine';
import type { ImageGuide } from '@/data/imageGuides';
import { recordEvent } from '@/lib/tap-tracking';

/** Simulated reference image, drawn on the device. */
export function GuideCanvas({ guide, labels, className, onCallouts, hiRes = true }: { guide: ImageGuide; labels: boolean; className?: string; onCallouts?: (c: CalloutOut[]) => void; hiRes?: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const c = guide.scene ? renderScene(ctx, guide.scene, { labels }) : guide.sim ? renderVascular(ctx, guide.sim, { labels }) : [];
    onCallouts?.(c);
  }, [guide, labels, onCallouts]);
  const name = guide.scene?.annotation ?? guide.sim?.annotation ?? '';
  return (
    // Drawn at 2× for a sharp image (layout stays 400 × 300); small thumbnails skip it.
    <canvas ref={ref} width={GUIDE_CANVAS.W * (hiRes ? 2 : 1)} height={GUIDE_CANVAS.H * (hiRes ? 2 : 1)} className={clsx('block bg-black', className)}
      role="img" aria-label={`Simulated reference image: ${name}`} />
  );
}

/* Thumbnails: each simulated image takes a moment to draw, so a list of them
   drew all at once froze the Images tab. They are now drawn one per frame,
   after the list is on screen, and kept for the rest of the visit. */
const thumbCache = new Map<ImageGuide, string>();
const thumbQueue: { guide: ImageGuide; done: (url: string) => void }[] = [];
let thumbBusy = false;

function drawNextThumb() {
  const job = thumbQueue.shift();
  if (!job) { thumbBusy = false; return; }
  let url = thumbCache.get(job.guide);
  if (!url) {
    const c = document.createElement('canvas');
    c.width = GUIDE_CANVAS.W; c.height = GUIDE_CANVAS.H;
    const ctx = c.getContext('2d');
    if (ctx) {
      if (job.guide.scene) renderScene(ctx, job.guide.scene, { labels: false });
      else if (job.guide.sim) renderVascular(ctx, job.guide.sim, { labels: false });
    }
    url = c.toDataURL('image/jpeg', 0.8);
    thumbCache.set(job.guide, url);
  }
  job.done(url);
  requestAnimationFrame(() => setTimeout(drawNextThumb, 0));
}

export function GuideThumb({ guide, className }: { guide: ImageGuide; className?: string }) {
  const [url, setUrl] = useState(() => thumbCache.get(guide));
  useEffect(() => {
    if (url) return;
    let live = true;
    const job = { guide, done: (u: string) => { if (live) setUrl(u); } };
    thumbQueue.push(job);
    if (!thumbBusy) { thumbBusy = true; requestAnimationFrame(() => setTimeout(drawNextThumb, 0)); }
    return () => { live = false; const k = thumbQueue.indexOf(job); if (k >= 0) thumbQueue.splice(k, 1); };
  }, [guide, url]);
  return url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={url} alt="" className={clsx('block bg-black object-cover', className)} />
    : <div className={clsx('bg-slate-900 animate-pulse', className)} />;
}

export const hasPicture = (g?: ImageGuide) => !!(g?.scene || g?.sim);

export const guideFor = (img: KeyImage) => (img.guide ? IMAGE_GUIDES[img.guide] : undefined);

function Section({ icon: Icon, title, items, tone = 'slate' }: { icon: typeof Eye; title: string; items: string[]; tone?: 'slate' | 'amber' }) {
  return (
    <section>
      <h3 className={clsx('flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide mb-2', tone === 'amber' ? 'text-amber-700' : 'text-sono-blue')}>
        <Icon className="w-3.5 h-3.5" />{title}
      </h3>
      <ul className="space-y-1.5">
        {items.map((t) => (
          <li key={t} className={clsx('text-[14px] leading-snug pl-3 relative', tone === 'amber' ? 'text-amber-900' : 'text-slate-700')}>
            <span className={clsx('absolute left-0 top-[0.55em] w-1 h-1 rounded-full', tone === 'amber' ? 'bg-amber-500' : 'bg-slate-400')} />
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ImageGuideSheet({
  protocolName, images, index, done, onToggle, onIndex, onClose,
}: {
  protocolName: string;
  images: KeyImage[];
  index: number;
  done: (i: number) => boolean;
  onToggle: (i: number) => void;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const img = images[index];
  const guide = guideFor(img);
  const hasSim = hasPicture(guide);
  const [labels, setLabels] = useState(true);
  const [tab, setTab] = useState<'guide' | 'real'>('guide');
  const hasReal = !!img.src;
  const showReal = hasReal && (tab === 'real' || !hasSim);
  const [callouts, setCallouts] = useState<CalloutOut[]>([]);
  const scroller = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    setTab('guide');
    if (images[index].guide) recordEvent(`guide:view:${images[index].guide}`);
  }, [index, images]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  const isDone = done(index);

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col" role="dialog" aria-modal="true" aria-label={`Image guide: ${img.label}`}>
      {/* Header */}
      <div className="flex items-start gap-3 px-4 pt-[max(env(safe-area-inset-top),12px)] pb-3 border-b border-sono-border">
        <div className="flex-1 min-w-0 pt-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-sono-muted">{protocolName} · Image {index + 1} of {images.length}</p>
          <h2 className="text-[17px] font-bold text-slate-900 leading-snug mt-0.5">{img.label}</h2>
        </div>
        <button onClick={onClose} aria-label="Close guide" className="p-2 -mr-2 rounded-full text-slate-500 active:bg-slate-100"><X className="w-6 h-6" /></button>
      </div>

      <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain">
        {/* Viewer */}
        <div className="bg-black">
          {showReal ? (
            <div className="relative w-full max-w-lg mx-auto aspect-[4/3]">
              <Image src={img.src!} alt={`Real example: ${img.label}`} fill unoptimized className="object-contain" />
            </div>
          ) : guide && hasSim ? (
            <GuideCanvas guide={guide} labels={labels} onCallouts={setCallouts} className="w-full max-w-lg mx-auto h-auto" />
          ) : null}
          {(hasSim || hasReal) && (
            <div className="max-w-lg mx-auto flex items-center gap-2 px-3 pt-2">
              {hasSim && hasReal && (
                <div className="flex rounded-full bg-white/10 p-0.5 text-[12px] font-semibold" role="tablist" aria-label="Image type">
                  <button role="tab" aria-selected={!showReal} onClick={() => setTab('guide')} className={clsx('px-3 py-1 rounded-full', !showReal ? 'bg-white text-slate-900' : 'text-white/70')}>Labeled guide</button>
                  <button role="tab" aria-selected={showReal} onClick={() => { setTab('real'); recordEvent('guide:real-example'); }} className={clsx('px-3 py-1 rounded-full', showReal ? 'bg-white text-slate-900' : 'text-white/70')}>Real example</button>
                </div>
              )}
              {!showReal && hasSim && (
                <button onClick={() => setLabels((v) => !v)} aria-pressed={labels} className="ml-auto shrink-0 text-[12px] font-semibold text-white/80 px-3 py-1 rounded-full bg-white/10">
                  {labels ? 'Hide labels' : 'Show labels'}
                </button>
              )}
            </div>
          )}
          <p className="max-w-lg mx-auto px-3 py-2 text-[11px] text-white/45">
            {showReal
              ? `Real scan${img.credit ? ` · ${img.credit}` : ''}. It may show a finding rather than a normal study.`
              : 'Simulated teaching image. Real scans vary with the patient and machine.'}
          </p>
        </div>

        {/* Key to the numbered markers */}
        {!showReal && hasSim && labels && callouts.length > 0 && (
          <ol className="max-w-lg mx-auto px-4 pt-4 space-y-2">
            {callouts.map((c) => (
              <li key={c.n} className="flex items-start gap-2.5 text-[14px] text-slate-800 leading-snug">
                <span className={clsx('shrink-0 w-5 h-5 rounded-full text-white text-[11px] font-bold flex items-center justify-center mt-px', c.tone === 'amber' ? 'bg-amber-500' : 'bg-sky-500')}>{c.n}</span>
                {c.text}
              </li>
            ))}
          </ol>
        )}

        {/* Guide */}
        <div className="max-w-lg mx-auto px-4 py-4 space-y-5">
          {guide ? (
            <>
              <div className="flex flex-wrap gap-2">
                <span className="text-[12px] font-medium text-slate-600 bg-slate-100 rounded-full px-3 py-1">{guide.view}</span>
                <span className="text-[12px] font-mono font-semibold text-slate-800 bg-amber-100 rounded-full px-3 py-1 flex items-center gap-1"><Tag className="w-3 h-3" />{guide.annotate}</span>
              </div>
              <Section icon={Eye} title="Must be on screen" items={guide.onScreen} />
              <Section icon={Settings2} title="Settings" items={guide.settings} />
              {guide.measure && <Section icon={Ruler} title="Measure" items={guide.measure} />}
              <Section icon={Check} title="Normal looks like" items={guide.normal} />
              <Section icon={AlertTriangle} title="Common mistakes" items={guide.mistakes} tone="amber" />
              {guide.basis && <p className="text-[11px] text-sono-muted">{guide.basis}</p>}
            </>
          ) : (
            <p className="text-[14px] text-slate-600">A step-by-step guide for this image is coming soon.</p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-sono-border px-3 pt-2 pb-[max(env(safe-area-inset-bottom),10px)] flex items-center gap-2 bg-white">
        <button onClick={() => onIndex(index - 1)} disabled={index === 0} aria-label="Previous image"
          className="w-11 h-11 rounded-xl border border-sono-border flex items-center justify-center text-slate-700 disabled:opacity-30"><ChevronLeft className="w-5 h-5" /></button>
        <button onClick={() => onToggle(index)} aria-pressed={isDone}
          className={clsx('flex-1 h-11 rounded-xl font-semibold text-[14px] flex items-center justify-center gap-1.5', isDone ? 'bg-green-100 text-green-800' : 'bg-sono-blue text-white')}>
          {isDone ? <><Check className="w-4 h-4" />Saved</> : 'Mark as saved'}
        </button>
        <button onClick={() => onIndex(index + 1)} disabled={index === images.length - 1} aria-label="Next image"
          className="w-11 h-11 rounded-xl border border-sono-border flex items-center justify-center text-slate-700 disabled:opacity-30"><ChevronRight className="w-5 h-5" /></button>
      </div>
    </div>
  );
}
