/**
 * Job results saved on the phone, so the home card, Jobs list and job details
 * show instantly from the last load and refresh quietly in the background.
 * Keyed by place (lowercased) or 'all' for the nationwide list.
 */
import type { Job } from '@/lib/jobs';

const PREFIX = 'sb_jobs:';
const KEEP_MS = 3 * 24 * 60 * 60 * 1000; // older copies are ignored

const keyOf = (loc?: string) => PREFIX + (loc?.trim().toLowerCase() || 'all');

/** The saved list for a place (or nationwide), if one is recent enough to show. */
export function peekJobs(loc?: string): Job[] | null {
  try {
    const raw = localStorage.getItem(keyOf(loc));
    if (!raw) return null;
    const { at, jobs } = JSON.parse(raw) as { at: number; jobs: Job[] };
    if (!Array.isArray(jobs) || Date.now() - at > KEEP_MS) return null;
    return jobs;
  } catch { return null; }
}

export function saveJobs(loc: string | undefined, jobs: Job[]) {
  try { localStorage.setItem(keyOf(loc), JSON.stringify({ at: Date.now(), jobs: jobs.slice(0, 60) })); } catch { /* storage full or blocked */ }
}

/** Fetch a list and save it. Rejects on a network or server error (the saved copy stays). */
export async function fetchJobs(url: string, loc?: string): Promise<Job[]> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(String(r.status));
  const data = await r.json();
  const jobs: Job[] = Array.isArray(data) ? data : [];
  saveJobs(loc, jobs);
  return jobs;
}

/** A job by id from any saved list (for opening a job instantly). */
export function findSavedJob(id: string): Job | null {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(PREFIX)) continue;
      const { jobs } = JSON.parse(localStorage.getItem(k) ?? '{}') as { jobs?: Job[] };
      const hit = jobs?.find((j) => j.id === id);
      if (hit) return hit;
    }
  } catch { /* ignore */ }
  return null;
}
