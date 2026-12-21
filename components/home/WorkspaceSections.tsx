'use client';

import Link from 'next/link';
import { Calculator, ClipboardList, History, Microscope, Ruler, Sparkles } from 'lucide-react';
import { clearRecent, specialtyItems, useRecent, useSpecialties, type WorkspaceItem } from '@/lib/workspace';
import { SPECIALTIES } from '@/components/onboarding/OnboardingV2';

const ICON = { protocol: ClipboardList, calculator: Calculator, measurement: Ruler, pathology: Microscope } as const;
const TINT = {
  protocol: 'bg-sky-100 text-sky-600',
  calculator: 'bg-purple-100 text-purple-600',
  measurement: 'bg-blue-100 text-blue-600',
  pathology: 'bg-red-100 text-red-600',
} as const;
const KIND = { protocol: 'Protocol', calculator: 'Calculator', measurement: 'Measurement', pathology: 'Pathology' } as const;

/** Home: Recently viewed and My specialty (Personal Workspace). */
export default function WorkspaceSections({ onEdit }: { onEdit: () => void }) {
  const recent = useRecent();
  const picked = useSpecialties();
  const mine = specialtyItems(picked);
  const names = SPECIALTIES.filter((s) => picked.includes(s.id)).map((s) => s.label).join(' · ');

  return (
    <>
      {recent.length > 0 && (
        <div className="mb-6">
          <div className="px-5 flex items-center justify-between mb-2.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500"><History size={12} /> Recently viewed</p>
            <button onClick={clearRecent} className="text-[12px] font-semibold text-slate-400 active:text-slate-600">Clear</button>
          </div>
          <div className="flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {recent.map((r) => <Chip key={r.id} item={r} />)}
          </div>
        </div>
      )}

      <div className="px-5 mb-6">
        {picked.length ? (
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">My specialty</p>
                <p className="text-[14px] font-bold text-slate-900 truncate">{names}</p>
              </div>
              <button onClick={onEdit} className="shrink-0 text-[13px] font-semibold text-sono-blue">Change</button>
            </div>
            <div className="divide-y divide-slate-100">
              {mine.map((i) => <Row key={i.id} item={i} />)}
            </div>
          </div>
        ) : (
          <button onClick={onEdit} className="w-full card card-press flex items-center gap-3 px-4 py-3.5 text-left">
            <span className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0"><Sparkles size={17} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-bold text-slate-900">What do you scan?</span>
              <span className="block text-[12px] text-slate-500">Pick your specialty to see what matters to you first.</span>
            </span>
          </button>
        )}
      </div>
    </>
  );
}

function Chip({ item }: { item: WorkspaceItem }) {
  const Icon = ICON[item.type];
  return (
    <Link href={item.href} className="shrink-0 max-w-[200px] flex items-center gap-2 card card-press pl-2 pr-3 py-2">
      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${TINT[item.type]}`}><Icon size={14} /></span>
      <span className="text-[12px] font-semibold text-slate-800 leading-tight line-clamp-2">{item.label}</span>
    </Link>
  );
}

function Row({ item }: { item: WorkspaceItem }) {
  const Icon = ICON[item.type];
  return (
    <Link href={item.href} className="flex items-center gap-3 py-2.5 active:opacity-70">
      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${TINT[item.type]}`}><Icon size={15} /></span>
      <span className="flex-1 min-w-0">
        <span className="block text-[13px] font-semibold text-slate-900 truncate">{item.label}</span>
        <span className="block text-[11px] text-slate-500">{KIND[item.type]}</span>
      </span>
    </Link>
  );
}
