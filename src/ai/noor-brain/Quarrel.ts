/**
 * Quarrel.ts - two men and one thing they both want. NEW FILE. Reads minds, their dispositions, their hopes and the book of what passed
 * between them; writes none of them, and moves no gold. No dependencies beyond the self layer and the memory of deeds.
 *
 * Why a separate file: everything in Self.ts decides what one man does about a situation that is handed to him. Two men who want the
 * same field are not two separate situations, because what each one does changes what the other is facing. This file is the smallest
 * thing that closes that loop: one stake, two claims, one outcome, and what each of them remembers of it afterwards.
 *
 * Research behind the shape: a dispute between two people of unequal standing is settled by who can credibly hold out rather than by
 * who is right (Bacharach and Lawler, "Bargaining: Power, Tactics and Outcomes", 1981), and the loser of a public dispute carries the
 * loss as a grievance that outlives the stake itself (the grievance record and its half-life already used in the memory layer).
 *
 * Owner laws applied here:
 *  - money moves only through transferGold, so this file never moves any. It says who holds the right to the stake; the game moves
 *    the gold.
 *  - every cause has an effect: every outcome writes down what each man carries away from it, even when that is nothing.
 */
import type { Mind, Topic } from './Dialogue';
import { dispositionsOf, decideWithSelf, agendaOf, dreamOf, hopesOf, pullFromHopes, throughEventsInto, type Dispositions, type SelfAct, type Situation, type TraitEvent, type TraitBook } from './Self';
import type { Book, Episode } from './Memory';

/** The thing both of them want. `public` means there are witnesses, which is what turns a loss into a humiliation. */
export interface Stake { what: Topic; worth: number; public: boolean }

/** One man in the quarrel: who he is, what he is made of, and what he carries. */
export interface Claimant { m: Mind; d: Dispositions; hopes: ReturnType<typeof hopesOf>; dream: ReturnType<typeof dreamOf> }

export function claimantOf(m: Mind, seed: number, month: number): Claimant {
  return { m, d: dispositionsOf(m, seed), hopes: hopesOf(m, seed, month), dream: dreamOf(m, seed, month) };
}

/** What one man did, in the five acts the self layer already decides between, read as quarrel acts. */
export type QuarrelAct = SelfAct;

/**
 * What each act means in a quarrel, stated once so nothing has to guess later: agreeing is giving the thing up, refusing is holding to
 * it, asking is asking for time, pleading is asking for mercy, warning is a threat.
 */
export const MEANING: Record<QuarrelAct, string> = {
  agree: 'gives it up',
  refuse: 'holds to it',
  ask: 'asks for time',
  plead: 'asks for mercy',
  warn: 'threatens',
};

export interface QuarrelResult {
  a: QuarrelAct;
  b: QuarrelAct;
  /** who holds the right to the stake at the end, or none when it is left open */
  winner: 'a' | 'b' | 'none';
  /** in words, why it ended that way */
  why: string;
  /** what each carries away; empty when nothing came of it for him */
  eventsA: TraitEvent[];
  eventsB: TraitEvent[];
  /** how hard each of them held out, 0..1, for the record */
  holdA: number;
  holdB: number;
  /** whether there were witnesses, which is what lets anyone else ever hear of it */
  public: boolean;
}

/**
 * How hard a man holds out for the thing. Standing and what he owns make him harder to move; how close he is to the other man makes him
 * easier; his anger pushes him the other way. Authored weights, not measured.
 */
export function holdOf(c: Claimant, other: number, worth: number): number {
  const close = Math.max(0, Math.min(1, c.m.closeness?.[other] ?? 0));
  const stand = Math.max(0, Math.min(1, c.m.standing));
  return Math.max(0, Math.min(1, 0.2 + stand * 0.5 + c.d.anger * 0.25 + Math.min(1, worth / 500) * 0.2 - close * 0.35 - c.d.patience * 0.15));
}

/** What a man was promised about this stake by the other, if anything he still holds in memory. */
function promisedAbout(book: Book, by: number, to: number, what: Topic): Episode | null {
  for (const e of book.eps) if (e.by === by && e.to === to && e.topic === what && (e.kind === 'promised' || e.kind === 'kept')) return e;
  return null;
}

/**
 * The quarrel. Each man's situation is built from the other's hold on the thing, so neither decision is made in ignorance of the other.
 * The outcome is then read off the two acts and their holds; no third decision is made on top.
 */
