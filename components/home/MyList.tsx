'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import clsx from 'clsx';
import { ArrowDown, ArrowUp, Calculator, Check, ClipboardList, Lock, Microscope, Minus, Pencil, Plus, RotateCcw, Ruler, Search, Trash2, X } from 'lucide-react';
import {
  addToList, allItems, clearList, moveInList, removeFromList, resetList, useExpanded, useMyList, useSpecialties, type WorkspaceItem,
} from '@/lib/workspace';
import { SPECIALTIES } from '@/components/onboarding/OnboardingV2';
import { recordEvent } from '@/lib/tap-tracking';

const ICON = { protocol: ClipboardList, calculator: Calculator, measurement: Ruler, pathology: Microscope } as const;
const TINT = {
  protocol: 'bg-emerald-100 text-emerald-600',
  calculator: 'bg-purple-100 text-purple-600',
  measurement: 'bg-sky-100 text-sky-600',
  pathology: 'bg-rose-100 text-rose-600',
} as const;
const KIND = { protocol: 'Protocol', calculator: 'Calculator', measurement: 'Measurement', pathology: 'Pathology' } as const;
const VISIBLE = 5;

/**
 * My specialty: one list the person makes their own (it replaced Quick
 * Access). Starts with everything for their specialties; Edit removes,
 * reorders and adds anything. Saved on the device.
 */
