'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { Check, ChevronLeft, ChevronRight, Lock, RotateCw } from 'lucide-react';
import PaywallModal from '@/components/PaywallModal';
import BodyMap, { pinsFor, type Pin } from '@/components/anatomy/BodyMap';
import { GuideCanvas, GuideThumb } from '@/components/imageGuide/ImageGuideSheet';
import type { CalloutOut } from '@/components/imageGuide/engine';
import { FREE_REGION, REGIONS, SPOTS, type P, type Region, type Sex, type Spot, type System } from '@/data/anatomy';
import { IMAGE_GUIDES } from '@/data/imageGuides';
import { usePremium } from '@/hooks/usePremium';
import { useDarkPage } from '@/hooks/useDarkPage';
import { recordEvent } from '@/lib/tap-tracking';

/**
 * Anatomy Trainer: place a probe on a body and see which artery, vein or organ
 * is under it, and how it should look on ultrasound. "Find it" turns it into a
 * quiz. Head and neck is free; the other regions need Pro for the pictures.
 */

const SYSTEMS: { id: System; label: string }[] = [
  { id: 'arteries', label: 'Arteries' }, { id: 'veins', label: 'Veins' }, { id: 'organs', label: 'Organs' },
];
const SEEN_KEY = 'anatomy:seen', SEX_KEY = 'anatomy:sex';
const QUIZ_LENGTH = 8;

