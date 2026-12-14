'use client';

import { useEffect, useState } from 'react';
import GooglePlayBadge from '@/components/GooglePlayBadge';
import HeaderStoreButtons from '@/components/HeaderStoreButtons';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PROMOTE_SONOBUDDY_AI } from '@/lib/sonobuddy-ai';
import {
  Home, Ruler, ClipboardList, Calculator, Microscope,
  Star, Zap, ShieldCheck, Stethoscope,
} from 'lucide-react';

// ── Store URLs — swap in real links when published ─────────────────────────
const APP_STORE_URL = 'https://apps.apple.com/us/app/sonobuddy-pro/id6761020726';
// Sister app (registry exam prep). UTM tags show these visits in SonoPass's analytics.
const SONOPASS_URL = 'https://www.sonopass.com/?utm_source=sonobuddy&utm_medium=website&utm_campaign=';
const SONOBUDDY_AI_URL = 'https://www.sonobuddyai.com/?utm_source=sonobuddy&utm_medium=website&utm_campaign=';

// ── Data ──────────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    Icon: Ruler,
    color: 'bg-sky-50 text-sky-500',
    title: 'Measurement Tables',
    desc: 'Instant normal/abnormal values for vascular, OB, thyroid, cardiac, and abdominal exams — with clinical context.',
  },
  {
    Icon: ClipboardList,
    color: 'bg-emerald-50 text-emerald-500',
    title: 'Exam Protocols',
    desc: 'Step-by-step scanning guides with key images, probe tips, and full report checklists. Never miss a view again.',
  },
  {
    Icon: Calculator,
    color: 'bg-violet-50 text-violet-500',
    title: 'Clinical Calculators',
    desc: 'ABI, Resistive Index, carotid stenosis grading, gestational age, EDD, organ volumes — built-in and instant.',
  },
  {
    Icon: Microscope,
    color: 'bg-rose-50 text-rose-500',
    title: 'Pathology Library',
    desc: "Ultrasound findings, red flags, differentials, and reporting tips for the most common pathologies you'll encounter.",
  },
];

const STEPS = [
  { number: '01', title: 'Open SonoBuddy', desc: 'No login. No loading screen. Opens instantly like a native app from your home screen.' },
  { number: '02', title: 'Search or Browse', desc: 'Search across everything — measurements, protocols, calculators, and pathologies in one tap.' },
  { number: '03', title: 'Scan with Confidence', desc: 'Reference normal values mid-exam, follow step-by-step protocols, and generate accurate reports.' },
];

const TESTIMONIALS = [
  {
    name: 'Sarah M.',
    role: 'Vascular Sonographer, 2 yrs',
    stars: 5,
    text: 'I used to keep a stack of papers in my pocket. SonoBuddy replaced all of it. The carotid stenosis calculator alone is worth it.',
  },
  {
    name: 'James R.',
    role: 'New Grad Sonographer',
    stars: 5,
    text: 'As a new grad, I was terrified of getting measurements wrong. Having instant reference to normal ranges mid-scan is a game changer.',
  },
  {
    name: 'Priya K.',
    role: 'OB/GYN Sonographer',
    stars: 5,
    text: 'The OB protocols and gestational age calculator are spot on. I recommend this to every student I mentor.',
  },
];

// ── Store Badges ──────────────────────────────────────────────────────────────

function AppStoreBadge({ className = '' }: { className?: string }) {
  return (
    <a
      href={APP_STORE_URL}
      className={`inline-flex items-center gap-2.5 bg-black hover:bg-gray-800 text-white px-5 py-3 rounded-xl transition-colors ${className}`}
    >
      {/* Apple logo */}
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white shrink-0" xmlns="http://www.w3.org/2000/svg">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98l-.09.06c-.22.14-2.19 1.28-2.17 3.81.03 3.02 2.65 4.03 2.68 4.04l-.06.17zM13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
      </svg>
      <div className="text-left">
        <div className="text-[10px] text-gray-300 leading-none mb-0.5">Download on the</div>
        <div className="text-[15px] font-semibold leading-none">App Store</div>
      </div>
    </a>
  );
}

