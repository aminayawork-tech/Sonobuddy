'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { appById } from '@/lib/apps';

const app = appById('prep');

export default function OpenPrep() {
  // Which store to put first; both stay visible.
  const [os, setOs] = useState<'ios' | 'android' | 'other'>('other');
  useEffect(() => {
    const ua = navigator.userAgent;
    setOs(/iPhone|iPad|iPod/i.test(ua) ? 'ios' : /Android/i.test(ua) ? 'android' : 'other');
  }, []);

  const apple = (
    <a key="ios" href={app.appStore ?? "/prep/"} className="flex items-center justify-center rounded-2xl bg-slate-900 text-white font-bold text-[16px] py-3.5 px-5 hover:bg-slate-800">
      Download on the App Store
    </a>
  );
  const google = (
    <a key="android" href={app.playStore ?? "/prep/"} className="flex items-center justify-center rounded-2xl bg-slate-900 text-white font-bold text-[16px] py-3.5 px-5 hover:bg-slate-800">
      Get it on Google Play
    </a>
  );

  return (
    <main className="min-h-screen bg-[#F3F5F8] flex items-start justify-center px-4 pt-[12vh] pb-12">
      <div className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 p-7 text-center">
        <Image src={app.icon} alt="" width={72} height={72} className="mx-auto rounded-[18px]" />
        <h1 className="text-[22px] font-black text-slate-900 mt-4 [text-wrap:balance]">Open SonoBuddy Registry Prep</h1>
        <p className="text-[15px] text-slate-600 mt-2 leading-relaxed">
          Already have the app? Open it to pick up where you left off. New here? Download it free and do today’s Quick 10.
        </p>
        <div className="flex flex-col gap-2.5 mt-6">{os === 'android' ? [google, apple] : [apple, google]}</div>
        <a href="/prep/" className="inline-block mt-5 text-[14px] font-semibold text-emerald-700 hover:underline">Learn more about Registry Prep</a>
      </div>
    </main>
  );
}
