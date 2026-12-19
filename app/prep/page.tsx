import type { Metadata } from 'next';
import AppPage from '@/components/site/AppPage';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { appById } from '@/lib/apps';
import { getAllPosts } from '@/lib/blog';

// Rebuilt at most hourly, so future-dated articles appear in lists and the sitemap on their day.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: 'SonoBuddy Registry Prep: ARDMS Registry Exam Prep' },
  description: 'Practice questions with explanations, timed mock exams and study guides for all 9 ARDMS registries, including SPI, Abdomen, OB/GYN and Vascular. Formerly SonoPass.',
  alternates: { canonical: 'https://www.sonobuddy.com/prep' },
};

export default function PrepPage() {
  // Free practice tests on the blog (articles with interactive questions)
  const tests = getAllPosts()
    .filter((p) => p.tags.includes('practice questions'))
    .sort((a, b) => a.title.localeCompare(b.title));

  return (
    <AppPage
      app={appById('prep')}
      eyebrow="Built for registry exam candidates"
      headline={<>Pass your registry<br /><span className="text-emerald-600">exam with confidence.</span></>}
      sub="The complete prep platform for RVT, SPI and ARDMS certification. Practice questions, mock exams and study guides, all in one app."
      note="Free practice questions · No credit card required · Formerly SonoPass"
      screenshot={{ src: '/images/prep-app-home.webp', alt: 'SonoBuddy Registry Prep home screen with Quick 10, Study Mode, Mock Exams, Study Guide and progress stats' }}
      features={[
        { title: 'Practice Questions', desc: '3,200+ exam-style questions with detailed explanations. Practice by topic or take full mock exams.' },
        { title: 'Mock Exams', desc: 'Full-length timed practice tests that simulate the real RVT, SPI and ARDMS registry experience.' },
        { title: 'Study Guide', desc: 'Comprehensive guides covering all exam topics with clinical pearls, anatomy and key concepts.' },
        { title: 'Progress Tracking', desc: 'Track your accuracy, identify weak areas and monitor improvement over time with detailed analytics.' },
      ]}
      steps={[
        { title: 'Choose Your Exam', desc: 'Select RVT, SPI or another ARDMS certification and get content tailored to your test.' },
        { title: 'Study & Practice', desc: 'Use study guides, flashcards and practice questions. Track your progress and focus on weak areas.' },
        { title: 'Walk In Prepared', desc: 'Take full timed mock exams, see how ready you are by topic, and walk into your exam knowing where you stand.' },
      ]}
      faq={[
        { q: 'Is this the same app as SonoPass?', a: 'Yes. SonoPass is now SonoBuddy Registry Prep. Your account, progress and purchases carry over; only the name and look changed.' },
        { q: 'Which exams does it cover?', a: 'All 9 ARDMS registries, including SPI, Abdomen, OB/GYN and Vascular (RVT).' },
        { q: 'Can I try it before paying?', a: 'Yes. Free practice questions are included, with no credit card required.' },
        { q: 'Can I use it on a computer?', a: 'Yes. Sign in on the web with the same account and your progress syncs.' },
      ]}
    >
      {tests.length > 0 && (
        <section className="py-20 px-5 border-t border-gray-100">
          <div className="max-w-5xl mx-auto">
            <p className="text-emerald-600 text-xs font-semibold uppercase tracking-widest">Try it here, no sign-up</p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-3xl font-black tracking-tight text-gray-900">Free practice tests</h2>
              <Link href="/blog?topic=registry" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1">
                All registry articles <ArrowRight size={14} />
              </Link>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {tests.map((t) => (
                <Link
                  key={t.slug}
                  href={`/blog/${t.slug}`}
                  className="group rounded-2xl border border-gray-200 bg-white p-5 hover:border-emerald-300 hover:shadow-sm transition-all"
                >
                  <p className="font-bold text-gray-900 group-hover:text-emerald-700 leading-snug">{t.title}</p>
                  <p className="mt-1.5 text-sm text-gray-500 leading-relaxed line-clamp-2">{t.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </AppPage>
  );
}
