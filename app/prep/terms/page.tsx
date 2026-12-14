import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'Terms of Use — SonoBuddy Registry Prep' },
  // The source page (a client component) exports no metadata of its own.
  description: 'Terms of use for SonoBuddy Registry Prep.',
  alternates: { canonical: 'https://www.sonobuddy.com/prep/terms' },
};

const ACCENT = '#059669';

// Inlined from the source repo's components/Disclaimer.tsx (ARDMS_DISCLAIMER).
const ARDMS_DISCLAIMER =
  'SonoBuddy is an independent study tool and is not affiliated with, endorsed by, or sponsored by the American Registry for Diagnostic Medical Sonography (ARDMS). ARDMS, RDMS, RDCS, RVT and RMSKS are trademarks of their respective owners. Practice questions are original and are not actual exam questions.';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-[15px] font-bold text-slate-900 mb-3">{title}</h2>
      <div className="space-y-3 text-[14px] text-slate-700 leading-relaxed">{children}</div>
    </section>
  );
}

export default function PrepTermsPage() {
  return (
    <div className="min-h-screen bg-white px-5 pt-12 pb-16 max-w-2xl mx-auto">
      <Link href="/prep" className="inline-flex items-center gap-1 text-sm mb-6 hover:underline" style={{ color: ACCENT }}>
        ← SonoBuddy Registry Prep
      </Link>

      <h1 className="text-2xl font-bold mb-1" style={{ color: ACCENT }}>
        Terms of Use
      </h1>
      {/* The source page renders the viewer's current date here (it has no fixed date). */}
      <p className="text-xs text-slate-500 mb-8">Last updated: December 14, 2026</p>

      <Section title="Agreement to Terms">
        <p>
          By accessing and using SonoBuddy, you agree to be bound by these Terms of Use and all applicable laws and regulations.
        </p>
      </Section>

      <Section title="Use License">
        <p>
          Permission is granted to temporarily access the materials on SonoBuddy for personal, non-commercial study purposes only.
        </p>
      </Section>

      <Section title="User Responsibilities">
        <p>
          You are responsible for maintaining the confidentiality of your account and for all activities that occur under your account.
        </p>
      </Section>

      <Section title="Disclaimer">
        <p>
          SonoBuddy is a study tool and does not guarantee exam success. Results may vary based on individual effort and preparation.
        </p>
      </Section>

      <Section title="Trademarks &amp; Affiliation">
        <p>{ARDMS_DISCLAIMER}</p>
      </Section>
    </div>
  );
}
