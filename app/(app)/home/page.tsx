'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import Onboarding from '@/components/Onboarding';
import PaywallModal from '@/components/PaywallModal';
import SearchBar from '@/components/SearchBar';
import { type SearchResult } from '@/lib/search';
import { usePremium, FREE_PROTOCOL_IDS, FREE_CALCULATOR_IDS } from '@/hooks/usePremium';
import {
  Activity, Heart, Stethoscope, Calculator, Gauge, BarChart2,
  Ruler, ClipboardList, Microscope, Scan, Plus, X, Pencil, Check, Lock,
  Menu, Share2, MessageSquare, ShieldCheck, Newspaper, Briefcase, GraduationCap,
  Waves, Footprints, BicepsFlexed, Baby, Divide, Percent,
  Siren, Hand, Map, GitMerge, Brain, ArrowDownUp, Thermometer, Filter,
  User, Layers, Calendar, Droplet, CalendarClock, Box, AudioWaveform,
  Scale, Bone, CircleDot, ChevronRight,
  type LucideIcon,
} from 'lucide-react';
import { protocols } from '@/data/protocols';
import { calculators } from '@/data/calculators';
import { getDailyHook, isJobDay, type DailyHook } from '@/lib/tips';
import type { Job } from '@/lib/jobs';
import NotificationPrompt from '@/components/NotificationPrompt';
import SonoPassCard from '@/components/SonoPassCard';
import { openSonoPass } from '@/lib/sonopass';

// ── Quick Access types & defaults ────────────────────────────────────────────

type QuickAccessItem = {
  id: string;
  label: string;
  href: string;
  type: 'protocol' | 'calculator';
  category: string;
};

const CATEGORY_STYLE: Record<string, { iconBg: string; iconColor: string; Icon: LucideIcon }> = {
  vascular:       { iconBg: 'bg-sky-100',    iconColor: 'text-sky-600',    Icon: Activity     },
  abdomen:        { iconBg: 'bg-amber-100',  iconColor: 'text-amber-600',  Icon: Stethoscope  },
  ob:             { iconBg: 'bg-pink-100',   iconColor: 'text-pink-600',   Icon: Baby         },
  thyroid:        { iconBg: 'bg-violet-100', iconColor: 'text-violet-600', Icon: Scan         },
  cardiac:        { iconBg: 'bg-rose-100',   iconColor: 'text-rose-600',   Icon: Heart        },
  msk:            { iconBg: 'bg-green-100',  iconColor: 'text-green-600',  Icon: Bone         },
  breast:         { iconBg: 'bg-fuchsia-100',iconColor: 'text-fuchsia-600',Icon: CircleDot    },
  'calc-vascular':{ iconBg: 'bg-purple-100', iconColor: 'text-purple-600', Icon: BarChart2    },
  'calc-abdomen': { iconBg: 'bg-amber-100',  iconColor: 'text-amber-600',  Icon: Calculator   },
  'calc-ob':      { iconBg: 'bg-pink-100',   iconColor: 'text-pink-600',   Icon: Calculator   },
  'calc-general': { iconBg: 'bg-teal-100',   iconColor: 'text-teal-600',   Icon: Gauge        },
};

