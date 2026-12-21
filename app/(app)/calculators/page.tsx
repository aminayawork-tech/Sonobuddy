'use client';

import CountUp from '@/components/CountUp';
import { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Calculator } from 'lucide-react';
import PinButton from '@/components/PinButton';
import { addRecent, itemFor } from '@/lib/workspace';
import ProBadge from '@/components/ProBadge';
import { usePremium, readPremium, FREE_CALCULATOR_IDS } from '@/hooks/usePremium';
import PaywallModal from '@/components/PaywallModal';
import { noteMoment } from '@/lib/review';
import {
  calculators, searchCalculators,
  calcABI, calcResistiveIndex, calcVolume, calcAFI,
  calcGestationalAge, calcEDD, calcThyroidVolume, calcPSVRatio, calcCarotidStenosis,
  type CalcResult,
} from '@/data/calculators';
import clsx from 'clsx';
import SourceList from '@/components/SourceList';
import { useSearchMiss } from '@/hooks/useSearchMiss';

const RESULT_COLORS: Record<NonNullable<CalcResult['color']>, string> = {
  green: 'bg-green-50 border-green-200 text-green-800',
  amber: 'bg-amber-50 border-amber-200 text-amber-800',
  red: 'bg-red-50 border-red-200 text-red-800',
  blue: 'bg-blue-50 border-blue-200 text-blue-800',
};

