'use client';

import { useState } from 'react';
import OnboardingV2 from '@/components/onboarding/OnboardingV2';
import { Screen5 } from '@/components/Onboarding';

/** Preview of onboarding v2 for review. Nothing here is saved. */
export default function OnboardingPreview() {
  const [run, setRun] = useState(0);
  const [done, setDone] = useState<string | null>(null);
  if (done) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-sm text-slate-600 whitespace-pre-line">{done}</p>
        <button onClick={() => { setDone(null); setRun(run + 1); }} className="rounded-full bg-slate-900 text-white px-5 py-2 text-sm font-semibold">Start again</button>
      </div>
    );
  }
  return (
    <OnboardingV2
      key={run}
      offer={(onSkip) => (
        <Screen5 onPurchase={() => {}} onDiscountPurchase={() => {}} purchaseError={null} onClearError={() => {}} onSkip={onSkip} />
      )}
      onDone={(r) => setDone(`Specialties: ${r.specialties.join(', ') || 'none'}\nNotifications: ${r.notify?.join(', ') ?? 'not now'}\nQuick Access: ${r.quick.map((q) => q.label).join(', ')}`)}
    />
  );
}