// ── Logo ──────────────────────────────────────────────────────────────────────

function Logo({ size = 'base' }: { size?: 'base' | 'lg' }) {
  const cls = size === 'lg'
    ? 'text-2xl font-black tracking-tight'
    : 'text-xl font-black tracking-tight';
  return (
    <span className={cls}>
      <span className="text-gray-900">Sono</span><span className="text-sky-500">Buddy</span>
    </span>
  );
}

// ── Phone Mockup ──────────────────────────────────────────────────────────────

const NAV_OVERLAY = [
  { label: 'Home',      Icon: Home },
  { label: 'Measures',  Icon: Ruler },
  { label: 'Protocols', Icon: ClipboardList },
  { label: 'Calc',      Icon: Calculator },
  { label: 'Pathology', Icon: Microscope },
];

function Phone({
  src, alt, className = '', activeNav = 0,
}: {
  src: string; alt: string; className?: string; activeNav?: number;
}) {
  return (
    <div className={`rounded-[38px] bg-black shadow-2xl overflow-hidden border-[3px] border-gray-800 relative ${className}`}>
      {/* Crop wrapper: negative margin hides the old nav bar at the bottom of the screenshot.
          % margins in CSS are relative to parent WIDTH — at any phone width W, the iPhone nav
          bar is ~21% of W, so -22% reliably clips it. overflow:hidden on this div does the cut. */}
      <div style={{ overflow: 'hidden', lineHeight: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="w-full block" style={{ marginBottom: '-22%' }} />
      </div>
      {/* Replacement black nav bar */}
      <div className="bg-black flex items-center justify-around px-1 pt-2 pb-1 -mt-px">
        {NAV_OVERLAY.map(({ label, Icon }, i) => (
          <div key={label} className="flex flex-col items-center gap-[2px]">
            <Icon
              size={14}
              strokeWidth={i === activeNav ? 2.5 : 1.8}
              className={i === activeNav ? 'text-sky-400' : 'text-white/70'}
            />
            <span className={`text-[7px] leading-none ${i === activeNav ? 'text-sky-400 font-semibold' : 'text-white/70'}`}>
              {label}
            </span>
          </div>
        ))}
      </div>
      {/* iOS home indicator */}
      <div className="bg-black flex items-center justify-center pb-2 pt-1">
        <div className="w-20 h-[3px] bg-white/30 rounded-full" />
      </div>
    </div>
  );
}

function PhoneMockup() {
  return (
    <div className="relative w-[315px] sm:w-[370px] lg:w-[420px] h-[475px] sm:h-[535px] lg:h-[600px]">
      {/* Glow */}
      <div className="absolute inset-0 bg-sky-400/10 rounded-full blur-3xl scale-110" />
      {/* Back phone — largely behind front, sticks out right for depth */}
      <div className="absolute right-0 top-[30px] w-[185px] sm:w-[210px] lg:w-[235px]">
        <Phone src="/screenshots/IMG_9590.PNG" alt="SonoBuddy protocols screen" activeNav={2} />
      </div>
      {/* Front phone — z-10, larger */}
      <div className="absolute left-0 top-0 w-[210px] sm:w-[235px] lg:w-[265px] z-10">
        <Phone src="/screenshots/IMG_9588.PNG" alt="SonoBuddy home screen" activeNav={0} />
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const router = useRouter();
  const [isStandalone, setIsStandalone] = useState<boolean | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true ||
      navigator.userAgent.includes('SonoBuddyApp');
    setIsStandalone(standalone);
    if (standalone) {
      router.replace('/home');
    }
  }, [router]);

  // Don't render the marketing page while detecting mode, or if we're in-app
  if (isStandalone === null || isStandalone) {
    return <div className="min-h-screen bg-sono-dark" />;
  }

  return (
    <div className="min-h-screen bg-white text-gray-900">

      {/* ── NAV ── */}
      <header className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            <Link
              href="/blog"
              className="text-sm text-gray-500 hover:text-gray-900 transition-colors hidden sm:block"
            >
              Blog
            </Link>
            <HeaderStoreButtons />
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="pt-28 pb-24 px-5 bg-gradient-to-b from-sky-50/60 to-white overflow-visible">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center lg:items-start gap-12">
            <div className="flex-1 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-sky-50 border border-sky-200 rounded-full px-4 py-1.5 mb-6">
                <Zap size={13} className="text-sky-500" />
                <span className="text-sky-600 text-xs font-semibold">Built for working sonographers</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-black tracking-tight leading-[1.1] mb-5 text-gray-900">
                The reference tool<br />
                <span className="text-sky-500">sonographers</span> use.
              </h1>
              <p className="text-gray-500 text-lg leading-relaxed mb-8 max-w-md mx-auto lg:mx-0">
                Instant access to measurement tables, exam protocols, calculators, and pathology guides — right in your pocket, mid-scan.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <AppStoreBadge />
                <GooglePlayBadge />
              </div>
              <div className="flex items-center justify-center lg:justify-start gap-5 mt-8">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} className="text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <span className="text-gray-400 text-sm">Loved by new grads</span>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  <span className="text-gray-400 text-sm">Clinically sourced</span>
                </div>
              </div>
            </div>
            <div className="flex-1 flex justify-center lg:justify-end">
              <PhoneMockup />
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="py-20 px-5 border-t border-gray-100">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-sky-500 text-sm font-semibold uppercase tracking-widest mb-3">Everything in one app</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900">
              Stop Googling mid-scan.
            </h2>
            <p className="text-gray-500 mt-3 max-w-xl mx-auto">
              SonoBuddy puts every reference you need in one fast, phone-friendly app — no login, no loading.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-gray-300 transition-all"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${f.color}`}>
                  <f.Icon size={20} />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-20 px-5 bg-gray-50">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-sky-500 text-sm font-semibold uppercase tracking-widest mb-3">Simple by design</p>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900 mb-12">
            Ready in seconds, not minutes.
          </h2>
          <div className="flex flex-col sm:flex-row gap-8 justify-center">
            {STEPS.map((s, i) => (
              <div key={s.number} className="flex-1 relative">
                {i < STEPS.length - 1 && (
                  <div className="hidden sm:block absolute top-5 left-[calc(50%+2rem)] w-full h-px bg-gray-200" />
                )}
                <div className="bg-sky-500 rounded-2xl w-12 h-12 flex items-center justify-center mx-auto mb-4 shadow-md shadow-sky-500/20">
                  <span className="text-white font-black text-sm">{s.number}</span>
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="py-20 px-5 border-t border-gray-100">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-sky-500 text-sm font-semibold uppercase tracking-widest mb-3">Real feedback</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900">
              Sonographers love it.
            </h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm"
              >
                <div className="flex items-center gap-0.5 mb-3">
                  {[...Array(t.stars)].map((_, i) => (
                    <Star key={i} size={13} className="text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-gray-600 text-sm leading-relaxed mb-4">&ldquo;{t.text}&rdquo;</p>
                <div>
                  <div className="text-gray-900 font-semibold text-sm">{t.name}</div>
                  <div className="text-gray-400 text-xs">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MORE FROM SONOBUDDY ── */}
      <section className="py-16 px-5 border-t border-gray-100">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-sky-500 text-sm font-semibold uppercase tracking-widest mb-3">More from SonoBuddy</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900">
              From your first scan to your registry.
            </h2>
          </div>
          <div className={PROMOTE_SONOBUDDY_AI ? 'grid md:grid-cols-2 gap-5' : 'max-w-xl mx-auto'}>
            {/* SonoBuddy AI (hidden until launch marketing is ready) */}
            {PROMOTE_SONOBUDDY_AI && (
            <div className="rounded-3xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-violet-50/40 p-6 sm:p-8 flex flex-col">
              <div className="flex items-center gap-4 mb-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/sonobuddy-ai-icon.png" alt="SonoBuddy AI app icon" width={64} height={64} className="w-16 h-16 rounded-[18px] shadow-lg shadow-violet-900/10" />
                <div>
                  <p className="text-violet-600 text-xs font-semibold uppercase tracking-widest mb-1">New · Learn to read images</p>
                  <h3 className="text-2xl font-black tracking-tight text-gray-900">
                    SonoBuddy <span className="text-violet-600">AI</span>
                  </h3>
                </div>
              </div>
              <p className="text-gray-500 leading-relaxed mb-6 flex-1">
                Snap or upload an ultrasound image and get the structures labeled, what to notice, and answers to your
                follow-up questions. A study buddy for students, new grads and POCUS learners.
              </p>
              <a
                href={`${SONOBUDDY_AI_URL}landing_section`}
                target="_blank"
                rel="noopener"
                className="self-start inline-flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white font-bold px-6 py-3 rounded-full shadow-sm transition-colors"
              >
                Visit SonoBuddy AI →
              </a>
            </div>
            )}

            {/* SonoPass */}
            <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-emerald-50/40 p-6 sm:p-8 flex flex-col">
              <div className="flex items-center gap-4 mb-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/sonopass-icon.png" alt="SonoPass app icon" width={64} height={64} className="w-16 h-16 rounded-[18px] shadow-lg shadow-emerald-900/10 ring-1 ring-slate-900/[0.06] bg-white" />
                <div>
                  <p className="text-emerald-600 text-xs font-semibold uppercase tracking-widest mb-1">Studying for your registry?</p>
                  <h3 className="text-2xl font-black tracking-tight text-gray-900">
                    Sono<span className="text-emerald-600">Pass</span>
                  </h3>
                </div>
              </div>
              <p className="text-gray-500 leading-relaxed mb-6 flex-1">
                Practice questions, timed mock exams and flashcards for SPI, Abdomen, OB/GYN, Vascular and more.
              </p>
              <a
                href={`${SONOPASS_URL}landing_banner`}
                target="_blank"
                rel="noopener"
                className="self-start inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-full shadow-sm transition-colors"
              >
                Visit SonoPass →
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA ── */}
      <section className="py-20 px-5 bg-sky-500">
        <div className="max-w-2xl mx-auto text-center">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Stethoscope size={28} className="text-white" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-4 text-white">
            Your pocket reference.<br />Always ready.
          </h2>
          <p className="text-sky-100 mb-8 leading-relaxed">
            Download SonoBuddy on iOS and Android — works offline, loads instantly, built for the scan room.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <AppStoreBadge />
            <GooglePlayBadge />
          </div>
          <p className="text-sky-200 text-xs mt-4">No account required · iOS &amp; Android · Offline capable</p>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-gray-100 py-8 px-5 bg-white">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo />
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href="/blog" className="text-gray-400 hover:text-gray-900 text-sm transition-colors">Blog</Link>
            {PROMOTE_SONOBUDDY_AI && <a href={`${SONOBUDDY_AI_URL}landing_footer`} target="_blank" rel="noopener" className="text-gray-400 hover:text-violet-600 text-sm transition-colors">SonoBuddy AI</a>}
            <a href={`${SONOPASS_URL}landing_footer`} target="_blank" rel="noopener" className="text-gray-400 hover:text-emerald-600 text-sm transition-colors">SonoPass</a>
            <Link href="/privacy" className="text-gray-400 hover:text-gray-900 text-sm transition-colors">Privacy</Link>
            <a href="mailto:hello@sonobuddy.com" className="text-gray-400 hover:text-gray-900 text-sm transition-colors">Contact</a>
          </div>
          <p className="text-gray-400 text-xs">
            © {new Date().getFullYear()} SonoBuddy · For reference only. Not a diagnostic tool.
          </p>
        </div>
      </footer>

    </div>
  );
}
