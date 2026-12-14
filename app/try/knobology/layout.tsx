import type { Metadata } from 'next';
import WebAccessGate from '@/components/WebAccessGate';

// Linked from the app's home screen; kept out of search results like other app screens.
export const metadata: Metadata = {
  title: 'Knobology Trainer',
  robots: { index: false, follow: false },
};

export default function KnobologyLayout({ children }: { children: React.ReactNode }) {
  // Same web password as the rest of the app; the native apps skip it.
  return <WebAccessGate>{children}</WebAccessGate>;
}
