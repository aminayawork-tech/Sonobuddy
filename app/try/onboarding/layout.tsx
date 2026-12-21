import type { Metadata } from 'next';
import WebAccessGate from '@/components/WebAccessGate';

export const metadata: Metadata = { title: 'Onboarding preview', robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <WebAccessGate>{children}</WebAccessGate>;
}
