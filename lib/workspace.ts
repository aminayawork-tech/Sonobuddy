/**
 * Personal Workspace: the user's specialties, pinned items (Quick Access)
 * and recently viewed items. Everything stays on the device (localStorage);
 * nothing here is sent anywhere.
 */
import { useSyncExternalStore } from 'react';
import { measurements } from '@/data/measurements';
import { protocols } from '@/data/protocols';
import { calculators } from '@/data/calculators';
import { pathologies } from '@/data/pathologies';

export type ItemType = 'protocol' | 'calculator' | 'measurement' | 'pathology';

export interface WorkspaceItem {
  /** Protocol id, or calc-/meas-/path- prefixed id for the other types. */
  id: string;
  label: string;
  href: string;
  type: ItemType;
  category: string;
}

export const QUICK_KEY = 'sonobuddy-quick-access';
export const QUICK_MAX = 30;
const RECENT_KEY = 'sb_recent';
const RECENT_MAX = 12;
const SPECIALTY_KEY = 'sb_specialties';

/* ── Item lookup ─────────────────────────────────────────────────────────── */

export function itemFor(type: ItemType, rawId: string): WorkspaceItem | null {
  if (type === 'protocol') {
    const p = protocols.find((x) => x.id === rawId);
    return p ? { id: p.id, label: p.shortName ?? p.name, href: `/protocols/${p.id}`, type, category: p.category } : null;
  }
  if (type === 'calculator') {
    const c = calculators.find((x) => x.id === rawId);
    return c ? { id: `calc-${c.id}`, label: c.name, href: `/calculators?id=${c.id}`, type, category: c.category } : null;
  }
  if (type === 'measurement') {
    const m = measurements.find((x) => x.id === rawId);
    return m ? { id: `meas-${m.id}`, label: m.name, href: `/measurements?id=${m.id}`, type, category: m.category } : null;
  }
  const p = pathologies.find((x) => x.id === rawId);
  return p ? { id: `path-${p.id}`, label: p.name, href: `/pathologies?id=${p.id}`, type, category: p.category } : null;
}

/** The underlying content id of a workspace item (without its prefix). */
export const rawIdOf = (item: Pick<WorkspaceItem, 'id' | 'type'>) => (item.type === 'protocol' ? item.id : item.id.replace(/^(calc|meas|path)-/, ''));

/* ── Small localStorage store with change notifications ──────────────────── */

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => { if (!e.key || [QUICK_KEY, RECENT_KEY, SPECIALTY_KEY, 'sb_home_expanded'].includes(e.key)) l(); };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(l); window.removeEventListener('storage', onStorage); };
};

const cache = new Map<string, { raw: string | null; value: unknown }>();
function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try { raw = localStorage.getItem(key); } catch { /* storage blocked */ }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  try { if (raw) value = JSON.parse(raw) as T; } catch { /* corrupt: use fallback */ }
  cache.set(key, { raw, value });
  return value;
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ }
  emit();
}

const EMPTY: never[] = [];

/* ── Quick Access (pins) ─────────────────────────────────────────────────── */

export const getQuick = (): WorkspaceItem[] | null => read<WorkspaceItem[] | null>(QUICK_KEY, null);
export const setQuick = (items: WorkspaceItem[]) => write(QUICK_KEY, items.slice(0, QUICK_MAX));

export function useQuick(fallback: WorkspaceItem[]): WorkspaceItem[] {
  const v = useSyncExternalStore(subscribe, () => getQuick(), () => null);
  return v ?? fallback;
}

export function isPinned(id: string): boolean {
  return (getQuick() ?? []).some((i) => i.id === id);
}

/** Pin or unpin. Returns 'pinned', 'unpinned' or 'full' (Quick Access holds 8). */
export function togglePin(item: WorkspaceItem, fallback: WorkspaceItem[]): 'pinned' | 'unpinned' | 'full' {
  const list = getQuick() ?? fallback;
  if (list.some((i) => i.id === item.id)) { setQuick(list.filter((i) => i.id !== item.id)); return 'unpinned'; }
  if (list.length >= QUICK_MAX) return 'full';
  setQuick([...list, item]);
  return 'pinned';
}

/* ── Recently viewed ─────────────────────────────────────────────────────── */

export function addRecent(item: WorkspaceItem | null) {
  if (!item) return;
  const list = read<WorkspaceItem[]>(RECENT_KEY, EMPTY).filter((i) => i.id !== item.id);
  write(RECENT_KEY, [item, ...list].slice(0, RECENT_MAX));
}
export const clearRecent = () => write(RECENT_KEY, []);
export const useRecent = () => useSyncExternalStore(subscribe, () => read<WorkspaceItem[]>(RECENT_KEY, EMPTY), () => EMPTY);

/* ── Remembered expand/collapse choices on the home screen ──────────────── */

const EXPAND_KEY = 'sb_home_expanded';
const getExpanded = () => read<Record<string, boolean>>(EXPAND_KEY, {} as Record<string, boolean>);
const NO_EXPAND: Record<string, boolean> = {};
/** Whether a home section is expanded; the choice is kept on this device. */
export function useExpanded(section: string): [boolean, (v: boolean) => void] {
  const all = useSyncExternalStore(subscribe, getExpanded, () => NO_EXPAND);
  return [!!all[section], (v: boolean) => write(EXPAND_KEY, { ...getExpanded(), [section]: v })];
}

