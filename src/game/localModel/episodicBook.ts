/**
 * episodicBook — the D3 knowledge substrate (NoorBrain link
 * study S10: NB-008 + NB-021/036 + NB-005/004 + NB-017 +
 * NB-015, 2026-12-05).
 *
 * Source: NoorBrain Memory.ts (Book/Episode/record/tell/
 * retention/holds/memoryOf), Recall.ts (recallAbout/canRaise/
 * openSubjects), Inference.ts (infer) — dev repo main, read
 * 2026-12-05. Copied with his authored constants named
 * (S0_MONTHS 6, SAL_GAIN 8, PSI 0.5, WITNESS_SHARE 0.6,
 * HEARSAY_SHARE 0.4, RECENCY_MONTHS 24, kind weights,
 * VIVID_BOOST 2, ATTENTION_SLOTS 3).
 *
 * THE §3.2 LAW, stated on the store itself: this book is a
 * FACT LOG — who did/said what to whom, when, about what.
 * It is NOT a learning memory: no decision reads a habit
 * from it, and nothing here writes Citizen.priors (the sole
 * learning memory, written only through applyPriorEvidence).
 * What a man can RAISE in speech is read from it (NB-021);
 * what he LEARNS is not stored here.
 *
 * Adaptations:
 *  - topic is a string (our want kinds / context keys), not
 *    his Topic union; act/salience-of-act is dropped (our
 *    callers record deeds with explicit salience).
 *  - hashInts is re-implemented locally (FNV over the int
 *    tuple) — the retention draw stays fixed per (seed,
 *    episode, person), so forgetting is deterministic.
 *  - NB-005 (blackboard decay): the retention curve IS the
 *    decay — a fact's hold weakens with age unless refreshed
 *    (a re-telling moves the hearsay clock); nothing extra
 *    is built.
 *  - NB-004 (absent ≠ zero): readOrNeutral — an unmeasured
 *    peer value reads 0.5 (neutral), never 0.
 *  - NB-036's read rule lives in modelWiring (E10,
 *    preferredMemoryPick — the listener must be a party);
 *    this store adds its twin at the fact level: tell()
 *    refuses a teller who does not hold the episode, and
 *    recallAbout never returns an episode the speaker was
 *    only told about as if he had seen it (his own guard).
 *  - NB-015 (field→reader registry + no-reader self-check)
 *    is a SUITE-level audit over OUR citizen fields, not a
 *    runtime structure — see chain5-episodic-book-test.ts.
 */

export type EpKind =
  | 'said' | 'promised' | 'kept' | 'broken' | 'wronged'
  | 'helped' | 'thanked' | 'insulted' | 'threatened';

export type EpOutcome = 'agreed' | 'refused' | 'left_open' | 'ugly';

export interface Episode {
  id: number;
  month: number;
  kind: EpKind;
  by: number;
  to: number;
  topic: string;
  /** direction taken on the topic, -1..1 (0 when none) */
  stance: number;
  amount: number;
  /** who else was there */
  present: number[];
  /** how much it mattered, 0..1 */
  salience: number;
  /** how it ended, when the exchange had an ending */
  ended?: EpOutcome;
}

export interface EpisodeBook {
  eps: Episode[];
  told: { ep: number; person: number; month: number }[];
  next: number;
}

export const newEpisodeBook = (): EpisodeBook => ({ eps: [], told: [], next: 1 });

export const S0_MONTHS = 6;       // authored (NB-008)
export const SAL_GAIN = 8;        // authored: full salience is held 9x longer
export const PSI = 0.5;           // authored: forgetting exponent
export const WITNESS_SHARE = 0.6; // authored
export const HEARSAY_SHARE = 0.4; // authored

export function recordEpisode(book: EpisodeBook, e: Omit<Episode, 'id'>): Episode {
  const ep: Episode = { ...e, id: book.next++ };
  book.eps.push(ep);
  return ep;
}

/** Record a deed (a kept or broken promise, a wrong, a help). */
export function recordDeed(
  book: EpisodeBook,
  kind: EpKind,
  by: number,
  to: number,
  topic: string,
  amount: number,
  present: number[],
  month: number,
  salience = 0.85,
): Episode {
  return recordEpisode(book, { month, kind, by, to, topic, stance: 0, amount, present, salience });
}

function hashInts(...xs: number[]): number {
  let a = 0x811c9dc5;
  for (const x of xs) {
    a ^= (x | 0) & 0xffff;
    a = Math.imul(a, 0x01000193) >>> 0;
    a ^= ((x | 0) >> 16) & 0xffff;
    a = Math.imul(a, 0x01000193) >>> 0;
  }
  return a >>> 0;
}

const involved = (e: Episode, p: number): boolean => e.by === p || e.to === p;

/** How firmly person p holds the episode now, 0..1
 *  (0 = never had it, or forgotten). Memory.ts retention,
 *  copied. */
export function retention(book: EpisodeBook, e: Episode, p: number, month: number, seed: number): number {
  let share: number;
  let from = e.month;
  if (involved(e, p)) share = 1;
  else if (e.present.includes(p)) share = WITNESS_SHARE;
  else {
    const t = book.told.find((x) => x.ep === e.id && x.person === p);
    if (!t) return 0;
    share = HEARSAY_SHARE;
    from = t.month;
  }
  const sal = e.salience * share;
  const S = S0_MONTHS * (1 + SAL_GAIN * sal);
  const R = Math.pow(1 + Math.max(0, month - from) / S, -PSI);
  const u = (hashInts(seed, e.id, p, 7717) % 10000) / 10000;
  return u < R ? R * share : 0;
}

