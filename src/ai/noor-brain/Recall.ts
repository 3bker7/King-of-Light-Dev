/**
 * Recall.ts - what a character can bring up, and how firmly, when he speaks.
 *
 * Memory.ts holds the episodes and decides what anyone still remembers. This file turns that into something a line can be built on:
 * given a speaker, a listener, a subject and the month, it returns the one past exchange he is most likely to raise, with what was
 * said, who was there, how long ago, and how it ended. Speech.ts can then say "you promised this last spring and then refused" because
 * the facts behind that sentence come from here, not from a stored line.
 *
 * Rules, all from the owner and from Memory.ts:
 *  - he can only raise what he still holds (Memory.retention), so a forgotten exchange cannot come up;
 *  - an exchange with this listener outranks one he only witnessed, which outranks one he was only told about;
 *  - the recent outranks the old, and a promise outranks small talk;
 *  - he can never raise a subject he has no episode about. A character who was not there stays silent about it.
 *
 * AUTHORED (design choice, not a measured result): RECENCY_MONTHS and the weights in WEIGHT below.
 */
import { memoryOf, retention, type Book, type Episode, type Outcome, type EpKind } from './Memory';
import type { Topic } from './Dialogue';

export const RECENCY_MONTHS = 24; // authored: after this, only a heavy episode still feels recent
const WEIGHT: Partial<Record<EpKind, number>> = { promised: 1.0, broken: 1.0, kept: 0.9, wronged: 1.0, insulted: 0.8, threatened: 0.9, helped: 0.7, thanked: 0.5, said: 0.4 };

export interface Recall {
  ep: Episode;
  /** how firmly he holds it now, 0..1 */
  strength: number;
  monthsAgo: number;
  /** was he a party to it, or only there */
  party: boolean;
  /** did the listener say it, or did he */
  byListener: boolean;
  ended?: Outcome;
}

/** The exchange he is most likely to raise about this subject with this listener. Null when he holds nothing about it. */
export function recallAbout(book: Book, me: number, listener: number, topic: Topic, month: number, seed: number): Recall | null {
  let best: Recall | null = null; let bestScore = 0;
  for (const ep of memoryOf(book, me, month, seed)) {
    if (ep.topic !== topic) continue;
    const party = ep.by === me || ep.to === me;
    const aboutListener = ep.by === listener || ep.to === listener;
    const witnessed = ep.present.includes(me);
    if (!party && !aboutListener && !witnessed) continue; // what he was only told about is not his to raise as if he saw it
    const strength = retention(book, ep, me, month, seed);
    if (strength <= 0) continue;
    const monthsAgo = Math.max(0, month - ep.month);
    const recency = 1 / (1 + monthsAgo / RECENCY_MONTHS);
    const place = party ? 1 : witnessed ? 0.6 : 0.35; // he was in it, or he saw it, or he only heard of it
    const score = strength * (WEIGHT[ep.kind] ?? 0.4) * recency * place * (aboutListener ? 1.2 : 1);
    if (score > bestScore) { bestScore = score; best = { ep, strength, monthsAgo, party, byListener: ep.by === listener, ended: ep.ended }; }
  }
  return best;
}

/** Can he raise this subject to this man at all? */
export const canRaise = (book: Book, me: number, listener: number, topic: Topic, month: number, seed: number): boolean =>
  recallAbout(book, me, listener, topic, month, seed) !== null;

/** Everything he could raise with this man, strongest first. Used when a line may mention more than one thing. */
export function openSubjects(book: Book, me: number, listener: number, month: number, seed: number): Recall[] {
  const topics = new Set<Topic>(memoryOf(book, me, month, seed).map((e) => e.topic));
  return [...topics].map((t) => recallAbout(book, me, listener, t, month, seed)).filter((r): r is Recall => r !== null).sort((a, b) => b.strength - a.strength);
}
