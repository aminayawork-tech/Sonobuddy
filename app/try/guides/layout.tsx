import type { Metadata } from 'next';

// Internal review page for protocol image guides: not linked, not indexed.
export const metadata: Metadata = {
  title: 'Image guide review',
  robots: { index: false, follow: false },
};

export default function GuidesReviewLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