// Purpose-built icons for every specific exam/calculator — the broad
// category style above (one icon per modality) left every vascular protocol
// sharing a single glyph, gave Pelvic US the same heart as a cardiac echo,
// and every OB/general calculator sharing one generic icon with its
// siblings. These take priority over the category default wherever an item
// id matches, including in the "choose a quick access item" picker list,
// which lists every protocol and calculator, not just the Quick Access
// defaults — so every one of them needs its own entry here, not only the 8
// that start pinned to the home screen.
const ITEM_ICON_OVERRIDES: Record<string, { iconBg: string; iconColor: string; Icon: LucideIcon }> = {
  // Vascular protocols
  'carotid-duplex':        { iconBg: 'bg-sky-100',     iconColor: 'text-sky-600',     Icon: Waves        }, // blood flow through the neck vessels
  'dvt-lower':              { iconBg: 'bg-cyan-100',    iconColor: 'text-cyan-600',    Icon: Footprints   }, // lower-extremity exam
  'aorta-screening':        { iconBg: 'bg-orange-100',  iconColor: 'text-orange-600',  Icon: Siren        }, // AAA screening catches a life-threatening finding
  'ue-arterial':            { iconBg: 'bg-blue-100',    iconColor: 'text-blue-600',    Icon: BicepsFlexed }, // upper-extremity exam
  'ue-venous':              { iconBg: 'bg-indigo-100',  iconColor: 'text-indigo-600',  Icon: Hand         }, // also upper-extremity, distinct from the arterial study
  'vein-mapping':           { iconBg: 'bg-teal-100',    iconColor: 'text-teal-600',    Icon: Map          }, // literally mapping a vein's course
  'av-fistula-graft':       { iconBg: 'bg-violet-100',  iconColor: 'text-violet-600',  Icon: GitMerge     }, // an artery and vein surgically joined
  'tcd':                    { iconBg: 'bg-fuchsia-100', iconColor: 'text-fuchsia-600', Icon: Brain        }, // transcranial — through the skull to brain flow
  'venous-reflux':          { iconBg: 'bg-amber-100',   iconColor: 'text-amber-600',   Icon: ArrowDownUp  }, // reflux is backward/bidirectional flow
  'abi-psr':                { iconBg: 'bg-lime-100',    iconColor: 'text-lime-600',    Icon: Thermometer  }, // segmental pressure measurements
  'renal-duplex':           { iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600', Icon: Filter       }, // kidneys filter blood
  // Abdomen protocols
  'male-pelvis':            { iconBg: 'bg-stone-100',   iconColor: 'text-stone-600',   Icon: User         },
  'hernia-abdominal-wall':  { iconBg: 'bg-orange-100',  iconColor: 'text-orange-600',  Icon: Layers       }, // a weakness through the wall's layers
  // OB protocols
  'ob-first-trimester':     { iconBg: 'bg-pink-100',    iconColor: 'text-pink-600',    Icon: Calendar     }, // dating scan — distinct from Pelvic US
  'pelvic-us':              { iconBg: 'bg-pink-100',    iconColor: 'text-pink-600',    Icon: Baby         }, // OB/GYN, not the heart cardiac uses
  // Vascular calculators
  'calc-abi':               { iconBg: 'bg-purple-100',  iconColor: 'text-purple-600',  Icon: Divide       }, // ABI is a ratio between two pressures
  'calc-resistive-index':   { iconBg: 'bg-sky-100',     iconColor: 'text-sky-600',     Icon: AudioWaveform}, // derived from a Doppler waveform
  'calc-psv-ratio':         { iconBg: 'bg-rose-100',    iconColor: 'text-rose-600',    Icon: Scale        }, // a ratio between two velocities
  'calc-carotid-stenosis':  { iconBg: 'bg-indigo-100',  iconColor: 'text-indigo-600',  Icon: Percent      }, // stenosis is graded as a % narrowing
  // OB calculators
  'calc-afi':               { iconBg: 'bg-sky-100',     iconColor: 'text-sky-600',     Icon: Droplet      }, // amniotic fluid
  'calc-gestational-age-crl': { iconBg: 'bg-pink-100',  iconColor: 'text-pink-600',    Icon: Ruler        }, // measuring crown-rump length
  'calc-edd-lmp':           { iconBg: 'bg-rose-100',    iconColor: 'text-rose-600',    Icon: CalendarClock}, // a due-date countdown
  // General calculators
  'calc-volume-ellipsoid':  { iconBg: 'bg-teal-100',    iconColor: 'text-teal-600',    Icon: Box          }, // a 3D volume formula
};

function getStyle(item: QuickAccessItem) {
  if (ITEM_ICON_OVERRIDES[item.id]) return ITEM_ICON_OVERRIDES[item.id];
  const key = item.type === 'calculator' ? `calc-${item.category}` : item.category;
  return CATEGORY_STYLE[key] ?? { iconBg: 'bg-slate-100', iconColor: 'text-slate-500', Icon: ClipboardList };
}

const DEFAULT_QUICK_ITEMS: QuickAccessItem[] = [
  { id: 'carotid-duplex',        label: 'Carotid Duplex',    href: '/protocols/carotid-duplex',        type: 'protocol',   category: 'vascular' },
  { id: 'dvt-lower',             label: 'DVT Lower',         href: '/protocols/dvt-lower',             type: 'protocol',   category: 'vascular' },
  { id: 'ue-arterial',           label: 'UE Arterial',       href: '/protocols/ue-arterial',           type: 'protocol',   category: 'vascular' },
  { id: 'echo-tte',              label: 'Echo / TTE',        href: '/protocols/echo-tte',              type: 'protocol',   category: 'cardiac'  },
  { id: 'pelvic-us',             label: 'Pelvic US',         href: '/protocols/pelvic-us',             type: 'protocol',   category: 'ob'       },
  { id: 'thyroid-ultrasound',    label: 'Thyroid US',        href: '/protocols/thyroid-ultrasound',    type: 'protocol',   category: 'thyroid'  },
  { id: 'calc-abi',              label: 'ABI Calc',          href: '/calculators?id=abi',              type: 'calculator', category: 'vascular' },
  { id: 'calc-carotid-stenosis', label: 'Carotid Stenosis',  href: '/calculators?id=carotid-stenosis', type: 'calculator', category: 'vascular' },
];

const LS_KEY = 'sonobuddy-quick-access';
const MAX_ITEMS = 8;

// ── Picker data ───────────────────────────────────────────────────────────────

type PickerEntry = QuickAccessItem & { subtitle: string };

const ALL_PICKER_ENTRIES: PickerEntry[] = [
  ...protocols.map((p) => ({
    id: p.id,
    label: p.name,
    subtitle: `Protocol · ${p.category}`,
    href: `/protocols/${p.id}`,
    type: 'protocol' as const,
    category: p.category,
  })),
  ...calculators.map((c) => ({
    id: `calc-${c.id}`,
    label: c.name,
    subtitle: `Calculator · ${c.category}`,
    href: `/calculators?id=${c.id}`,
    type: 'calculator' as const,
    category: c.category,
  })),
];

// ── Category tiles ────────────────────────────────────────────────────────────

type CategoryTile = { label: string; href: string; Icon: LucideIcon; desc: string; iconBg: string };

const CATEGORY_TILES: CategoryTile[] = [
  { label: 'Measurements', href: '/measurements', Icon: Ruler,         desc: '20+ normal value tables — vascular, OB, thyroid, cardiac', iconBg: 'from-sky-400 to-blue-600 shadow-blue-500/30'      },
  { label: 'Protocols',    href: '/protocols',    Icon: ClipboardList, desc: 'Step-by-step exam guides with key images & checklists',    iconBg: 'from-emerald-400 to-green-600 shadow-green-500/30' },
  { label: 'Calculators',  href: '/calculators',  Icon: Calculator,    desc: 'ABI, RI, gestational age, EDD, thyroid volume & more',      iconBg: 'from-violet-400 to-purple-600 shadow-purple-500/30' },
  { label: 'Pathologies',  href: '/pathologies',  Icon: Microscope,    desc: '50+ conditions with red flags & reporting tips',            iconBg: 'from-rose-400 to-red-600 shadow-red-500/30'        },
];

// ── Page ──────────────────────────────────────────────────────────────────────

function isItemFree(item: QuickAccessItem): boolean {
  if (item.type === 'protocol') return FREE_PROTOCOL_IDS.has(item.id);
  // Quick access calculator ids are prefixed 'calc-'
  return FREE_CALCULATOR_IDS.has(item.id.replace(/^calc-/, ''));
}

export default function HomePage() {
  const router = useRouter();
  const {
    isPremium, paywallOpen, openPaywall, closePaywall, requestPurchase, requestRestore,
    shareUnlocked, requestShare, requestDiscountPurchase, purchaseError, clearPurchaseError,
  } = usePremium();
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Daily hook — computed on the client, not at build time. This is a static
  // export, so a build-time initial value gets baked verbatim into the HTML
  // shipped in the app, and the card body renders via dangerouslySetInnerHTML,
  // which React does not re-diff on hydration — so a value computed before
  // mount would stay frozen at the build date until something forced a real
  // re-render. Computing it inside an effect guarantees the first paint is a
  // genuine client render, using the date on the user's device.
  //
  // The card alternates day to day between an article hook and a job
  // posting — same isJobDay() split the push notification uses, so whatever
  // this card shows always matches what today's notification pointed to.
  const [dayKind, setDayKind] = useState<'article' | 'job' | null>(null);
  const [hook, setHook] = useState<DailyHook | null>(null);
  const [featuredJob, setFeaturedJob] = useState<Job | null>(null);
  const [tipDate, setTipDate] = useState('');

  useEffect(() => {
    setTipDate(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));

    if (isJobDay()) {
      setDayKind('job');
      fetch('https://www.sonobuddy.com/api/jobs/')
        .then((r) => (r.ok ? r.json() : null))
        .then((jobs: Job[] | null) => { if (jobs && jobs[0]) setFeaturedJob(jobs[0]); })
        .catch(() => { /* card just stays on its skeleton */ });
      return;
    }

    setDayKind('article');
    setHook(getDailyHook());

    // Then try the server's version, so it exactly matches the push
    // notification when a connection is available.
    fetch('https://www.sonobuddy.com/api/daily-hook/')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: DailyHook | null) => { if (data) setHook(data); })
      .catch(() => { /* keep the locally computed hook */ });
  }, []);

  // Quick Access state
  const [quickItems, setQuickItems] = useState<QuickAccessItem[]>(DEFAULT_QUICK_ITEMS);
  const [editMode, setEditMode] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackStatus, setFeedbackStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  useEffect(() => {
    if (!localStorage.getItem('sonobuddy_onboarded')) {
      setShowOnboarding(true);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved) setQuickItems(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(quickItems));
    } catch {}
  }, [quickItems]);

  const removeItem = useCallback((id: string) => {
    setQuickItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addItem = useCallback((entry: PickerEntry) => {
    setQuickItems((prev) => {
      if (prev.find((i) => i.id === entry.id)) return prev;
      if (prev.length >= MAX_ITEMS) return prev;
      const { subtitle: _s, ...item } = entry;
      return [...prev, item];
    });
    setShowPicker(false);
    setPickerQuery('');
  }, []);

  const pickerEntries = pickerQuery.trim()
    ? ALL_PICKER_ENTRIES.filter((e) =>
        e.label.toLowerCase().includes(pickerQuery.toLowerCase()) ||
        e.subtitle.toLowerCase().includes(pickerQuery.toLowerCase())
      )
    : ALL_PICKER_ENTRIES;

  const addedIds = new Set(quickItems.map((i) => i.id));
  const isFull = quickItems.length >= MAX_ITEMS;

  function completeOnboarding() {
    localStorage.setItem('sonobuddy_onboarded', '1');
    setShowOnboarding(false);
  }

  if (showOnboarding) {
    return (
      <Onboarding
        onComplete={completeOnboarding}
        isPremium={isPremium}
        requestPurchase={requestPurchase}
        requestDiscountPurchase={requestDiscountPurchase}
        purchaseError={purchaseError}
        clearPurchaseError={clearPurchaseError}
      />
    );
  }

  function handleSearchSelect(result: SearchResult) {
    router.push(result.href);
  }

  return (
    <div className="min-h-screen pb-nav bg-sono-dark">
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

      {/* Hamburger menu bottom sheet */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col">
          <div className="flex-1 bg-black/60" onClick={() => { setMenuOpen(false); setPrivacyOpen(false); }} />
          {/* Outer wrapper bg fills the rounded-corner notches so no white bleeds through */}
          <div className="bg-black">
            {!privacyOpen ? (
              /* ── Main menu ── */
              <div className="bg-black rounded-t-3xl px-5 pt-4 pb-6" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}>
                <div className="flex justify-center mb-5">
                  <div className="w-10 h-1 bg-white/20 rounded-full" />
                </div>

                {/* Blog / Articles */}
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    router.push('/articles');
                  }}
                  className="w-full flex items-center justify-center gap-3 bg-white/[0.09] rounded-2xl px-5 py-4 mb-3 active:bg-white/[0.15] transition-colors"
                >
                  <Newspaper size={18} style={{ color: "#39a5e9" }} strokeWidth={1.75} />
                  <span className="text-white text-[16px] font-semibold">Blog & Articles</span>
                </button>

                {/* Jobs */}
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    router.push('/jobs');
                  }}
                  className="w-full flex items-center justify-center gap-3 bg-white/[0.09] rounded-2xl px-5 py-4 mb-3 active:bg-white/[0.15] transition-colors"
                >
                  <Briefcase size={18} style={{ color: "#39a5e9" }} strokeWidth={1.75} />
                  <span className="text-white text-[16px] font-semibold">Jobs</span>
                </button>

                {/* SonoPass (sister app) */}
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    openSonoPass('menu');
                  }}
                  className="w-full flex items-center justify-center gap-3 bg-white/[0.09] rounded-2xl px-5 py-4 mb-3 active:bg-white/[0.15] transition-colors"
                >
                  <GraduationCap size={18} style={{ color: "#34d399" }} strokeWidth={1.75} />
                  <span className="text-white text-[16px] font-semibold">SonoPass · Registry Prep</span>
                </button>

                {/* Share */}
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    if (navigator.share) {
                      const isNativeApp = navigator.userAgent.includes('SonoBuddyApp/iOS') || navigator.userAgent.includes('SonoBuddyApp/Android');
                      const shareUrl = isNativeApp
                        ? 'https://apps.apple.com/us/app/sonobuddy-pro/id6761020726'
                        : 'https://sonobuddy.app';
                      navigator.share({
                        title: 'SonoBuddy — Ultrasound Reference',
                        text: 'Check out SonoBuddy — the pocket reference app for sonographers!',
                        url: shareUrl,
                      }).catch(() => {});
                    }
                  }}
                  className="w-full flex items-center justify-center gap-3 bg-white/[0.09] rounded-2xl px-5 py-4 mb-3 active:bg-white/[0.15] transition-colors"
                >
                  <Share2 size={18} style={{ color: "#39a5e9" }} strokeWidth={1.75} />
                  <span className="text-white text-[16px] font-semibold">Share SonoBuddy</span>
                </button>

                {/* Feedback */}
                <button
                  onClick={() => { setMenuOpen(false); setFeedbackOpen(true); }}
                  className="w-full flex items-center justify-center gap-3 bg-white/[0.09] rounded-2xl px-5 py-4 mb-3 active:bg-white/[0.15] transition-colors"
                >
                  <MessageSquare size={18} style={{ color: "#39a5e9" }} strokeWidth={1.75} />
                  <span className="text-white text-[16px] font-semibold">Send Feedback</span>
                </button>

                {/* Privacy Policy — opens inline */}
                <button
                  onClick={() => setPrivacyOpen(true)}
                  className="w-full flex items-center justify-center gap-3 bg-white/[0.09] rounded-2xl px-5 py-4 active:bg-white/[0.15] transition-colors"
                >
                  <ShieldCheck size={18} style={{ color: "#39a5e9" }} strokeWidth={1.75} />
                  <span className="text-white text-[16px] font-semibold">Privacy Policy</span>
                </button>
              </div>
            ) : (
              /* ── Privacy Policy inline view ── */
              <div className="bg-black rounded-t-3xl flex flex-col" style={{ maxHeight: '85vh' }}>
                {/* Handle */}
                <div className="flex justify-center pt-4 pb-2 shrink-0">
                  <div className="w-10 h-1 bg-white/20 rounded-full" />
                </div>
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 shrink-0">
                  <button onClick={() => setPrivacyOpen(false)} className="text-[#0EA5E9] text-sm font-medium">← Back</button>
                  <span className="font-bold text-[15px]"><span className="text-white">Sono</span><span className="text-[#39a5e9]">Buddy</span> <span className="text-white/60 font-normal">Privacy</span></span>
                  <button onClick={() => { setMenuOpen(false); setPrivacyOpen(false); }}>
                    <X size={18} className="text-white/50" />
                  </button>
                </div>
                {/* Scrollable content */}
                <div className="overflow-y-auto px-5 py-4 space-y-4" style={{ paddingBottom: 'max(32px, env(safe-area-inset-bottom))' }}>
                  <p className="text-white/50 text-xs">Last updated: March 24, 2026</p>
                  <p className="text-white/80 text-[13px] leading-relaxed">SonoBuddy — Ultrasound Reference is a clinical reference tool. We do not require an account, we do not sell your data, and we do not share your personal information with third parties for advertising. We may collect anonymous usage analytics to improve the app.</p>

                  {[
                    { heading: '1. Who We Are', body: 'SonoBuddy — Ultrasound Reference is operated by SonoBuddy. We provide a mobile reference application for sonographers and ultrasound technologists. Questions? Contact us via the Feedback button.', jsx: null },
                    { heading: '2. Information We Collect', body: 'No account required. You can use all core features without providing any personal information.\n\nUsage analytics: We record which screens are opened, which buttons are tapped and roughly where on the screen, how far down a screen is read, and the order screens are visited in. Each visit is grouped by a random identifier that is discarded when you close the app; it is not tied to you or your device and does not persist between sessions.\n\nSearches: If a search returns no results, we record the search term so we know what reference content to add. Searches that return results are not recorded, and terms that look like identifiers — anything containing an @ or a run of four or more digits — are discarded on your device before being sent.\n\nFeedback: If you use the Feedback form, we receive your message and, if you choose to provide it, your email address, solely to respond.\n\nWe do not collect: your medical records, patient data, precise location, financial information, contacts, or advertising identifiers. All clinical reference content is stored locally on your device.', jsx: null },
                    { heading: '3. What We Don\'t Collect', body: '• Patient data of any kind\n• Real patient information entered into calculators\n• Location data\n• Advertising identifiers\n• Financial or payment information\n• Health records' },
                    { heading: '4. How We Use Your Information', body: 'To operate and improve SonoBuddy — Ultrasound Reference, respond to support requests, understand aggregate usage patterns, and ensure security. We do not use your information for targeted advertising.' },
                    { heading: '5. How the App Works', body: 'All clinical content — measurements, protocols, calculators, and pathologies — is bundled statically with the app. No clinical data is sent to any server when you use the reference features or calculators. The app functions fully offline once installed.' },
                    { heading: '6. Sharing of Information', body: 'We do not sell, rent, or trade your personal information, and we do not use it for advertising or share it with data brokers. We do not track you across other apps or websites. Limited processing occurs with service providers acting on our behalf under their privacy terms — Vercel (hosting), Upstash (analytics storage), and Resend (delivering feedback email) — or if required by law.' },
                    { heading: '7. Local Storage', body: 'The app stores its reference content on your device so it works offline. That content never leaves your device.\n\nUsage events are also queued in local storage while you are offline and sent when a connection is available, so that scanning in areas without signal still contributes to which features we improve. Nothing you type is queued.' },
                    { heading: '8. Children\'s Privacy', body: 'SonoBuddy — Ultrasound Reference is intended for licensed healthcare professionals and students 17 years of age and older. We do not knowingly collect personal information from children under 13.' },
                    { heading: '9. Your Rights', body: 'You may request access to, correction of, or deletion of any personal data we hold by contacting us via the Feedback button or at hello@sonobuddy.com.\n\nUsage analytics are aggregated counts and are not linked to you, so there is no individual record to retrieve or erase. Feedback messages and any email address you provide can be deleted on request.' },
                    { heading: '10. Clinical Disclaimer', body: 'SonoBuddy — Ultrasound Reference is a reference tool only and is not a medical device, diagnostic tool, or substitute for clinical judgment. All clinical decisions must involve the ordering provider and interpreting physician. Do not enter real patient data into any calculator field.' },
                    { heading: '11. Changes to This Policy', body: 'If we change our data practices, we will update this page. Continued use of the app after changes constitutes acceptance of the updated policy.' },
                    { heading: '12. Contact', body: 'Questions about this privacy policy? Email us at contact us via the Feedback button' },
                  ].map(({ heading, body, jsx }) => (
                    <div key={heading}>
                      <p className="text-white font-bold text-[13px] mb-1">{heading}</p>
                      <p className="text-white/70 text-[13px] leading-relaxed whitespace-pre-line">{jsx ?? body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hero Header */}
      <div className="px-5 pt-14 pb-7">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-3xl font-black tracking-tight">
            <span className="text-slate-900">Sono</span><span className="text-sono-blue">Buddy</span>
          </h1>
          <button
            onClick={() => setMenuOpen(true)}
            className="w-10 h-10 flex items-center justify-center rounded-xl active:bg-slate-100 transition-colors"
            aria-label="Open menu"
          >
            <Menu size={22} className="text-slate-700" strokeWidth={2} />
          </button>
        </div>
        <p className="text-sono-muted text-[14px] font-normal">Your pocket sonographer reference</p>
      </div>

      {/* Search */}
      <div className="px-5 mb-7">
        <SearchBar
          placeholder='Search protocols, measurements, calcs…'
          onSelect={handleSearchSelect}
        />
      </div>

      {/* Category Tiles */}
      <div className="px-5 mb-7">
        <p className="text-[11px] font-bold text-sono-muted uppercase tracking-widest mb-3">Browse</p>
        <div className="flex flex-col gap-2.5">
          {CATEGORY_TILES.map((tile) => (
            <button
              key={tile.href}
              onClick={() => router.push(tile.href)}
              className="card card-press px-4 py-3.5 flex items-center gap-4 text-left"
            >
              <div className={`bg-gradient-to-br ${tile.iconBg} w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-md ring-1 ring-inset ring-white/20`}>
                <tile.Icon size={17} className="text-white" strokeWidth={2} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-bold text-slate-900">{tile.label}</p>
                <p className="text-[11px] text-slate-400 leading-snug">{tile.desc}</p>
              </div>
              <ChevronRight size={16} className="text-slate-300 shrink-0" strokeWidth={2} />
            </button>
          ))}
        </div>
      </div>

      {/* Quick Access */}
      <div className="px-5 mb-7">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-bold text-sono-muted uppercase tracking-widest">Quick Access</p>
          <button
            onClick={() => setEditMode((v) => !v)}
            className="flex items-center gap-1 text-[11px] font-semibold text-sono-blue"
          >
            {editMode ? (
              <><Check size={13} /><span>Done</span></>
            ) : (
              <><Pencil size={13} /><span>Edit</span></>
            )}
          </button>
        </div>

        <div className="grid grid-cols-3 lg:grid-cols-5 gap-2">
          {quickItems.map((item) => {
            const { Icon, iconBg, iconColor } = getStyle(item);
            const locked = !isPremium && !isItemFree(item);
            return (
              <div key={item.id} className="relative">
                <button
                  onClick={() => {
                    if (editMode) return;
                    if (locked) { openPaywall('quick-access'); return; }
                    router.push(item.href);
                  }}
                  className="w-full card card-press rounded-2xl py-3 px-2 text-center"
                >
                  <div className={`${iconBg} relative w-9 h-9 rounded-xl flex items-center justify-center mx-auto mb-1.5`}>
                    <Icon size={18} className={iconColor} strokeWidth={2} />
                    {locked && (
                      <span className="pro-badge absolute -top-1.5 -right-2.5 px-1 py-0.5">
                        <Lock size={9} strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-700 font-semibold leading-tight">{item.label}</div>
                </button>
                {editMode && (
                  <button
                    onClick={() => removeItem(item.id)}
                    className="absolute -top-1.5 -right-1.5 bg-red-500 rounded-full w-5 h-5 flex items-center justify-center shadow-md z-10"
                  >
                    <X size={11} className="text-white" strokeWidth={3} />
                  </button>
                )}
              </div>
            );
          })}

          <button
            onClick={() => {
              if (!isPremium) { openPaywall('quick-access-edit'); return; }
              if (!isFull) setShowPicker(true);
              setEditMode(true);
            }}
            className="bg-white/50 border-2 border-dashed border-slate-300/70 rounded-2xl py-3 px-2 text-center card-press flex flex-col items-center justify-center gap-1"
          >
            <div className="bg-slate-100 w-9 h-9 rounded-xl flex items-center justify-center">
              {isPremium
                ? <Plus size={18} className="text-slate-400" strokeWidth={2} />
                : <Lock size={16} className="text-slate-400" strokeWidth={2} />
              }
            </div>
            <div className="text-[10px] text-slate-400 font-semibold leading-tight">{isFull ? 'Edit' : 'Add'}</div>
          </button>
        </div>
      </div>

      {/* Notification opt-in */}
      <div className="px-5 mb-4">
        <NotificationPrompt />
      </div>

      {/* Daily Insight Card — alternates with a featured job by day (see the
          mount effect above), so the label and content both switch together. */}
      <div className="px-5 mb-6">
        <div className="bg-slate-900 rounded-2xl overflow-hidden shadow-lg">
          {/* Header row */}
          <div className="flex items-center justify-between px-5 pt-5 mb-3">
            <span className="text-[11px] font-bold text-[#0EA5E9] uppercase tracking-widest">
              {dayKind === 'job' ? "Today's Opening" : "Today's Insight"}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">{tipDate}</span>
          </div>

          {dayKind === 'job' ? (
            !featuredJob ? (
              <div className="px-5 pb-6 space-y-2.5">
                <div className="h-4 shimmer-dark rounded w-3/4" />
                <div className="h-3 shimmer-dark rounded w-full" />
                <div className="h-3 shimmer-dark rounded w-5/6" />
              </div>
            ) : (
              <>
                <h2 className="px-5 text-[17px] font-black text-white leading-snug tracking-tight mb-2">
                  {featuredJob.title}
                </h2>
                <p className="px-5 text-[14px] text-slate-300 leading-relaxed">
                  {featuredJob.location || 'Multiple locations'}
                </p>
                <p className="px-5 mt-2 text-[13px] text-slate-400 leading-relaxed line-clamp-2">
                  {featuredJob.description}
                </p>
                <button
                  onClick={() => router.push(`/jobs?id=${encodeURIComponent(featuredJob.id)}`)}
                  className="mx-5 mt-4 mb-5 flex items-center gap-1.5 text-[13px] font-semibold text-[#0EA5E9] active:opacity-70 transition-opacity"
                >
                  View job details
                  <span className="text-[16px] leading-none">→</span>
                </button>
              </>
            )
          ) : !hook ? (
            // Brief skeleton for the one tick before the mount effect sets the
            // hook — this content is date-dependent, so it is never computed
            // before mount (see the effect above for why).
            <div className="px-5 pb-6 space-y-2.5">
              <div className="h-4 shimmer-dark rounded w-3/4" />
              <div className="h-3 shimmer-dark rounded w-full" />
              <div className="h-3 shimmer-dark rounded w-5/6" />
            </div>
          ) : (
            <>
              {/* Hook question */}
              <h2 className="px-5 text-[17px] font-black text-white leading-snug tracking-tight mb-2">
                {hook.title}
              </h2>

              {/* Preview — always matches the notification body exactly */}
              <p
                className="px-5 text-[14px] text-slate-300 leading-relaxed [&_b]:text-[#ea4743] [&_strong]:text-[#ea4743]"
                dangerouslySetInnerHTML={{ __html: hook.preview }}
              />

              {/* Extra detail for clinical tips (no article) */}
              {!hook.articleSlug && (
                <p
                  className="px-5 mt-2 text-[13px] text-slate-400 leading-relaxed [&_b]:text-[#ea4743] [&_strong]:text-[#ea4743]"
                  dangerouslySetInnerHTML={{ __html: hook.tip }}
                />
              )}

              {/* Read more button — only when there's an article */}
              {hook.articleSlug ? (
                <button
                  onClick={() => router.push(`/articles/${hook.articleSlug}`)}
                  className="mx-5 mt-4 mb-5 flex items-center gap-1.5 text-[13px] font-semibold text-[#0EA5E9] active:opacity-70 transition-opacity"
                >
                  Read full article
                  <span className="text-[16px] leading-none">→</span>
                </button>
              ) : (
                <div className="pb-5" />
              )}
            </>
          )}
        </div>
      </div>

      {/* Sister app cross-promo (dismissible) */}
      <div className="px-5 mb-6">
        <SonoPassCard placement="home" />
      </div>

      <div className="px-5 pb-4 text-center">
        <p className="text-[11px] text-sono-muted">SonoBuddy · Made for sonographers</p>
      </div>

      {/* Picker modal */}
      {showPicker && (
        <div className="fixed inset-0 z-50 flex flex-col">
          <div className="flex-1 bg-black/40" onClick={() => { setShowPicker(false); setPickerQuery(''); }} />
          <div className="bg-sono-dark rounded-t-3xl border-t border-sono-border max-h-[80vh] flex flex-col">
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 bg-slate-300 rounded-full" />
            </div>
            <div className="px-5 pt-2 pb-3 flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 tracking-tight">Add to Quick Access</h2>
              <button onClick={() => { setShowPicker(false); setPickerQuery(''); }}>
                <X size={20} className="text-slate-400" />
              </button>
            </div>
            <div className="px-5 pb-3">
              <input
                autoFocus
                type="text"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder='Search protocols & calculators…'
                className="w-full bg-sono-card border border-sono-border rounded-xl px-4 py-2.5 text-slate-900 placeholder-sono-muted focus:outline-none focus:border-sono-blue text-sm"
              />
            </div>
            <div className="overflow-y-auto px-5 pb-8 space-y-2">
              {pickerEntries.map((entry) => {
                const { Icon, iconBg, iconColor } = getStyle(entry);
                const already = addedIds.has(entry.id);
                return (
                  <button
                    key={entry.id}
                    disabled={already}
                    onClick={() => addItem(entry)}
                    className={`w-full flex items-center gap-3 bg-sono-card border rounded-2xl px-4 py-3 text-left transition-all ${
                      already
                        ? 'border-sono-border opacity-40'
                        : 'border-sono-border active:scale-[0.98] hover:border-sono-blue/50'
                    }`}
                  >
                    <div className={`${iconBg} w-9 h-9 rounded-xl flex items-center justify-center shrink-0`}>
                      <Icon size={18} className={iconColor} strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-semibold text-slate-900 truncate">{entry.label}</div>
                      <div className="text-[11px] text-sono-muted">{entry.subtitle}</div>
                    </div>
                    {already && <span className="text-[11px] text-sono-muted shrink-0">Added</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Feedback Modal ── */}
      {feedbackOpen && (
        <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/60 backdrop-blur-sm px-4 pb-8">
          <div className="w-full max-w-md bg-black rounded-3xl p-6 shadow-2xl">
            {feedbackStatus === 'sent' ? (
              <div className="flex flex-col items-center py-6 gap-3">
                <div className="w-14 h-14 rounded-full bg-sky-500/20 flex items-center justify-center">
                  <Check size={28} className="text-sky-400" strokeWidth={2.5} />
                </div>
                <p className="text-white text-[18px] font-bold">Message sent!</p>
                <p className="text-slate-400 text-sm text-center">Thanks for your feedback. We&apos;ll be in touch at hello@sonobuddy.com.</p>
                <button
                  onClick={() => { setFeedbackOpen(false); setFeedbackMsg(''); setFeedbackEmail(''); setFeedbackStatus('idle'); }}
                  className="mt-2 w-full bg-sky-500 rounded-2xl py-3 text-white font-semibold"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-5">
                  <p className="text-white text-[18px] font-bold">Send Feedback</p>
                  <button onClick={() => { setFeedbackOpen(false); setFeedbackStatus('idle'); }} className="text-slate-400 active:text-white">
                    <X size={22} />
                  </button>
                </div>
                <input
                  type="email"
                  placeholder="Your email (optional)"
                  value={feedbackEmail}
                  onChange={(e) => setFeedbackEmail(e.target.value)}
                  className="w-full bg-white/[0.07] text-white placeholder-slate-500 rounded-xl px-4 py-3 text-[15px] mb-3 outline-none focus:ring-1 focus:ring-sky-500"
                />
                <textarea
                  placeholder="What's on your mind? Bug, suggestion, love note — we read everything."
                  value={feedbackMsg}
                  onChange={(e) => setFeedbackMsg(e.target.value)}
                  rows={5}
                  className="w-full bg-white/[0.07] text-white placeholder-slate-500 rounded-xl px-4 py-3 text-[15px] resize-none outline-none focus:ring-1 focus:ring-sky-500 mb-4"
                />
                {feedbackStatus === 'error' && (
                  <p className="text-red-400 text-sm mb-3">Something went wrong — please try again.</p>
                )}
                <button
                  disabled={feedbackMsg.trim().length < 5 || feedbackStatus === 'sending'}
                  onClick={async () => {
                    setFeedbackStatus('sending');
                    try {
                      const res = await fetch('https://www.sonobuddy.com/api/feedback/', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ message: feedbackMsg, senderEmail: feedbackEmail }),
                      });
                      if (res.ok) {
                        setFeedbackStatus('sent');
                      } else {
                        setFeedbackStatus('error');
                      }
                    } catch {
                      setFeedbackStatus('error');
                    }
                  }}
                  className="w-full bg-sky-500 disabled:opacity-40 rounded-2xl py-3.5 text-white font-semibold text-[16px] transition-opacity"
                >
                  {feedbackStatus === 'sending' ? 'Sending…' : 'Send Feedback'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
