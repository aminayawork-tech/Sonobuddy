import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'Privacy Policy — SonoBuddy Registry Prep' },
  // The source page (a client component) exports no metadata of its own.
  description: 'Privacy policy for SonoBuddy Registry Prep.',
  alternates: { canonical: 'https://www.sonobuddy.com/prep/privacy' },
};

const ACCENT = '#059669';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-[15px] font-bold text-slate-900 mb-3">{title}</h2>
      <div className="space-y-3 text-[14px] text-slate-700 leading-relaxed">{children}</div>
    </section>
  );
}

export default function PrepPrivacyPage() {
  return (
    <div className="min-h-screen bg-white px-5 pt-12 pb-16 max-w-2xl mx-auto">
      <Link href="/prep" className="inline-flex items-center gap-1 text-sm mb-6 hover:underline" style={{ color: ACCENT }}>
        ← SonoBuddy Registry Prep
      </Link>

      <h1 className="text-2xl font-bold mb-1" style={{ color: ACCENT }}>
        Privacy Policy
      </h1>
      {/* The source page renders the viewer's current date here (it has no fixed date). */}
      <p className="text-xs text-slate-500 mb-8">Last updated: December 14, 2026</p>

      <Section title="Your Privacy Matters">
        <p>
          At SonoBuddy, we take your privacy seriously. This policy outlines how we collect, use, and protect your information.
        </p>
      </Section>

      <Section title="Information We Collect">
        <p>
          We collect information you provide directly to us, such as your study progress, quiz results, and account preferences.
        </p>
        <p>
          To improve SonoBuddy, the website and the iPhone and Android apps record anonymous usage: which screens are opened and where on the screen people tap (positions only, never anything you type), along with in-app purchases (product and price). This is stored with a random install ID and is not linked to your account, name or email. On the website we also use Vercel Web Analytics to count page views; it does not use cookies. SonoBuddy does not track you across other apps or websites and does not show ads.
        </p>
      </Section>

      <Section title="How We Use Your Information">
        <p>
          We use your information to provide personalized learning experiences, track your progress, and improve our services.
        </p>
      </Section>

      <Section title="Data Security">
        <p>
          We implement industry-standard security measures to protect your personal information from unauthorized access.
        </p>
      </Section>
    </div>
  );
}
