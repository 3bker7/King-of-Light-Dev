/**
 * TraitBook — the audit ledger for trait changes (Chain Step 5,
 * NB-052, E18).
 *
 * Source: NoorBrain Self.ts TraitBook + recordChange + changesOf
 * (commit b506525), READ. COPIED the store shape + the API,
 * ADAPTED the record to OUR traits (see TraitChange).
 *
 * The law (from the source, kept whole): every change of a
 * disposition/trait is written down with what caused it — trait,
 * old value, new value, event id, reason, month — so a character
 * can be asked why she is where she is. The owning layer fills
 * the book and reads it; NOTHING else writes it. Change with a
 * reason, never drift.
 *
 * Composite: this book + the decision-trace recorder
 * (traceRecorder.ts) are the two audit ledgers feeding D3's
 * "why" reading — decisions with reasons on one side, trait
 * changes with reasons on this side. Both are append-only; both
 * are read oldest-first per entity.
 *
 * HONEST STATE (recorded, not hidden): no living citizen's
 * traits change in our game today — traits are set at
 * genesis/birth (inheritTraits) and never move after — so this
 * book has NO live writers yet. It is the designated store +
 * the enforced law + the tests, so the first trait-change
 * mechanic plugs into a verified store instead of inventing
 * one. The first writer arrives with the first mechanic that
 * moves a trait (NB-051's event table was NOT linked, so no
 * event moves a trait today).
 */
import type { CitizenTraitAxis } from '../types';

/** One trait step, our scale: -2..+2 (TraitSteps). */
export const TRAIT_STEP_MIN = -2;
export const TRAIT_STEP_MAX = 2;

/** One change of one trait, with everything needed to explain
 *  it. Never a silent move. ADAPTED from the source's
 *  TraitChange: `trait` is one of OUR five CitizenTraitAxis
 *  poles (not the six 0..1 dispositions — those are DERIVED
 *  from these traits by NB-032, pure and read-only, so a
 *  disposition's history is read through its trait); old/next
 *  are TraitSteps; `points` is next - old IN STEPS (one step =
 *  one point — our steps ARE the scale, no 0..100 mapping is
 *  invented). The event is carried as eventId + reason + month
 *  (the cause, as a free string — the same convention as the
 *  decision-trace recorder's reason); there is no TraitEventKind
 *  union here because no event in our game moves a trait yet. */
export interface TraitChange {
  trait: CitizenTraitAxis;
  old: number;
  next: number;
  points: number;
  eventId: number;
  reason: string;
  month: number;
}

/** The record of what moved a citizen's traits. The change
 *  already carries everything the design asks for (trait, old,
 *  new, event id, reason, month), so the book is only the place
 *  they are kept. */
export interface TraitBook {
  entries: TraitChange[];
}

export function newTraitBook(): TraitBook {
  return { entries: [] };
}

function isStep(v: number): boolean {
  return Number.isInteger(v) && v >= TRAIT_STEP_MIN && v <= TRAIT_STEP_MAX;
}

/** Append one change to the caller's book (the same object is
 *  returned — the owning layer owns the book). The record's
 *  contract is enforced, loudly and locally: the reason must be
 *  non-empty, old/next must be TraitSteps (-2..+2), and points
 *  must BE next - old. A change that breaks the contract is
 *  REFUSED (thrown), never written silently — a reasonless or
 *  self-contradicting change is a programming error, and the
 *  book never records an impossible trait. */
export function recordChange(book: TraitBook, change: TraitChange): TraitBook {
  if (typeof change.reason !== 'string' || change.reason.trim().length === 0) {
    throw new Error('TraitBook: a trait change without a reason is refused — change with a reason, never drift.');
  }
  if (!isStep(change.old) || !isStep(change.next)) {
    throw new Error(
      `TraitBook: a trait change outside the ${TRAIT_STEP_MIN}..${TRAIT_STEP_MAX} step contract is refused (old=${change.old}, next=${change.next}).`,
    );
  }
  if (change.points !== change.next - change.old) {
    throw new Error(
      `TraitBook: a trait change whose points disagree with old/next is refused (points=${change.points}, next-old=${change.next - change.old}).`,
    );
  }
  book.entries.push(change);
  return book;
}

/** Every change that moved one trait, oldest first. */
export function changesOf(book: TraitBook, trait: CitizenTraitAxis): TraitChange[] {
  return book.entries.filter((e) => e.trait === trait);
}
