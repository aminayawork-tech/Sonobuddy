import type { Metadata } from 'next';

// Prototype: not linked anywhere and kept out of search results.
export const metadata: Metadata = {
  title: 'Knobology Trainer (prototype)',
  robots: { index: false, follow: false },
};

export default function KnobologyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
