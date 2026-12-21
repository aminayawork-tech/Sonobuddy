'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, GraduationCap, ScanLine, ShieldCheck, Stethoscope, Sparkles } from 'lucide-react';
import { LISTED_APPS, appById, type FamilyApp } from '@/lib/apps';
import { AppIcon, SiteFooter, SiteHeader, StoreBadges } from './SiteChrome';
import { PhoneMockup } from './PhoneMockup';

export interface HubPost { slug: string; title: string; excerpt: string; date: string }

function AppCard({ app }: { app: FamilyApp }) {
  return (
    <div className={`rounded-3xl border ${app.accent.ring} bg-gradient-to-br ${app.accent.soft} via-white to-white p-6 flex flex-col`}>
      <div className="flex items-center gap-4 mb-4">
        <AppIcon app={app} size={60} />
        <div>
          <p className={`text-xs font-semibold uppercase tracking-widest ${app.accent.text}`}>{app.tagline}</p>
          <h3 className="text-xl font-black tracking-tight text-gray-900">{app.name}</h3>
        </div>
      </div>
      <p className="text-gray-600 leading-relaxed flex-1">{app.pitch}</p>
      <p className="text-gray-400 text-sm mt-3">{app.forWho}</p>
      <Link href={app.href} className={`mt-5 self-start inline-flex items-center gap-1.5 text-white font-bold px-5 py-2.5 rounded-full transition-colors ${app.accent.button}`}>
        Learn more <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export default function HubPage({ posts }: { posts: HubPost[] }) {
  const router = useRouter();
  const [isStandalone, setIsStandalone] = useState<boolean | null>(null);

  // Inside the installed app (PWA / native shell) the start page is the app itself.
  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true ||
      navigator.userAgent.includes('SonoBuddyApp');
    setIsStandalone(standalone);
    if (standalone) router.replace('/home');
  }, [router]);

  if (isStandalone === null || isStandalone) return <div className="min-h-screen bg-sono-dark" />;

  const reference = appById('reference');
  const prep = appById('prep');
  const journeys = [
    { Icon: GraduationCap, stage: 'In school or studying for boards', app: prep, line: 'Practice questions and mock exams for your ARDMS registry.' },
    { Icon: Stethoscope, stage: 'New grad or working sonographer', app: reference, line: 'Protocols, normal values and the Knobology Trainer, mid-scan.' },
    ...(LISTED_APPS.some((a) => a.id === 'ai') ? [{ Icon: ScanLine, stage: 'Learning to read images', app: appById('ai'), line: 'Upload a scan and get the structures labeled and explained.' }] : []),
  ];

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <SiteHeader />

      {/* Hero */}
      <section className="pt-28 pb-16 px-5 bg-gradient-to-b from-sky-50/70 to-white">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-sky-50 border border-sky-200 rounded-full px-4 py-1.5 mb-6">
            <Sparkles size={13} className="text-sky-500" />
            <span className="text-sky-600 text-xs font-semibold">Made by a sonographer, for sonographers</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-black tracking-tight leading-[1.07] [text-wrap:balance]">
            Tools for sonographers,<br />
            <span className="text-sky-500">from school to the scan&nbsp;room.</span>
          </h1>
          <p className="text-gray-500 text-lg leading-relaxed mt-5 max-w-xl mx-auto">
            Study for your registry, look things up mid-scan, and practice the machine: one family of apps that grows with you.
          </p>
        </div>
      </section>

      {/* The apps */}
      <section className="px-5 pb-16">
        <div className={`max-w-5xl mx-auto grid gap-5 ${LISTED_APPS.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          {LISTED_APPS.map((a) => <AppCard key={a.id} app={a} />)}
        </div>
      </section>

      {/* Where are you? */}
      <section className="py-16 px-5 bg-gray-50 border-y border-gray-100">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-sky-500 text-sm font-semibold uppercase tracking-widest mb-3">Where are you right now?</p>
          <h2 className="text-center text-3xl sm:text-4xl font-black tracking-tight mb-10">Pick the app for your stage.</h2>
          <div className={`grid gap-4 ${journeys.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {journeys.map(({ Icon, stage, app, line }) => (
              <Link key={stage} href={app.href} className="group bg-white rounded-2xl border border-gray-200 p-5 hover:shadow-md hover:border-gray-300 transition-all">
                <Icon size={22} className={app.accent.text} />
                <p className="font-bold text-gray-900 mt-3">{stage}</p>
                <p className="text-gray-500 text-sm mt-1">{line}</p>
                <p className={`text-sm font-semibold mt-3 inline-flex items-center gap-1 ${app.accent.text}`}>
                  {app.name} <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Showcase: SonoBuddy reference */}
      <section className="py-20 px-5">
        <div className="max-w-5xl mx-auto flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 text-center lg:text-left">
            <p className="text-sky-500 text-sm font-semibold uppercase tracking-widest mb-3">New in SonoBuddy</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-4">See how every image should look.</h2>
            <p className="text-gray-500 leading-relaxed mb-4">
              Every key image in every exam protocol now has a labeled guide: what must be on screen, the settings, where to measure and the mistakes to avoid.
            </p>
            <p className="text-gray-500 leading-relaxed mb-8">
              And the Knobology Trainer lets you practice depth, gain, TGC, spectral and color Doppler, calipers and more in hands-on lessons on a simulated machine.
            </p>
            <StoreBadges app={reference} />
          </div>
          <div className="flex-1 flex justify-center lg:justify-end"><PhoneMockup /></div>
        </div>
      </section>

      {/* From the blog */}
      {posts.length > 0 && (
        <section className="py-16 px-5 border-t border-gray-100">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-sky-500 text-sm font-semibold uppercase tracking-widest mb-2">Learn</p>
                <h2 className="text-3xl font-black tracking-tight">From the blog</h2>
              </div>
              <Link href="/blog" className="text-sm font-semibold text-sky-600 hover:underline inline-flex items-center gap-1">All articles <ArrowRight size={14} /></Link>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {posts.map((p) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} className="rounded-2xl border border-gray-200 p-5 hover:shadow-md hover:border-gray-300 transition-all">
                  <BookOpen size={18} className="text-sky-500" />
                  <p className="font-bold text-gray-900 mt-3 leading-snug">{p.title}</p>
                  <p className="text-gray-500 text-sm mt-2 line-clamp-3">{p.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trust */}
      <section className="py-14 px-5 bg-gray-50 border-t border-gray-100">
        <div className="max-w-4xl mx-auto text-center">
          <ShieldCheck size={26} className="text-emerald-500 mx-auto" />
          <h2 className="text-2xl font-black tracking-tight mt-3">Built on published guidelines</h2>
          <p className="text-gray-500 mt-2 max-w-2xl mx-auto">
            Reference values and criteria follow published guidance from organizations such as the SRU, ACR, ASE, AIUM and SVS, with sources cited in the app. Reference and study tools only; always follow your department&apos;s protocol.
          </p>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
