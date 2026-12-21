'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { Microscope } from 'lucide-react';
import PinButton from '@/components/PinButton';
import { addRecent, itemFor } from '@/lib/workspace';
import ProBadge from '@/components/ProBadge';
import Image from 'next/image';
import { pathologies, searchPathologies, type PathologyCategory, type PathologyImage } from '@/data/pathologies';
import { usePremium, readPremium, FREE_PATHOLOGY_IDS } from '@/hooks/usePremium';
import PaywallModal from '@/components/PaywallModal';
import ImageLightbox from '@/components/ImageLightbox';
import clsx from 'clsx';
import SourceList from '@/components/SourceList';
import { SonoBuddyAIInline } from '@/components/AppPromoCard';
import { useSearchMiss } from '@/hooks/useSearchMiss';

const CATEGORY_LABELS: Record<PathologyCategory, string> = {
  vascular: 'Vascular',
  abdomen: 'Abdomen',
  ob: 'OB/GYN',
  thyroid: 'Thyroid',
  cardiac: 'Cardiac',
  msk: 'MSK',
  superficial: 'Superficial',
};

const CATEGORY_COLORS: Record<PathologyCategory, string> = {
  vascular: 'bg-red-100 text-red-700 border-red-200',
  abdomen: 'bg-amber-100 text-amber-700 border-amber-200',
  ob: 'bg-pink-100 text-pink-700 border-pink-200',
  thyroid: 'bg-purple-100 text-purple-700 border-purple-200',
  cardiac: 'bg-blue-100 text-blue-700 border-blue-200',
  msk: 'bg-green-100 text-green-700 border-green-200',
  superficial: 'bg-teal-100 text-teal-700 border-teal-200',
};

type Category = PathologyCategory | 'all';

