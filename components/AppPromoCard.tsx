'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { openSonoPass } from '@/lib/sonopass';
import { openSonoBuddyAI, sonoBuddyAIAvailable } from '@/lib/sonobuddy-ai';
import { recordEvent } from '@/lib/tap-tracking';
import { getDailyIndex } from '@/lib/tips';

/**
 * Home-screen card for the sister apps. Shows one app at a time, alternating
 * day by day, so Home never
 * stacks two promos. Each app can be hidden for 60 days on its own.
 */
type AppId = 'sonobuddyai' | 'sonopass';
const HIDE_DAYS = 60;
const hideKey = (id: AppId) => (id === 'sonopass' ? 'sb_sonopass_hidden_until' : 'sb_sonobuddyai_hidden_until');

const APPS: Record<AppId, {
  icon: string; eyebrow: string; name: [string, string]; tagline: string; body: string; cta: string;
  accent: { eyebrow: string; name: string; button: string; border: string; bg: string };
  open: () => void;
}> = {
  sonobuddyai: {
    icon: '/images/sonobuddy-ai-icon.png',
    eyebrow: 'New from SonoBuddy',
    name: ['SonoBuddy', ' AI'],
    tagline: ' · Learn to read images',
    body: 'Snap or upload an ultrasound image and get the structures labeled, what to notice, and answers to your questions.',
    cta: 'Try SonoBuddy AI →',
    accent: {
      eyebrow: 'text-violet-600', name: 'text-violet-600',
      button: 'bg-violet-600 active:bg-violet-700', border: 'border-violet-100', bg: 'from-white to-violet-50/70',
    },
    open: () => openSonoBuddyAI('home'),
  },
  sonopass: {
    icon: '/images/sonopass-icon.png',
    eyebrow: 'From the makers of SonoBuddy',
    name: ['Sono', 'Pass'],
    tagline: ' · Registry exam prep',
    body: 'Practice questions, timed mock exams & flashcards for SPI, AB, OB/GYN, vascular and more.',
    cta: 'Try SonoPass →',
    accent: {
      eyebrow: 'text-emerald-600', name: 'text-emerald-600',
      button: 'bg-emerald-600 active:bg-emerald-700', border: 'border-emerald-100', bg: 'from-white to-emerald-50/60',
    },
    open: () => openSonoPass('home'),
  },
};

/**
 * SonoBuddy AI stays off the Home card on every platform until it is approved
 * on Google Play; Home shows SonoPass only. Flip to true to alternate again.
 */
const SHOW_AI_ON_HOME = false;

function hidden(id: AppId): boolean {
  try { return Date.now() < Number(localStorage.getItem(hideKey(id)) ?? 0); } catch { return false; }
}

export default function AppPromoCard() {
  const [app, setApp] = useState<AppId | null>(null);

  useEffect(() => {
    const order: AppId[] = SHOW_AI_ON_HOME && sonoBuddyAIAvailable()
      ? (getDailyIndex() % 2 === 0 ? ['sonobuddyai', 'sonopass'] : ['sonopass', 'sonobuddyai'])
      : ['sonopass'];
    setApp(order.find((id) => !hidden(id)) ?? null);
  }, []);

  useEffect(() => {
    if (app) recordEvent(`${app}:shown:home`);
  }, [app]);

  if (!app) return null;
  const a = APPS[app];

  const dismiss = () => {
    try { localStorage.setItem(hideKey(app), String(Date.now() + HIDE_DAYS * 86_400_000)); } catch { /* storage blocked */ }
    recordEvent(`${app}:dismiss:home`);
    setApp(null);
  };

  return (
    <div className={`relative card p-4 flex items-center gap-3.5 border ${a.accent.border} bg-gradient-to-br ${a.accent.bg}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={a.icon} alt="" className="w-12 h-12 rounded-2xl ring-1 ring-slate-900/[0.06] bg-white shrink-0" />
      <div className="flex-1 min-w-0 pr-5">
        <p className={`text-[10px] font-bold uppercase tracking-[0.14em] mb-0.5 ${a.accent.eyebrow}`}>{a.eyebrow}</p>
        <p className="text-[15px] font-black tracking-tight leading-snug">
          <span className="text-slate-900">{a.name[0]}</span><span className={a.accent.name}>{a.name[1]}</span>
          <span className="text-slate-900 font-bold">{a.tagline}</span>
        </p>
        <p className="text-[12px] text-slate-500 leading-snug mt-0.5">{a.body}</p>
        <button
          type="button"
          onClick={a.open}
          className={`mt-2.5 inline-flex items-center gap-1 text-white text-[13px] font-bold px-3.5 py-1.5 rounded-full transition-colors ${a.accent.button}`}
        >
          {a.cta}
        </button>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label={`Hide ${a.name.join('')}`}
        className="absolute top-2.5 right-2.5 p-1 text-slate-300 hover:text-slate-500"
      >
        <X size={16} />
      </button>
    </div>
  );
}

/** Small inline invite to study images in SonoBuddy AI (pathologies, protocols). */
export function SonoBuddyAIInline({ placement, text }: { placement: string; text: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(sonoBuddyAIAvailable()); }, []);
  if (!show) return null;
  return (
    <button
      type="button"
      onClick={() => openSonoBuddyAI(placement)}
      className="w-full flex items-center gap-3 rounded-2xl border border-violet-100 bg-violet-50/60 px-3 py-2.5 text-left active:bg-violet-100/70"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/sonobuddy-ai-icon.png" alt="" className="w-8 h-8 rounded-[10px] shrink-0" />
      <span className="flex-1 text-[13px] leading-snug text-slate-700">{text}</span>
      <span className="text-violet-600 text-[13px] font-bold shrink-0">Try it →</span>
    </button>
  );
}