export const holdsEpisode = (book: EpisodeBook, e: Episode, p: number, month: number, seed: number): boolean =>
  retention(book, e, p, month, seed) > 0;

/** Someone tells someone else. Only an episode the teller
 *  holds can be told (NB-036's fact-level twin). */
export function tellEpisode(book: EpisodeBook, epId: number, teller: number, listener: number, month: number, seed: number): boolean {
  const ep = book.eps.find((e) => e.id === epId);
  if (!ep || !holdsEpisode(book, ep, teller, month, seed)) return false;
  if (!book.told.some((t) => t.ep === epId && t.person === listener)) {
    book.told.push({ ep: epId, person: listener, month });
  }
  return true;
}

/** Everything person p still holds, newest first. */
export function memoryOf(book: EpisodeBook, p: number, month: number, seed: number): Episode[] {
  return book.eps.filter((e) => holdsEpisode(book, e, p, month, seed)).sort((a, b) => b.month - a.month);
}

/** NB-004: an unmeasured value reads 0.5 (neutral), never 0 —
 *  absence of data is not a negative judgement. */
export function readOrNeutral(value: number | undefined | null): number {
  return value === undefined || value === null || !Number.isFinite(value) ? 0.5 : value;
}

// ── NB-021: recall — what a man can raise in speech ─────────

export const RECENCY_MONTHS = 24; // authored
const KIND_WEIGHT: Partial<Record<EpKind, number>> = {
  promised: 1.0, broken: 1.0, kept: 0.9, wronged: 1.0,
  insulted: 0.8, threatened: 0.9, helped: 0.7, thanked: 0.5, said: 0.4,
};

export interface Recall {
  ep: Episode;
  strength: number;
  monthsAgo: number;
  party: boolean;
  byListener: boolean;
  ended?: EpOutcome;
}

/** The exchange he is most likely to raise about this
 *  subject with this listener (Recall.ts recallAbout,
 *  copied). Null when he holds nothing raisable about it —
 *  a man who was not there stays silent on the subject. */
export function recallAbout(
  book: EpisodeBook, me: number, listener: number, topic: string, month: number, seed: number,
): Recall | null {
  let best: Recall | null = null;
  let bestScore = 0;
  for (const ep of memoryOf(book, me, month, seed)) {
    if (ep.topic !== topic) continue;
    const party = ep.by === me || ep.to === me;
    const aboutListener = ep.by === listener || ep.to === listener;
    const witnessed = ep.present.includes(me);
    if (!party && !aboutListener && !witnessed) continue;
    const strength = retention(book, ep, me, month, seed);
    if (strength <= 0) continue;
    const monthsAgo = Math.max(0, month - ep.month);
    const recency = 1 / (1 + monthsAgo / RECENCY_MONTHS);
    const place = party ? 1 : witnessed ? 0.6 : 0.35;
    const score = strength * (KIND_WEIGHT[ep.kind] ?? 0.4) * recency * place * (aboutListener ? 1.2 : 1);
    if (score > bestScore) {
      bestScore = score;
      best = { ep, strength, monthsAgo, party, byListener: ep.by === listener, ended: ep.ended };
    }
  }
  return best;
}

export const canRaise = (
  book: EpisodeBook, me: number, listener: number, topic: string, month: number, seed: number,
): boolean => recallAbout(book, me, listener, topic, month, seed) !== null;

/** Everything he could raise with this man, strongest first. */
export function openSubjects(book: EpisodeBook, me: number, listener: number, month: number, seed: number): Recall[] {
  const topics = new Set<string>(memoryOf(book, me, month, seed).map((e) => e.topic));
  return [...topics]
    .map((t) => recallAbout(book, me, listener, t, month, seed))
    .filter((r): r is Recall => r !== null)
    .sort((a, b) => b.strength - a.strength);
}

// ── NB-017: inference from partial signals ──────────────────

export interface Signal {
  name: string;
  /** what the signal implies about the hidden state, 0..1 */
  implies: number;
  /** how reliable that reading is, 0..1 */
  reliability: number;
  /** how loud it is */
  salience: number;
  /** happened lately or vividly */
  vivid?: boolean;
}

export const VIVID_BOOST = 2;
export const ATTENTION_SLOTS = 3;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** What a person concludes about a hidden state from partial
 *  signals (Inference.ts infer, copied): only the loudest
 *  three signals are attended to; a vivid one weighs double;
 *  the result names what was used and what was ignored. */
export function infer(
  prior: number, priorReliability: number, signals: readonly Signal[],
): { estimate: number; used: string[]; ignored: string[] } {
  const ranked = [...signals].sort((x, y) =>
    (y.salience * (y.vivid ? VIVID_BOOST : 1)) - (x.salience * (x.vivid ? VIVID_BOOST : 1)) ||
    x.name.localeCompare(y.name));
  const used = ranked.slice(0, ATTENTION_SLOTS);
  const ignored = ranked.slice(ATTENTION_SLOTS).map((s) => s.name);
  let w = Math.max(1e-6, clamp01(priorReliability));
  let acc = prior * w;
  for (const s of used) {
    const ww = Math.max(1e-6, clamp01(s.reliability)) * (s.vivid ? VIVID_BOOST : 1);
    w += ww;
    acc += s.implies * ww;
  }
  return { estimate: clamp01(acc / w), used: used.map((s) => s.name), ignored };
}
