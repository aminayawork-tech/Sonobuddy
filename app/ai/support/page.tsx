import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronDown, CreditCard, KeyRound, Mail, Trash2 } from 'lucide-react';

export const metadata: Metadata = {
  title: { absolute: 'Support — SonoBuddy AI' },
  description:
    'Get help with SonoBuddy AI: contact us, manage your subscription, reset your password or delete your account.',
  alternates: { canonical: 'https://www.sonobuddy.com/ai/support' },
};

const ACCENT = '#7c3aed';
const EMAIL = 'hello@sonobuddy.com';

const HELP = [
  {
    icon: CreditCard,
    title: 'Manage or cancel your subscription',
    text: 'Subscriptions are billed through Apple. On your iPhone, open Settings → your name → Subscriptions → SonoBuddy AI. To restore a purchase on a new phone, tap Restore Purchases on the Pro screen in the app.',
  },
  {
    icon: KeyRound,
    title: 'Forgot your password',
    text: "On the sign-in screen, tap “Forgot password?” and enter your email. We'll send you a link to choose a new one.",
  },
  {
    icon: Trash2,
    title: 'Delete your account',
    text: 'In the app, open the menu (☰) on Home → Account → “Delete account” at the bottom. This permanently deletes your account and study history. Cancel any App Store subscription separately.',
  },
];

const FAQ = [
  { q: "I didn't get the confirmation email", a: 'Check your spam or promotions folder for an email from SonoBuddy AI. Links expire after 1 hour; if yours expired, tap Create Free Account again with the same email to get a new link, or email us.' },
  { q: 'The AI result looks wrong', a: 'AI walkthroughs can be wrong, and label positions are approximate. Use the Report button on the result so we can review it. SonoBuddy AI is a study tool and should never be used for patient care.' },
  { q: 'Where are my images?', a: 'Images are kept only on the device where you studied them (Account → Scan images). Your study notes sync to your account on every device.' },
  { q: 'How many free study sessions do I get?', a: 'Free accounts get 5 AI study sessions every month. SonoBuddy AI Pro on iPhone unlocks unlimited sessions.' },
];

export default function AiSupportPage() {
  return (
    <div className="min-h-screen bg-white px-5 pt-12 pb-16 max-w-2xl mx-auto">
      <Link href="/ai" className="inline-flex items-center gap-1 text-sm mb-6 hover:underline" style={{ color: ACCENT }}>
        ← SonoBuddy AI
      </Link>

      <h1 className="text-2xl font-bold mb-1" style={{ color: ACCENT }}>
        How can we help?
      </h1>
      <p className="text-sm text-slate-500 mb-6">We usually reply within 1–2 business days.</p>

      <a
        href={`mailto:${EMAIL}?subject=SonoBuddy%20AI%20support`}
        className="flex items-center gap-4 rounded-2xl p-5 text-white"
        style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 50%, #6d28d9 100%)' }}
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: 'rgba(255,255,255,0.18)' }}>
          <Mail size={20} />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold" style={{ color: '#ede9fe' }}>Email us</span>
          <span className="block text-lg font-bold break-all">{EMAIL}</span>
        </span>
      </a>

      <div className="mt-8 space-y-3">
        {HELP.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-4 rounded-xl border border-slate-200 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: '#f5f3ff' }}>
              <Icon size={18} style={{ color: ACCENT }} />
            </span>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">{title}</h2>
              <p className="mt-1 text-[14px] text-slate-700 leading-relaxed">{text}</p>
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-10 mb-3 text-[15px] font-bold text-slate-900">Common questions</h2>
      <div className="space-y-3">
        {FAQ.map(({ q, a }) => (
          <details key={q} className="group rounded-xl border border-slate-200 px-4 py-3.5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-bold text-slate-900">
              {q}
              <ChevronDown size={16} className="shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-2 text-[14px] text-slate-700 leading-relaxed">{a}</p>
          </details>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold" style={{ color: ACCENT }}>
        <a href="https://www.sonobuddyai.com/app">Open the app</a>
        <Link href="/ai/privacy">Privacy Policy</Link>
        <Link href="/ai/terms">Terms of Use</Link>
      </div>
      <p className="mt-6 text-xs leading-relaxed text-slate-400">
        SonoBuddy AI is an educational study tool. It is not a medical device and does not provide medical advice, diagnosis or treatment.
      </p>
    </div>
  );
}
