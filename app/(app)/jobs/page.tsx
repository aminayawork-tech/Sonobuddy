'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Briefcase, MapPin, Clock, DollarSign, Search, X, ChevronRight, ChevronLeft } from 'lucide-react';
import ProBadge from '@/components/ProBadge';
import ProUpsellCard from '@/components/ProUpsellCard';
import type { Job } from '@/lib/jobs';
import { usePremium } from '@/hooks/usePremium';
import PaywallModal from '@/components/PaywallModal';
import { isJobDay } from '@/lib/tips';
import { getJobLocation } from '@/lib/notify';
import { fetchJobs, findSavedJob, peekJobs } from '@/lib/jobsCache';
import { recordEvent } from '@/lib/tap-tracking';
import { getSpecialties } from '@/lib/workspace';
import { JOB_SPECIALTIES, JOB_TYPES, SPECIALTY_LABEL, TYPE_LABEL, jobSpecialtyFor, tagsFor } from '@/lib/jobTags';

const API_BASE = 'https://www.sonobuddy.com';

// Preview a different job feed: open /jobs?source=mix once and it sticks for
// the browsing session (the page rewrites its URL as you search, so the flag
// can't live in the URL alone).
const SOURCE_KEY = 'sb_jobs_source';
function jobsSourceParam(): string {
  if (typeof window === 'undefined') return '';
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('source');
    if (fromUrl === 'mix' || fromUrl === 'jsearch' || fromUrl === 'adzuna') sessionStorage.setItem(SOURCE_KEY, fromUrl);
    const s = sessionStorage.getItem(SOURCE_KEY);
    return s ? `source=${s}` : '';
  } catch {
    return '';
  }
}
const withSource = (path: string) => {
  const p = jobsSourceParam();
  return p ? `${path}${path.includes('?') ? '&' : '?'}${p}` : path;
};

// Adzuna's location text is always the full state name ("New York", never
// "NY"), but people naturally search by abbreviation — and the debounced
// location-scoped search (which does understand "NY") only kicks in ~500ms
// after typing, so without this the instant client-side filter shows
// nothing for that gap. A bare two-letter query is otherwise too ambiguous
// to substring-match, so this only fires on an exact abbreviation match.
const STATE_ABBREVIATIONS: Record<string, string> = {
  al: 'alabama', ak: 'alaska', az: 'arizona', ar: 'arkansas', ca: 'california',
  co: 'colorado', ct: 'connecticut', de: 'delaware', dc: 'district of columbia',
  fl: 'florida', ga: 'georgia', hi: 'hawaii', id: 'idaho', il: 'illinois',
  in: 'indiana', ia: 'iowa', ks: 'kansas', ky: 'kentucky', la: 'louisiana',
  me: 'maine', md: 'maryland', ma: 'massachusetts', mi: 'michigan', mn: 'minnesota',
  ms: 'mississippi', mo: 'missouri', mt: 'montana', ne: 'nebraska', nv: 'nevada',
  nh: 'new hampshire', nj: 'new jersey', nm: 'new mexico', ny: 'new york',
  nc: 'north carolina', nd: 'north dakota', oh: 'ohio', ok: 'oklahoma', or: 'oregon',
  pa: 'pennsylvania', ri: 'rhode island', sc: 'south carolina', sd: 'south dakota',
  tn: 'tennessee', tx: 'texas', ut: 'utah', vt: 'vermont', va: 'virginia',
  wa: 'washington', wv: 'west virginia', wi: 'wisconsin', wy: 'wyoming',
};

function matchesLocation(location: string, query: string): boolean {
  const loc = location.toLowerCase();
  if (loc.includes(query)) return true;
  // "newyork" should still find "New York".
  const squash = (t: string) => t.replace(/[\s.,-]+/g, '');
  if (query.length > 3 && squash(loc).includes(squash(query))) return true;
  const expanded = STATE_ABBREVIATIONS[query];
  return expanded ? loc.includes(expanded) : false;
}

function formatRelative(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? '1 month ago' : `${months} months ago`;
}

function formatSalary(min: number | null, max: number | null, estimated: boolean): string | null {
  // Adzuna sometimes sends a 0 for one side of the range rather than
  // omitting it — treat that the same as missing, not a real $0 salary.
  const lo = min || null;
  const hi = max || null;
  if (!lo && !hi) return null;
  const fmt = (n: number) => `$${Math.round(n / 1000)}k`;
  const prefix = estimated ? 'Est. ' : '';
  if (lo && hi && lo !== hi) return `${prefix}${fmt(lo)}–${fmt(hi)}/yr`;
  return `${prefix}${fmt(lo ?? hi!)}/yr`;
}

