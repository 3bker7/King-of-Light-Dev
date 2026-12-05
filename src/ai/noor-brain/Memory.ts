/**
 * Episodic memory: who remembers what was said and done, and for how long.
 *
 * NEW FILE. The rule from the owner: a character can only bring up, or react to,
 * what he actually remembers. Someone who was not there, and was never told, has
 * no such memory. Someone who was there and has forgotten has none either.
 *
 * Model:
 *  - Every line spoken and every deed is an Episode with the people present.
 *  - A person holds an episode if he was a party, a witness, or was told (hearsay,
 *    held more weakly, and aged from the day he was told).
 *  - Forgetting is a power function of age (Wixted and Ebbesen 1991, "On the form of
 *    forgetting", https://doi.org/10.1111/j.1467-9280.1991.tb00175.x): retention
 *    R = (1 + age / S)^(-PSI). S grows with how much the episode mattered. Whether a
 *    given person still holds it is one fixed seeded draw against R, so an episode
 *    forgotten stays forgotten and the answer is the same every time it is asked.
 *
 * AUTHORED (design choice, not a measured result): S0, SAL_GAIN, PSI, WITNESS_SHARE,
 * HEARSAY_SHARE, the salience of each act. The cited paper supports the power shape,
 * not these numbers.
 */
import { hashInts } from './NoorBrain';
import type { Act, Topic, Meaning } from './Dialogue';

/** how an exchange ended: agreed, refused, left open, or it turned ugly */
export type Outcome = 'agreed' | 'refused' | 'left_open' | 'ugly';

export type EpKind = 'said' | 'promised' | 'kept' | 'broken' | 'wronged' | 'helped' | 'thanked' | 'insulted' | 'threatened';

export interface Episode {
  id: number;
  month: number;
  kind: EpKind;
  by: number;
  to: number;
  topic: Topic;
  /** direction taken on the topic, -1..1 (0 when none was taken) */
  stance: number;
  amount: number;
  /** who else was there */
  present: number[];
  /** how much it mattered, 0..1 */
  salience: number;
  act?: Act;
  /** how it ended, when the exchange had an ending */
  ended?: Outcome;
}

export interface Book { eps: Episode[]; told: { ep: number; person: number; month: number }[]; next: number }
export const newBook = (): Book => ({ eps: [], told: [], next: 1 });

export const S0_MONTHS = 6;       // authored
export const SAL_GAIN = 8;        // authored: an episode of full salience is held 9x longer
export const PSI = 0.5;           // authored: forgetting exponent
export const WITNESS_SHARE = 0.6; // authored: a witness holds it less sharply than a party
export const HEARSAY_SHARE = 0.4; // authored: so does someone who was only told
export const SALIENCE_OF_ACT: Record<Act, number> = {
  greet: 0.1, ask: 0.15, inform: 0.3, agree: 0.25, praise: 0.35, thank: 0.5, complain: 0.5, petition: 0.5, offer: 0.5, concede: 0.5, refuse: 0.5, warn: 0.5,
  promise: 0.8, threaten: 0.8, insult: 0.8,
};
const KIND_OF_ACT: Partial<Record<Act, EpKind>> = { promise: 'promised', insult: 'insulted', threaten: 'threatened', thank: 'thanked' };

export function record(book: Book, e: Omit<Episode, 'id'>): Episode {
  const ep: Episode = { ...e, id: book.next++ };
  book.eps.push(ep);
  return ep;
}

/** Record a spoken line. Every line is remembered by someone; whether anyone still holds it is decided later by `holds`. */
export function recordLine(book: Book, line: Meaning, by: number, to: number, present: number[], month: number, ended?: Outcome): Episode {
  const kind = KIND_OF_ACT[line.act] ?? 'said';
  return record(book, { month, kind, by, to, topic: line.topic, stance: line.stance, amount: line.amount, present, salience: Math.min(1, SALIENCE_OF_ACT[line.act] * (0.6 + 0.8 * line.amount)), act: line.act, ended });
}
/** Record a deed (a kept or broken promise, a wrong, a help). */
export function recordDeed(book: Book, kind: EpKind, by: number, to: number, topic: Topic, amount: number, present: number[], month: number, salience = 0.85): Episode {
  return record(book, { month, kind, by, to, topic, stance: 0, amount, present, salience });
}
/** Someone tells someone else. Only an episode the teller holds can be told. */
export function tell(book: Book, epId: number, teller: number, listener: number, month: number, seed: number): boolean {
  const ep = book.eps.find((e) => e.id === epId);
  if (!ep || !holds(book, ep, teller, month, seed)) return false;
  if (!book.told.some((t) => t.ep === epId && t.person === listener)) book.told.push({ ep: epId, person: listener, month });
  return true;
}

const involved = (e: Episode, p: number): boolean => e.by === p || e.to === p;

/** How firmly person p holds the episode now, 0..1 (0 = never had it, or forgotten). */
export function retention(book: Book, e: Episode, p: number, month: number, seed: number): number {
  let share: number, from = e.month;
  if (involved(e, p)) share = 1;
  else if (e.present.includes(p)) share = WITNESS_SHARE;
  else {
    const t = book.told.find((x) => x.ep === e.id && x.person === p);
    if (!t) return 0;
    share = HEARSAY_SHARE; from = t.month;
  }
  const sal = e.salience * share;
  const S = S0_MONTHS * (1 + SAL_GAIN * sal);
  const R = Math.pow(1 + Math.max(0, month - from) / S, -PSI);
  const u = (hashInts(seed, e.id, p, 7717) % 10000) / 10000; // fixed draw per person and episode
  return u < R ? R * share : 0;
}
export const holds = (book: Book, e: Episode, p: number, month: number, seed: number): boolean => retention(book, e, p, month, seed) > 0;

/** Everything person p still holds, newest first. */
export function memoryOf(book: Book, p: number, month: number, seed: number): Episode[] {
  return book.eps.filter((e) => holds(book, e, p, month, seed)).sort((a, b) => b.month - a.month);
}
/** How many people heard it and still hold it. */
export function audienceNow(book: Book, e: Episode, people: Iterable<number>, month: number, seed: number): number {
  let n = 0;
  for (const p of people) if (p !== e.by && holds(book, e, p, month, seed)) n++;
  return n;
}
