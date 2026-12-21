'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { sonoBuddyAIAvailable } from '@/lib/sonobuddy-ai';
import {
  X, ChevronRight, ArrowUpRight, Newspaper, Briefcase, BookOpen,
  MessageSquare, Share2, ShieldCheck, Sparkles, RotateCcw, Check, Gift, Bell, Stethoscope,
} from 'lucide-react';

/**
 * Full-screen home menu: grouped rows with an icon tile, label and optional
 * subtitle, in the same layout as SonoPass's menu, in SonoBuddy's blue.
 */
interface Props {
  isPremium: boolean;
  onClose: () => void;
  onUnlock: () => void;
  onRestore: () => void;
  onArticles: () => void;
  onJobs: () => void;
  onSources: () => void;
  onFeedback: () => void;
  onShare: () => void;
  onPrivacy: () => void;
  onSonoPass: () => void;
  onSonoBuddyAI: () => void;
  /** Pro perk row (SonoBuddy AI free month); shown to Pro members when set. */
  onGift?: () => void;
  /** My specialties / Notifications settings. */
  onWorkspace?: (mode: 'specialties' | 'notifications') => void;
}

export default function HomeMenu(p: Props) {
  const [showAI, setShowAI] = useState(false);
  useEffect(() => { setShowAI(sonoBuddyAIAvailable()); }, []);
  return (
    <div className="menu-in fixed inset-0 z-50 bg-white flex flex-col">
      <header className="flex items-center justify-between px-5 pt-14 pb-4 border-b border-slate-100 shrink-0">
        <h2 className="text-[28px] font-black tracking-tight text-slate-900">Menu</h2>
        <button
          onClick={p.onClose}
          aria-label="Close menu"
          className="w-10 h-10 -mr-2 flex items-center justify-center rounded-xl text-slate-500 active:bg-slate-100"
        >
          <X size={24} strokeWidth={2} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}>
        <Section label="Your plan">
          {p.isPremium ? (
            <>
            <Row
              tile={
                <span className="relative block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/icons/icon-192.png" alt="SonoBuddy" className="w-11 h-11 rounded-[14px] shadow-[0_6px_16px_-6px_rgba(14,165,233,0.6)]" />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-sono-green ring-2 ring-white flex items-center justify-center text-white">
                    <Check size={12} strokeWidth={3} />
                  </span>
                </span>
              }
              title="SonoBuddy Pro"
              subtitle="Unlocked. Thank you for your support!"
            />
            {p.onGift && (
            <Row
              tile={
                <span className="relative block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/sonobuddy-ai-icon.png" alt="" className="w-11 h-11 rounded-[14px] shadow-sm" />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-violet-600 ring-2 ring-white flex items-center justify-center text-white"><Gift size={11} strokeWidth={2.5} /></span>
                </span>
              }
              title="Your Pro gift"
              subtitle="1 month of SonoBuddy AI Pro, free"
              onClick={p.onGift}
            />
            )}
            </>
          ) : (
            <>
              <Row
                tile={<Tile pro><Sparkles size={20} strokeWidth={2} /></Tile>}
                title="Unlock SonoBuddy Pro"
                subtitle="Every protocol, measurement & calculator"
                onClick={p.onUnlock}
              />
              <Row tile={<Tile><RotateCcw size={19} /></Tile>} title="Restore Purchase" onClick={p.onRestore} />
            </>
          )}
        </Section>

        {p.onWorkspace && (
          <Section label="Your workspace">
            <Row tile={<Tile><Stethoscope size={19} /></Tile>} title="My specialties" onClick={() => p.onWorkspace?.('specialties')} />
            <Row tile={<Tile><Bell size={19} /></Tile>} title="Notifications" onClick={() => p.onWorkspace?.('notifications')} />
          </Section>
        )}

        <Section label="Explore">
          <Row tile={<Tile><Newspaper size={19} /></Tile>} title="Blog & Articles" onClick={p.onArticles} />
          <Row tile={<Tile><Briefcase size={19} /></Tile>} title="Sonography Jobs" onClick={p.onJobs} />
        </Section>

        <Section label="Support">
          <Row tile={<Tile><BookOpen size={19} /></Tile>} title="Sources & Disclaimer" onClick={p.onSources} />
          <Row tile={<Tile><MessageSquare size={19} /></Tile>} title="Send Feedback" onClick={p.onFeedback} />
          <Row tile={<Tile><Share2 size={19} /></Tile>} title="Share SonoBuddy" onClick={p.onShare} />
          <Row tile={<Tile><ShieldCheck size={19} /></Tile>} title="Privacy Policy" onClick={p.onPrivacy} />
        </Section>

        <Section label="More from SonoBuddy" last>
          {showAI && (
            <Row
              tile={
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/images/sonobuddy-ai-icon.png" alt="" className="w-11 h-11 rounded-[14px] ring-1 ring-slate-900/[0.06] shadow-sm" />
              }
              title="SonoBuddy AI"
              subtitle="Learn to read ultrasound images with AI"
              onClick={p.onSonoBuddyAI}
              external
            />
          )}
          <Row
            tile={
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/images/sonobuddy-prep-icon.png" alt="" className="w-11 h-11 rounded-[14px] ring-1 ring-slate-900/[0.06] shadow-sm" />
            }
            title="SonoBuddy Registry Prep"
            subtitle="Registry exam prep: SPI, AB, OB/GYN & more"
            onClick={p.onSonoPass}
            external
          />
        </Section>

        <p className="text-center text-[12px] text-slate-400 pt-6 pb-2">
          <span className="font-semibold"><span className="text-slate-500">Sono</span><span className="text-sono-blue">Buddy</span></span>
          {' '}· Made for sonographers
        </p>
        <p className="text-center text-[11px] text-slate-400">Reference tool only. Not a diagnostic device.</p>
      </div>
    </div>
  );
}

function Section({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) {
  return (
    <section className={last ? 'pt-6' : 'pt-6 pb-2 border-b border-slate-100'}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">{label}</p>
      <div className="flex flex-col">{children}</div>
    </section>
  );
}

function Tile({ children, pro }: { children: ReactNode; pro?: boolean }) {
  return (
    <span
      className={
        pro
          ? 'w-11 h-11 rounded-[14px] flex items-center justify-center text-white bg-gradient-to-br from-sky-400 to-sono-blue shadow-[0_6px_16px_-6px_rgba(14,165,233,0.6)]'
          : 'w-11 h-11 rounded-[14px] flex items-center justify-center text-sono-blue bg-sky-50'
      }
    >
      {children}
    </span>
  );
}

function Row({
  tile, title, subtitle, onClick, external,
}: { tile: ReactNode; title: string; subtitle?: string; onClick?: () => void; external?: boolean }) {
  const body = (
    <>
      <span className="shrink-0">{tile}</span>
      <span className="flex-1 min-w-0 text-left">
        <span className="block text-[16px] font-semibold text-slate-900 leading-snug">{title}</span>
        {subtitle && <span className="block text-[13px] text-slate-500 leading-snug mt-0.5">{subtitle}</span>}
      </span>
      {onClick && (external
        ? <ArrowUpRight size={18} className="text-slate-400 shrink-0" />
        : <ChevronRight size={18} className="text-slate-300 shrink-0" />)}
    </>
  );
  if (!onClick) return <div className="flex items-center gap-4 py-2.5">{body}</div>;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-4 py-2.5 -mx-2 px-2 rounded-2xl active:bg-slate-50 transition-colors"
    >
      {body}
    </button>
  );
}
