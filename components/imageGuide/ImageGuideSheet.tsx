'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import clsx from 'clsx';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Eye, Ruler, Settings2, Tag, X } from 'lucide-react';
import type { KeyImage } from '@/data/protocols';
import { IMAGE_GUIDES } from '@/data/imageGuides';
import { GUIDE_CANVAS, renderVascular, type Callout, type VascSpec } from './vascularSim';
import { recordEvent } from '@/lib/tap-tracking';

/** Simulated reference image, drawn on the device. */
export function GuideCanvas({ spec, labels, className, onCallouts }: { spec: VascSpec; labels: boolean; className?: string; onCallouts?: (c: Callout[]) => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const c = renderVascular(ctx, spec, { labels });
    onCallouts?.(c);
  }, [spec, labels, onCallouts]);
  return (
    <canvas ref={ref} width={GUIDE_CANVAS.W} height={GUIDE_CANVAS.H} className={clsx('block bg-black', className)}
      role="img" aria-label={`Simulated reference image: ${spec.annotation}`} />
  );
}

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
  const hasSim = !!guide?.sim;
  const [tab, setTab] = useState<'ref' | 'real'>(hasSim ? 'ref' : 'real');
  const [labels, setLabels] = useState(true);
  const [callouts, setCallouts] = useState<Callout[]>([]);
  const scroller = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setTab(guideFor(images[index])?.sim ? 'ref' : 'real');
    scroller.current?.scrollTo({ top: 0 });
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
          {tab === 'ref' && guide?.sim ? (
            <GuideCanvas spec={guide.sim} labels={labels} onCallouts={setCallouts} className="w-full max-w-lg mx-auto h-auto" />
          ) : img.src ? (
            <div className="relative w-full max-w-lg mx-auto aspect-[4/3]">
              <Image src={img.src} alt={img.label} fill unoptimized className="object-contain" />
            </div>
          ) : null}
          <div className="max-w-lg mx-auto flex items-center gap-2 px-3 py-2">
            {hasSim && img.src && (
              <div className="flex rounded-full bg-white/10 p-0.5 text-[12px] font-semibold">
                <button onClick={() => setTab('ref')} className={clsx('px-3 py-1 rounded-full', tab === 'ref' ? 'bg-white text-slate-900' : 'text-white/70')}>Labeled guide</button>
                <button onClick={() => setTab('real')} className={clsx('px-3 py-1 rounded-full', tab === 'real' ? 'bg-white text-slate-900' : 'text-white/70')}>Real example</button>
              </div>
            )}
            {tab === 'ref' && hasSim && (
              <button onClick={() => setLabels((v) => !v)} aria-pressed={labels} className="ml-auto text-[12px] font-semibold text-white/80 px-3 py-1 rounded-full bg-white/10">
                {labels ? 'Hide labels' : 'Show labels'}
              </button>
            )}
          </div>
          <p className="max-w-lg mx-auto px-3 pb-2 text-[11px] text-white/45">
            {tab === 'ref' && hasSim
              ? 'Simulated teaching image. Real scans vary with the patient and machine.'
              : img.credit ? `Real example · ${img.credit}` : ''}
          </p>
        </div>

        {/* Key to the numbered markers */}
        {tab === 'ref' && hasSim && labels && callouts.length > 0 && (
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
