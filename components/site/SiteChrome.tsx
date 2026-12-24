'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X } from 'lucide-react';
import { LISTED_APPS, type FamilyApp } from '@/lib/apps';

/* Shared header, footer and store badges for the sonobuddy.com hub pages. */

/** "Buddy" takes the brand color of the section: Prep green, SonoBuddy AI purple, SonoBuddy blue elsewhere. */
function buddyColor(path: string): string {
  if (path === '/prep' || path.startsWith('/prep/')) return 'text-[#3ABC83]';
  if (path === '/ai' || path.startsWith('/ai/')) return 'text-[#7C3AED]';
  return 'text-sky-500';
}

export function Logo({ size = 'base' }: { size?: 'base' | 'lg' }) {
  const path = usePathname() ?? '/';
  return (
    <span className={size === 'lg' ? 'text-2xl font-black tracking-tight' : 'text-xl font-black tracking-tight'}>
      <span className="text-gray-900">Sono</span><span className={buddyColor(path)}>Buddy</span>
    </span>
  );
}

export function AppIcon({ app, size = 48 }: { app: FamilyApp; size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={app.icon} alt={`${app.name} app icon`} width={size} height={size}
      className="rounded-[22%] ring-1 ring-slate-900/[0.06] bg-white shadow-sm shrink-0" style={{ width: size, height: size }} />
  );
}

export function AppStoreBadge({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="inline-flex items-center gap-2.5 bg-black hover:bg-gray-800 text-white px-5 py-3 rounded-xl transition-colors">
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white shrink-0" aria-hidden>
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98l-.09.06c-.22.14-2.19 1.28-2.17 3.81.03 3.02 2.65 4.03 2.68 4.04l-.06.17zM13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
      </svg>
      <span className="text-left">
        <span className="block text-[10px] text-gray-300 leading-none mb-0.5">Download on the</span>
        <span className="block text-[15px] font-semibold leading-none">App Store</span>
      </span>
    </a>
  );
}

export function PlayBadge({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="inline-flex items-center gap-2.5 bg-black hover:bg-gray-800 text-white px-5 py-3 rounded-xl transition-colors">
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden>
        <path fill="#00D2FF" d="M3.6 1.8a1.5 1.5 0 0 0-.5 1.15v18.1c0 .46.18.87.5 1.15l.06.06 10.14-10.14v-.24L3.66 1.74l-.06.06z" />
        <path fill="#FFCE00" d="M17.2 15.5l-3.4-3.4v-.24l3.4-3.4.08.05 4.02 2.29c1.15.65 1.15 1.72 0 2.37l-4.02 2.28-.08.05z" />
        <path fill="#FF3A44" d="M17.28 15.45L13.8 11.98 3.6 22.2c.38.4 1 .45 1.71.05l11.97-6.8z" />
        <path fill="#00C853" d="M17.28 8.51L5.31 1.72C4.6 1.31 3.98 1.36 3.6 1.76l10.2 10.22 3.48-3.47z" />
      </svg>
      <span className="text-left">
        <span className="block text-[10px] text-gray-300 leading-none mb-0.5">Get it on</span>
        <span className="block text-[15px] font-semibold leading-none">Google Play</span>
      </span>
    </a>
  );
}

export function StoreBadges({ app, center = false }: { app: FamilyApp; center?: boolean }) {
  return (
    <div className={`flex flex-col sm:flex-row items-center gap-3 ${center ? 'justify-center' : 'justify-center lg:justify-start'}`}>
      {app.appStore && <AppStoreBadge href={app.appStore} />}
      {app.playStore && <PlayBadge href={app.playStore} />}
    </div>
  );
}

export function SiteHeader() {
  const [appsOpen, setAppsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setAppsOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
        <Link href="/" aria-label="SonoBuddy home"><Logo /></Link>

        <nav className="hidden sm:flex items-center gap-6 text-sm">
          <div className="relative" ref={menuRef}>
            <button onClick={() => setAppsOpen((v) => !v)} aria-expanded={appsOpen} className="flex items-center gap-1 text-gray-600 hover:text-gray-900">
              Apps <ChevronDown size={15} className={`transition-transform ${appsOpen ? 'rotate-180' : ''}`} />
            </button>
            {appsOpen && (
              <div className="absolute right-0 mt-3 w-80 rounded-2xl border border-gray-100 bg-white shadow-xl p-2">
                {LISTED_APPS.map((a) => (
                  <Link key={a.id} href={a.href} onClick={() => setAppsOpen(false)} className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-gray-50">
                    <AppIcon app={a} size={40} />
                    <span>
                      <span className="block font-semibold text-gray-900">{a.name}</span>
                      <span className="block text-xs text-gray-500">{a.tagline}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <Link href="/blog" className="text-gray-600 hover:text-gray-900">Blog</Link>
          <Link href="/support" className="text-gray-600 hover:text-gray-900">Support</Link>
        </nav>

        <button className="sm:hidden p-2 -mr-2 text-gray-700" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} onClick={() => setMobileOpen((v) => !v)}>
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {mobileOpen && (
        <div className="sm:hidden border-t border-gray-100 bg-white px-5 py-3 space-y-1">
          {LISTED_APPS.map((a) => (
            <Link key={a.id} href={a.href} onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-xl py-2">
              <AppIcon app={a} size={36} />
              <span>
                <span className="block font-semibold text-gray-900 text-[15px]">{a.name}</span>
                <span className="block text-xs text-gray-500">{a.tagline}</span>
              </span>
            </Link>
          ))}
          <div className="flex gap-5 pt-2 text-[15px]">
            <Link href="/blog" className="text-gray-700">Blog</Link>
            <Link href="/support" className="text-gray-700">Support</Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-gray-100 py-10 px-5 bg-white">
      <div className="max-w-5xl mx-auto grid gap-8 sm:grid-cols-3">
        <div>
          <Logo />
          <p className="text-gray-500 text-sm mt-2 max-w-xs">Tools for sonographers, from school to the scan room. Made by a sonographer.</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">Apps</p>
          <ul className="space-y-2 text-sm">
            {LISTED_APPS.map((a) => <li key={a.id}><Link href={a.href} className="text-gray-600 hover:text-gray-900">{a.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">More</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/blog" className="text-gray-600 hover:text-gray-900">Blog</Link></li>
            <li><Link href="/support" className="text-gray-600 hover:text-gray-900">Support</Link></li>
            <li><Link href="/privacy" className="text-gray-600 hover:text-gray-900">Privacy (SonoBuddy)</Link></li>
            <li><Link href="/prep/privacy" className="text-gray-600 hover:text-gray-900">Privacy (Registry Prep)</Link></li>
            <li><a href="mailto:hello@sonobuddy.com" className="text-gray-600 hover:text-gray-900">Contact</a></li>
          </ul>
        </div>
      </div>
      <p className="max-w-5xl mx-auto text-gray-400 text-xs mt-8">© {new Date().getFullYear()} SonoBuddy. Reference and study tools; not a substitute for clinical judgment.</p>
    </footer>
  );
}