export default function MyList({ isLocked, onLocked, onPickSpecialty }: {
  isLocked: (item: WorkspaceItem) => boolean;
  onLocked: () => void;
  onPickSpecialty: () => void;
}) {
  const router = useRouter();
  const list = useMyList();
  const picked = useSpecialties();
  const [open, setOpen] = useExpanded('specialty');
  const [edit, setEdit] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<'reset' | 'clear' | null>(null);
  const names = SPECIALTIES.filter((s) => picked.includes(s.id)).map((s) => s.label).join(' · ');
  const shown = edit || open ? list : list.slice(0, VISIBLE);

  return (
    <div className="px-5 mb-7">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold text-sono-muted uppercase tracking-widest">My specialty</p>
        <div className="flex items-center gap-4">
          {edit && (
            <button onClick={() => { recordEvent('home:list-add'); setAdding(true); }} className="flex items-center gap-1 text-[12px] font-semibold text-sono-blue"><Plus size={14} /> Add</button>
          )}
          <button onClick={() => { if (!edit) recordEvent('home:list-edit'); setEdit(!edit); setConfirming(null); }} className="flex items-center gap-1 text-[12px] font-semibold text-sono-blue">
            {edit ? <><Check size={14} /> Done</> : <><Pencil size={13} /> Edit</>}
          </button>
        </div>
      </div>

      <div className="card px-4 py-1">
        <div className="flex items-center justify-between gap-3 pt-3 pb-1">
          <p className="text-[14px] font-bold text-slate-900 truncate">{names || 'Pick what you scan'}</p>
          <button onClick={onPickSpecialty} className="shrink-0 text-[12px] font-semibold text-sono-blue">{names ? 'Change' : 'Choose'}</button>
        </div>

        {list.length === 0 ? (
          <p className="py-4 text-[13px] text-slate-500">Your list is empty. Tap Edit, then Add, star any page to add it here, or Reset to bring back your specialty&apos;s items.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {shown.map((item, i) => {
              const Icon = ICON[item.type];
              const locked = isLocked(item);
              return (
                <div key={item.id} className="flex items-center gap-3 py-2.5">
                  {edit && (
                    <button onClick={() => removeFromList(item.id)} aria-label={`Remove ${item.label}`}
                      className="w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shrink-0 active:scale-90"><Minus size={14} strokeWidth={3} /></button>
                  )}
                  <button
                    disabled={edit}
                    onClick={() => {
                      if (locked) { onLocked(); return; }
                      recordEvent('home:list-tap');
                      router.push(item.href);
                    }}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left active:opacity-70 disabled:active:opacity-100"
                  >
                    <span className={clsx('relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0', TINT[item.type])}>
                      <Icon size={15} />
                      {locked && <span className="pro-badge absolute -top-1.5 -right-2 px-1 py-0.5"><Lock size={8} strokeWidth={3} /></span>}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] font-semibold text-slate-900 truncate">{item.label}</span>
                      <span className="block text-[11px] text-slate-500">{KIND[item.type]}</span>
                    </span>
                  </button>
                  {edit && (
                    <span className="flex items-center gap-1 shrink-0">
                      <button onClick={() => moveInList(item.id, -1)} disabled={i === 0} aria-label={`Move ${item.label} up`}
                        className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center disabled:opacity-30"><ArrowUp size={15} /></button>
                      <button onClick={() => moveInList(item.id, 1)} disabled={i === shown.length - 1} aria-label={`Move ${item.label} down`}
                        className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center disabled:opacity-30"><ArrowDown size={15} /></button>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {edit ? (
          <div className="flex items-center justify-between border-t border-slate-100 py-2.5">
            <button onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-sono-blue"><Plus size={14} /> Add anything</button>
            {/* In-app confirm: the iPhone app's web view doesn't show browser confirm() dialogs. */}
            {confirming ? (
              <span className="inline-flex items-center gap-2">
                <span className="text-[12px] text-slate-500">{confirming === 'reset' ? 'Reset to default?' : 'Clear the list?'}</span>
                <button onClick={() => { if (confirming === 'reset') resetList(); else clearList(); recordEvent(`home:list-${confirming}`); setConfirming(null); }}
                  className="rounded-full bg-red-500 text-white text-[12px] font-semibold px-3 py-1">Yes</button>
                <button onClick={() => setConfirming(null)} className="text-[12px] font-semibold text-slate-500 px-1">No</button>
              </span>
            ) : (
              <span className="inline-flex items-center gap-4">
                <button onClick={() => setConfirming('clear')} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-400"><Trash2 size={13} /> Clear</button>
                <button onClick={() => setConfirming('reset')} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-400"><RotateCcw size={13} /> Reset</button>
              </span>
            )}
          </div>
        ) : list.length > VISIBLE && (
          <button onClick={() => { if (!open) recordEvent('home:list-show-all'); setOpen(!open); }}
            className="w-full border-t border-slate-100 py-2.5 text-[13px] font-semibold text-sono-blue">
            {open ? 'Show less' : `Show all ${list.length}`}
          </button>
        )}
      </div>

      {adding && <AddSheet existing={list} onClose={() => setAdding(false)} />}
    </div>
  );
}

function AddSheet({ existing, onClose }: { existing: WorkspaceItem[]; onClose: () => void }) {
  const [q, setQ] = useState('');
  const all = useMemo(() => allItems(), []);
  const have = new Set(existing.map((e) => e.id));
  const term = q.trim().toLowerCase();
  const rows = all.filter((i) => !have.has(i.id) && (!term || i.label.toLowerCase().includes(term) || KIND[i.type].toLowerCase().includes(term)));
  return (
    <div className="fixed inset-0 z-50 flex flex-col">
      <div className="flex-1 bg-black/40" onClick={onClose} />
      <div className="bg-sono-dark rounded-t-3xl border-t border-sono-border max-h-[80vh] flex flex-col">
        <div className="px-5 pt-4 pb-3 flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900 tracking-tight">Add to My specialty</h2>
          <button onClick={onClose} aria-label="Close"><X size={20} className="text-slate-400" /></button>
        </div>
        <div className="px-5 pb-3 relative">
          <Search size={15} className="absolute left-8 top-1/2 -translate-y-1/2 -mt-1.5 text-slate-400" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search measurements, protocols, calculators, pathologies"
            className="w-full bg-sono-card border border-sono-border rounded-xl pl-9 pr-4 py-2.5 text-slate-900 placeholder-sono-muted focus:outline-none focus:border-sono-blue text-[16px]" />
        </div>
        <div className="overflow-y-auto px-5 pb-8 space-y-2">
          {rows.slice(0, 80).map((item) => {
            const Icon = ICON[item.type];
            return (
              <button key={item.id} onClick={() => { addToList(item, 'top'); recordEvent(`home:list-added:${item.type}`); onClose(); }}
                className="w-full flex items-center gap-3 bg-sono-card border border-sono-border rounded-2xl px-4 py-3 text-left active:scale-[0.99]">
                <span className={clsx('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', TINT[item.type])}><Icon size={15} /></span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-semibold text-slate-900 truncate">{item.label}</span>
                  <span className="block text-[11px] text-slate-500">{KIND[item.type]}</span>
                </span>
                <Plus size={16} className="text-sono-blue shrink-0" />
              </button>
            );
          })}
          {rows.length === 0 && <p className="text-sm text-slate-500 py-6 text-center">Nothing found.</p>}
        </div>
      </div>
    </div>
  );
}