function CalculatorContent() {
  const {
    isPremium, paywallOpen, openPaywall, closePaywall, requestPurchase, requestRestore,
    shareUnlocked, requestShare, requestDiscountPurchase, purchaseError, clearPurchaseError,
  } = usePremium();
  const searchParams = useSearchParams();
  const preselected = searchParams.get('id');

  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  useEffect(() => { if (activeId) addRecent(itemFor('calculator', activeId)); }, [activeId]);

  // Search links here as ?id=<calculator>. Opening it unconditionally let a
  // free user reach any locked calculator straight from Home search, so the
  // same lock check as tapping it in the list applies.
  useEffect(() => {
    if (!preselected) return;
    if (!readPremium() && !FREE_CALCULATOR_IDS.has(preselected)) { openPaywall('search'); return; }
    setActiveId(preselected);
  }, [preselected, openPaywall]);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [result, setResult] = useState<CalcResult | null>(null);
  // Bumped on every Calculate tap so the result card replays its entrance.
  const [calcCount, setCalcCount] = useState(0);

  const filtered = useMemo(() => {
    return query ? searchCalculators(query) : calculators;
  }, [query]);
  useSearchMiss(query, filtered.length === 0);

  const activeCalc = calculators.find((c) => c.id === activeId);

  useEffect(() => {
    setInputs({});
    setResult(null);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeId]);

  function calculate() {
    if (!activeCalc) return;
    const vals = Object.fromEntries(
      activeCalc.fields.map((f) => [f.id, parseFloat(inputs[f.id] ?? '0') || 0])
    );

    let r: CalcResult = { value: '—', unit: '' };
    switch (activeCalc.id) {
      case 'abi':
        r = calcABI(vals.ankleDP, vals.anklePT, vals.brachialR, vals.brachialL);
        break;
      case 'resistive-index':
        r = calcResistiveIndex(vals.psv, vals.edv);
        break;
      case 'volume-ellipsoid':
        r = calcVolume(vals.length, vals.width, vals.height);
        break;
      case 'afi':
        r = calcAFI(vals.q1, vals.q2, vals.q3, vals.q4);
        break;
      case 'gestational-age-crl':
        r = calcGestationalAge(vals.crl);
        break;
      case 'edd-lmp':
        r = calcEDD(inputs.lmpDate ?? '');
        break;
      case 'thyroid-volume':
        r = calcThyroidVolume(vals.rL, vals.rW, vals.rH, vals.lL, vals.lW, vals.lH);
        break;
      case 'psv-ratio':
        r = calcPSVRatio(vals.psv1, vals.psv2);
        break;
      case 'carotid-stenosis':
        r = calcCarotidStenosis(vals.icaPSV, vals.icaEDV, vals.ccaPSV);
        break;
    }
    setResult(r);
    setCalcCount((c) => c + 1);
    if (r) noteMoment('calculator');
  }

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
          <div className="flex items-center justify-between gap-3 mb-3"><h1 className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-2"><Calculator className="w-5 h-5 text-sono-blue" /> Calculators</h1></div>
          {activeCalc ? (
            <button
              onClick={() => { setActiveId(null); setResult(null); }}
              className="inline-flex items-center gap-1 text-sono-blue text-sm hover:underline"
            >
              ← All Calculators
            </button>
          ) : (
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setActiveId(null); }}
              placeholder='Search "ABI", "volume", "AFI"…'
              className="search-field px-4 py-2.5 text-sm"
            />
          )}
        </div>
      </div>

      {/* Calculator list */}
      {!activeCalc && (
        <div className="stagger px-4 py-4 space-y-3">
          {filtered.map((c) => {
            const locked = !isPremium && !FREE_CALCULATOR_IDS.has(c.id);
            return (
              <button
                key={c.id}
                onClick={() => locked ? openPaywall('calculators') : setActiveId(c.id)}
                className="w-full card card-press p-4 text-left"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 text-[15px] mb-1">{c.name}</h3>
                    <p className="text-[13px] text-slate-500 line-clamp-2">{c.description}</p>
                  </div>
                  {locked
                    ? <ProBadge />
                    : <span className="text-sono-muted shrink-0">›</span>
                  }
                </div>
                <div className="mt-2">
                  <code className="text-[10px] text-sono-blue font-mono bg-sono-blue/10 px-2 py-0.5 rounded">{c.formula}</code>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Calculator */}
      {activeCalc && (
        <div className="px-4 py-4">
          <div className="card p-4 mb-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-black text-slate-900 text-lg tracking-tight mb-1">{activeCalc.name}</h2>
              <PinButton type="calculator" id={activeCalc.id} className="-mt-1.5 -mr-2 shrink-0" />
            </div>
            <p className="text-[13px] text-slate-500 mb-3 leading-relaxed">{activeCalc.description}</p>
            <code className="text-[11px] text-sono-blue font-mono bg-sono-blue/10 px-2 py-1 rounded block">{activeCalc.formula}</code>
            <SourceList kind="calculator" id={activeCalc.id} category={activeCalc.category} name={activeCalc.name} className="mt-3" />
          </div>

          {/* Input fields */}
          <div className="space-y-3 mb-4">
            {activeCalc.fields.map((field) => (
              <div key={field.id} className="card rounded-2xl p-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {field.label}
                  <span className="text-sono-muted font-normal ml-1">({field.unit})</span>
                </label>
                {field.unit === 'date' ? (
                  <input
                    type="date"
                    value={inputs[field.id] ?? ''}
                    onChange={(e) => setInputs((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    className="w-full bg-slate-50 rounded-xl ring-1 ring-slate-900/[0.06] px-3 py-2 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sono-blue/40 focus:bg-white transition-shadow"
                  />
                ) : (
                  <input
                    type="number"
                    inputMode="decimal"
                    value={inputs[field.id] ?? ''}
                    onChange={(e) => setInputs((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    placeholder={field.placeholder}
                    min={field.min}
                    max={field.max}
                    step={field.step ?? 'any'}
                    className="w-full bg-slate-50 rounded-xl ring-1 ring-slate-900/[0.06] px-3 py-2 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sono-blue/40 focus:bg-white transition-shadow placeholder-sono-muted"
                  />
                )}
                {field.hint && <p className="text-[11px] text-sono-muted mt-1">{field.hint}</p>}
              </div>
            ))}
          </div>

          <button
            onClick={calculate}
            className="w-full bg-gradient-to-b from-sky-400 to-sono-blue text-white font-semibold py-3.5 rounded-2xl shadow-[0_10px_24px_-10px_rgba(14,165,233,0.75),inset_0_1px_0_rgba(255,255,255,0.3)] transition-transform active:scale-[0.98] text-sm"
          >
            Calculate
          </button>

          {result && result.value !== '—' && (
            <div key={calcCount} className={clsx('result-in mt-4 border rounded-[20px] p-4 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.18)]', RESULT_COLORS[result.color ?? 'blue'])}>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] opacity-60 mb-1">Result</p>
              <p className="text-3xl font-black tracking-tight mb-1">
                <CountUp value={String(result.value)} /> <span className="text-lg font-normal opacity-60">{result.unit}</span>
              </p>
              {result.interpretation && (
                <p className="text-[14px] font-medium mt-1 leading-snug">{result.interpretation}</p>
              )}
              {activeCalc.reference && (
                <p className="text-[11px] opacity-50 mt-2">Ref: {activeCalc.reference}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CalculatorsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pb-nav flex items-center justify-center"><p className="text-sono-muted">Loading…</p></div>}>
      <CalculatorContent />
    </Suspense>
  );
}