const sideName = (pin: Pin) => (pin.spot.both ? (pin.side === 1 ? 'Right' : 'Left') : '');
/** Name for the middle of a sentence: "common carotid artery". */
const inText = (s: Spot) => `${s.name.charAt(0).toLowerCase()}${s.name.slice(1)}`;
const fullName = (pin: Pin) => {
  const s = sideName(pin);
  return s ? `${s} ${inText(pin.spot)}` : pin.spot.name;
};
const shuffle = <T,>(a: T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

interface Quiz { list: Spot[]; at: number; misses: number; score: number; answered: boolean; wrong: Pin | null }

function Fact({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[12px] font-bold text-sky-300">{title}</h3>
      <p className="text-[15px] text-white/85 leading-relaxed mt-0.5">{children}</p>
    </div>
  );
}

/** The ultrasound picture and everything to know about one spot. */
function SpotCard({ pin, tab, onTab, locked, onUnlock }: { pin: Pin; tab: number; onTab: (i: number) => void; locked: boolean; onUnlock: () => void }) {
  const { spot } = pin;
  const [labels, setLabels] = useState(true);
  const [callouts, setCallouts] = useState<CalloutOut[]>([]);
  const guide = IMAGE_GUIDES[spot.guides[tab][1]];
  const shown = guide.scene?.annotation ?? guide.sim?.annotation ?? '';
  const otherSide = spot.both && ((pin.side === 1 && /^LT\b/.test(shown)) || (pin.side === -1 && /^RT\b/.test(shown)));

  return (
    <article className="mt-4 rounded-2xl bg-white/[0.06] border border-white/10 overflow-hidden">
      <div className="px-4 pt-4 pb-3">
        <h2 className="text-[20px] font-black tracking-tight leading-tight">{fullName(pin)}</h2>
        <p className="text-[15px] text-white/70 leading-relaxed mt-1">{spot.what}</p>
      </div>
      {locked ? (
        <div className="relative">
          <GuideThumb guide={guide} className="w-full aspect-[4/3] blur-md opacity-50" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-[15px] font-semibold">See how it looks on ultrasound and how to tell it apart.</p>
            <button onClick={onUnlock} className="min-h-[44px] rounded-xl bg-amber-400 text-slate-950 font-bold text-[15px] px-5 inline-flex items-center gap-2"><Lock size={16} />Unlock with Pro</button>
          </div>
        </div>
      ) : (
        <>
          {spot.guides.length > 1 ? (
            <div role="group" aria-label="View" className="mx-3 mb-3 flex gap-1 rounded-xl bg-white/10 p-1">
              {spot.guides.map(([label], i) => (
                <button key={label} aria-pressed={i === tab} onClick={() => onTab(i)}
                  className={clsx('flex-1 px-1.5 min-h-[42px] rounded-lg text-[14px] font-bold leading-tight', i === tab ? 'bg-white text-slate-950' : 'text-white/75')}>{label}</button>
              ))}
            </div>
          ) : spot.note && <p className="px-4 pb-3 text-[13px] text-white/60 leading-snug">{spot.note}</p>}
          <GuideCanvas guide={guide} labels={labels} onCallouts={setCallouts} className="w-full h-auto" />
          <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-black">
            <button aria-pressed={labels} onClick={() => setLabels((v) => !v)} className="ml-auto px-3 min-h-[34px] rounded-full bg-white/10 text-[12px] font-semibold text-white/80">
              {labels ? 'Hide labels' : 'Show labels'}
            </button>
          </div>
          {labels && callouts.length > 0 && (
            <ol className="px-4 pt-3 space-y-2">
              {callouts.map((c) => (
                <li key={c.n} className="flex items-start gap-2.5 text-[14px] text-white/85 leading-snug">
                  <span className={clsx('shrink-0 w-5 h-5 rounded-full text-white text-[11px] font-bold flex items-center justify-center mt-px', c.tone === 'amber' ? 'bg-amber-500' : 'bg-sky-500')}>{c.n}</span>
                  {c.text}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      <div className="px-4 py-4 space-y-4">
        <Fact title="Where to put the probe">{spot.place}</Fact>
        {!locked && (
          <>
            <Fact title="How to know it's the right one">{spot.tell}</Fact>
            <div>
              <h3 className="text-[12px] font-bold text-emerald-300">Normal looks like</h3>
              <ul className="mt-1 space-y-1.5">
                {guide.normal.map((t) => <li key={t} className="flex gap-2 text-[15px] text-white/85 leading-snug"><Check size={16} className="text-emerald-400 shrink-0 mt-0.5" />{t}</li>)}
              </ul>
            </div>
            <Fact title="Easy mistake">{guide.mistakes[0]}</Fact>
            <p className="text-[12px] text-white/50 leading-relaxed">
              Simulated teaching picture{otherSide ? `, showing the ${pin.side === 1 ? 'left' : 'right'} side` : ''}. Real scans vary with the patient and the machine.
            </p>
          </>
        )}
      </div>
    </article>
  );
}

export default function AnatomyTrainer() {
  useDarkPage();
  const {
    isPremium, paywallOpen, openPaywall, closePaywall, requestPurchase, requestRestore,
    shareUnlocked, requestShare, requestDiscountPurchase, purchaseError, clearPurchaseError,
  } = usePremium();
  const [sex, setSex] = useState<Sex>('man');
  const [system, setSystem] = useState<System>('arteries');
  const [region, setRegion] = useState<Region>('body');
  const [back, setBack] = useState(false);
  const [pin, setPin] = useState<Pin | null>(null);
  const [probe, setProbe] = useState<P | null>([322, 590]);
  const [view, setView] = useState(0);   // which picture: 0 across, 1 lengthwise, then extras
  const [seen, setSeen] = useState<string[]>([]);
  const [quiz, setQuiz] = useState<Quiz | null>(null);

  useEffect(() => {
    try {
      setSeen(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]'));
      if (localStorage.getItem(SEX_KEY) === 'woman') setSex('woman');
    } catch { /* storage blocked */ }
  }, []);

  const isLocked = useCallback((s: Spot) => !isPremium && s.region !== FREE_REGION, [isPremium]);
  const mine = useMemo(() => SPOTS.filter((s) => s.system === system && (!s.sex || s.sex === sex)), [system, sex]);
  const hasBack = mine.some((s) => s.back);
  const pins = useMemo(() => pinsFor(mine.filter((s) => !!s.back === back), sex, back), [mine, back, sex]);

  const clear = () => { setPin(null); setProbe(null); };
  const pickSex = (s: Sex) => { setSex(s); clear(); setQuiz(null); try { localStorage.setItem(SEX_KEY, s); } catch { /* not remembered */ } };
  const pickSystem = (s: System) => { setSystem(s); setBack(false); clear(); setQuiz(null); };
  const turn = () => { setBack((b) => !b); clear(); };

  const select = (p: Pin) => {
    setView((v) => (v > 1 ? 0 : v));   // stay in the same plane from spot to spot
    setPin(p); setProbe([p.x, p.y]);
    setSeen((old) => {
      if (old.includes(p.spot.id)) return old;
      const next = [...old, p.spot.id];
      try { localStorage.setItem(SEEN_KEY, JSON.stringify(next)); } catch { /* not remembered */ }
      return next;
    });
    recordEvent(`anatomy:spot:${p.spot.id}`);
  };

  // ── Find it ───────────────────────────────────────────────────────────────
  const question = quiz && quiz.at < quiz.list.length ? quiz.list[quiz.at] : null;
  const startQuiz = () => {
    const pool = isPremium ? mine : SPOTS.filter((s) => s.region === FREE_REGION && (!s.sex || s.sex === sex));
    const list = shuffle(pool).slice(0, QUIZ_LENGTH);
    setQuiz({ list, at: 0, misses: 0, score: 0, answered: false, wrong: null });
    setSystem(list[0].system); setBack(false); setRegion(isPremium ? 'body' : FREE_REGION); clear();
    recordEvent('anatomy:quiz-start');
  };
  const nextQuestion = () => {
    if (!quiz) return;
    const n = quiz.at + 1;
    setQuiz({ ...quiz, at: n, misses: 0, answered: false, wrong: null });
    clear(); setBack(false); setRegion(isPremium ? 'body' : FREE_REGION);
    if (n < quiz.list.length) setSystem(quiz.list[n].system);
    else recordEvent('anatomy:quiz-done');
  };
  const answer = (p: Pin) => {
    if (!quiz || !question || quiz.answered) return;
    if (p.spot.id === question.id) {
      setQuiz({ ...quiz, answered: true, wrong: null, score: quiz.score + (quiz.misses === 0 ? 1 : 0) });
      select(p);
    } else if (quiz.misses >= 1) {
      // Two misses: show where it is.
      const showBack = !!question.back;
      const right = pinsFor([question], sex, showBack)[0];
      setBack(showBack); setRegion(question.region); select(right);
      setQuiz({ ...quiz, answered: true, misses: 2, wrong: p });
    } else {
      setPin(null); setProbe([p.x, p.y]);
      setQuiz({ ...quiz, misses: 1, wrong: p });
    }
  };

  const onDrop = (p: Pin | null, at: P) => {
    if (quiz) { if (p) answer(p); else if (!quiz.answered) setProbe(at); return; }
    if (p) select(p); else { setPin(null); setProbe(at); }
  };
  const onMove = (p: Pin | null, at: P) => {
    if (quiz?.answered) return;
    setProbe(at);
    if (!quiz) setPin(p);
  };

  // Next / previous spot in this view, same side of the body.
  const step = (d: 1 | -1) => {
    const list = mine;
    const i = pin ? list.findIndex((s) => s.id === pin.spot.id) : d === 1 ? -1 : 0;
    const s = list[(i + d + list.length) % list.length];
    const side = pin?.side ?? 1;
    const opts = pinsFor([s], sex, !!s.back);
    setBack(!!s.back); setRegion(s.region);
    select(opts.find((o) => o.side === side) ?? opts[0]);
  };

  const revealed = !quiz || quiz.answered;
  const lit = pin && revealed ? (pin.spot.parts ?? [pin.spot.id]).join(',') : '';
  const tab = pin ? Math.min(view, pin.spot.guides.length - 1) : 0;
  const thumb = pin && revealed ? IMAGE_GUIDES[pin.spot.guides[tab][1]] : null;
  const canTurn = !!pin && pin.spot.guides.length > 1;
  const long = canTurn && view === 1;
  const counted = mine.filter((s) => seen.includes(s.id)).length;
  const finished = quiz && quiz.at >= quiz.list.length;

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-white">
      {paywallOpen && <PaywallModal
        onClose={closePaywall} onPurchase={requestPurchase} onRestore={requestRestore}
        shareUnlocked={shareUnlocked} onShare={requestShare} onDiscountPurchase={requestDiscountPurchase}
        purchaseError={purchaseError} onClearError={clearPurchaseError}
      />}
      <div aria-hidden className="fixed inset-x-0 top-0 z-20 h-[env(safe-area-inset-top)] bg-slate-950" />
      <main className="max-w-md mx-auto px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+3rem)]">
        <div className="flex items-center justify-between min-h-[40px]">
          <Link href="/home" className="inline-flex items-center gap-1 text-[14px] text-sky-400 font-semibold min-h-[40px]"><ChevronLeft size={18} />Home</Link>
          <div role="group" aria-label="Body" className="flex rounded-full bg-white/[0.08] border border-white/10 p-0.5">
            {(['man', 'woman'] as const).map((s) => (
              <button key={s} aria-pressed={sex === s} onClick={() => pickSex(s)}
                className={clsx('px-4 min-h-[36px] rounded-full text-[14px] font-bold', sex === s ? 'bg-white text-slate-950' : 'text-white/70')}>{s === 'man' ? 'Man' : 'Woman'}</button>
            ))}
          </div>
        </div>
        <h1 className="text-[24px] font-black tracking-tight mt-1">Anatomy Trainer</h1>

        <div role="group" aria-label="What to look for" className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-white/[0.06] border border-white/10 p-1">
          {SYSTEMS.map((s) => (
            <button key={s.id} aria-pressed={system === s.id} onClick={() => pickSystem(s.id)}
              className={clsx('min-h-[42px] rounded-xl text-[15px] font-bold', system === s.id
                ? s.id === 'arteries' ? 'bg-red-500 text-white' : s.id === 'veins' ? 'bg-blue-600 text-white' : 'bg-amber-400 text-slate-950'
                : 'text-white/70')}>{s.label}</button>
          ))}
        </div>

        {/* What to do right now */}
        <div aria-live="polite" className="mt-3 min-h-[44px] flex items-center">
          {finished ? (
            <p className="text-[16px] font-bold">You found {quiz.score} of {quiz.list.length} on the first try.</p>
          ) : question ? (
            <div>
              <p className="text-[12px] text-white/55 tabular-nums">Question {quiz!.at + 1} of {quiz!.list.length}</p>
              <p className="text-[17px] font-black leading-tight">Find the {inText(question)}</p>
            </div>
          ) : (
            <p className="text-[14px] text-white/70 leading-snug">{pin ? `${counted} of ${mine.length} ${system} explored.` : 'Tap the body, or drag the probe, to see what is under the skin.'}</p>
          )}
        </div>

        <div className="mt-2 flex gap-2.5 h-[clamp(452px,58dvh,600px)]">
          <div className="flex-1 min-w-0">
            <BodyMap sex={sex} back={back} system={system} region={region} pins={pins} active={revealed ? pin : null} lit={lit} probe={probe} long={long}
              tone={quiz?.answered ? (quiz.misses < 2 ? 'green' : 'red') : 'blue'} onProbe={onMove} onDrop={onDrop} />
          </div>
          <div className="w-[128px] shrink-0 flex flex-col gap-1.5">
            {thumb && pin ? (
              <button disabled={!canTurn} onClick={() => setView(long ? 0 : 1)} aria-label={canTurn ? `${pin.spot.guides[tab][0]} view. Turn the probe.` : pin.spot.guides[tab][0]}
                className="rounded-xl overflow-hidden border border-white/15 bg-black text-left">
                <GuideThumb key={`${pin.spot.id}${tab}`} guide={thumb} className={clsx('w-full aspect-[4/3]', isLocked(pin.spot) && 'blur-sm opacity-60')} />
                <span className="flex items-center justify-between gap-1 bg-sky-500 px-2 min-h-[28px] text-[12px] font-bold text-slate-950">{pin.spot.guides[tab][0]}{canTurn && <RotateCw size={14} aria-hidden />}</span>
              </button>
            ) : (
              <div className="w-full aspect-[4/3] rounded-xl border border-white/15 bg-black flex items-center justify-center text-[12px] text-white/45 text-center px-2">Ultrasound picture</div>
            )}
            <p className="text-[13px] font-bold leading-tight min-h-[34px] flex items-center">{pin && revealed ? fullName(pin) : ''}</p>
            {REGIONS.map((r) => (
              <button key={r.id} aria-pressed={region === r.id} onClick={() => setRegion(r.id)}
                className={clsx('flex-1 min-h-[34px] max-h-[44px] rounded-xl text-[13px] font-semibold px-2.5 text-left border', region === r.id ? 'bg-sky-500 border-sky-500 text-slate-950' : 'bg-white/[0.06] border-white/10 text-white/80')}>{r.label}</button>
            ))}
            <button onClick={turn} disabled={!hasBack}
              className="flex-1 min-h-[36px] max-h-[44px] rounded-xl text-[13px] font-semibold px-2.5 inline-flex items-center gap-1.5 border border-white/20 text-white disabled:opacity-35"><RotateCw size={14} />{back ? 'See front' : 'See back'}</button>
          </div>
        </div>

        {quiz ? (
          <div className="mt-3">
            {finished ? (
              <div className="grid grid-cols-2 gap-2">
                <button onClick={startQuiz} className="min-h-[48px] rounded-xl bg-sky-500 text-slate-950 font-bold text-[15px]">Play again</button>
                <button onClick={() => { setQuiz(null); clear(); }} className="min-h-[48px] rounded-xl bg-white/10 font-bold text-[15px]">Explore</button>
              </div>
            ) : quiz.answered ? (
              <div className={clsx('rounded-2xl border p-3.5 flex items-center gap-3', quiz.misses < 2 ? 'bg-emerald-500/10 border-emerald-400/40' : 'bg-rose-500/10 border-rose-400/40')}>
                <p className="flex-1 text-[15px] font-semibold leading-snug">{quiz.misses < 2 ? 'Yes, that\'s it.' : `That was the ${quiz.wrong ? inText(quiz.wrong.spot) : 'wrong spot'}. Here is the right spot.`}</p>
                <button onClick={nextQuestion} className="min-h-[44px] rounded-xl bg-white text-slate-950 font-bold text-[15px] px-5">Next</button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <p className={clsx('flex-1 text-[14px] leading-snug', quiz.wrong ? 'text-rose-300 font-semibold' : 'text-white/60')}>
                  {quiz.wrong ? `That is the ${inText(quiz.wrong.spot)}. Try once more.${question?.back && !back ? ' Hint: turn the body around.' : ''}` : 'Tap a white dot. Zoom in if the dots are close together.'}
                </p>
                <button onClick={() => { setQuiz(null); clear(); }} className="min-h-[44px] text-[14px] font-semibold text-white/60 px-2">Stop</button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-3 flex gap-2">
            <button onClick={() => step(-1)} aria-label="Previous spot" className="w-12 min-h-[48px] rounded-xl bg-white/10 flex items-center justify-center"><ChevronLeft size={20} /></button>
            <button onClick={startQuiz} className="flex-1 min-h-[48px] rounded-xl bg-sky-500 text-slate-950 font-bold text-[15px]">Quiz me: find it</button>
            <button onClick={() => step(1)} aria-label="Next spot" className="w-12 min-h-[48px] rounded-xl bg-white/10 flex items-center justify-center"><ChevronRight size={20} /></button>
          </div>
        )}

        {pin && revealed && <SpotCard key={pin.spot.id} pin={pin} tab={tab} onTab={setView} locked={isLocked(pin.spot)} onUnlock={() => openPaywall('anatomy')} />}
        <p className="text-[12px] text-white/45 text-center mt-6 leading-relaxed">A simple teaching map. Anatomy varies from person to person, so follow the vessel on your screen.</p>
      </main>
    </div>
  );
}