/* ── Filters ──────────────────────────────────────────────────────────────
   Kept for the browsing session so they survive opening a job and coming
   back. The first visit starts on the specialty chosen in "My specialty". */
// One choice at a time ("Echo" or "PRN"), so a combination can't leave a
// near-empty list. A chip only shows when it has at least MIN_JOBS openings
// in the current results.
interface Filters { pick: string | null; fromProfile?: boolean }
const FILTER_KEY = 'sb_jobs_filter';
const MIN_JOBS = 3;
function loadFilters(): Filters {
  try {
    const raw = sessionStorage.getItem(FILTER_KEY);
    if (raw) return JSON.parse(raw) as Filters;
  } catch { /* storage blocked */ }
  const spec = jobSpecialtyFor(getSpecialties());
  return { pick: spec ? `spec:${spec}` : null, fromProfile: !!spec };
}
function saveFilters(f: Filters) {
  try { sessionStorage.setItem(FILTER_KEY, JSON.stringify(f)); } catch { /* storage blocked */ }
}
const FILTER_OPTIONS: { id: string; label: string; test: (j: Job) => boolean }[] = [
  ...JOB_SPECIALTIES.map((x) => ({ id: `spec:${x.id}`, label: x.label, test: (j: Job) => tagsFor(j).specialties.includes(x.id) })),
  ...JOB_TYPES.map((x) => ({ id: `type:${x.id}`, label: x.label, test: (j: Job) => tagsFor(j).types.includes(x.id) })),
];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors ${
        on ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 active:bg-slate-50'
      }`}
    >
      {children}
    </button>
  );
}

/** Specialty, job type and credential badges read from the listing. */
function JobBadges({ job, size = 'sm' }: { job: Job; size?: 'sm' | 'md' }) {
  const t = tagsFor(job);
  const cls = size === 'md' ? 'text-[11px] px-2.5 py-1' : 'text-[10px] px-2 py-0.5';
  return (
    <div className="flex flex-wrap gap-1.5">
      {t.specialties.map((x) => (
        <span key={x} className={`${cls} rounded-full font-bold bg-sky-50 text-sky-700`}>{SPECIALTY_LABEL[x]}</span>
      ))}
      {t.types.map((x) => (
        <span key={x} className={`${cls} rounded-full font-semibold bg-slate-100 text-slate-600`}>{TYPE_LABEL[x]}</span>
      ))}
      {t.credentials.map((c) => (
        <span key={c} title={`${c} is mentioned in this listing`} className={`${cls} rounded-full font-bold border border-violet-200 text-violet-700 bg-white`}>{c}</span>
      ))}
    </div>
  );
}

/* ── Route shell — reads ?id= to decide list vs detail ────────────────────── */
function JobsRouter() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  if (id) return <JobDetail id={id} />;
  return <JobList />;
}

export default function JobsPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <JobsRouter />
    </Suspense>
  );
}

/* ── Job list — every listing requires premium to open; title, location,
   salary, and a description teaser stay visible to everyone as the preview.
   Tapping always opens the detail view first — applying externally is a
   separate, explicit action from there, not an immediate redirect. One job
   a day (whichever the home screen features) is free for everyone. ────────── */
function JobList() {
  const searchParams = useSearchParams();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState(false);
  // Initialized from the URL so the search survives navigating into a job's
  // detail view and back — otherwise every "back" tap silently cleared it.
  // Starts from ?q=, else the city/ZIP saved for job alerts, so people see
  // openings near them first.
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  useEffect(() => {
    if (searchParams.get('q') === null) { const loc = getJobLocation(); if (loc) { setQuery(loc); setDebouncedQuery(loc); } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [debouncedQuery, setDebouncedQuery] = useState(query.trim());
  // Extra results from a location-scoped search, tagged with the query they
  // belong to so results for a half-typed word ("new yo") never show for the
  // finished one.
  const [locationJobs, setLocationJobs] = useState<{ q: string; jobs: Job[] } | null>(null);
  const router = useRouter();
  const { isPremium } = usePremium();
  const [filters, setFilters] = useState<Filters>({ pick: null });
  useEffect(() => { setFilters(loadFilters()); }, []);
  const update = (f: Filters, event: string) => { setFilters(f); saveFilters(f); recordEvent(`jobs:filter:${event}`); };

  // Which job is free today — only meaningful on a job day, since that's the
  // only day the home screen actually features one. Kept out of the static
  // HTML (set after mount) for the same reason as every other date-dependent
  // value in this app: the build-time date and the viewer's date differ.
  const [freeJobId, setFreeJobId] = useState<string | null>(null);
  useEffect(() => {
    setFreeJobId(isJobDay() ? 'pending' : null);
  }, []);

  // One fetch of the nationwide list — the instant part of search (title,
  // description, location text) runs client-side against it below.
  // The saved copy shows instantly; the network refreshes it quietly.
  useEffect(() => {
    const show = (list: Job[]) => {
      setJobs(list);
      setFreeJobId((prev) => (prev === 'pending' && list[0] ? list[0].id : prev === 'pending' ? null : prev));
    };
    const saved = peekJobs();
    if (saved) show(saved);
    fetchJobs(withSource(`${API_BASE}/api/jobs/`))
      .then(show)
      .catch(() => { if (!saved) setError(true); });
  }, []);

  // Debounce before hitting the network or touching the URL, and persist
  // the settled query in ?q= so it's still there if the user taps into a
  // job and comes back.
  const settle = (q: string) => {
    const trimmed = q.trim();
    setDebouncedQuery(trimmed);
    // History only, not a router navigation: in the iPhone app a navigation
    // could re-render the page mid-typing.
    try { window.history.replaceState(window.history.state, '', `/jobs/${trimmed ? `?q=${encodeURIComponent(trimmed)}` : ''}`); } catch { /* ignore */ }
  };
  useEffect(() => {
    const id = setTimeout(() => settle(query), 400);
    return () => clearTimeout(id);
  }, [query]);

  // High-volume metros (NYC, Florida, etc.) have more sonographer postings
  // than fit in the nationwide list's top-25-per-phrase cap, so a city/state
  // search needs its own Adzuna query to actually find them — the client
  // filter below only catches whatever happened to already be in that
  // capped sample. Returns an empty list (not an error) for non-place text
  // like "bonus", which is expected — the keyword filter covers that case.
  useEffect(() => {
    if (!debouncedQuery) {
      setLocationJobs(null);
      return;
    }
    let cancelled = false;
    const q = debouncedQuery.toLowerCase();
    const saved = peekJobs(q);
    if (saved) setLocationJobs({ q, jobs: saved });
    fetchJobs(withSource(`${API_BASE}/api/jobs/?location=${encodeURIComponent(debouncedQuery)}`), q)
      .then((jobs) => { if (!cancelled) setLocationJobs({ q, jobs }); })
      .catch(() => { if (!cancelled && !saved) setLocationJobs({ q, jobs: [] }); });
    return () => { cancelled = true; };
  }, [debouncedQuery]);

  const trimmedQuery = query.trim().toLowerCase();
  // True from the first keystroke until this query's location results are in.
  const searching = !!trimmedQuery && (!locationJobs || locationJobs.q !== trimmedQuery);
  const visibleJobs = !trimmedQuery
    ? jobs
    : (() => {
        const byId = new Map<string, Job>();
        for (const j of jobs ?? []) {
          if (
            j.title.toLowerCase().includes(trimmedQuery) ||
            j.description.toLowerCase().includes(trimmedQuery) ||
            matchesLocation(j.location, trimmedQuery)
          ) {
            byId.set(j.id, j);
          }
        }
        // Location results only for this exact query. The provider matches
        // loosely ("new yo" returned Maryland), so keep the ones whose place
        // matches when there are any; a ZIP code keeps them all.
        if (locationJobs && locationJobs.q === trimmedQuery) {
          const near = locationJobs.jobs.filter((j) => matchesLocation(j.location, trimmedQuery));
          const keep = /^\d{5}$/.test(trimmedQuery) || near.length === 0 ? locationJobs.jobs : near;
          for (const j of keep) byId.set(j.id, j);
        }
        return Array.from(byId.values()).sort((a, b) => (a.created < b.created ? 1 : -1));
      })();
  // Chips worth showing for these results (plus the chosen one, so it can be turned off).
  const counts = new Map(FILTER_OPTIONS.map((o) => [o.id, (visibleJobs ?? []).filter(o.test).length]));
  // The My specialty default only applies when it has enough openings.
  const pick = filters.fromProfile && (counts.get(filters.pick ?? '') ?? 0) < MIN_JOBS ? null : filters.pick;
  const chips = FILTER_OPTIONS.filter((o) => (counts.get(o.id) ?? 0) >= MIN_JOBS || o.id === pick);
  const option = FILTER_OPTIONS.find((o) => o.id === pick);
  const filteredJobs = visibleJobs && option ? visibleJobs.filter(option.test) : visibleJobs;

  return (
    <div className="min-h-screen bg-white pb-nav">
      <div className="bg-white border-b border-slate-100 px-5 pt-14 pb-4 sticky top-0 z-10">
        <div className="flex items-center gap-2.5">
          <Briefcase size={20} className="text-sky-500" strokeWidth={2} />
          <h1 className="text-[22px] font-black tracking-tight text-slate-900">Jobs</h1>
        </div>
        <p className="text-[13px] text-slate-400 mt-0.5">
          Sonographer openings, updated regularly
        </p>

        <div className="relative mt-3">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" />
          <form onSubmit={(e) => { e.preventDefault(); settle(query); (document.activeElement as HTMLElement | null)?.blur(); }}>
          <input
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city, title, or keyword — e.g. Dallas, bonus"
            className="w-full bg-slate-50 rounded-xl pl-10 pr-9 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-200"
          />
          {query && (
            <button
              // type="button": a plain <button> in a form is a submit button,
              // so the keyboard's Search key "pressed" it and cleared the search.
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 active:text-slate-500"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
          </form>
        </div>

        {jobs && chips.length > 0 && (
          <div className="mt-3 -mx-5 px-5 flex gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Filter jobs">
            <Chip on={!pick} onClick={() => update({ pick: null }, 'all')}>All</Chip>
            {chips.map((o) => (
              <Chip key={o.id} on={pick === o.id}
                onClick={() => update({ pick: pick === o.id ? null : o.id }, o.id)}>
                {o.label}
              </Chip>
            ))}
          </div>
        )}
        {filters.fromProfile && option && (
          <p className="text-[11px] text-slate-400 mt-2">
            Showing {option.label} jobs from My specialty ·{' '}
            <button onClick={() => update({ pick: null }, 'all')} className="text-sky-500 font-semibold">Show all</button>
          </p>
        )}
      </div>

      <div className="px-4 pt-4 space-y-3">
        {error && (
          <p className="text-slate-400 text-sm text-center py-12">
            Couldn&apos;t load jobs right now. Connect to the internet and try again.
          </p>
        )}

        {!error && jobs === null && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-slate-100 rounded-2xl px-4 py-4 space-y-2">
                <div className="h-4 w-2/3 shimmer rounded" />
                <div className="h-3 w-1/2 shimmer rounded" />
                <div className="h-3 w-full shimmer rounded" />
              </div>
            ))}
          </div>
        )}

        {!error && jobs?.length === 0 && (
          <p className="text-slate-400 text-sm text-center py-12">
            No openings found right now — check back soon.
          </p>
        )}

        {/* Still asking for openings in this place: say so instead of "no matches". */}
        {!error && jobs && searching && (
          <p className="flex items-center justify-center gap-2 text-slate-500 text-sm py-3">
            <span aria-hidden className="w-4 h-4 rounded-full border-2 border-sky-200 border-t-sky-500 animate-spin" />
            Searching openings for &quot;{query.trim()}&quot;…
          </p>
        )}

        {!error && jobs && !searching && !!visibleJobs?.length && filteredJobs?.length === 0 && (
          <div className="text-center py-12">
            <p className="text-slate-400 text-sm mb-3">No {option?.label ?? ''} openings{trimmedQuery ? ` near "${query.trim()}"` : ''}.</p>
            <button onClick={() => update({ pick: null }, 'clear')} className="text-sky-500 text-sm font-semibold">Show all jobs</button>
          </div>
        )}

        {!error && jobs && jobs.length > 0 && !searching && visibleJobs?.length === 0 && (
          <p className="text-slate-400 text-sm text-center py-12">
            No openings match &quot;{query.trim()}&quot; — try a different word.
          </p>
        )}

        {filteredJobs?.map((job) => {
          const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryEstimated);
          const isFreeToday = job.id === freeJobId;
          const unlocked = isPremium || isFreeToday;
          return (
            <button
              key={job.id}
              onClick={() =>
                router.push(
                  `/jobs?id=${encodeURIComponent(job.id)}${trimmedQuery ? `&q=${encodeURIComponent(query.trim())}` : ''}`
                )
              }
              className="w-full flex items-start justify-between gap-3 card card-press px-4 py-4 text-left"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <p className="text-[15px] font-bold text-slate-900 leading-snug">
                    {job.title}
                  </p>
                  {isFreeToday && !isPremium && (
                    <span className="shrink-0 bg-emerald-50 text-emerald-600 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full">
                      Free today
                    </span>
                  )}
                </div>
                {job.direct && (
                  <span className="inline-flex items-center mb-1.5 bg-sky-50 text-sky-600 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full">
                    Apply on hospital site
                  </span>
                )}
                <p className={`text-[13px] text-slate-500 mb-2 w-fit ${unlocked ? '' : 'blur-[4px] select-none'}`}>
                  {job.company}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                  {job.location && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <MapPin size={11} /> {job.location}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock size={11} /> {formatRelative(job.created)}
                  </span>
                  {salary && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                      <DollarSign size={11} /> {salary}
                    </span>
                  )}
                </div>

                <p className="text-[13px] text-slate-500 leading-relaxed line-clamp-2">
                  {job.description}
                </p>
                <div className="mt-2"><JobBadges job={job} /></div>
              </div>
              {unlocked ? (
                <ChevronRight size={16} className="text-slate-300 shrink-0 mt-1" />
              ) : (
                <ProBadge className="mt-0.5" />
              )}
            </button>
          );
        })}

        {filteredJobs && filteredJobs.length > 0 && (
          <p className="text-slate-300 text-[11px] text-center pt-2 pb-4">
            Tap a listing to see full details
          </p>
        )}
      </div>
    </div>
  );
}

/* ── Job detail — reached by tapping a card. Title, location, salary, and a
   description teaser stay visible to everyone (same preview as the list);
   the full description and the Apply action are gated, unless this is
   today's free job. ─────────────────────────────────────────────────────── */
function JobDetail({ id }: { id: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get('q');
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState(false);
  const { isPremium, openPaywall, ...paywall } = usePremium();

  const [freeJobId, setFreeJobId] = useState<string | null>(null);
  useEffect(() => {
    setFreeJobId(isJobDay() ? 'pending' : null);
  }, []);

  // Also fetches the same location-scoped search (when the list was reached
  // via one — see ?q= above) so a job that only shows up in that scoped
  // search, not the capped nationwide sample, can still be found here by
  // id. Without this, tapping a New York or Florida listing (those markets
  // have more postings than fit in the nationwide cap) always 404'd.
  useEffect(() => {
    // Saved copy first, so the job opens instantly.
    const saved = findSavedJob(id);
    if (saved) setJobs((prev) => prev ?? [saved, ...(peekJobs() ?? [])]);
    const requests = [fetchJobs(withSource(`${API_BASE}/api/jobs/`)).catch(() => peekJobs() ?? [])];
    if (q) requests.push(fetchJobs(withSource(`${API_BASE}/api/jobs/?location=${encodeURIComponent(q)}`), q).catch(() => peekJobs(q) ?? []));

    Promise.all(requests)
      .then(([nationwide, located]) => {
        const byId = new Map<string, Job>();
        for (const j of Array.isArray(nationwide) ? nationwide : []) byId.set(j.id, j);
        for (const j of Array.isArray(located) ? located : []) byId.set(j.id, j);
        // A job opened from the saved copy stays open even if it has since dropped off the feed.
        if (saved && !byId.has(saved.id)) byId.set(saved.id, saved);
        const list = Array.from(byId.values());
        setJobs(list);
        const first = (Array.isArray(nationwide) ? nationwide : [])[0];
        setFreeJobId((prev) => (prev === 'pending' && first ? first.id : prev === 'pending' ? null : prev));
      })
      .catch(() => setError(true));
  }, [q]);

  const job = jobs?.find((j) => j.id === id) ?? null;
  const isFreeToday = job?.id === freeJobId;
  const unlocked = isPremium || isFreeToday;
  const salary = job ? formatSalary(job.salaryMin, job.salaryMax, job.salaryEstimated) : null;

  return (
    <div className="min-h-screen bg-white pb-nav">
      {paywall.paywallOpen && (
        <PaywallModal
          onClose={paywall.closePaywall}
          onPurchase={paywall.requestPurchase}
          onRestore={paywall.requestRestore}
          shareUnlocked={paywall.shareUnlocked}
          onShare={paywall.requestShare}
          onDiscountPurchase={paywall.requestDiscountPurchase}
          purchaseError={paywall.purchaseError}
          onClearError={paywall.clearPurchaseError}
        />
      )}

      <div className="bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 pt-14 pb-3 sticky top-0 z-10">
        <button
          onClick={() => router.push(`/jobs${q ? `?q=${encodeURIComponent(q)}` : ''}`)}
          className="inline-flex items-center gap-1 text-sky-500 text-sm font-semibold"
        >
          <ChevronLeft size={16} strokeWidth={2.5} />
          Jobs
        </button>
      </div>

      {error ? (
        <div className="px-5 pt-10 text-center">
          <p className="text-slate-400 text-sm">Couldn&apos;t load this listing. Connect to the internet and try again.</p>
        </div>
      ) : jobs === null ? (
        <div className="px-5 pt-6 space-y-3">
          <div className="h-3 w-24 shimmer rounded" />
          <div className="h-6 w-full shimmer rounded" />
          <div className="h-4 w-2/3 shimmer rounded" />
        </div>
      ) : !job ? (
        <div className="px-5 pt-10 text-center">
          <p className="text-slate-900 font-bold text-[15px] mb-1">This listing is no longer available</p>
          <p className="text-slate-400 text-[13px]">It may have rotated out as new postings came in.</p>
        </div>
      ) : (
        <div className="px-5 pt-6 pb-8">
          <div className="flex items-center gap-1.5 mb-3">
            <Clock size={12} className="text-slate-400" />
            <span className="text-[12px] text-slate-400">{formatRelative(job.created)}</span>
            {isFreeToday && !isPremium && (
              <span className="bg-emerald-50 text-emerald-600 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full">
                Free today
              </span>
            )}
          </div>

          <h1 className="text-[22px] font-black tracking-tight text-slate-900 leading-tight mb-3">
            {job.title}
          </h1>

          <p className={`text-[15px] font-semibold text-slate-700 mb-3 w-fit ${unlocked ? '' : 'blur-[5px] select-none'}`}>
            {job.company}
          </p>

          <div className="mb-3"><JobBadges job={job} size="md" /></div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-5 pb-5 border-b border-slate-100">
            {job.location && (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-500">
                <MapPin size={13} /> {job.location}
              </span>
            )}
            {salary && (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-emerald-600 font-semibold">
                <DollarSign size={13} /> {salary}
              </span>
            )}
          </div>

          {unlocked ? (
            <>
              <p className="text-[14px] text-slate-600 leading-relaxed whitespace-pre-line mb-8">
                {job.description || 'No further details provided for this listing.'}
              </p>
              <button
                onClick={() => {
                  recordEvent(job.direct ? 'jobs:apply:direct' : 'jobs:apply');
                  window.open(job.redirectUrl, '_blank', 'noopener,noreferrer');
                }}
                className="w-full bg-[#0EA5E9] hover:bg-sky-400 active:scale-[0.98] text-white font-bold py-4 rounded-2xl text-base transition-all shadow-lg shadow-sky-200/60"
              >
                Apply Now
              </button>
              <p className="text-center text-slate-300 text-[11px] mt-3">
                {job.direct
                  ? 'Opens the employer\u2019s own site to apply'
                  : job.id.startsWith('js_') ? 'Opens in your browser to apply' : 'Listing via Adzuna · Opens in your browser to apply'}
              </p>
            </>
          ) : (
            <>
              <p className="text-[14px] text-slate-500 leading-relaxed line-clamp-3 mb-6">
                {job.description}
              </p>
              <ProUpsellCard
                title="See the full listing with Pro"
                subtitle="Unlock the company name, full job details, and the apply link."
                onUnlock={() => openPaywall('jobs')}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="min-h-screen bg-white pb-nav">
      <div className="bg-white border-b border-slate-100 px-5 pt-14 pb-4">
        <div className="h-6 w-24 shimmer rounded" />
      </div>
      <div className="px-4 pt-4 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white border border-slate-100 rounded-2xl px-4 py-4 space-y-2">
            <div className="h-4 w-2/3 shimmer rounded" />
            <div className="h-3 w-1/2 shimmer rounded" />
            <div className="h-3 w-full shimmer rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
