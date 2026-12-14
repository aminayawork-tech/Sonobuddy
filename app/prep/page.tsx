import type { Metadata } from 'next';
import AppPage from '@/components/site/AppPage';
import { appById } from '@/lib/apps';

export const metadata: Metadata = {
  title: { absolute: 'SonoBuddy Registry Prep: ARDMS Registry Exam Prep' },
  description: 'Practice questions with explanations, timed mock exams and study guides for all 9 ARDMS registries, including SPI, Abdomen, OB/GYN and Vascular. Formerly SonoPass.',
  alternates: { canonical: 'https://www.sonobuddy.com/prep' },
};

export default function PrepPage() {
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
    />
  );
}
