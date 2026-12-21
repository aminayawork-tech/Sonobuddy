'use client';

import { useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  Activity, Baby, Bell, BellOff, Bone, Calculator, Check, CircleDot, ClipboardList, Clock, GraduationCap,
  Heart, History, Microscope, Ruler, Scan, Sparkles, Star, Stethoscope,
} from 'lucide-react';
import { measurements } from '@/data/measurements';
import { protocols } from '@/data/protocols';
import { pathologies } from '@/data/pathologies';
import { calcResistiveIndex } from '@/data/calculators';
import RangeBar from '@/components/RangeBar';
import { GuideThumb, guideFor, hasPicture } from '@/components/imageGuide/ImageGuideSheet';
import { CtaButton } from '@/components/Onboarding';
import { recordEvent } from '@/lib/tap-tracking';

/**
 * Onboarding v2: "Personal Workspace" (see the Reference retention strategy).
 * 1 What do you scan → 2 Your workspace → 3 See what's inside (live demo)
 * → 4 Updates you choose → then the existing offer screen.
 */

export type Specialty = 'vascular' | 'echo' | 'ob' | 'abdomen' | 'thyroid' | 'msk' | 'smallparts' | 'student';

export const SPECIALTIES: { id: Specialty; label: string; Icon: typeof Activity; tint: string }[] = [
  { id: 'vascular', label: 'Vascular', Icon: Activity, tint: 'bg-sky-100 text-sky-600' },
  { id: 'abdomen', label: 'Abdominal', Icon: Stethoscope, tint: 'bg-amber-100 text-amber-600' },
  { id: 'ob', label: 'OB/GYN', Icon: Baby, tint: 'bg-pink-100 text-pink-600' },
  { id: 'echo', label: 'Echo', Icon: Heart, tint: 'bg-rose-100 text-rose-600' },
  { id: 'thyroid', label: 'Thyroid & neck', Icon: Scan, tint: 'bg-violet-100 text-violet-600' },
  { id: 'msk', label: 'MSK', Icon: Bone, tint: 'bg-green-100 text-green-600' },
  { id: 'smallparts', label: 'Breast & small parts', Icon: CircleDot, tint: 'bg-fuchsia-100 text-fuchsia-600' },
  { id: 'student', label: 'Student / new grad', Icon: GraduationCap, tint: 'bg-slate-200 text-slate-700' },
];

/** What each specialty puts in Quick Access and shows in the demo. */
const PICKS: Record<Specialty, { items: string[]; measurement: string; protocol: string; pathology: string }> = {
  vascular: { items: ['p:carotid-duplex', 'p:dvt-lower', 'c:carotid-stenosis', 'c:abi'], measurement: 'carotid-psv', protocol: 'carotid-duplex', pathology: 'dvt-acute' },
  abdomen: { items: ['p:ruo', 'p:aorta-screening', 'p:renal-duplex', 'c:resistive-index'], measurement: 'common-bile-duct', protocol: 'ruo', pathology: 'cholecystitis-acute' },
  ob: { items: ['p:ob-first-trimester', 'p:pelvic-us', 'c:gestational-age-crl', 'c:edd-lmp'], measurement: 'ob-crl', protocol: 'ob-first-trimester', pathology: 'ectopic-pregnancy' },
  echo: { items: ['p:echo-tte'], measurement: 'lv-ef', protocol: 'echo-tte', pathology: 'pericardial-effusion' },
  thyroid: { items: ['p:thyroid-ultrasound', 'c:thyroid-volume'], measurement: 'thyroid-nodule', protocol: 'thyroid-ultrasound', pathology: 'thyroid-cancer-papillary' },
  msk: { items: ['p:msk-shoulder'], measurement: 'supraspinatus-thickness', protocol: 'msk-shoulder', pathology: 'rotator-cuff-tear' },
  smallparts: { items: ['p:breast-ultrasound', 'p:male-pelvis', 'p:hernia-abdominal-wall'], measurement: 'lymph-node-size', protocol: 'breast-ultrasound', pathology: 'testicular-torsion' },
  student: { items: ['p:ruo', 'p:carotid-duplex', 'p:ob-first-trimester', 'c:resistive-index'], measurement: 'common-bile-duct', protocol: 'ruo', pathology: 'cholecystitis-acute' },
};

const CALC_LABELS: Record<string, string> = {
  abi: 'ABI', 'carotid-stenosis': 'Carotid Stenosis', 'resistive-index': 'Resistive Index', 'gestational-age-crl': 'GA from CRL',
  'edd-lmp': 'EDD from LMP', 'thyroid-volume': 'Thyroid Volume',
};

export interface QuickItem { id: string; label: string; href: string; type: 'protocol' | 'calculator'; category: string }

