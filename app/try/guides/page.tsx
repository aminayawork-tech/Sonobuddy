'use client';

import { useCallback, useEffect, useState } from 'react';
import { protocols } from '@/data/protocols';
import { IMAGE_GUIDES, type ImageGuide } from '@/data/imageGuides';
import { GuideCanvas, hasPicture } from '@/components/imageGuide/ImageGuideSheet';
import type { CalloutOut } from '@/components/imageGuide/engine';
import { DEMO_GUIDES } from '@/components/imageGuide/demoScenes';
import { LessonReview } from '@/components/knobology/LessonReview';

/** Review page: every key image of one protocol (?p=<id>), or coverage for all. */

function GuideCard({ n, label, guide }: { n: number; label: string; guide?: ImageGuide }) {
  const [callouts, setCallouts] = useState<CalloutOut[]>([]);
  // ?labels=0 shows the bare image (used for social image puzzles).
  const [labels, setLabels] = useState(true);
  useEffect(() => { setLabels(new URLSearchParams(window.location.search).get('labels') !== '0'); }, []);
  const onCallouts = useCallback((c: CalloutOut[]) => setCallouts(c), []);
  return (
    <section data-guide-card data-callouts={JSON.stringify(callouts)} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <p className="px-3 py-2 text-[13px] font-semibold text-slate-800">{n}. {label}</p>
      {guide && hasPicture(guide) ? (
        <GuideCanvas guide={guide} labels={labels} onCallouts={onCallouts} className="w-full h-auto" />
      ) : (
        <p className="px-3 py-6 text-[13px] text-red-600 bg-red-50">{guide ? 'Guide has no picture' : 'No guide yet'}</p>
      )}
      {callouts.length > 0 && (
        <ol className="px-3 pt-2 space-y-0.5">
          {callouts.map((c) => (
            <li key={c.n} className="text-[12px] text-slate-700"><b className={c.tone === 'amber' ? 'text-amber-600' : 'text-sky-600'}>{c.n}</b> {c.text}</li>
          ))}
        </ol>
      )}
      {guide && (
        <div className="px-3 py-2 text-[12px] text-slate-600 space-y-1">
          <p><b>{guide.view}</b> · <code>{guide.annotate}</code></p>
          <p><b>On screen:</b> {guide.onScreen.join(' · ')}</p>
          {guide.measure && <p><b>Measure:</b> {guide.measure.join(' · ')}</p>}
          <p><b>Normal:</b> {guide.normal.join(' · ')}</p>
        </div>
      )}
    </section>
  );
}

export default function GuidesReview() {
  const [pid, setPid] = useState<string | null>(null);
  useEffect(() => { setPid(new URLSearchParams(window.location.search).get('p')); }, []);
  const protocol = protocols.find((p) => p.id === pid);
  if (pid?.startsWith('lesson:')) return <LessonReview id={pid.slice(7)} />;
  if (pid === 'demo') {
    return (
      <div className="min-h-screen bg-slate-100 p-3 max-w-lg mx-auto space-y-3">
        {DEMO_GUIDES.map((d, i) => <GuideCard key={i} n={i + 1} label={d.label} guide={d.guide} />)}
      </div>
    );
  }

  if (!protocol) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 max-w-lg mx-auto">
        <h1 className="text-xl font-bold mb-3">Image guide coverage</h1>
        <ul className="space-y-1">
          {protocols.map((p) => {
            const done = p.keyImages.filter((k) => k.guide && IMAGE_GUIDES[k.guide] && hasPicture(IMAGE_GUIDES[k.guide])).length;
            return (
              <li key={p.id}><a className="text-sky-700 underline" href={`?p=${p.id}`}>{p.shortName}</a> <span className="text-slate-500 text-sm">{done}/{p.keyImages.length}</span></li>
            );
          })}
        </ul>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-slate-100 p-3 max-w-lg mx-auto space-y-3">
      <h1 className="text-lg font-bold">{protocol.name}</h1>
      {protocol.keyImages.map((k, i) => (
        <GuideCard key={i} n={i + 1} label={k.label} guide={k.guide ? IMAGE_GUIDES[k.guide] : undefined} />
      ))}
    </div>
  );
}
