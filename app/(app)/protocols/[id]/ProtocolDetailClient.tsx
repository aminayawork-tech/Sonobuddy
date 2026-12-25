'use client';

import { protocols, DIFFICULTY_COLORS, type KeyImage } from '@/data/protocols';
import Link from 'next/link';
import Image from 'next/image';
import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { Clock, Zap, ChevronDown, Copy, Check, Play } from 'lucide-react';
import ImageLightbox from '@/components/ImageLightbox';
import ImageGuideSheet, { GuideThumb, guideFor, hasPicture } from '@/components/imageGuide/ImageGuideSheet';
import SourceList from '@/components/SourceList';
import { SonoBuddyAIInline } from '@/components/AppPromoCard';
import { noteMoment } from '@/lib/review';
import PaywallModal from '@/components/PaywallModal';
import ProUpsellCard from '@/components/ProUpsellCard';
import { usePremium, FREE_PROTOCOL_IDS } from '@/hooks/usePremium';
import StepPractice from '@/components/practice/StepPractice';
import { practicedSteps } from '@/lib/practice';
import PinButton from '@/components/PinButton';
import { addRecent, itemFor } from '@/lib/workspace';

export default function ProtocolDetailClient({ id }: { id: string }) {
  const protocol = protocols.find((p) => p.id === id);
  // Images first: the reference picture is what people reach for first mid-scan.
  const [activeTab, setActiveTab] = useState<'steps' | 'images' | 'report'>('steps');
  const [expandedTemplate, setExpandedTemplate] = useState<number | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<KeyImage | null>(null);
  const [guideIndex, setGuideIndex] = useState<number | null>(null);
  const [practiceIndex, setPracticeIndex] = useState<number | null>(null);
  const [practiced, setPracticed] = useState<number[]>([]);
  useEffect(() => { setPracticed(practicedSteps(id)); }, [id]);
  useEffect(() => { addRecent(itemFor('protocol', id)); }, [id]);
  // Images/report items ticked off during this exam. Kept for the browsing
  // session (survives switching tabs or screens mid-scan), cleared on Reset.
  const doneKey = `sb_protocol_done_${id}`;
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try { setDone(JSON.parse(sessionStorage.getItem(doneKey) ?? '{}')); } catch { /* storage blocked */ }
  }, [doneKey]);
  const toggleDone = (key: string) => {
    const next = { ...done, [key]: !done[key] };
    if (!next[key]) delete next[key];
    try { sessionStorage.setItem(doneKey, JSON.stringify(next)); } catch { /* storage blocked */ }
    setDone(next);
    // Ticking the last item of a checklist is a good moment to ask for a rating.
    if (next[key]) {
      const prefix = key.startsWith('img-') ? 'img-' : 'rep-';
      const total = prefix === 'img-' ? protocol?.keyImages.length ?? 0 : protocol?.reportChecklist.length ?? 0;
      if (total > 0 && Object.keys(next).filter((k) => k.startsWith(prefix)).length === total) noteMoment('checklist');
    }
  };
  const resetDone = (prefix: string) => setDone((prev) => {
    const next = Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith(prefix)));
    try { sessionStorage.setItem(doneKey, JSON.stringify(next)); } catch { /* storage blocked */ }
    return next;
  });
  const countDone = (prefix: string) => Object.keys(done).filter((k) => k.startsWith(prefix)).length;
  const {
    isPremium, paywallOpen, openPaywall, closePaywall, requestPurchase, requestRestore,
    shareUnlocked, requestShare, requestDiscountPurchase, purchaseError, clearPurchaseError,
  } = usePremium();
  // This page is reachable directly (search results, links), not only through
  // the protocols list's own lock, so it needs its own check.
  const locked = !isPremium && !FREE_PROTOCOL_IDS.has(id);

  function copyTemplate(text: string, index: number) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1500);
    });
  }

  if (!protocol) {
    return (
      <div className="min-h-screen pb-nav flex items-center justify-center">
        <div className="text-center">
          <p className="text-sono-muted mb-4">Protocol not found</p>
          <Link href="/protocols" className="text-sono-blue text-sm">← Back to Protocols</Link>
        </div>
      </div>
    );
  }

  const TABS = [
    { id: 'steps' as const, label: `Steps & Practice` },
    { id: 'images' as const, label: `Images (${protocol.keyImages.length})` },
    { id: 'report' as const, label: `Report (${protocol.reportChecklist.length})` },
  ];

  return (
    <div className="min-h-screen pb-nav">
      {paywallOpen && <PaywallModal
        onClose={closePaywall}
        onPurchase={requestPurchase}
        onRestore={requestRestore}
        shareUnlocked={shareUnlocked}
        onShare={requestShare}
        onDiscountPurchase={requestDiscountPurchase}
        purchaseError={purchaseError}
        onClearError={clearPurchaseError}
      />}
      {/* Lightbox */}
      {lightbox && lightbox.src && (
        <ImageLightbox
          key={lightbox.src}
          src={lightbox.src}
          alt={lightbox.label}
          caption={lightbox.label}
          credit={lightbox.credit}
          onClose={() => setLightbox(null)}
        />
      )}

      {guideIndex !== null && (
        <ImageGuideSheet
          protocolName={protocol.shortName}
          images={protocol.keyImages}
          index={guideIndex}
          done={(i) => !!done[`img-${i}`]}
          onToggle={(i) => toggleDone(`img-${i}`)}
          onIndex={(i) => setGuideIndex(Math.max(0, Math.min(protocol.keyImages.length - 1, i)))}
          onClose={() => setGuideIndex(null)}
        />
      )}

      {practiceIndex !== null && (
        <StepPractice
          protocol={protocol}
          stepIndex={practiceIndex}
          onStep={(i) => setPracticeIndex(Math.max(0, Math.min(protocol.steps.length - 1, i)))}
          onClose={() => setPracticeIndex(null)}
          onPracticed={setPracticed}
        />
      )}

      {/* Header */}
      <div className="px-4 pt-12 pb-4 border-b border-sono-border">
        <Link href="/protocols" className="inline-flex items-center gap-1 text-sono-blue text-sm mb-3 hover:underline">
          ← Protocols
        </Link>
        <div className="flex items-start justify-between gap-2 mb-2">
          <h1 className="text-xl font-bold text-slate-900">{protocol.name}</h1>
          <PinButton type="protocol" id={protocol.id} className="-mt-1.5 -mr-2 shrink-0" />
        </div>
        <div className="flex items-center gap-2 flex-wrap text-xs text-sono-muted">
          <span className={clsx('px-2 py-0.5 rounded border font-medium', DIFFICULTY_COLORS[protocol.difficulty])}>
            {protocol.difficulty}
          </span>
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {protocol.duration}</span>
          <span>·</span>
          <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> {protocol.probe}</span>
        </div>
      </div>

      {/* Info Cards */}
      <div className="px-4 pt-4 grid grid-cols-1 gap-3">
        <div className="bg-slate-900 rounded-2xl p-4">
          <p className="text-[11px] font-bold text-[#0EA5E9] uppercase tracking-widest mb-2">Patient Position</p>
          <p className="text-[15px] text-[#f1f5f9] leading-relaxed">{protocol.patient}</p>
        </div>
        <div className="bg-slate-900 rounded-2xl p-4">
          <p className="text-[11px] font-bold text-[#0EA5E9] uppercase tracking-widest mb-2">Indications</p>
          <p className="text-[15px] text-[#f1f5f9] leading-relaxed">{protocol.indication}</p>
        </div>
      </div>

      {locked ? (
        <div className="px-4 py-6">
          <ProUpsellCard
            title="See the full protocol with Pro"
            subtitle="Unlock the step-by-step scan, key images, and report checklist."
            onUnlock={() => openPaywall('protocol-detail')}
          />
        </div>
      ) : (
      <>
      {/* Tabs */}
      <div className="sticky top-0 z-30 bg-sono-dark/95 backdrop-blur-sm border-b border-sono-border mt-4">
        <div className="flex px-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex-1 py-3 text-xs font-medium border-b-2 transition-colors',
                activeTab === tab.id
                  ? 'text-sono-blue border-sono-blue'
                  : 'text-sono-muted border-transparent hover:text-slate-700'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div key={activeTab} className="stagger px-4 py-4 space-y-3 pb-6">
        {/* Steps Tab */}
        {activeTab === 'steps' && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-sono-muted">
              {practiced.length > 0 ? `${practiced.length} of ${protocol.steps.length} steps practiced` : 'Tap Practice on any step to try it hands-on.'}
            </p>
            <button type="button" onClick={() => setPracticeIndex(Math.max(0, protocol.steps.findIndex((s) => !practiced.includes(s.step))))}
              className="shrink-0 text-xs font-semibold text-sono-blue active:opacity-60">
              {practiced.length > 0 && practiced.length < protocol.steps.length ? 'Continue' : 'Start from step 1'}
            </button>
          </div>
        )}
        {activeTab === 'steps' && protocol.steps.map((step, si) => (
          <div key={step.step} className="bg-sono-card border border-sono-border rounded-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-sono-border/50">
              {practiced.includes(step.step) ? <CheckCircle checked /> : (
                <div className="w-6 h-6 rounded-full bg-sono-blue/20 border border-sono-blue/50 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-sono-blue">{step.step}</span>
                </div>
              )}
              <h3 className="font-semibold text-slate-900 text-sm flex-1">{step.title}</h3>
              <button type="button" onClick={() => setPracticeIndex(si)} aria-label={`Practice step ${step.step}: ${step.title}`}
                className="shrink-0 flex items-center gap-1 rounded-full bg-sono-blue text-white text-[12px] font-semibold pl-2.5 pr-3 py-1.5 active:scale-95 transition-transform">
                <Play className="w-3 h-3 fill-current" />{practiced.includes(step.step) ? 'Again' : 'Practice'}
              </button>
            </div>
            <div className="px-4 py-3 space-y-3">
              <p className="text-[14px] text-slate-700 leading-relaxed">{step.description}</p>
              {step.probe && (
                <p className="text-xs text-sono-muted italic flex items-center gap-1"><Zap className="w-3 h-3 shrink-0" /> {step.probe}</p>
              )}
              {step.tips && step.tips.length > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 space-y-1.5">
                  <p className="text-[11px] font-semibold text-green-700 uppercase tracking-wide">Tips</p>
                  {step.tips.map((tip, i) => (
                    <div key={i} className="flex gap-2">
                      <span className="text-green-600 shrink-0 text-[13px] mt-0.5">→</span>
                      <p className="text-[13px] text-green-900 leading-relaxed">{tip}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Images Tab */}
        {activeTab === 'images' && (
          <div className="stagger space-y-2">
            <ChecklistHeader
              label="Tap each image as you save it:"
              done={countDone('img-')}
              total={protocol.keyImages.length}
              onReset={() => resetDone('img-')}
            />
            {protocol.keyImages.map((img, i) => {
              const guide = guideFor(img);
              return (
                <div key={i} className="flex items-center gap-3 bg-sono-card border border-sono-border rounded-xl px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleDone(`img-${i}`)}
                      aria-pressed={!!done[`img-${i}`]}
                      className="flex items-center gap-3 w-full text-left"
                    >
                      <CheckCircle checked={!!done[`img-${i}`]} number={i + 1} />
                      <p className={clsx('text-sm flex-1 transition-colors', done[`img-${i}`] ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-700')}>{img.label}</p>
                    </button>
                    {guide && (
                      <button type="button" onClick={() => setGuideIndex(i)} className="ml-[42px] mt-1 text-[13px] font-semibold text-sono-blue">
                        How it should look ›
                      </button>
                    )}
                  </div>
                  {guide && hasPicture(guide) ? (
                    <button
                      onClick={() => setGuideIndex(i)}
                      aria-label={`Open guide: ${img.label}`}
                      className="shrink-0 rounded-lg overflow-hidden border border-sono-border active:scale-95 transition-transform"
                    >
                      <GuideThumb guide={guide} className="w-16 h-12" />
                    </button>
                  ) : img.src && (
                    <button
                      onClick={() => (guide ? setGuideIndex(i) : setLightbox(img))}
                      className="shrink-0 rounded-lg overflow-hidden border border-sono-border active:scale-95 transition-transform"
                    >
                      <Image
                        src={img.src}
                        alt={img.label}
                        width={64}
                        height={48}
                        unoptimized
                        className="object-cover w-16 h-12"
                      />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Report Tab */}
        {activeTab === 'report' && (
          <div className="space-y-2">

            {/* Checklist */}
            <ChecklistHeader
              label="Tap each item as it goes in your report:"
              done={countDone('rep-')}
              total={protocol.reportChecklist.length}
              onReset={() => resetDone('rep-')}
            />
            <div className="stagger space-y-2">
              {protocol.reportChecklist.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleDone(`rep-${i}`)}
                  aria-pressed={!!done[`rep-${i}`]}
                  className="w-full flex items-start gap-3 bg-sono-card border border-sono-border rounded-xl px-4 py-3 text-left active:scale-[0.99] transition-transform"
                >
                  <CheckCircle checked={!!done[`rep-${i}`]} />
                  <p className={clsx('text-sm transition-colors', done[`rep-${i}`] ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-700')}>{item}</p>
                </button>
              ))}
            </div>
            {protocol.commonFindings.length > 0 && (
              <>
                <p className="text-xs font-semibold text-sono-muted uppercase tracking-wide mt-4 mb-2">Common Findings</p>
                {protocol.commonFindings.map((finding, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-slate-600">
                    <span className="text-slate-600">•</span> {finding}
                  </div>
                ))}
              </>
            )}

            {/* Report Templates */}
            {protocol.reportTemplates && protocol.reportTemplates.length > 0 && (
              <>
                <div className="pt-2 pb-1 border-t border-sono-border/50 mt-4" />
                <p className="text-[11px] font-semibold text-sono-blue uppercase tracking-wide mb-2">Report Templates</p>
                <p className="text-xs text-sono-muted mb-3">Tap a template to expand. Replace blanks (___) with your measured values.</p>
                {protocol.reportTemplates.map((template, i) => (
                  <div key={i} className="bg-sono-card border border-sono-border rounded-2xl overflow-hidden">
                    <button
                      onClick={() => setExpandedTemplate(expandedTemplate === i ? null : i)}
                      className="w-full flex items-center justify-between px-4 py-3 text-left"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{template.label}</p>
                        <p className="text-xs text-sono-muted mt-0.5">{template.scenario}</p>
                      </div>
                      <ChevronDown className={clsx('w-4 h-4 text-sono-muted shrink-0 transition-transform', expandedTemplate === i && 'rotate-180')} />
                    </button>
                    {expandedTemplate === i && (
                      <div className="border-t border-sono-border bg-slate-50 px-4 py-3">
                        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line mb-3">{template.text}</p>
                        <button
                          onClick={() => copyTemplate(template.text, i)}
                          className="flex items-center gap-1.5 text-xs font-medium text-sono-blue hover:text-cyan-400 transition-colors"
                        >
                          {copiedIndex === i ? (
                            <><Check className="w-3.5 h-3.5 text-sono-green" /><span className="text-sono-green">Copied!</span></>
                          ) : (
                            <><Copy className="w-3.5 h-3.5" />Copy to clipboard</>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
      </>
      )}

      {/* Sources at the bottom, so the tabs sit right under the header. */}
      <div className="px-4 pb-6">
        <SourceList kind="protocol" id={protocol.id} category={protocol.category} name={protocol.name} />
      </div>
    </div>
  );
}

/** Progress line above a checklist: "3 of 8 done · Reset". */
function ChecklistHeader({ label, done, total, onReset }: { label: string; done: number; total: number; onReset: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <p className="text-xs text-sono-muted">{done > 0 ? `${done} of ${total} done` : label}</p>
      {done > 0 && (
        <button type="button" onClick={onReset} className="text-xs font-semibold text-sono-blue active:opacity-60">
          Reset
        </button>
      )}
    </div>
  );
}

/** Numbered (or empty) circle that turns into a drawn green check when ticked. */
function CheckCircle({ checked, number }: { checked: boolean; number?: number }) {
  if (checked) {
    return (
      <span className="check-pop w-6 h-6 rounded-full bg-green-500 flex items-center justify-center shrink-0 shadow-[0_2px_8px_-2px_rgba(16,185,129,0.6)]">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden>
          <path className="check-draw" d="M3.5 8.5l3 3 6-7" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="w-6 h-6 rounded-full bg-green-100 border border-green-200 flex items-center justify-center shrink-0">
      {number !== undefined && <span className="text-[10px] font-bold text-green-700">{number}</span>}
    </span>
  );
}
