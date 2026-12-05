/**
 * Reputation.ts - what the men who watched a quarrel now think of the two who fought it. NEW FILE. Reads the record of a quarrel, the book
 * of what passed and the closeness each witness has to each of them; writes no standing and moves no gold: it says what each witness would
 * now think, and the game applies it.
 *
 * Why it exists: Quarrel.ts settles what happens between two men and what each carries away, but nobody else in the model knows it
 * happened, so a man can lose ten public quarrels and be spoken to exactly as before. A witness is the smallest thing that makes a
 * quarrel cost a man something beyond the thing itself.
 *
 * Research behind the shape:
 *  - a bystander's view of a person comes mostly from what he saw that person do, and it spreads to people who did not see it but heard it
 *    described, weakening with each telling: reputation as second-hand social information (Emler, "A social psychology of reputation",
 *    European Review of Social Psychology 1, 1990).
 *  - a witness weighs what he saw against what he already thought of the man, so one quarrel moves a settled view less than an unsettled
 *    one, and a man defends rather than judges someone he is close to.
 *
 * Owner laws applied: nothing is written to a person, no standing changes by itself, and no gold moves.
 */
import type { Book } from './Memory';
import type { QuarrelResult, Claimant } from './Quarrel';

/** What one witness would now think of one of the two men. */
export interface StandingChange {
  /** who is doing the thinking */
  viewer: number;
  /** who he is thinking about */
  subject: number;
  /** how much his view of him moves, -1..1, for the game to apply to whatever scale it keeps */
  delta: number;
  /** what he saw or heard, in words */
  why: string;
  /** true when he was there, false when he only heard of it */
  saw: boolean;
}

/** How far a view moves: less for a man he is close to, and less for a story than for the sight of it. */
function weightFor(viewer: Claimant, subject: number, saw: boolean): number {
  const close = Math.max(0, Math.min(1, viewer.m.closeness?.[subject] ?? 0));
  return Math.max(0, (saw ? 0.12 : 0.05) * (1 - close * 0.6));
}

/**
 * The quarrel as the men standing around it take it. Only a quarrel somebody saw moves anybody: what happens with no witnesses is known to
 * nobody but the two of them, which is the whole difference between a quarrel and a shame.
 */
export function witnessed(result: QuarrelResult, A: Claimant, B: Claimant, witnesses: Claimant[]): StandingChange[] {
  const out: StandingChange[] = [];
  if (result.winner === 'none') return out;
  // a quarrel nobody could see is not one anyone can judge, whatever men were standing near
  if (!result.public) return out;
  const win = result.winner === 'a' ? A : B, lose = result.winner === 'a' ? B : A;
  for (const w of witnesses) {
    if (w.m.id === A.m.id || w.m.id === B.m.id) continue;
    const up = weightFor(w, win.m.id, true), down = weightFor(w, lose.m.id, true);
    if (up > 0) out.push({ viewer: w.m.id, subject: win.m.id, delta: up, why: 'he held to it and was not moved', saw: true });
    if (down > 0) out.push({ viewer: w.m.id, subject: lose.m.id, delta: -down, why: 'he lost it in front of others', saw: true });
  }
  return out;
}

/**
 * The same quarrel as it reaches a man who was not there. A story is worth less than the sight of it, and it only counts when it comes from
 * someone the listener is close to; a story from a stranger moves nothing.
 */
export function heardOf(result: QuarrelResult, A: Claimant, B: Claimant, listeners: Claimant[], teller: number): StandingChange[] {
  const out: StandingChange[] = [];
  if (result.winner === 'none' || !result.public) return out;
  const win = result.winner === 'a' ? A : B, lose = result.winner === 'a' ? B : A;
  for (const l of listeners) {
    if (l.m.id === A.m.id || l.m.id === B.m.id || l.m.id === teller) continue;
    const trust = Math.max(0, Math.min(1, l.m.closeness?.[teller] ?? 0));
    if (trust <= 0) continue;
    const up = weightFor(l, win.m.id, false) * trust, down = weightFor(l, lose.m.id, false) * trust;
    if (up > 0) out.push({ viewer: l.m.id, subject: win.m.id, delta: up, why: `he heard from ${teller} that he held to it`, saw: false });
    if (down > 0) out.push({ viewer: l.m.id, subject: lose.m.id, delta: -down, why: `he heard from ${teller} that he lost it`, saw: false });
  }
  return out;
}

/** Everything a quarrel did to how the town sees the two men, seen and heard, added up per viewer and subject. */
export function standingAfter(changes: StandingChange[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const c of changes) {
    const k = `${c.viewer}->${c.subject}`;
    m.set(k, (m.get(k) ?? 0) + c.delta);
  }
  return m;
}

/**
 * A story does not stop at the man who was told it. He tells the men he is close to, and they tell the men they are close to, and it gets
 * weaker at every step until it is worth nothing. `spreadStory` walks that chain: each hop only reaches men the teller is close to
 * (closeness above TELL_AT), each hop carries a third of the last one, and it stops when a telling is worth less than WORTH_TELLING.
 *
 * Design choice, not a measured result: those three numbers. The sources describe a story weakening with each telling; they do not say by
 * how much, and the town measurement says what these do.
 */
export const TELL_AT = 0.3;
export const HOP_SHARE = 1 / 3;
export const WORTH_TELLING = 0.005;

export function spreadStory(result: QuarrelResult, A: Claimant, B: Claimant, tellers: Claimant[], townsfolk: Claimant[], firstHand: StandingChange[]): { changes: StandingChange[]; reached: number[]; hops: number } {
  const out: StandingChange[] = [...firstHand];
  if (result.winner === 'none' || !result.public) return { changes: out, reached: [], hops: 0 };
  const win = result.winner === 'a' ? A : B, lose = result.winner === 'a' ? B : A;
  let frontier = tellers.filter((t) => t.m.id !== A.m.id && t.m.id !== B.m.id);
  const reached = new Set<number>(frontier.map((t) => t.m.id));
  let hops = 0;
  let weight = (frontier[0] ? weightFor(frontier[0], win.m.id, false) : 0) * HOP_SHARE;
  while (frontier.length && weight >= WORTH_TELLING && hops < 6) {
    hops++;
    const next: Claimant[] = [];
    for (const teller of frontier) {
      for (const l of townsfolk) {
        if (reached.has(l.m.id) || l.m.id === A.m.id || l.m.id === B.m.id) continue;
        const close = Math.max(0, Math.min(1, l.m.closeness?.[teller.m.id] ?? 0));
        if (close < TELL_AT) continue;
        out.push({ viewer: l.m.id, subject: win.m.id, delta: weight * close, why: `he heard from ${teller.m.id} that he held to it`, saw: false });
        out.push({ viewer: l.m.id, subject: lose.m.id, delta: -weight * close, why: `he heard from ${teller.m.id} that he lost it`, saw: false });
        reached.add(l.m.id);
        next.push(l);
      }
    }
    frontier = next;
    weight *= HOP_SHARE;
  }
  return { changes: out, reached: [...reached], hops };
}