/** Quick Access items for the chosen specialties (up to 8, in order picked). */
export function quickItemsFor(picked: Specialty[]): QuickItem[] {
  const out: QuickItem[] = [];
  for (const s of picked.length ? picked : (['student'] as Specialty[])) {
    for (const key of PICKS[s].items) {
      const [t, id] = key.split(':');
      if (out.some((o) => o.id === (t === 'c' ? `calc-${id}` : id))) continue;
      if (t === 'p') {
        const p = protocols.find((x) => x.id === id);
        if (p) out.push({ id, label: p.shortName ?? p.name, href: `/protocols/${id}`, type: 'protocol', category: p.category });
      } else {
        out.push({ id: `calc-${id}`, label: CALC_LABELS[id] ?? id, href: `/calculators?id=${id}`, type: 'calculator', category: s === 'ob' ? 'ob' : s === 'abdomen' ? 'abdomen' : 'vascular' });
      }
    }
  }
  return out.slice(0, 8);
}

const TOTAL_V2 = 5;

export default function OnboardingV2({ offer, onDone }: {
  /** The existing offer screen, shown last. */
  offer: (onSkip: () => void) => React.ReactNode;
  onDone: (result: { specialties: Specialty[]; notify: string[] | null; quick: QuickItem[] }) => void;
}) {
  const [screen, setScreen] = useState(0);
  const [picked, setPicked] = useState<Specialty[]>([]);
  const [notify, setNotify] = useState<string[] | null>(null);
  const quick = useMemo(() => quickItemsFor(picked), [picked]);
  const go = (n: number) => { setScreen(n); recordEvent(`onboarding2:screen-${n + 1}`); };
  const finish = () => onDone({ specialties: picked, notify, quick });

  return (
    <div className="fixed inset-0 z-50 bg-sono-dark flex flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-48 left-1/2 -translate-x-1/2 w-[620px] h-[620px] rounded-full bg-sky-400/20 blur-3xl" />
      <div className="relative shrink-0 px-6 pt-[calc(env(safe-area-inset-top)+18px)] pb-4">
        <div className="flex items-center gap-4">
          <p className="text-[20px] font-black tracking-tight shrink-0"><span className="text-slate-900">Sono</span><span className="text-sky-500">Buddy</span></p>
          <div className="flex-1 flex gap-1" aria-hidden>
            {Array.from({ length: TOTAL_V2 }, (_, i) => (
              <div key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= screen ? 'bg-sono-blue' : 'bg-slate-900/[0.08]'}`} />
            ))}
          </div>
        </div>
      </div>

      <div key={screen} className="onb-enter relative flex-1 flex flex-col overflow-hidden">
        {screen === 0 && <ScreenSpecialty picked={picked} setPicked={setPicked} onNext={() => go(1)} />}
        {screen === 1 && <ScreenWorkspace quick={quick} onNext={() => go(2)} />}
        {screen === 2 && <ScreenDemo picked={picked} onNext={() => go(3)} />}
        {screen === 3 && <ScreenUpdates picked={picked} onDone={(n) => { setNotify(n); go(4); }} />}
        {screen === 4 && offer(finish)}
      </div>
    </div>
  );
}

function Shell({ eyebrow, title, children, cta }: { eyebrow: string; title: React.ReactNode; children: React.ReactNode; cta: React.ReactNode }) {
  return (
    <div className="flex-1 flex flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] overflow-auto">
      <p className="text-[11px] font-bold text-sky-500 uppercase tracking-[0.14em] mb-3">{eyebrow}</p>
      <h1 className="text-[32px] font-black leading-[1.05] tracking-tight text-slate-900 mb-5">{title}</h1>
      <div className="flex-1">{children}</div>
      <div className="mt-6 space-y-2">{cta}</div>
    </div>
  );
}

/* ── 1. What do you scan? ─────────────────────────────────────────────────── */
function ScreenSpecialty({ picked, setPicked, onNext }: { picked: Specialty[]; setPicked: (p: Specialty[]) => void; onNext: () => void }) {
  const toggle = (s: Specialty) => setPicked(picked.includes(s) ? picked.filter((x) => x !== s) : [...picked, s]);
  return (
    <Shell eyebrow="Make it yours" title={<>What do you <span className="text-sky-500">scan?</span></>}
      cta={<>
        <CtaButton label={picked.length ? 'Build my workspace' : 'Pick at least one'} stepLabel={picked.length ? `${picked.length} picked` : undefined} onClick={() => picked.length && onNext()} />
        <p className="text-center text-[12px] text-slate-400">You can change this any time in the menu.</p>
      </>}>
      <p className="text-[14px] text-slate-500 -mt-2 mb-4">Pick all that apply. Your home screen puts these first.</p>
      <div className="grid grid-cols-2 gap-2.5">
        {SPECIALTIES.map(({ id, label, Icon, tint }) => {
          const on = picked.includes(id);
          return (
            <button key={id} onClick={() => toggle(id)} aria-pressed={on}
              className={clsx('relative card flex flex-col items-start gap-2.5 px-3.5 py-3.5 text-left transition-all active:scale-[0.98]', on && 'ring-2 ring-sono-blue')}>
              <span className={clsx('w-9 h-9 rounded-xl flex items-center justify-center', tint)}><Icon size={18} /></span>
              <span className="text-[14px] font-bold text-slate-900 leading-tight">{label}</span>
              {on && <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-sono-blue flex items-center justify-center"><Check size={12} className="text-white" strokeWidth={3} /></span>}
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

/* ── 2. Your workspace ────────────────────────────────────────────────────── */
function ScreenWorkspace({ quick, onNext }: { quick: QuickItem[]; onNext: () => void }) {
  return (
    <Shell eyebrow="Your workspace" title={<>Your go-to's,<br /><span className="text-sky-500">one tap away.</span></>}
      cta={<CtaButton label="See what's inside" stepLabel="02 →" onClick={onNext} />}>
      <div className="card p-4 space-y-4">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2"><Star size={12} className="text-amber-500 fill-amber-400" /> Quick Access</p>
          <div className="grid grid-cols-2 gap-2">
            {quick.slice(0, 6).map((q) => (
              <div key={q.id} className="flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-2">
                <span className={clsx('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', q.type === 'calculator' ? 'bg-purple-100 text-purple-600' : 'bg-sky-100 text-sky-600')}>
                  {q.type === 'calculator' ? <Calculator size={14} /> : <ClipboardList size={14} />}
                </span>
                <span className="text-[12px] font-semibold text-slate-800 leading-tight">{q.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2"><History size={12} /> Recently viewed</p>
          <p className="rounded-xl border border-dashed border-slate-200 px-3 py-2.5 text-[12px] text-slate-500">Whatever you open shows up here, so you can jump back mid-scan without searching again.</p>
        </div>
      </div>
      <div className="mt-4 space-y-2.5">
        <Tip Icon={Star} text="Tap the star on any measurement, protocol or calculator to pin it." />
        <Tip Icon={Clock} text="No account needed. Your workspace stays on this phone." />
      </div>
    </Shell>
  );
}

function Tip({ Icon, text }: { Icon: typeof Star; text: string }) {
  return <p className="flex items-start gap-2.5 text-[13px] text-slate-600"><Icon size={16} className="text-sky-500 shrink-0 mt-0.5" />{text}</p>;
}

/* ── 3. See what's inside (live demo) ─────────────────────────────────────── */
function ScreenDemo({ picked, onNext }: { picked: Specialty[]; onNext: () => void }) {
  const pick = PICKS[picked[0] ?? 'student'];
  const m = measurements.find((x) => x.id === pick.measurement) ?? measurements[0];
  const p = protocols.find((x) => x.id === pick.protocol) ?? protocols[0];
  const path = pathologies.find((x) => x.id === pick.pathology) ?? pathologies[0];
  const img = p.keyImages.find((k) => hasPicture(guideFor(k)));
  const [tab, setTab] = useState<'measure' | 'protocol' | 'calc' | 'path'>('measure');
  const [psv, setPsv] = useState('60');
  const [edv, setEdv] = useState('20');
  const ri = calcResistiveIndex(Number(psv), Number(edv));
  const TABS = [
    { id: 'measure' as const, label: 'Measurement', Icon: Ruler },
    { id: 'protocol' as const, label: 'Protocol', Icon: ClipboardList },
    { id: 'calc' as const, label: 'Calculator', Icon: Calculator },
    { id: 'path' as const, label: 'Pathology', Icon: Microscope },
  ];
  return (
    <Shell eyebrow="See what's inside" title={<>Real content.<br /><span className="text-sky-500">Try it now.</span></>}
      cta={<CtaButton label="Next" stepLabel="03 →" onClick={onNext} />}>
      <div className="grid grid-cols-2 gap-1.5 mb-3">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={clsx('inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold', tab === id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200')}>
            <Icon size={13} />{label}
          </button>
        ))}
      </div>

      {tab === 'measure' && (
        <div className="card p-4">
          <p className="text-[15px] font-bold text-slate-900 mb-3">{m.name}</p>
          <RangeBar ranges={m.ranges} />
          <p className="mt-3 text-[12px] text-slate-500 leading-snug">{m.clinicalNote}</p>
        </div>
      )}
      {tab === 'protocol' && (
        <div className="card p-4">
          <p className="text-[15px] font-bold text-slate-900">{p.name}</p>
          <p className="text-[12px] text-slate-500 mb-3">{p.steps.length} steps · {p.keyImages.length} key images</p>
          {img && guideFor(img) && <GuideThumb guide={guideFor(img)!} className="w-full aspect-[4/3] rounded-xl mb-2" />}
          <p className="text-[13px] font-semibold text-slate-800">Step 1 · {p.steps[0].title}</p>
          <p className="text-[12px] text-slate-500 leading-snug line-clamp-3">{p.steps[0].description}</p>
          <p className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-sono-blue"><Sparkles size={13} /> Every step has hands-on practice</p>
        </div>
      )}
      {tab === 'calc' && (
        <div className="card p-4 space-y-3">
          <p className="text-[15px] font-bold text-slate-900">Resistive Index</p>
          <div className="grid grid-cols-2 gap-2">
            {[['PSV', psv, setPsv], ['EDV', edv, setEdv]].map(([l, v, set]) => (
              <label key={l as string} className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{l as string} (cm/s)</span>
                <input inputMode="decimal" value={v as string} onChange={(e) => (set as (s: string) => void)(e.target.value.replace(/[^0-9.]/g, ''))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-[16px] tabular-nums" />
              </label>
            ))}
          </div>
          <div className={clsx('rounded-xl px-3 py-2.5', ri.color === 'green' ? 'bg-green-50 text-green-800' : ri.color === 'amber' ? 'bg-amber-50 text-amber-800' : ri.color === 'red' ? 'bg-red-50 text-red-800' : 'bg-blue-50 text-blue-800')}>
            <p className="text-[22px] font-black tabular-nums">{ri.value} <span className="text-[12px] font-semibold">{ri.unit}</span></p>
            {ri.interpretation && <p className="text-[12px] font-semibold">{ri.interpretation}</p>}
          </div>
          <p className="text-[11px] text-slate-400">Reference only. Correlate clinically.</p>
        </div>
      )}
      {tab === 'path' && (
        <div className="card p-4">
          <p className="text-[15px] font-bold text-slate-900 mb-2">{path.name}</p>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-red-600 mb-1.5">Red flags</p>
          <ul className="space-y-1">
            {path.redFlags.slice(0, 3).map((r) => <li key={r} className="text-[13px] text-slate-700 pl-3 relative"><span className="absolute left-0 top-[0.55em] w-1 h-1 rounded-full bg-red-400" />{r}</li>)}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[12px] text-slate-500">
        {measurements.length} measurements · {protocols.length} protocols · 9 calculators · {pathologies.length} pathologies
      </p>
    </Shell>
  );
}

/* ── 4. Updates you choose ────────────────────────────────────────────────── */
function ScreenUpdates({ picked, onDone }: { picked: Specialty[]; onDone: (n: string[] | null) => void }) {
  const spec = SPECIALTIES.filter((s) => picked.includes(s.id)).map((s) => s.label).join(', ') || 'your specialty';
  const OPTIONS = [
    { id: 'updates', title: 'Protocol & measurement updates', sub: 'When a reference you use is revised' },
    { id: 'specialty', title: `New in ${spec}`, sub: 'New protocols, pathologies and images' },
    { id: 'tools', title: 'New calculators & tools', sub: 'A few times a month at most' },
    { id: 'jobs', title: 'Job openings', sub: 'New sonography jobs, weekly' },
  ];
  const [on, setOn] = useState<string[]>(['updates', 'specialty']);
  const toggle = (id: string) => setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);
  return (
    <Shell eyebrow="Stay current" title={<>Updates, <span className="text-sky-500">not spam.</span></>}
      cta={<>
        <CtaButton label="Turn on updates" stepLabel={`${on.length} on`} onClick={() => onDone(on)} />
        <button onClick={() => onDone(null)} className="w-full py-2.5 text-[13px] font-medium text-slate-400 text-center inline-flex items-center justify-center gap-1.5"><BellOff size={14} /> Not now</button>
      </>}>
      <p className="text-[14px] text-slate-500 -mt-2 mb-4">Pick what&apos;s worth a notification. Never during scan hours (8am–5pm) unless you choose.</p>
      <div className="card divide-y divide-slate-100">
        {OPTIONS.map((o) => (
          <button key={o.id} onClick={() => toggle(o.id)} className="w-full flex items-center gap-3 px-4 py-3 text-left">
            <Bell size={16} className={on.includes(o.id) ? 'text-sono-blue' : 'text-slate-300'} />
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-semibold text-slate-900">{o.title}</span>
              <span className="block text-[12px] text-slate-500">{o.sub}</span>
            </span>
            <span className={clsx('w-10 h-6 rounded-full p-0.5 transition-colors shrink-0', on.includes(o.id) ? 'bg-sono-blue' : 'bg-slate-200')}>
              <span className={clsx('block w-5 h-5 rounded-full bg-white shadow transition-transform', on.includes(o.id) && 'translate-x-4')} />
            </span>
          </button>
        ))}
      </div>
    </Shell>
  );
}
