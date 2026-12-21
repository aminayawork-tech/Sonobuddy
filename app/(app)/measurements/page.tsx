'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { Ruler } from 'lucide-react';
import PinButton from '@/components/PinButton';
import { addRecent, itemFor } from '@/lib/workspace';
import ProBadge from '@/components/ProBadge';
import { measurements, searchMeasurements, CATEGORY_LABELS, CATEGORY_COLORS, type MeasurementCategory } from '@/data/measurements';
import { usePremium, readPremium, FREE_MEASUREMENT_IDS } from '@/hooks/usePremium';
import PaywallModal from '@/components/PaywallModal';
import { noteMoment } from '@/lib/review';
import RangeBar from '@/components/RangeBar';
import clsx from 'clsx';
import SourceList from '@/components/SourceList';
import { useSearchMiss } from '@/hooks/useSearchMiss';

const CATEGORIES = Object.entries(CATEGORY_LABELS) as [MeasurementCategory, string][];

export default function MeasurementsPage() {
  const {
    isPremium, paywallOpen, openPaywall, closePaywall, requestPurchase, requestRestore,
    shareUnlocked, requestShare, requestDiscountPurchase, purchaseError, clearPurchaseError,
  } = usePremium();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<MeasurementCategory | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  useEffect(() => { if (expandedId) addRecent(itemFor('measurement', expandedId)); }, [expandedId]);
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
    let results = query ? searchMeasurements(query) : measurements;
    if (activeCategory !== 'all') {
      results = results.filter((m) => m.category === activeCategory);
    }
    return results;
  }, [query, activeCategory]);
  // Only a miss when no category filter narrowed the list.
  useSearchMiss(query, filtered.length === 0 && activeCategory === 'all');

  // Search results link here as ?id=<item>. Open that item directly rather
  // than dropping people at the top of the list to find it again.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) return;
    if (!readPremium() && !FREE_MEASUREMENT_IDS.has(id)) { openPaywall('search'); return; }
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
      {/* Header */}
      <div ref={headerRef} className="sticky top-0 z-40 glass-header">
        <div className="px-4 pt-12 pb-3">
          <div className="flex items-center justify-between gap-3 mb-3"><h1 className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-2"><Ruler className="w-5 h-5 text-sono-blue" /> Measurements</h1></div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search "aorta", "BPD", "endometrium"…'
            className="search-field px-4 py-2.5 text-sm"
          />
        </div>
        {/* Category filter */}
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
          {CATEGORIES.map(([cat, label]) => (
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

      {/* Results count */}
      <div className="px-4 py-2">
        <p className="text-xs text-sono-muted">{filtered.length} measurement{filtered.length !== 1 ? 's' : ''}</p>
      </div>

      {/* Measurement list */}
      <div className="stagger px-4 space-y-3 pb-4">
        {filtered.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sono-muted text-sm">No measurements found for &ldquo;{query}&rdquo;</p>
          </div>
        )}
        {filtered.map((m) => {
          const isExpanded = expandedId === m.id;
          const locked = !isPremium && !FREE_MEASUREMENT_IDS.has(m.id);
          return (
            <div
              key={m.id}
              ref={(el) => { if (el) cardRefs.current.set(m.id, el); else cardRefs.current.delete(m.id); }}
              className="card"
            >
              <button
                className="w-full px-4 py-4 text-left flex items-start justify-between gap-3 rounded-t-[20px]"
                onClick={() => {
                  if (locked) { openPaywall('measurements'); return; }
                  setExpandedId(isExpanded ? null : m.id);
                  if (!isExpanded) noteMoment('measurement');
                }}
              >
                <div className="min-w-0 flex-1">
                  <span className="text-[15px] font-semibold text-slate-900">{m.name}</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={clsx('text-[11px] px-2 py-0.5 rounded-full border font-medium', CATEGORY_COLORS[m.category])}>
                      {CATEGORY_LABELS[m.category]}
                    </span>
                    {m.subcategory && (
                      <span className="text-[11px] text-slate-500">{m.subcategory}</span>
                    )}
                  </div>
                </div>
                {locked
                  ? <ProBadge className="mt-0.5" />
                  : <span className="text-slate-400 text-lg shrink-0 mt-0.5 transition-transform" style={{ transform: isExpanded ? 'rotate(180deg)' : 'none' }}>⌄</span>
                }
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 pt-3 space-y-3">
                  <RangeBar ranges={m.ranges} />
                  {m.clinicalNote && (
                    <div className="bg-slate-50 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-sono-blue uppercase tracking-[0.1em] mb-1.5">Clinical Note</p>
                      <p className="text-[13px] text-slate-700 leading-relaxed">{m.clinicalNote}</p>
                    </div>
                  )}
                  <SourceList kind="measurement" id={m.id} category={m.category} name={m.name} />
                  <PinButton type="measurement" id={m.id} label />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
