'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { DEFAULT_TOPICS, SpecialtyGrid, TopicList } from '@/components/onboarding/OnboardingV2';
import { getSpecialties, setSpecialties, syncListWithSpecialties, type Specialty } from '@/lib/workspace';
import { chooseTopics, getTopics } from '@/lib/notify';
import type { PushTopic } from '@/lib/pushTopics';
import { recordEvent } from '@/lib/tap-tracking';

export type WorkspaceSettingsMode = 'specialties' | 'notifications';

/** Menu → My specialties / Notifications. Same choices as onboarding. */
export default function WorkspaceSettings({ mode, onClose }: { mode: WorkspaceSettingsMode; onClose: () => void }) {
  const [picked, setPicked] = useState<Specialty[]>(() => getSpecialties());
  const [on, setOn] = useState<string[]>(() => { const t = getTopics(); return t === 'off' ? [] : t ?? DEFAULT_TOPICS; });
  const toggleSpec = (s: Specialty) => setPicked(picked.includes(s) ? picked.filter((x) => x !== s) : [...picked, s]);
  const toggleTopic = (id: string) => setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);

  function save() {
    if (mode === 'specialties') {
      setSpecialties(picked);
      syncListWithSpecialties();
      recordEvent('workspace:specialties-saved');
    } else {
      void chooseTopics(on.length ? (on as PushTopic[]) : 'off');
      recordEvent(on.length ? 'workspace:notifications-on' : 'workspace:notifications-off');
    }
    onClose();
  }

  return (
    <div className="menu-in fixed inset-0 z-50 bg-sono-dark flex flex-col">
      <header className="flex items-center justify-between px-5 pt-14 pb-4 shrink-0">
        <h2 className="text-[24px] font-black tracking-tight text-slate-900">{mode === 'specialties' ? 'My specialties' : 'Notifications'}</h2>
        <button onClick={onClose} aria-label="Close" className="w-10 h-10 -mr-2 flex items-center justify-center rounded-xl text-slate-500"><X size={22} /></button>
      </header>
      <div className="flex-1 overflow-y-auto px-5 pb-4">
        {mode === 'specialties' ? (
          <>
            <p className="text-[14px] text-slate-500 mb-4">Pick all that apply. &ldquo;My specialty&rdquo; on the home screen shows these first.</p>
            <SpecialtyGrid picked={picked} toggle={toggleSpec} />
          </>
        ) : (
          <>
            <p className="text-[14px] text-slate-500 mb-4">Pick what&apos;s worth a notification. Never more than one a day. Turn everything off to stop them.</p>
            <TopicList picked={getSpecialties()} on={on} toggle={toggleTopic} />
          </>
        )}
      </div>
      <div className="px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)] shrink-0">
        <button onClick={save} className="w-full rounded-full bg-slate-900 text-white font-bold py-4 text-[16px] active:scale-[0.98] transition-transform">Save</button>
      </div>
    </div>
  );
}
