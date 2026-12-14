import type { Metadata } from 'next';

// Linked from the app's home screen; kept out of search results like other app screens.
export const metadata: Metadata = {
  title: 'Knobology Trainer',
  robots: { index: false, follow: false },
};

export default function KnobologyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
