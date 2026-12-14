import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { FamilyApp } from '@/lib/apps';
import { LISTED_APPS } from '@/lib/apps';
import { AppIcon, SiteFooter, SiteHeader, StoreBadges } from './SiteChrome';

/** Shared layout for each app's page on the hub (/prep, /ai). */
export default function AppPage({
  app, eyebrow, headline, sub, screenshot, features, steps, faq, note, children,
}: {
  app: FamilyApp;
  eyebrow: string;
  headline: ReactNode;
  sub: string;
  screenshot: { src: string; alt: string };
  features: { title: string; desc: string }[];
  steps: { title: string; desc: string }[];
  faq: { q: string; a: string }[];
  note?: string;
  children?: ReactNode;
}) {
  const others = LISTED_APPS.filter((a) => a.id !== app.id);
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <SiteHeader />

      <section className={`pt-28 pb-20 px-5 bg-gradient-to-b ${app.accent.soft} to-white`}>
        <div className="max-w-5xl mx-auto flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start gap-3 mb-6">
              <AppIcon app={app} size={56} />
              <div className="text-left">
                <p className={`text-xs font-semibold uppercase tracking-widest ${app.accent.text}`}>{eyebrow}</p>
                <p className="text-lg font-black tracking-tight">{app.name}</p>
              </div>
            </div>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-[1.08] mb-5">{headline}</h1>
            <p className="text-gray-500 text-lg leading-relaxed mb-8 max-w-lg mx-auto lg:mx-0">{sub}</p>
            <StoreBadges app={app} />
            {app.webApp && (
              <p className="text-sm text-gray-500 mt-4">
                Prefer a computer? <a href={app.webApp} className={`font-semibold ${app.accent.text} hover:underline`}>Use it on the web →</a>
              </p>
            )}
            {note && <p className="text-sm text-gray-400 mt-3">{note}</p>}
          </div>
          <div className="flex-1 flex justify-center lg:justify-end">
            <div className="w-[250px] sm:w-[280px] rounded-[38px] bg-black p-2 shadow-2xl border-[3px] border-gray-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={screenshot.src} alt={screenshot.alt} className="w-full rounded-[30px] block" />
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-5 border-t border-gray-100">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-center text-3xl sm:text-4xl font-black tracking-tight mb-12">Everything in one app</h2>
          <div className="grid sm:grid-cols-2 gap-5">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-gray-200 p-5">
                <Check size={20} className={app.accent.text} />
                <h3 className="font-bold mt-3">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed mt-1">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-5 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-center text-3xl sm:text-4xl font-black tracking-tight mb-12">How it works</h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {steps.map((s, i) => (
              <div key={s.title} className="text-center">
                <div className={`${app.accent.bg} rounded-2xl w-12 h-12 flex items-center justify-center mx-auto mb-4 text-white font-black text-sm`}>{String(i + 1).padStart(2, '0')}</div>
                <h3 className="font-bold">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed mt-1">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {children}

      <section className="py-20 px-5 border-t border-gray-100">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-black tracking-tight mb-6">Questions</h2>
          <div className="divide-y divide-gray-100 border-y border-gray-100">
            {faq.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="cursor-pointer list-none font-semibold flex justify-between gap-4">
                  {f.q}<span className="text-gray-400 group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="text-gray-500 text-sm leading-relaxed mt-2">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="text-sm text-gray-500 mt-6">
            More help: <Link href={`${app.href}/support`} className={`font-semibold ${app.accent.text} hover:underline`}>Support</Link>
            {' · '}<Link href={`${app.href}/privacy`} className="hover:underline">Privacy</Link>
            {' · '}<Link href={`${app.href}/terms`} className="hover:underline">Terms</Link>
          </p>
        </div>
      </section>

      {others.length > 0 && (
        <section className="py-16 px-5 bg-gray-50 border-t border-gray-100">
          <div className="max-w-5xl mx-auto">
            <p className="text-center text-sm font-semibold uppercase tracking-widest text-gray-400 mb-6">Also from SonoBuddy</p>
            <div className={`grid gap-4 ${others.length > 1 ? 'md:grid-cols-2' : 'max-w-xl mx-auto'}`}>
              {others.map((o) => (
                <Link key={o.id} href={o.href} className="flex items-center gap-4 bg-white rounded-2xl border border-gray-200 p-4 hover:shadow-md transition-all">
                  <AppIcon app={o} size={48} />
                  <span className="flex-1">
                    <span className="block font-bold">{o.name}</span>
                    <span className="block text-sm text-gray-500">{o.tagline}</span>
                  </span>
                  <ArrowRight size={18} className="text-gray-300" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  );
}
