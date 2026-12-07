'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ClipboardList, Clock, Zap } from 'lucide-react';
import ProBadge from '@/components/ProBadge';
import { protocols, searchProtocols, PROTOCOL_CATEGORY_LABELS, DIFFICULTY_COLORS, type ProtocolCategory } from '@/data/protocols';
import { usePremium, FREE_PROTOCOL_IDS } from '@/hooks/usePremium';
import PaywallModal from '@/components/PaywallModal';
import clsx from 'clsx';
import { SourcesLink } from '@/components/SourceList';
import { useSearchMiss } from '@/hooks/useSearchMiss';

const CATEGORIES = Object.entries(PROTOCOL_CATEGORY_LABELS) as [ProtocolCategory, string][];

export default function ProtocolsPage() {
  const {
    isPremium, paywallOpen, openPaywall, closePaywall, requestPurchase, requestRestore,
    shareUnlocked, requestShare, requestDiscountPurchase, purchaseError, clearPurchaseError,
  } = usePremium();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ProtocolCategory | 'all'>('all');
  const router = useRouter();

  const filtered = useMemo(() => {
    let results = query ? searchProtocols(query) : protocols;
    if (activeCategory !== 'all') {
      results = results.filter((p) => p.category === activeCategory);
    }
    return results;
  }, [query, activeCategory]);
  useSearchMiss(query, filtered.length === 0 && activeCategory === 'all');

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
      <div className="sticky top-0 z-40 glass-header">
        <div className="px-4 pt-12 pb-3">
          <div className="flex items-center justify-between gap-3 mb-3"><h1 className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-2"><ClipboardList className="w-5 h-5 text-sono-blue" /> Protocols</h1><SourcesLink /></div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search "carotid", "DVT", "thyroid"…'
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

      <div className="px-4 py-2">
        <p className="text-xs text-sono-muted">{filtered.length} protocol{filtered.length !== 1 ? 's' : ''}</p>
      </div>

      <div className="stagger px-4 space-y-3 pb-4">
        {filtered.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sono-muted text-sm">No protocols found for &ldquo;{query}&rdquo;</p>
          </div>
        )}
        {filtered.map((p) => {
          const locked = !isPremium && !FREE_PROTOCOL_IDS.has(p.id);
          return (
            <button
              key={p.id}
              onClick={() => locked ? openPaywall('protocols') : router.push(`/protocols/${p.id}`)}
              className="w-full card card-press p-4 text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900 text-[15px] mb-1">{p.name}</h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={clsx('text-[11px] px-2 py-0.5 rounded border font-medium', DIFFICULTY_COLORS[p.difficulty])}>
                      {p.difficulty}
                    </span>
                    <span className="text-[11px] text-sono-muted flex items-center gap-0.5"><Clock className="w-3 h-3" /> {p.duration}</span>
                    <span className="text-[11px] text-sono-muted flex items-center gap-0.5"><Zap className="w-3 h-3" /> {p.probe.split(' ')[0]}</span>
                  </div>
                  <p className="text-[12px] text-slate-500 mt-2 line-clamp-2 leading-relaxed">{p.indication}</p>
                </div>
                {locked
                  ? <ProBadge className="mt-0.5" />
                  : <span className="text-sono-muted shrink-0 mt-1">›</span>
                }
              </div>
              <div className="flex items-center gap-1 mt-3 text-[11px] text-sono-muted">
                <span>{p.steps.length} steps</span>
                <span>·</span>
                <span>{p.keyImages.length} key images</span>
                <span>·</span>
                <span>{p.reportChecklist.length} report items</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