/* ── Specialties ─────────────────────────────────────────────────────────── */

export type Specialty = 'vascular' | 'echo' | 'ob' | 'abdomen' | 'thyroid' | 'msk' | 'smallparts' | 'student';

export const getSpecialties = (): Specialty[] => read<Specialty[]>(SPECIALTY_KEY, EMPTY);
export const setSpecialties = (s: Specialty[]) => write(SPECIALTY_KEY, s);
export const useSpecialties = () => useSyncExternalStore(subscribe, getSpecialties, () => EMPTY as Specialty[]);

/** What each specialty puts in Quick Access, the onboarding demo and "My specialty". */
export const SPECIALTY_CONTENT: Record<Specialty, { quick: string[]; measurements: string[]; protocols: string[]; pathologies: string[] }> = {
  vascular: { quick: ['p:carotid-duplex', 'p:dvt-lower', 'c:carotid-stenosis', 'c:abi'], measurements: ['carotid-psv', 'abi', 'aorta-diameter'], protocols: ['carotid-duplex', 'dvt-lower', 'abi-psr', 'venous-reflux'], pathologies: ['dvt-acute', 'aaa', 'pseudoaneurysm'] },
  abdomen: { quick: ['p:ruo', 'p:aorta-screening', 'p:renal-duplex', 'c:resistive-index'], measurements: ['common-bile-duct', 'gallbladder-wall', 'kidney-size'], protocols: ['ruo', 'aorta-screening', 'renal-duplex'], pathologies: ['cholecystitis-acute', 'hydronephrosis', 'appendicitis'] },
  ob: { quick: ['p:ob-first-trimester', 'p:pelvic-us', 'c:gestational-age-crl', 'c:edd-lmp'], measurements: ['ob-crl', 'endometrium', 'cervical-length'], protocols: ['ob-first-trimester', 'pelvic-us'], pathologies: ['ectopic-pregnancy', 'ovarian-torsion', 'placenta-previa'] },
  echo: { quick: ['p:echo-tte'], measurements: ['lv-ef', 'lv-dimensions', 'aortic-root'], protocols: ['echo-tte'], pathologies: ['pericardial-effusion', 'aortic-stenosis-echo', 'lvh-diastolic-dysfunction'] },
  thyroid: { quick: ['p:thyroid-ultrasound', 'c:thyroid-volume'], measurements: ['thyroid-nodule', 'thyroid-lobe-volume', 'lymph-node-size'], protocols: ['thyroid-ultrasound'], pathologies: ['thyroid-cancer-papillary', 'hashimoto-thyroiditis', 'parathyroid-adenoma'] },
  msk: { quick: ['p:msk-shoulder'], measurements: ['supraspinatus-thickness', 'achilles-tendon-thickness', 'median-nerve-csa'], protocols: ['msk-shoulder'], pathologies: ['rotator-cuff-tear', 'carpal-tunnel-syndrome', 'baker-cyst'] },
  smallparts: { quick: ['p:breast-ultrasound', 'p:male-pelvis', 'p:hernia-abdominal-wall'], measurements: ['lymph-node-size', 'prostate-volume'], protocols: ['breast-ultrasound', 'male-pelvis', 'hernia-abdominal-wall'], pathologies: ['testicular-torsion', 'inguinal-hernia', 'abscess-soft-tissue'] },
  student: { quick: ['p:ruo', 'p:carotid-duplex', 'p:ob-first-trimester', 'c:resistive-index'], measurements: ['common-bile-duct', 'carotid-psv', 'ob-crl'], protocols: ['ruo', 'carotid-duplex', 'ob-first-trimester'], pathologies: ['cholecystitis-acute', 'dvt-acute', 'ectopic-pregnancy'] },
};

/** Quick Access items for the chosen specialties (up to 8, in the order picked). */
export function quickItemsFor(picked: Specialty[]): WorkspaceItem[] {
  const out: WorkspaceItem[] = [];
  for (const s of picked.length ? picked : (['student'] as Specialty[])) {
    for (const key of SPECIALTY_CONTENT[s].quick) {
      const [t, id] = key.split(':');
      const item = itemFor(t === 'c' ? 'calculator' : 'protocol', id);
      if (item && !out.some((o) => o.id === item.id)) out.push(item);
    }
  }
  return out.slice(0, QUICK_MAX);
}

/** "My specialty" list: a few of each type across the chosen specialties. */
export function specialtyItems(picked: Specialty[]): WorkspaceItem[] {
  const out: WorkspaceItem[] = [];
  const add = (i: WorkspaceItem | null) => { if (i && !out.some((o) => o.id === i.id)) out.push(i); };
  // Round-robin across specialties so the first few rows cover each one.
  const lists = picked.map((s) => {
    const c = SPECIALTY_CONTENT[s];
    return [
      itemFor('measurement', c.measurements[0]), itemFor('protocol', c.protocols[0]), itemFor('pathology', c.pathologies[0]),
      itemFor('measurement', c.measurements[1]), itemFor('pathology', c.pathologies[1]),
    ];
  });
  for (let i = 0; i < 5; i++) lists.forEach((l) => add(l[i] ?? null));
  return out.slice(0, 12);
}
