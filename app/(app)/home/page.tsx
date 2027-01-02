'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { Screen5 } from '@/components/Onboarding';
import OnboardingV2 from '@/components/onboarding/OnboardingV2';
import { RecentlyViewed } from '@/components/home/WorkspaceSections';
import WorkspaceSettings, { type WorkspaceSettingsMode } from '@/components/WorkspaceSettings';
import { resetList, setSpecialties, type WorkspaceItem } from '@/lib/workspace';
import MyList from '@/components/home/MyList';
import { chooseTopics, getJobLocation, getTopics } from '@/lib/notify';
import { fetchJobs, peekJobs } from '@/lib/jobsCache';
import type { PushTopic } from '@/lib/pushTopics';
import PaywallModal from '@/components/PaywallModal';
import SearchBar from '@/components/SearchBar';
import { type SearchResult } from '@/lib/search';
import { usePremium, FREE_PROTOCOL_IDS, FREE_CALCULATOR_IDS, FREE_MEASUREMENT_IDS, FREE_PATHOLOGY_IDS } from '@/hooks/usePremium';
import HomeMenu from '@/components/HomeMenu';
import { openGiftSheet, useGiftAvailable } from '@/lib/proGift';
import { previewMode } from '@/lib/preview';
import {
  Activity, Heart, Stethoscope, Calculator, Gauge, BarChart2,
  Ruler, ClipboardList, Microscope, Scan, Plus, X, Pencil, Check, Lock,
  Menu,
  Waves, Footprints, BicepsFlexed, Baby, Divide, Percent,
  Siren, Hand, Map, GitMerge, Brain, ArrowDownUp, Thermometer, Filter,
  User, Layers, Calendar, Droplet, CalendarClock, Box, AudioWaveform,
  Scale, Bone, CircleDot, ChevronRight, SlidersHorizontal, PersonStanding,
  type LucideIcon,
} from 'lucide-react';
import { protocols } from '@/data/protocols';
import { calculators } from '@/data/calculators';
import { getDailyHook, isJobDay, type DailyHook } from '@/lib/tips';
import DailyTipCard from '@/components/DailyTipCard';
import type { Job } from '@/lib/jobs';
import NotificationPrompt from '@/components/NotificationPrompt';
import AppPromoCard from '@/components/AppPromoCard';
import { openSonoPass } from '@/lib/sonopass';
import { openSonoBuddyAI } from '@/lib/sonobuddy-ai';
import { recordEvent } from '@/lib/tap-tracking';

// ── Page ──────────────────────────────────────────────────────────────────────

