import Link from 'next/link';
import { BookOpen, ExternalLink } from 'lucide-react';
import { allSources } from '@/data/sources';

export const metadata = {
  title: 'Sources & Medical Disclaimer | SonoBuddy',
  description: 'The published guidelines and studies behind SonoBuddy’s measurements, protocols, calculators and pathology references.',
};

export default function SourcesPage() {
  const sources = allSources();
  return (
    <div className="min-h-screen pb-nav">
      <div className="px-4 pt-12 pb-4">
        <Link href="/home" className="inline-flex items-center gap-1 text-sono-blue text-sm mb-3">← Home</Link>
        <h1 className="text-xl font-black tracking-tight text-slate-900 mb-2 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-sono-blue" /> Sources &amp; Disclaimer
        </h1>
        <p className="text-[14px] text-slate-600 leading-relaxed">
          SonoBuddy’s measurements, protocols, calculators and pathology notes are based on the published
          guidelines and studies below. Each item in the app lists its own sources at the bottom of its card.
        </p>
      </div>

      <div className="px-4 space-y-4">
        <div className="card p-4 border border-amber-200 bg-amber-50">
          <p className="text-[10px] font-bold text-amber-700 uppercase tracking-[0.1em] mb-1.5">Medical disclaimer</p>
          <p className="text-[13px] text-amber-900 leading-relaxed">
            SonoBuddy is an educational reference for trained sonographers and students. It is not medical advice and
            does not diagnose any condition. Normal ranges vary between guidelines, populations and equipment, and
            guidelines change over time. Always follow your department’s protocols, and leave interpretation and
            clinical decisions to the interpreting physician and ordering provider.
          </p>
        </div>

        <ul className="space-y-2">
          {sources.map((s) => (
            <li key={s.url} className="card p-3.5">
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="block">
                <span className="text-[14px] font-semibold text-sono-blue">{s.label}</span>
                <ExternalLink className="inline w-3.5 h-3.5 ml-1 -mt-0.5 text-sono-blue" />
                <span className="block text-[12px] text-slate-500 leading-snug mt-1">{s.citation}</span>
              </a>
            </li>
          ))}
        </ul>

        <p className="text-[12px] text-slate-500 leading-relaxed pb-4">
          Further reading links go to Radiopaedia (radiopaedia.org), a peer-reviewed, open-access radiology reference.
          Spotted something out of date? Email{' '}
          <a href="mailto:hello@sonobuddy.com" className="text-sono-blue">hello@sonobuddy.com</a>.
        </p>
      </div>
    </div>
  );
}
