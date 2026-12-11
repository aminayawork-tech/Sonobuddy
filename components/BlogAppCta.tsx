'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { recordEvent } from '@/lib/tap-tracking';
import { sonobuddyCta, type BlogCta } from '@/lib/blogCta';
import AppStoreBadge from '@/components/AppStoreBadge';
import GooglePlayBadge from '@/components/GooglePlayBadge';

type Device = 'ios' | 'android' | 'desktop';
const ACCENT = {
  sky: { text: 'text-sky-600', name: 'text-sky-500', btn: 'bg-sky-500 hover:bg-sky-600', border: 'border-sky-100', bg: 'from-sky-50 to-white' },
  emerald: { text: 'text-emerald-600', name: 'text-emerald-600', btn: 'bg-emerald-600 hover:bg-emerald-700', border: 'border-emerald-100', bg: 'from-emerald-50 to-white' },
  violet: { text: 'text-violet-600', name: 'text-violet-600', btn: 'bg-violet-600 hover:bg-violet-700', border: 'border-violet-100', bg: 'from-violet-50 to-white' },
};

function detect(): Device {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

/** The app to show this reader: falls back to SonoBuddy where the picked app isn't on their store. */
function useCta(cta: BlogCta): { c: BlogCta; device: Device } {
  const [device, setDevice] = useState<Device>('desktop');
  useEffect(() => { setDevice(detect()); }, []);
  const c = device === 'android' && !cta.androidUrl ? sonobuddyCta() : cta;
  return { c, device };
}

function storeUrl(c: BlogCta, device: Device, placement: string): string {
  if (device === 'android' && c.androidUrl) {
    const ref = encodeURIComponent(`utm_source=sonobuddy_blog&utm_medium=article&utm_campaign=${placement}`);
    return `${c.androidUrl}&referrer=${ref}`;
  }
  return c.iosUrl;
}

/** Card inside the article (after the first section) and at the end. */
export function BlogCtaCard({ cta, placement, slug }: { cta: BlogCta; placement: 'inline' | 'end'; slug: string }) {
  const { c, device } = useCta(cta);
  const a = ACCENT[c.accent];
  const click = () => recordEvent(`blog-cta:click:${placement}:${c.app}`);
  useEffect(() => { recordEvent(`blog-cta:shown:${placement}:${c.app}`); }, [placement, c.app]);
  return (
    <aside className={`not-prose my-10 rounded-2xl border ${a.border} bg-gradient-to-br ${a.bg} p-5 sm:p-6`} data-article={slug}>
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.icon} alt="" width={56} height={56} className="w-14 h-14 rounded-2xl shadow-md ring-1 ring-slate-900/[0.06] bg-white shrink-0" />
        <div className="min-w-0">
          <p className={`text-[11px] font-bold uppercase tracking-[0.14em] ${a.text} mb-1`}>{c.eyebrow}</p>
          <p className="text-[19px] font-black tracking-tight text-gray-900 leading-snug">{c.headline}</p>
          <p className="text-[14px] text-gray-500 leading-relaxed mt-1">{c.body}</p>
        </div>
      </div>
      {device === 'desktop' ? (
        c.androidUrl ? (
          <div className="flex flex-wrap items-center gap-3 mt-4" onClick={click}>
            {c.app === 'sonobuddy' ? (<><AppStoreBadge /><GooglePlayBadge /></>) : (
              <>
                <a href={c.iosUrl} target="_blank" rel="noopener" className={`inline-flex items-center rounded-full ${a.btn} text-white font-bold text-[14px] px-5 py-2.5`}>App Store</a>
                <a href={storeUrl(c, 'android', placement)} target="_blank" rel="noopener" className="inline-flex items-center rounded-full bg-gray-900 hover:bg-gray-800 text-white font-bold text-[14px] px-5 py-2.5">Google Play</a>
              </>
            )}
          </div>
        ) : (
          <a href={c.iosUrl} target="_blank" rel="noopener" onClick={click} className={`mt-4 inline-flex items-center rounded-full ${a.btn} text-white font-bold text-[14px] px-5 py-2.5`}>{c.button} on the App Store</a>
        )
      ) : (
        <a href={storeUrl(c, device, placement)} target="_blank" rel="noopener" onClick={click}
          className={`mt-4 flex w-full items-center justify-center rounded-2xl ${a.btn} text-white font-bold text-[16px] py-3.5`}>
          {c.app === 'sonopass' ? c.button : <>{c.button}, it&apos;s free to try</>}
        </a>
      )}
    </aside>
  );
}

/**
 * Bar pinned to the bottom of the screen on phones once the reader is a
 * little way in. Skipped in iPhone Safari, which shows Apple's own Smart App
 * Banner at the top instead (set in the page metadata). Hidden for the rest
 * of the visit when closed.
 */
export function BlogStickyBar({ cta }: { cta: BlogCta }) {
  const { c, device } = useCta(cta);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (device === 'desktop') return;
    const ua = navigator.userAgent;
    const iosSafari = device === 'ios' && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|Instagram|FBAN|FBAV|TikTok|BytedanceWebview|musical_ly|GSA/.test(ua);
    if (iosSafari) return;
    try { if (sessionStorage.getItem('sb_blog_bar_closed') === '1') return; } catch { /* storage blocked */ }
    const onScroll = () => {
      const doc = document.documentElement;
      if ((window.scrollY + window.innerHeight) / doc.scrollHeight > 0.25) {
        setShow(true);
        window.removeEventListener('scroll', onScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [device]);
  useEffect(() => { if (show) recordEvent(`blog-cta:shown:sticky:${c.app}`); }, [show, c.app]);
  if (!show) return null;
  const a = ACCENT[c.accent];
  const close = () => {
    try { sessionStorage.setItem('sb_blog_bar_closed', '1'); } catch { /* storage blocked */ }
    recordEvent(`blog-cta:close:sticky:${c.app}`);
    setShow(false);
  };
  return (
    <div className="result-in fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t border-gray-200 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.25)]" style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}>
      <div className="max-w-3xl mx-auto px-4 pt-2.5 flex items-center gap-3">
        <button type="button" onClick={close} aria-label="Close" className="p-1 -ml-1 text-gray-400"><X size={16} /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.icon} alt="" width={40} height={40} className="w-10 h-10 rounded-xl ring-1 ring-slate-900/[0.06] bg-white shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-black tracking-tight leading-tight truncate">
            <span className="text-gray-900">{c.name[0]}</span><span className={a.name}>{c.name[1]}</span>
          </p>
          <p className="text-[12px] text-gray-500 leading-tight truncate">{c.headline}</p>
        </div>
        <a href={storeUrl(c, device, 'sticky')} target="_blank" rel="noopener" onClick={() => recordEvent(`blog-cta:click:sticky:${c.app}`)}
          className={`shrink-0 rounded-full ${a.btn} text-white font-bold text-[14px] px-4 py-2`}>
          Get
        </a>
      </div>
    </div>
  );
}
