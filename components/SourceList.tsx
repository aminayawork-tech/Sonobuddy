import Link from 'next/link';
import { BookOpen, ExternalLink } from 'lucide-react';
import { citationsFor, type CitedKind } from '@/data/sources';

/**
 * "Sources" block shown on every measurement, protocol, calculator and
 * pathology: the guidelines/papers the content is based on, each linked,
 * plus a Radiopaedia link for further reading. Links open outside the app.
 */
export default function SourceList({
  kind, id, category, name, className = '',
}: { kind: CitedKind; id: string; category: string; name: string; className?: string }) {
  const { sources, furtherReading } = citationsFor(kind, id, category, name);
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-3 ${className}`}>
      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.1em] mb-2 flex items-center gap-1.5">
        <BookOpen className="w-3 h-3" /> Sources
      </p>
      <ul className="space-y-2">
        {sources.map((s) => (
          <li key={s.url}>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block text-[12px] leading-snug"
            >
              <span className="font-semibold text-sono-blue group-active:underline">{s.label}</span>
              <ExternalLink className="inline w-3 h-3 ml-1 -mt-0.5 text-sono-blue" />
              <span className="block text-slate-500 mt-0.5">{s.citation}</span>
            </a>
          </li>
        ))}
        <li>
          <a href={furtherReading.url} target="_blank" rel="noopener noreferrer" className="text-[12px] text-slate-600">
            Further reading: <span className="text-sono-blue font-medium">{furtherReading.label}</span>
            <ExternalLink className="inline w-3 h-3 ml-1 -mt-0.5 text-sono-blue" />
          </a>
        </li>
      </ul>
      <Link href="/sources" className="inline-block mt-2.5 text-[11px] font-semibold text-slate-500 underline underline-offset-2">
        All sources &amp; medical disclaimer
      </Link>
    </div>
  );
}

/** Small "Sources" pill for page headers, linking to the full list. */
export function SourcesLink() {
  return (
    <Link
      href="/sources"
      className="shrink-0 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-600 active:bg-slate-50"
    >
      <BookOpen className="w-3.5 h-3.5 text-sono-blue" /> Sources
    </Link>
  );
}
