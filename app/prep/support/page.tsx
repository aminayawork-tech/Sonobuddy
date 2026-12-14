import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronDown, Mail } from 'lucide-react';

export const metadata: Metadata = {
  title: { absolute: 'Contact Support — SonoBuddy Registry Prep' },
  // The source page (a client component) exports no metadata of its own.
  description: 'Contact SonoBuddy Registry Prep support and find answers to common questions.',
  alternates: { canonical: 'https://www.sonobuddy.com/prep/support' },
};

const ACCENT = '#059669';
const SUPPORT_EMAIL = 'support@sonopass.com';

const FAQ = [
  { q: 'What do I get for free?', a: 'One Quick 10 a day on one registry. Pro unlocks every question, all mock exams, study mode and the flashcards for all 9 registries.' },
  { q: 'How do I restore my purchase?', a: 'Open Menu → Manage Subscription (or any Pro screen) and tap Restore purchases while signed in to the same Apple ID or Google account.' },
  { q: 'I have Pro Monthly from before. How do I cancel it?', a: 'Subscriptions are managed by Apple or Google: Settings → your name → Subscriptions on iPhone, or Play Store → Payments & subscriptions on Android.' },
  { q: 'How do I sign in?', a: 'Tap Sign in and choose Continue with Apple or Continue with Google. Your free account is created the first time, and you use the same option on every device.' },
  { q: 'Why was I signed out on another device?', a: 'Each account can be used on 2 devices. Signing in on a third signs out the one used least recently.' },
  { q: 'How do I delete my account?', a: 'Menu → Account → Delete account. This permanently removes your account and synced progress.' },
];

export default function PrepSupportPage() {
  return (
    <div className="min-h-screen bg-white px-5 pt-12 pb-16 max-w-2xl mx-auto">
      <Link href="/prep" className="inline-flex items-center gap-1 text-sm mb-6 hover:underline" style={{ color: ACCENT }}>
        ← SonoBuddy Registry Prep
      </Link>

      <h1 className="text-2xl font-bold mb-1" style={{ color: ACCENT }}>
        Contact Support
      </h1>
      <p className="text-sm text-slate-500 mb-6">We’re here to help you pass.</p>

      <div className="rounded-2xl border border-slate-200 p-5">
        <div className="flex gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: ACCENT }}>
            <Mail size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-slate-900">Email support</p>
            <p className="text-[14px] text-slate-700 mt-1 leading-relaxed">
              {`Write to us at ${SUPPORT_EMAIL} and we’ll reply within 24 hours.`}
            </p>
          </div>
        </div>
        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('SonoBuddy support')}`}
          className="h-12 rounded-xl mt-4 flex items-center justify-center text-[15px] font-bold text-white"
          style={{ background: ACCENT }}
        >
          Send email
        </a>
      </div>

      <h2 className="mt-10 mb-3 text-[15px] font-bold text-slate-900">Common questions</h2>
      <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
        {FAQ.map((f) => (
          <details key={f.q} className="group px-4 py-3.5">
            <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-[14px] font-bold text-slate-900">
              {f.q}
              <ChevronDown size={16} className="text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <p className="text-[14px] text-slate-700 mt-2 leading-relaxed">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
