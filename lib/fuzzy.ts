/**
 * Typo-tolerant matching, used only when a search finds nothing exactly.
 * "tesic" → Testicular Torsion, "hydronephrosys" → Hydronephrosis,
 * "carotd" → Carotid. Exact results always win, so this never changes what
 * a correctly spelled search shows.
 *
 * Each typed word (3+ letters) must closely match the start of some word in
 * the item's name, aliases or tags: within 1 typo for 4–7 letters, 2 for
 * longer words. Shorter words must match exactly.
 */

function words(s: string): string[] {
  return s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

/** Edit distance with adjacent swaps (optimal string alignment), capped. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = new Array(b.length + 1).fill(0);
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j++) prev2[j] = prev[j];
    prev = cur;
  }
  return prev[b.length];
}

/** Does the typed word plausibly start this word, allowing typos? */
function wordClose(typed: string, word: string): boolean {
  const tol = typed.length >= 8 ? 2 : typed.length >= 4 ? 1 : 0;
  if (tol === 0) return word.startsWith(typed);
  // Compare against the start of the word at about the typed length, since
  // people search with partial words ("tesic" for "testicular").
  for (let len = typed.length - tol; len <= typed.length + tol; len++) {
    if (len < 1 || len > word.length) continue;
    if (distance(typed, word.slice(0, len), tol) <= tol) return true;
  }
  return false;
}

export function fuzzyMatches(query: string, fields: string[]): boolean {
  const typed = words(query).filter((w) => w.length >= 3);
  if (typed.length === 0) return false;
  const candidates = fields.flatMap(words);
  return typed.every((t) => candidates.some((w) => wordClose(t, w)));
}

/** Exact results if there are any; otherwise close (typo) matches. */
export function withTypoFallback<T>(exact: T[], all: T[], query: string, fields: (item: T) => string[]): T[] {
  if (exact.length > 0 || query.trim().length < 4) return exact;
  return all.filter((item) => fuzzyMatches(query, fields(item)));
}

const STOPWORDS = new Set(['a', 'an', 'the', 'in', 'of', 'to', 'for', 'and', 'on', 'at', 'is', 'with', 'my', 'i', 'as', 'or']);

/**
 * Word-based match for free-text search (articles): every meaningful typed
 * word must start some word in the fields, in any order, ignoring hyphens
 * and punctuation. "work from" finds "Work-From-Home"; "home work" does too.
 */
/** "working" → "work", "jobs" → "job", so word forms still match. */
function stem(w: string): string {
  for (const suf of ['ing', 'ed', 'es', 's']) {
    if (w.length - suf.length >= 3 && w.endsWith(suf)) return w.slice(0, -suf.length);
  }
  return w;
}

function typedWords(query: string): string[] {
  return words(query).filter((w) => !STOPWORDS.has(w));
}

function hits(t: string, candidates: string[]): boolean {
  const s = stem(t);
  return candidates.some((w) => w.startsWith(t) || w.startsWith(s));
}

export function wordsMatch(query: string, fields: string[]): boolean {
  const typed = typedWords(query);
  if (typed.length === 0) return false;
  const candidates = fields.flatMap(words);
  return typed.every((t) => hits(t, candidates));
}

/**
 * Article-style search: word matches over title, excerpt and tags, titles
 * that contain the words ranked first; if nothing matches, typo-tolerant
 * matches over the title and tags.
 */
export function searchByWords<T>(items: T[], query: string, fields: (item: T) => string[], typoFields: (item: T) => string[]): T[] {
  if (!query.trim()) return items;
  const exact = items.filter((item) => wordsMatch(query, fields(item)));
  if (exact.length === 0) return withTypoFallback(exact, items, query, typoFields);
  const typed = typedWords(query);
  // Rank by how many typed words appear in the title (the first field).
  const score = (item: T) => {
    const title = words(fields(item)[0] ?? '');
    return typed.filter((t) => hits(t, title)).length;
  };
  return exact
    .map((item, i) => ({ item, i, s: score(item) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.item);
}
