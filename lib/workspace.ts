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
const LIST_KEY = 'sb_my_list';
const REMOVED_KEY = 'sb_my_list_removed';
const ADDED_KEY = 'sb_my_list_added';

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
  const onStorage = (e: StorageEvent) => { if (!e.key || [QUICK_KEY, RECENT_KEY, SPECIALTY_KEY, 'sb_home_expanded', LIST_KEY, REMOVED_KEY, ADDED_KEY].includes(e.key)) l(); };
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

/* ── Old Quick Access (read once, to carry people's picks into My specialty) ── */

export const getQuick = (): WorkspaceItem[] | null => read<WorkspaceItem[] | null>(QUICK_KEY, null);
export const setQuick = (items: WorkspaceItem[]) => write(QUICK_KEY, items.slice(0, QUICK_MAX));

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

/* ── My specialty: one editable list (replaces Quick Access) ──────────────── */

const ALL_ITEMS = (): WorkspaceItem[] => [
  ...protocols.map((p) => itemFor('protocol', p.id)!),
  ...measurements.map((m) => itemFor('measurement', m.id)!),
  ...calculators.map((c) => itemFor('calculator', c.id)!),
  ...pathologies.map((p) => itemFor('pathology', p.id)!),
];
export const allItems = ALL_ITEMS;

/** Everything that belongs to a specialty, by type. */
const SPECIALTY_ALL: Record<Specialty, { p: (x: { id: string; category: string }) => boolean; m: (x: { id: string; category: string }) => boolean; c: string[]; path: (x: { id: string; category: string }) => boolean }> = {
  vascular: { p: (x) => x.category === 'vascular', m: (x) => x.category === 'vascular', c: ['abi', 'carotid-stenosis', 'psv-ratio', 'resistive-index'], path: (x) => x.category === 'vascular' },
  abdomen: { p: (x) => ['ruo', 'aorta-screening', 'renal-duplex', 'male-pelvis', 'hernia-abdominal-wall'].includes(x.id), m: (x) => x.category === 'abdomen', c: ['resistive-index', 'volume-ellipsoid'], path: (x) => x.category === 'abdomen' },
  ob: { p: (x) => x.category === 'ob', m: (x) => x.category === 'ob', c: ['gestational-age-crl', 'edd-lmp', 'afi'], path: (x) => x.category === 'ob' },
  echo: { p: (x) => x.category === 'cardiac', m: (x) => x.category === 'cardiac', c: [], path: (x) => x.category === 'cardiac' },
  thyroid: { p: (x) => x.category === 'thyroid', m: (x) => x.category === 'thyroid' || ['lymph-node-size', 'parotid-submandibular-gland'].includes(x.id), c: ['thyroid-volume'], path: (x) => x.category === 'thyroid' || x.id === 'lymph-node-reactive-vs-malignant' },
  msk: { p: (x) => x.category === 'msk', m: (x) => x.category === 'musculoskeletal', c: [], path: (x) => x.category === 'msk' },
  smallparts: { p: (x) => ['breast-ultrasound', 'male-pelvis', 'hernia-abdominal-wall'].includes(x.id), m: (x) => x.category === 'superficial', c: ['volume-ellipsoid'], path: (x) => x.category === 'superficial' || x.id === 'testicular-torsion' },
  student: { p: (x) => SPECIALTY_CONTENT.student.protocols.includes(x.id), m: (x) => SPECIALTY_CONTENT.student.measurements.includes(x.id), c: ['resistive-index'], path: (x) => SPECIALTY_CONTENT.student.pathologies.includes(x.id) },
};

/** Default list for one specialty: its highlights first, then everything else that belongs to it. */
function listForSpecialty(s: Specialty): WorkspaceItem[] {
  const out: WorkspaceItem[] = [];
  const add = (i: WorkspaceItem | null) => { if (i && !out.some((o) => o.id === i.id)) out.push(i); };
  const c = SPECIALTY_CONTENT[s];
  for (const key of c.quick) { const [t, id] = key.split(':'); add(itemFor(t === 'c' ? 'calculator' : 'protocol', id)); }
  c.measurements.forEach((id) => add(itemFor('measurement', id)));
  c.pathologies.forEach((id) => add(itemFor('pathology', id)));
  const f = SPECIALTY_ALL[s];
  protocols.filter(f.p).forEach((x) => add(itemFor('protocol', x.id)));
  measurements.filter(f.m).forEach((x) => add(itemFor('measurement', x.id)));
  f.c.forEach((id) => add(itemFor('calculator', id)));
  pathologies.filter(f.path).forEach((x) => add(itemFor('pathology', x.id)));
  return out;
}

