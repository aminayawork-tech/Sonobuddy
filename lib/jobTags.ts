import type { Job } from '@/lib/jobs';
import type { Specialty } from '@/lib/workspace';

/**
 * Tags read from a job's title and description, for the job board's filters
 * and badges. Listings only carry a short preview, so these are hints from
 * the text, not a full reading of the posting.
 */

export type JobSpecialty = 'general' | 'echo' | 'vascular' | 'ob' | 'msk' | 'peds';
export type JobType = 'fulltime' | 'parttime' | 'prn' | 'travel' | 'nights';

export const JOB_SPECIALTIES: { id: JobSpecialty; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'echo', label: 'Echo' },
  { id: 'vascular', label: 'Vascular' },
  { id: 'ob', label: 'OB / MFM' },
  { id: 'msk', label: 'MSK' },
  { id: 'peds', label: 'Pediatric' },
];

export const JOB_TYPES: { id: JobType; label: string }[] = [
  { id: 'fulltime', label: 'Full-time' },
  { id: 'parttime', label: 'Part-time' },
  { id: 'prn', label: 'PRN / per diem' },
  { id: 'travel', label: 'Travel' },
  { id: 'nights', label: 'Nights' },
];

/** Credentials named in the listing (ARDMS, CCI, ARRT, APCA). */
export const CREDENTIALS = ['RDMS', 'RDCS', 'RVT', 'RMSKS', 'RPVI', 'RCS', 'RVS', 'RCCS', 'ARRT'] as const;
export type Credential = (typeof CREDENTIALS)[number];

const SPECIALTY_RULES: [JobSpecialty, RegExp][] = [
  ['echo', /\b(echo\w*|cardiac|cardiovascular|cv sonographer|rdcs|rcs|rccs)\b/i],
  ['vascular', /\b(vascular|rvt|rvs|rpvi|duplex|vein|venous)\b|cardiovascular/i],
  ['ob', /\b(ob|ob\/gyn|obstetric\w*|maternal|mfm|perinatal|fetal|women'?s)\b/i],
  ['msk', /\b(msk|musculoskeletal|rmsks)\b/i],
  ['peds', /\b(pediatric|paediatric|children'?s)\b/i],
];

export interface JobTags {
  specialties: JobSpecialty[];
  types: JobType[];
  credentials: Credential[];
  hasPay: boolean;
}

const cache = new Map<string, JobTags>();

export function tagsFor(job: Job): JobTags {
  const hit = cache.get(job.id);
  if (hit) return hit;
  const title = job.title;
  const text = `${job.title} ${job.description}`;
  // Specialty mostly comes from the title; the description is only a preview
  // and often lists other departments, so it only counts for credentials.
  const specialties = SPECIALTY_RULES.filter(([, re]) => re.test(title)).map(([id]) => id);

  const types: JobType[] = [];
  if (/\bfull[\s-]?time\b/i.test(text)) types.push('fulltime');
  if (/\bpart[\s-]?time\b/i.test(text)) types.push('parttime');
  if (/\bprn\b|per[\s-]?diem/i.test(text)) types.push('prn');
  if (/\btravel(er|ing)?\b|\blocum/i.test(title)) types.push('travel');
  if (/\bnights?\b|overnight|night shift/i.test(text)) types.push('nights');

  const found = new Set(text.toUpperCase().match(/\b[A-Z]{3,5}\b/g) ?? []);
  const credentials = CREDENTIALS.filter((c) => found.has(c));
  // A named credential says which specialty the posting wants, unless it
  // also accepts general ones (RDMS, ARRT): then it's a general job listing
  // every credential it takes.
  const generalCred = credentials.some((c) => c === 'RDMS' || c === 'ARRT');
  const add = (x: JobSpecialty) => { if (!generalCred && !specialties.includes(x)) specialties.push(x); };
  if (credentials.some((c) => c === 'RVT' || c === 'RVS' || c === 'RPVI')) add('vascular');
  if (credentials.some((c) => c === 'RDCS' || c === 'RCS' || c === 'RCCS')) add('echo');
  if (credentials.includes('RMSKS')) add('msk');
  if (/\bgeneral\b/i.test(title) || specialties.length === 0) specialties.unshift('general');

  const tags = { specialties, types, credentials, hasPay: !!(job.salaryMin || job.salaryMax) };
  cache.set(job.id, tags);
  return tags;
}

/** The job board specialty that matches a "My specialty" choice, if any. */
export function jobSpecialtyFor(s: Specialty[]): JobSpecialty | null {
  for (const x of s) {
    if (x === 'echo') return 'echo';
    if (x === 'vascular') return 'vascular';
    if (x === 'ob') return 'ob';
    if (x === 'msk') return 'msk';
  }
  if (s.some((x) => x === 'abdomen' || x === 'thyroid' || x === 'smallparts')) return 'general';
  return null;
}

export const SPECIALTY_LABEL: Record<JobSpecialty, string> = Object.fromEntries(
  JOB_SPECIALTIES.map((s) => [s.id, s.label]),
) as Record<JobSpecialty, string>;
export const TYPE_LABEL: Record<JobType, string> = Object.fromEntries(
  JOB_TYPES.map((t) => [t.id, t.label]),
) as Record<JobType, string>;