function isItemFree(item: WorkspaceItem): boolean {
  if (item.type === 'protocol') return FREE_PROTOCOL_IDS.has(item.id);
  if (item.type === 'measurement') return FREE_MEASUREMENT_IDS.has(item.id.replace(/^meas-/, ''));
  if (item.type === 'pathology') return FREE_PATHOLOGY_IDS.has(item.id.replace(/^path-/, ''));
  // Calculator ids are prefixed 'calc-'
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
  // Openings near the city/ZIP the person gave for job alerts (empty = nationwide).
  const [jobLoc, setJobLoc] = useState('');
  const [nearbyCount, setNearbyCount] = useState(0);
  // Nothing found near their place: say so, and show a nationwide job instead.
  const [noneNear, setNoneNear] = useState(false);
  const [tipDate, setTipDate] = useState('');

  useEffect(() => {
    setTipDate(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));

    // Today's tip, every day: in the dark card on article days, and in a light
    // card under the jobs card on job days. The server's version wins when
    // online, so it matches the notification exactly.
    setHook(getDailyHook());
    fetch('https://www.sonobuddy.com/api/daily-hook/')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: DailyHook | null) => { if (data) setHook(data); })
      .catch(() => { /* keep the locally computed hook */ });

    // Someone who turned on job alerts with a location sees openings near
    // them every day; everyone else gets a nationwide job on job days.
    const loc = getJobLocation();
    const t = getTopics();
    const wantsJobs = !!loc && Array.isArray(t) && t.includes('jobs');
    if (isJobDay() || wantsJobs) {
      setDayKind('job');
      // Saved results show instantly; the network refreshes them quietly.
      const nationwide = () => {
        const saved = peekJobs();
        if (saved?.[0]) setFeaturedJob(saved[0]);
        return fetchJobs('https://www.sonobuddy.com/api/jobs/')
          .then((jobs) => { if (jobs[0]) setFeaturedJob(jobs[0]); })
          .catch(() => { /* keep the saved one, or the skeleton */ });
      };
      if (!loc) { void nationwide(); return; }
      setJobLoc(loc);
      const savedNear = peekJobs(loc);
      if (savedNear?.length) { setNearbyCount(savedNear.length); setFeaturedJob(savedNear[0]); }
      const near = () => fetchJobs(`https://www.sonobuddy.com/api/jobs/?location=${encodeURIComponent(loc)}`, loc);
      // One retry: the first try warms the server's cache for this place.
      near().catch(() => new Promise((res) => setTimeout(res, 1500)).then(near))
        .then((jobs) => {
          if (jobs.length) { setNoneNear(false); setNearbyCount(jobs.length); setFeaturedJob(jobs[0]); }
          else if (!savedNear?.length) { setNoneNear(true); return nationwide(); }
        })
        .catch(() => { if (!savedNear?.length) { setNoneNear(true); return nationwide(); } });
      return;
    }

    setDayKind('article');
  }, []);

  const [menuOpen, setMenuOpen] = useState(false);
  const [settings, setSettings] = useState<WorkspaceSettingsMode | null>(null);
  const giftAvailable = useGiftAvailable();
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackStatus, setFeedbackStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  useEffect(() => {
    if (!previewMode() && !localStorage.getItem('sonobuddy_onboarded')) {
      setShowOnboarding(true);
    }
  }, []);

  function completeOnboarding() {
    localStorage.setItem('sonobuddy_onboarded', '1');
    setShowOnboarding(false);
  }

  if (showOnboarding) {
    return (
      <OnboardingV2
        isPremium={isPremium}
        offer={(onSkip) => (
          <Screen5
            onPurchase={requestPurchase}
            onDiscountPurchase={requestDiscountPurchase}
            purchaseError={purchaseError}
            onClearError={clearPurchaseError}
            onSkip={onSkip}
          />
        )}
        onDone={({ specialties, notify }) => {
          setSpecialties(specialties);
          resetList(); // My specialty starts with everything for what they picked
          void chooseTopics(notify ? (notify as PushTopic[]) : 'off');
          completeOnboarding();
        }}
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

      {/* Menu (full screen) */}
      {menuOpen && !privacyOpen && (
        // Links in the menu navigate without closing it first: closing first
        // flashed the home screen for a moment before the next page appeared.
        <HomeMenu
          isPremium={isPremium}
          onClose={() => setMenuOpen(false)}
          onWorkspace={(mode) => { setSettings(mode); }}
          onUnlock={() => { setMenuOpen(false); openPaywall('menu'); }}
          onRestore={() => { setMenuOpen(false); requestRestore(); }}
          onArticles={() => { router.push('/articles'); }}
          onJobs={() => { router.push('/jobs'); }}
          onSources={() => { router.push('/sources'); }}
          onFeedback={() => { setFeedbackOpen(true); }}
          onPrivacy={() => setPrivacyOpen(true)}
          onSonoPass={() => { setMenuOpen(false); openSonoPass('menu'); }}
          onSonoBuddyAI={() => { setMenuOpen(false); openSonoBuddyAI('menu'); }}
          onGift={giftAvailable ? () => { setMenuOpen(false); openGiftSheet(); } : undefined}
          onShare={() => {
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
        />
      )}

      {/* Privacy Policy (opened from the menu) */}
      {menuOpen && privacyOpen && (
        <div className="menu-in fixed inset-0 z-50 bg-white flex flex-col">
          <div className="flex items-center justify-between px-5 pt-14 pb-4 border-b border-slate-100 shrink-0">
            <button onClick={() => setPrivacyOpen(false)} className="text-sono-blue text-[15px] font-semibold">← Menu</button>
            <span className="text-[16px] font-bold text-slate-900">Privacy Policy</span>
            <button onClick={() => { setMenuOpen(false); setPrivacyOpen(false); }} aria-label="Close" className="w-10 h-10 -mr-2 flex items-center justify-center rounded-xl text-slate-500 active:bg-slate-100">
              <X size={22} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4" style={{ paddingBottom: 'max(32px, env(safe-area-inset-bottom))' }}>
            <p className="text-slate-400 text-xs">Last updated: March 24, 2026</p>
            <p className="text-slate-700 text-[14px] leading-relaxed">SonoBuddy — Ultrasound Reference is a clinical reference tool. We do not require an account, we do not sell your data, and we do not share your personal information with third parties for advertising. We may collect anonymous usage analytics to improve the app.</p>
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
                      <p className="text-slate-900 font-bold text-[14px] mb-1">{heading}</p>
                      <p className="text-slate-600 text-[14px] leading-relaxed whitespace-pre-line">{jsx ?? body}</p>
                    </div>
                  ))}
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

      {/* Knobology Trainer */}
      <div className="px-5 mb-3">
        <button
          onClick={() => { recordEvent('knob:home-card'); router.push('/try/knobology'); }}
          className="w-full bg-slate-900 rounded-2xl shadow-lg px-4 py-4 flex items-center gap-4 text-left active:scale-[0.99] transition-transform"
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 flex items-center justify-center shrink-0 shadow-md">
            <SlidersHorizontal size={20} className="text-white" strokeWidth={2.2} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-[15px] font-bold text-white">Knobology Trainer</p>
            </div>
            <p className="text-[12px] text-slate-400 leading-snug mt-0.5">Practice depth, gain, TGC, calipers and color Doppler on a simulated machine.</p>
          </div>
          <ChevronRight size={18} className="text-slate-500 shrink-0" strokeWidth={2} />
        </button>
      </div>

      {/* Anatomy Trainer */}
      <div className="px-5 mb-7">
        <button
          onClick={() => { recordEvent('anatomy:home-card'); router.push('/try/anatomy'); }}
          className="w-full bg-slate-900 rounded-2xl shadow-lg px-4 py-4 flex items-center gap-4 text-left active:scale-[0.99] transition-transform"
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-500 to-blue-600 flex items-center justify-center shrink-0 shadow-md">
            <PersonStanding size={20} className="text-white" strokeWidth={2.2} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-[15px] font-bold text-white">Anatomy Trainer</p>
              <span className="text-[10px] font-bold uppercase tracking-wide text-sky-300 bg-sky-400/15 rounded-full px-2 py-0.5">New</span>
            </div>
            <p className="text-[12px] text-slate-400 leading-snug mt-0.5">Place a probe on the body. See which artery, vein or organ is there and how it looks.</p>
          </div>
          <ChevronRight size={18} className="text-slate-500 shrink-0" strokeWidth={2} />
        </button>
      </div>

      {/* Recently viewed, then My specialty: one list people edit (it replaced Browse and Quick Access) */}
      <RecentlyViewed />
      <MyList
        isLocked={(item) => !isPremium && !isItemFree(item)}
        onLocked={() => openPaywall('my-list')}
        onPickSpecialty={() => setSettings('specialties')}
      />

      {settings && <WorkspaceSettings mode={settings} onClose={() => { setSettings(null); setMenuOpen(false); }} />}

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
              {dayKind === 'job' ? (jobLoc && !noneNear ? `Openings near ${jobLoc}` : "Today's Opening") : "Today's Insight"}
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
                {noneNear && jobLoc && (
                  <p className="px-5 -mt-1 mb-2 text-[12px] text-slate-400">No new openings near {jobLoc} right now. Here&apos;s one nationwide.</p>
                )}
                <h2 className="px-5 text-[17px] font-black text-white leading-snug tracking-tight mb-2">
                  {featuredJob.title}
                </h2>
                <p className="px-5 text-[14px] text-slate-300 leading-relaxed">
                  {featuredJob.location || 'Multiple locations'}
                </p>
                <p className="px-5 mt-2 text-[13px] text-slate-400 leading-relaxed line-clamp-2">
                  {featuredJob.description}
                </p>
                <div className="mx-5 mt-4 mb-5 flex items-center justify-between gap-3">
                  <button
                    onClick={() => router.push(`/jobs?id=${encodeURIComponent(featuredJob.id)}${jobLoc && !noneNear ? `&q=${encodeURIComponent(jobLoc)}` : ''}`)}
                    className="flex items-center gap-1.5 text-[13px] font-semibold text-[#0EA5E9] active:opacity-70 transition-opacity"
                  >
                    View job details
                    <span className="text-[16px] leading-none">→</span>
                  </button>
                  {jobLoc && nearbyCount > 1 && (
                    <button
                      onClick={() => router.push(`/jobs?q=${encodeURIComponent(jobLoc)}`)}
                      className="text-[13px] font-semibold text-slate-300 active:opacity-70"
                    >
                      See all {nearbyCount}
                    </button>
                  )}
                </div>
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

      {/* Today's tip under the jobs card (job days and people with job alerts near them) */}
      {dayKind === 'job' && hook && (
        <div className="px-5 mb-6">
          <DailyTipCard hook={hook} onOpen={(slug) => router.push(`/articles/${slug}`)} />
        </div>
      )}

      {/* Sister app cross-promo (dismissible) */}
      <div className="px-5 mb-6">
        <AppPromoCard />
      </div>

      <div className="px-5 pb-4 text-center">
        <p className="text-[11px] text-sono-muted">SonoBuddy · Made for sonographers</p>
      </div>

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