/** Default list for the chosen specialties: highlights of each first (taking turns), then the rest. */
export function defaultList(picked: Specialty[]): WorkspaceItem[] {
  const lists = (picked.length ? picked : (['student'] as Specialty[])).map(listForSpecialty);
  const out: WorkspaceItem[] = [];
  const longest = Math.max(...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) for (const l of lists) { const it = l[i]; if (it && !out.some((o) => o.id === it.id)) out.push(it); }
  return out;
}

/** The old Quick Access defaults: not a real choice, so not carried over. */
const OLD_DEFAULT_QUICK = ['carotid-duplex', 'dvt-lower', 'ue-arterial', 'echo-tte', 'pelvic-us', 'thyroid-ultrasound', 'calc-abi', 'calc-carotid-stenosis'];

/** Old Quick Access picks someone chose themselves (not the untouched defaults). */
function carriedQuick(): WorkspaceItem[] {
  const quick = (getQuick() ?? []).filter((q) => q && q.id && q.href);
  const untouched = quick.length === OLD_DEFAULT_QUICK.length && quick.every((q, i) => q.id === OLD_DEFAULT_QUICK[i]);
  return untouched ? [] : quick;
}

function initialList(): WorkspaceItem[] {
  const carried = carriedQuick();
  const base = defaultList(getSpecialties());
  return [...carried, ...base.filter((b) => !carried.some((c) => c.id === b.id))];
}

const removedIds = () => read<string[]>(REMOVED_KEY, EMPTY);
/** Items the person added themselves (Add, the star, or old Quick Access picks): kept when specialties change. */
const addedIds = (): string[] => {
  const stored = read<string[] | null>(ADDED_KEY, null);
  return stored ?? carriedQuick().map((q) => q.id);
};
const setAdded = (ids: string[]) => write(ADDED_KEY, Array.from(new Set(ids)));

export function getMyList(): WorkspaceItem[] {
  const stored = read<WorkspaceItem[] | null>(LIST_KEY, null);
  return stored ?? initialList();
}
export const setMyList = (items: WorkspaceItem[]) => write(LIST_KEY, items);

let listCache: { raw: string; list: WorkspaceItem[] } | null = null;
function listSnapshot(): WorkspaceItem[] {
  const list = getMyList();
  const raw = JSON.stringify(list);
  if (!listCache || listCache.raw !== raw) listCache = { raw, list };
  return listCache.list;
}
export const useMyList = () => useSyncExternalStore(subscribe, listSnapshot, () => EMPTY as WorkspaceItem[]);

export function removeFromList(id: string) {
  const added = addedIds();
  setMyList(getMyList().filter((i) => i.id !== id));
  setAdded(added.filter((x) => x !== id));
  write(REMOVED_KEY, Array.from(new Set([...removedIds(), id])));
}
export function addToList(item: WorkspaceItem, where: 'top' | 'bottom' = 'top') {
  const added = addedIds();
  const list = getMyList().filter((i) => i.id !== item.id);
  setMyList(where === 'top' ? [item, ...list] : [...list, item]);
  setAdded([...added, item.id]);
  write(REMOVED_KEY, removedIds().filter((x) => x !== item.id));
}
export function moveInList(id: string, dir: -1 | 1) {
  const list = [...getMyList()];
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  setMyList(list);
}
/** Back to the default list for the chosen specialties (drops additions and removals). */
export function resetList() {
  write(REMOVED_KEY, []);
  setAdded([]);
  setMyList(defaultList(getSpecialties()));
}
/** Empty the list. Specialty items stay hidden until Reset or a specialty change adds new ones. */
export function clearList() {
  write(REMOVED_KEY, Array.from(new Set([...removedIds(), ...getMyList().map((i) => i.id)])));
  setAdded([]);
  setMyList([]);
}
/**
 * After specialties change: keep the person's own additions and their order,
 * drop items that only came from a specialty they deselected, and add the new
 * specialty's items at the bottom (minus anything they removed before).
 */
export function syncListWithSpecialties() {
  const list = getMyList();
  const added = new Set(addedIds());
  const removed = new Set(removedIds());
  const defaults = defaultList(getSpecialties()).filter((d) => !removed.has(d.id));
  const inDefaults = new Set(defaults.map((d) => d.id));
  const kept = list.filter((i) => added.has(i.id) || inDefaults.has(i.id));
  const extra = defaults.filter((d) => !kept.some((k) => k.id === d.id));
  setAdded(Array.from(added));
  setMyList([...kept, ...extra]);
}

export const isPinned = (id: string) => getMyList().some((i) => i.id === id);

/** The star on content pages: add to the top of My specialty, or take it off. */
export function togglePin(item: WorkspaceItem): 'pinned' | 'unpinned' {
  if (isPinned(item.id)) { removeFromList(item.id); return 'unpinned'; }
  addToList(item, 'top');
  return 'pinned';
}