export default function PathologiesPage() {
  const {
    isPremium, paywallOpen, openPaywall, closePaywall, requestPurchase, requestRestore,
    shareUnlocked, requestShare, requestDiscountPurchase, purchaseError, clearPurchaseError,
  } = usePremium();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  useEffect(() => { if (expandedId) addRecent(itemFor('pathology', expandedId)); }, [expandedId]);
  const [lightbox, setLightbox] = useState<PathologyImage | null>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  // Track sticky header height so card headers stick exactly beneath it
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    setHeaderHeight(el.offsetHeight);
    const ro = new ResizeObserver(() => setHeaderHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const filtered = useMemo(() => {
    let results = query ? searchPathologies(query) : pathologies;
    if (activeCategory !== 'all') {
      results = results.filter((p) => p.category === activeCategory);
    }
    return results;
  }, [query, activeCategory]);
  useSearchMiss(query, filtered.length === 0 && activeCategory === 'all');

  // Search results link here as ?id=<item>. Open that item directly rather
  // than dropping people at the top of the list to find it again.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) return;
    if (!readPremium() && !FREE_PATHOLOGY_IDS.has(id)) { openPaywall('search'); return; }
    setExpandedId(id);
  }, [openPaywall]);

  // Smooth-scroll the opened card into view below the sticky header
  useEffect(() => {
    if (!expandedId) return;
    const el = cardRefs.current.get(expandedId);
    if (!el) return;
    const timer = setTimeout(() => {
      const offset = headerRef.current?.offsetHeight ?? 145;
      const rect = el.getBoundingClientRect();
      if (rect.top < offset || rect.bottom > window.innerHeight) {
        const targetY = window.scrollY + rect.top - offset - 8;
        window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [expandedId]);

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
      {lightbox && (
        <ImageLightbox
          key={lightbox.src}
          src={lightbox.src}
          alt={lightbox.caption}
          caption={lightbox.caption}
          credit={lightbox.credit}
          onClose={() => setLightbox(null)}
        />
      )}

      {/* Header */}
      <div ref={headerRef} className="sticky top-0 z-40 glass-header">
        <div className="px-4 pt-12 pb-3">
          <div className="flex items-center justify-between gap-3 mb-3"><h1 className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-2"><Microscope className="w-5 h-5 text-sono-blue" /> Pathologies</h1></div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search "DVT", "cholecystitis", "fatty liver"…'
            className="search-field px-4 py-2.5 text-sm"
          />
        </div>
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto scrollbar-hide">
          <button
            onClick={() => setActiveCategory('all')}
            className={clsx(
              'chip text-xs px-3 py-1.5 font-medium',
              activeCategory === 'all'
                ? 'chip-active'
                : 'hover:text-slate-900'
            )}
          >
            All
          </button>
          {(Object.entries(CATEGORY_LABELS) as [PathologyCategory, string][]).map(([cat, label]) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={clsx(
                'chip text-xs px-3 py-1.5 font-medium',
                activeCategory === cat
                  ? 'chip-active'
                  : 'hover:text-slate-900'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-2">
        <p className="text-xs text-sono-muted">{filtered.length} patholog{filtered.length !== 1 ? 'ies' : 'y'}</p>
      </div>

      <div className="stagger px-4 space-y-3 pb-4">
        {filtered.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sono-muted text-sm">No pathologies found for &ldquo;{query}&rdquo;</p>
          </div>
        )}

        {filtered.map((p) => {
          const isExpanded = expandedId === p.id;
          const locked = !isPremium && !FREE_PATHOLOGY_IDS.has(p.id);
          return (
            <div
              key={p.id}
              ref={(el) => { if (el) cardRefs.current.set(p.id, el); else cardRefs.current.delete(p.id); }}
              className="card"
            >
              <button
                className="w-full px-4 py-4 text-left flex items-start justify-between gap-3 rounded-t-[20px]"
                onClick={() => locked ? openPaywall('pathologies') : setExpandedId(isExpanded ? null : p.id)}
              >
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900 text-[15px] mb-1">{p.name}</h3>
                  <div className="flex items-center gap-2">
                    <span className={clsx('text-[11px] px-2 py-0.5 rounded-full border font-medium', CATEGORY_COLORS[p.category])}>
                      {CATEGORY_LABELS[p.category]}
                    </span>
                    <span className="text-[11px] text-red-600">⚠ {p.redFlags.length} red flags</span>
                  </div>
                </div>
                {locked
                  ? <ProBadge className="mt-0.5" />
                  : <span className="text-sono-muted text-lg shrink-0 mt-0.5 transition-transform" style={{ transform: isExpanded ? 'rotate(180deg)' : 'none' }}>⌄</span>
                }
              </button>

              {isExpanded && (
                <div className="border-t border-slate-100 divide-y divide-slate-100">
                  {/* US Findings */}
                  <div className="px-4 py-3">
                    <p className="text-[10px] font-bold text-sono-blue uppercase tracking-[0.1em] mb-2">Ultrasound Findings</p>
                    <ul className="space-y-1.5">
                      {p.ultrasoundFindings.map((f, i) => (
                        <li key={i} className="flex gap-2 text-[14px] text-slate-700">
                          <span className="text-sono-blue shrink-0">•</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Red Flags */}
                  <div className="px-4 py-3 bg-red-50">
                    <p className="text-[10px] font-bold text-red-700 uppercase tracking-[0.1em] mb-2">⚠ Red Flags</p>
                    <ul className="space-y-1.5">
                      {p.redFlags.map((f, i) => (
                        <li key={i} className="flex gap-2 text-[14px] text-red-800">
                          <span className="shrink-0">!</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Reporting Tips */}
                  <div className="px-4 py-3 bg-green-50 border-t border-green-100">
                    <p className="text-[10px] font-bold text-green-700 uppercase tracking-[0.1em] mb-1.5">Reporting Tips</p>
                    <p className="text-[14px] text-green-900 leading-relaxed">{p.reportingTips}</p>
                  </div>

                  {/* Sources */}
                  <div className="px-4 py-3 border-t border-slate-100">
                    <SourceList kind="pathology" id={p.id} category={p.category} name={p.name} />
                    <PinButton type="pathology" id={p.id} label className="mt-3" />
                  </div>

                  {/* Images */}
                  {p.images && p.images.length > 0 && (
                    <div className="px-4 py-3">
                      <p className="text-[10px] font-bold text-sono-blue uppercase tracking-[0.1em] mb-2">Ultrasound Images</p>
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {p.images.map((img, i) => (
                          <button
                            key={i}
                            onClick={() => setLightbox(img)}
                            className="shrink-0 rounded-xl overflow-hidden border border-sono-border active:scale-95 transition-transform"
                          >
                            <Image
                              src={img.src}
                              alt={img.caption}
                              width={120}
                              height={90}
                              unoptimized
                              className="object-cover w-[120px] h-[90px]"
                            />
                            <p className="text-[10px] text-sono-muted px-2 py-1 max-w-[120px] truncate">{img.caption}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sister app: study images like these */}
                  <div className="px-4 pb-4 pt-1">
                    <SonoBuddyAIInline placement="pathology" text={`Learn to read ${p.name.split(' (')[0].toLowerCase()} on your own images with SonoBuddy AI.`} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