export function quarrel(A: Claimant, B: Claimant, stake: Stake, book: Book, month: number, seed: number): QuarrelResult {
  const pullA = pullFromHopes(A.hopes, agendaOf(A.dream, month), stake.what, month, stake.worth > 400);
  const pullB = pullFromHopes(B.hopes, agendaOf(B.dream, month), stake.what, month, stake.worth > 400);
  // What he wants makes him hold out harder rather than making him agree: in a quarrel agreeing means giving the thing up, so the pull
  // cannot go where the self layer usually puts it. Measured before this change: the man with standing and means gave the field away in
  // 110 of 400 quarrels, because agreeing scored well on the value of the very stake that agreeing loses him.
  const want = (p: ReturnType<typeof pullFromHopes>) => (p ? 0.15 * Math.max(0.001, p.dreamStrength * p.dreamFit * 0.6 + p.taskFit * 0.4) : 0);
  const holdA = Math.min(1, holdOf(A, B.m.id, stake.worth) + want(pullA));
  const holdB = Math.min(1, holdOf(B, A.m.id, stake.worth) + want(pullB));
  // giving way is worth the peace it buys and nothing else: what the stake is worth sits on the other side of the decision, in holding to it
  const peace = (c: Claimant, other: number) => 0.15 + Math.max(0, Math.min(1, c.m.closeness?.[other] ?? 0)) * 0.4;
  const sitA: Situation = { pressure: holdB, gain: peace(A, B.m.id), insult: stake.public ? 0.4 + holdB * 0.3 : holdB * 0.2, risk: holdB * 0.6, forWhom: 0 };
  const sitB: Situation = { pressure: holdA, gain: peace(B, A.m.id), insult: stake.public ? 0.4 + holdA * 0.3 : holdA * 0.2, risk: holdA * 0.6, forWhom: 0 };
  const a = decideWithSelf(A.d, sitA, null);
  const b = decideWithSelf(B.d, sitB, null);

  const claims = (x: QuarrelAct) => x === 'refuse' || x === 'warn';
  const gives = (x: QuarrelAct) => x === 'agree' || x === 'plead';
  let winner: 'a' | 'b' | 'none' = 'none';
  let why = '';
  // A claim only carries if the man behind it is not far weaker than the man who did not bother to make one. Measured before this rule:
  // the man with standing and means lost 85 of 400 against a poor man's 216, because a man with nothing pressing on him is relaxed and
  // asks for time while the man who feels the weight of the other refuses, so the weaker man ended up the one claiming.
  const carries = (claimerHold: number, otherHold: number) => claimerHold + 0.15 >= otherHold;
  if (claims(a) && !claims(b)) {
    if (carries(holdA, holdB)) { winner = 'a'; why = `A ${MEANING[a]}, B ${MEANING[b]}`; }
    else { winner = 'b'; why = `A ${MEANING[a]} but B had too much behind him to be moved by it, so B ${MEANING[b]}`; }
  } else if (claims(b) && !claims(a)) {
    if (carries(holdB, holdA)) { winner = 'b'; why = `B ${MEANING[b]}, A ${MEANING[a]}`; }
    else { winner = 'a'; why = `B ${MEANING[b]} but A had too much behind him to be moved by it, so A ${MEANING[a]}`; }
  }
  else if (claims(a) && claims(b)) {
    const aThreat = a === 'warn', bThreat = b === 'warn';
    if (aThreat !== bThreat) { winner = aThreat ? 'a' : 'b'; why = `both held to it, the one who threatened carried it`; }
    else if (Math.abs(holdA - holdB) > 0.05) { winner = holdA > holdB ? 'a' : 'b'; why = `both held to it, the one with more behind him carried it`; }
    else { winner = ((A.m.id * 7919 + B.m.id * 104729 + seed + month) % 2 === 0) ? 'a' : 'b'; why = 'both held to it and neither could move the other, so it fell to chance'; }
  } else if (gives(a) && gives(b)) { winner = 'none'; why = 'both gave way, so nothing was settled'; }
  else if (gives(a)) { winner = 'b'; why = `A ${MEANING[a]}, B ${MEANING[b]}`; }
  else if (gives(b)) { winner = 'a'; why = `B ${MEANING[b]}, A ${MEANING[a]}`; }
  else { winner = 'none'; why = 'both asked for time, so the thing stayed where it was'; }

  const eventsA: TraitEvent[] = [];
  const eventsB: TraitEvent[] = [];
  const lose = (who: 'a' | 'b') => {
    const c = who === 'a' ? A : B, act = who === 'a' ? a : b, other = who === 'a' ? B : A;
    const list = who === 'a' ? eventsA : eventsB;
    const n = () => list.length + 1;
    if (stake.public && act === 'plead') list.push({ id: n(), kind: 'humiliated', month, cause: `begging ${other.m.id} for the ${stake.what} in front of others` });
    if ((act === 'refuse' || act === 'ask') && other.m.id) list.push({ id: n(), kind: 'provoked', month, cause: `${other.m.id} took the ${stake.what} he would not give up` });
    const promise = promisedAbout(book, other.m.id, c.m.id, stake.what);
    if (promise) list.push({ id: n(), kind: 'betrayed', month, cause: `${other.m.id} promised him the ${stake.what} and then took it` });
  };
  if (winner === 'a') lose('b');
  else if (winner === 'b') lose('a');
  return { a, b, winner, why, eventsA, eventsB, holdA, holdB, public: stake.public };
}

/**
 * What the quarrel leaves behind in the two men. The events each of them carries away are applied to his dispositions and written into
 * the book of what moved him, so a man who is humiliated in public is not the same man at the next quarrel. The caller settles once: the
 * same result settled twice would double a man's change.
 *
 * This is where the loop closes: the quarrel is read off what the men are, and what it costs them changes what they are, which is what
 * the next quarrel is read off.
 */
export function settle(book: TraitBook, A: Claimant, B: Claimant, result: QuarrelResult): { A: Claimant; B: Claimant; changes: number } {
  const a = throughEventsInto(book, A.d, result.eventsA);
  const b = throughEventsInto(book, B.d, result.eventsB);
  return { A: { ...A, d: a.d }, B: { ...B, d: b.d }, changes: a.changes.length + b.changes.length };
}
