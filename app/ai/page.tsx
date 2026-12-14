import type { Metadata } from 'next';
import AppPage from '@/components/site/AppPage';
import { appById } from '@/lib/apps';
import { PROMOTE_SONOBUDDY_AI } from '@/lib/sonobuddy-ai';

export const metadata: Metadata = {
  title: { absolute: 'SonoBuddy AI: Learn to Read Ultrasound Images' },
  description: 'Snap or upload an ultrasound image and get the structures labeled, what to notice, and answers to your follow-up questions. A study buddy for students and new grads.',
  alternates: { canonical: 'https://www.sonobuddy.com/ai' },
  // Kept out of search and the hub's menus until the launch marketing is ready.
  robots: PROMOTE_SONOBUDDY_AI ? undefined : { index: false, follow: true },
};

export default function AiPage() {
  return (
    <AppPage
      app={appById('ai')}
      eyebrow="Learn to read images"
      headline={<>Learn to read ultrasound,<br /><span className="text-violet-600">one image at a time.</span></>}
      sub="Snap or upload an ultrasound image and get the structures labeled, what to notice, and answers to your follow-up questions. A study buddy for students, new grads and POCUS learners."
      note="Free to start · Pro: $9.99/month or $69.99/year"
      screenshot={{ src: '/images/ai-results.webp', alt: 'SonoBuddy AI results screen with labeled structures on an ultrasound image' }}
      features={[
        { title: 'Labeled structures', desc: 'Upload a scan and see the anatomy labeled, with what to notice explained in plain language.' },
        { title: 'Ask follow-up questions', desc: 'Chat about the image: why it looks that way, what to check next, and what the terms mean.' },
        { title: 'Every scan you study, saved', desc: 'Come back to any walkthrough with its labeled image and notes. Images stay on your device; only your study notes sync to your account.' },
        { title: 'Protocols, step by step', desc: 'Scanning protocols to study alongside your images, on Android, iPhone and the web.' },
      ]}
      steps={[
        { title: 'Snap or upload', desc: 'Take a photo of a study image or upload a de-identified scan.' },
        { title: 'Read it together', desc: 'See the structures labeled and the key findings to notice.' },
        { title: 'Ask and review', desc: 'Ask questions, then come back to your saved walkthroughs anytime.' },
      ]}
      faq={[
        { q: 'Is it free?', a: 'You can start free. SonoBuddy AI Pro is $9.99/month or $69.99/year for unlimited studying.' },
        { q: 'Is it for diagnosis?', a: 'No. SonoBuddy AI is a study tool for learning to read images. It does not diagnose and is not for patient care.' },
        { q: 'Can I use it on a computer?', a: 'Yes. Sign in on the web with the same account.' },
      ]}
    />
  );
}
