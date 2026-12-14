import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'SonoBuddy: Ultrasound Reference for Sonographers' },
  description: 'Exam protocols with labeled image guides, normal values, calculators, pathology and a hands-on Knobology Trainer. Built for new grads and working sonographers.',
  alternates: { canonical: 'https://www.sonobuddy.com/reference' },
};

export default function ReferenceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
