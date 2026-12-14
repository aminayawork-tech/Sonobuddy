import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { FAMILY } from '@/lib/apps';
import { AppIcon, SiteFooter, SiteHeader } from '@/components/site/SiteChrome';

export const metadata: Metadata = {
  title: { absolute: 'Support: SonoBuddy Apps' },
  description: 'Help for SonoBuddy, SonoBuddy Registry Prep and SonoBuddy AI: contact, account and purchase questions, privacy and terms.',
  alternates: { canonical: 'https://www.sonobuddy.com/support' },
};

// Support is listed for every app (including ones not promoted on the hub yet),
// so existing users can always find help and the privacy policy.
const HELP: Record<string, { email: string; support?: string; privacy: string; terms?: string }> = {
  reference: { email: 'hello@sonobuddy.com', privacy: '/privacy' },
  prep: { email: 'support@sonopass.com', support: '/prep/support', privacy: '/prep/privacy', terms: '/prep/terms' },
  ai: { email: 'hello@sonobuddy.com', support: '/ai/support', privacy: '/ai/privacy', terms: '/ai/terms' },
};

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <SiteHeader />
      <main className="pt-28 pb-20 px-5">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl font-black tracking-tight">Support</h1>
          <p className="text-gray-500 mt-3">Pick your app for help with your account, purchases and privacy.</p>
          <div className="mt-8 space-y-4">
            {FAMILY.map((app) => {
              const h = HELP[app.id];
              return (
                <section key={app.id} className="rounded-2xl border border-gray-200 p-5">
                  <div className="flex items-center gap-3">
                    <AppIcon app={app} size={44} />
                    <div>
                      <h2 className="font-bold text-lg">{app.name}</h2>
                      <p className="text-sm text-gray-500">{app.tagline}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-sm">
                    <a href={`mailto:${h.email}`} className={`inline-flex items-center gap-1.5 font-semibold ${app.accent.text}`}><Mail size={15} />{h.email}</a>
                    {h.support && <Link href={h.support} className="text-gray-600 hover:text-gray-900 hover:underline">Help &amp; FAQ</Link>}
                    <Link href={h.privacy} className="text-gray-600 hover:text-gray-900 hover:underline">Privacy policy</Link>
                    {h.terms && <Link href={h.terms} className="text-gray-600 hover:text-gray-900 hover:underline">Terms</Link>}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
