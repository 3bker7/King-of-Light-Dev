/**
 * quarrelResolution — OUR resolution of a quarrel situation
 * (NoorBrain link study S6: NB-054 + NB-051 + NB-052,
 * 2026-12-05). The meeting engine (S5) GENERATES quarrel
 * situations and never resolves them; this is the single
 * place that does (§3.1 — our processor owns every decision
 * that moves money or changes state).
 *
 * Source: NoorBrain Quarrel.ts quarrel()/holdOf/settle and
 * Self.ts decide() (dev repo main, read 2026-12-05). Copied:
 * holdOf's shape, decide()'s mean-of-terms scoring (verbatim
 * weights), the winner read-off incl. the carries rule and
 * the chance tie-break, and the loser-event construction
 * (humiliated/provoked/betrayed).
 *
 * Adaptations, declared:
 *  - The pull bonus: his pullFromHopes reads his agenda
 *    machinery; ours reads the claimant's own hope for the
 *    stake's kind — want = 0.15 × clamp01(strength/100) when
 *    a hope matches the stake, else 0 (his 0.15 cap kept).
 *  - holdOf's worth term: min(1, worth/500) — worth here is
 *    OUR silver stake (S5: a wrong's amount, or the wealth
 *    gap ×100; measured range 0..1200), the same order as
 *    his stakes, so the term contributes its designed 0..0.2.
 *  - Money: the winner takes the stake from the loser IN
 *    GOLD (floor(worth/100), capped by the loser's actual
 *    purse — he pays what he has, up to the stake) through
 *    the established citizens→treasury→citizens clearing
 *    (chains.ts pattern), kinds private_purchase/private_sale,
 *    exact legs. When the stake floors to 0 gold, no gold
 *    moves and the outcome still stands — a quarrel over
 *    standing is not voided by an empty purse.
 *  - Learning (§3.2): the outcome folds into BOTH men's
 *    priors through applyPriorEvidence — the sole learning
 *    memory — under context `quarrel:<what>`: winner +8,
 *    loser −8 (authored, symmetric; a 'none' outcome folds
 *    nothing). NO second store is written.
 *  - TraitBook (NB-051/052): the loser's events are RETURNED
 *    in the result, not applied. Our TraitBook (E18) records
 *    trait-STEP changes on the five axes; his events move
 *    DISPOSITIONS, which in our model are DERIVED from traits
 *    (NB-032) and cannot be written directly — and no
 *    trait-change mechanic exists yet by design (E18's honest
 *    state). Inventing a disposition→trait mapping here
 *    would falsify the book's contract, so the application
 *    is REFUSED for now and the events ride the result for
 *    the first real trait mechanic. The settle-once law IS
 *    enforced here: a situation id settles at most once —
 *    his own warning ("the same result settled twice would
 *    double a man's change") is our failing-first check.
 */
import { transferGold, type GoldStateSlice } from './goldLedger';
import { applyPriorEvidence } from './priors';
import type { SituationRecord } from './meetings';
import type { MovementClaimant } from './movementView';
import type { Citizen } from './types';

export type QuarrelAct = 'refuse' | 'ask' | 'agree' | 'plead' | 'warn';

export interface Situation {
  pressure: number;
  gain: number;
  insult: number;
  risk: number;
  forWhom?: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Self.ts decide(), copied: each act scored by the MEAN of
 *  its terms (a sum rewards the act with the most terms —
 *  his measured warning, kept). */
export function decideAct(
  d: MovementClaimant['dispositions'],
  s: Situation,
): QuarrelAct {
  const terms: Record<QuarrelAct, number[]> = {
    refuse: [s.pressure * (1 - d.patience) * 1.2, s.insult * (0.4 + d.anger), d.pride * 0.4 * s.pressure],
    ask: [s.pressure * d.patience * 1.4, s.risk * 0.3],
    agree: [s.gain * (0.3 + d.greed), (1 - s.pressure) * 0.3, (s.forWhom ?? 0) * (0.3 + d.loyalty)],
    plead: [s.risk * (0.4 + d.fear), s.pressure * d.fear * 0.5],
    warn: [s.insult * (0.3 + d.anger) * (0.5 + d.pride), (s.forWhom ?? 0) * d.loyalty * 0.6],
  };
  let best: QuarrelAct = 'agree';
  let bestW = -1;
  for (const k of Object.keys(terms) as QuarrelAct[]) {
    const arr = terms[k];
    const v = arr.reduce((x, y) => x + y, 0) / arr.length;
    if (v > bestW) { bestW = v; best = k; }
  }
  return best;
}

/** How much this situation touches what he carries
 *  (Self.ts SelfPull). */
export interface SelfPull {
  dreamFit: number;
  taskFit: number;
  dreamStrength: number;
}

/** Self.ts fitOf, adapted: dreamFit is 1 when the topic IS
 *  his dream kind; taskFit is dreamFit × 0.4 — his 'doing'
 *  agenda step (× 1) has no counterpart on our claimant (our
 *  dream carries progress, not agenda steps), so the step
 *  term takes his not-doing value; dreamStrength is
 *  clamp01(1 − progress), his formula. */
export function pullForClaimant(c: MovementClaimant, topic: string): SelfPull {
  const dreamFit = c.movementDream.kind === topic ? 1 : 0;
  return {
    dreamFit,
    taskFit: dreamFit * 0.4,
    dreamStrength: clamp01(1 - c.movementDream.progress),
  };
}

/**
 * NB-049 under NB-050's law (S9): the decision with what he
 * is carrying in it. Same five acts and terms as decideAct;
 * the pull changes only two INPUTS — gain, and patience
 * inside the ask term only — because the cap (0.15, the
 * design's own) is spent INSIDE the terms, never on top of
 * the score and never as extra terms in the mean (his two
 * measured warnings: an on-top bonus let the want decide
 * alone; a zero extra term corrupts the mean, so a pull that
 * does not fit leaves NO trace — this returns decideAct
 * untouched when the want is 0).
 */
export function decideWithSelf(
  d: MovementClaimant['dispositions'],
  s: Situation,
  pull: SelfPull | null,
): QuarrelAct {
  if (!pull) return decideAct(d, s);
  const want = 0.15 * clamp01(clamp01(pull.dreamStrength) * clamp01(pull.dreamFit) * 0.6 + clamp01(pull.taskFit) * 0.4);
  if (want <= 0) return decideAct(d, s);
  const terms: Record<QuarrelAct, number[]> = {
    refuse: [s.pressure * (1 - d.patience) * 1.2, s.insult * (0.4 + d.anger), d.pride * 0.4 * s.pressure],
    ask: [s.pressure * clamp01(d.patience + want) * 1.4, s.risk * 0.3],
    agree: [clamp01(s.gain + want) * (0.3 + d.greed), (1 - s.pressure) * 0.3, (s.forWhom ?? 0) * (0.3 + d.loyalty)],
    plead: [s.risk * (0.4 + d.fear), s.pressure * d.fear * 0.5],
    warn: [s.insult * (0.3 + d.anger) * (0.5 + d.pride), (s.forWhom ?? 0) * d.loyalty * 0.6],
  };
  let best: QuarrelAct = 'agree';
  let bestW = -1;
  for (const k of Object.keys(terms) as QuarrelAct[]) {
    const arr = terms[k];
    const v = arr.reduce((x, y) => x + y, 0) / arr.length;
    if (v > bestW) { bestW = v; best = k; }
  }
  return best;
}

/** Quarrel.ts holdOf, copied shape (see header for the worth
 *  term's scale note). */
export function holdOf(
  c: MovementClaimant,
  closeness: number,
  worthSilver: number,
): number {
  const close = clamp01(closeness);
  const stand = clamp01(c.standing);
  return clamp01(
    0.2 + stand * 0.5 + c.dispositions.anger * 0.25 +
    Math.min(1, worthSilver / 500) * 0.2 - close * 0.35 -
    c.dispositions.patience * 0.15,
  );
}

export interface TraitEventLike {
  kind: 'humiliated' | 'provoked' | 'betrayed';
  cause: string;
}

export interface QuarrelResolution {
  winner: 'a' | 'b' | 'none';
  why: string;
  actA: QuarrelAct;
  actB: QuarrelAct;
  holdA: number;
  holdB: number;
  /** gold actually moved loser -> winner (0 when none) */
  movedGold: number;
  eventsA: TraitEventLike[];
  eventsB: TraitEventLike[];
  /** false when the situation id was already settled */
  settled: boolean;
}

export interface ResolveQuarrelInput<S extends GoldStateSlice> {
  state: S;
  situation: SituationRecord;
  /** stable id of this situation instance (settle-once key) */
  situationId: string;
  a: MovementClaimant;
  b: MovementClaimant;
  closeness: number;
  month: number;
  seed: number;
  /** ids already settled — the caller owns the set */
  settledIds: ReadonlySet<string>;
  /** a promise the OTHER man made this man about the stake,
   *  still held (the betrayed event's cause); null when none */
  promisedByOtherTo?: (loserId: number, otherId: number) => boolean;
}

/**
 * Resolve one quarrel situation against the live state.
 * Returns the (possibly unchanged) state and the resolution.
 * Pure with respect to everything except the gold ledger's
 * entry counter, which transferGold owns.
 */
export function resolveQuarrel<S extends GoldStateSlice>(
  input: ResolveQuarrelInput<S>,
): { state: S; resolution: QuarrelResolution } {
  const { situation, a, b, month, seed } = input;
  const empty: QuarrelResolution = {
    winner: 'none', why: 'already settled', actA: 'ask', actB: 'ask',
    holdA: 0, holdB: 0, movedGold: 0, eventsA: [], eventsB: [], settled: false,
  };
  if (input.settledIds.has(input.situationId)) {
    return { state: input.state, resolution: empty };
  }
  const stake = situation.stake;
  const wantBonus = (c: MovementClaimant) => {
    const hope = c.wants.find((w) => w.active && w.kind === stake.what);
    return hope ? 0.15 * clamp01(hope.strength / 100) : 0;
  };
  const holdA = Math.min(1, holdOf(a, input.closeness, stake.worth) + wantBonus(a));
  const holdB = Math.min(1, holdOf(b, input.closeness, stake.worth) + wantBonus(b));
  const peace = 0.15 + clamp01(input.closeness) * 0.4;
  const sitA: Situation = {
    pressure: holdB, gain: peace,
    insult: stake.public ? 0.4 + holdB * 0.3 : holdB * 0.2,
    risk: holdB * 0.6, forWhom: 0,
  };
  const sitB: Situation = {
    pressure: holdA, gain: peace,
    insult: stake.public ? 0.4 + holdA * 0.3 : holdA * 0.2,
    risk: holdA * 0.6, forWhom: 0,
  };
  const actA = decideAct(a.dispositions, sitA);
  const actB = decideAct(b.dispositions, sitB);

  const MEANING: Record<QuarrelAct, string> = {
    agree: 'gives it up', refuse: 'holds to it', ask: 'asks for time',
    plead: 'asks for mercy', warn: 'threatens',
  };
  const claims = (x: QuarrelAct) => x === 'refuse' || x === 'warn';
  const gives = (x: QuarrelAct) => x === 'agree' || x === 'plead';
  const carries = (claimerHold: number, otherHold: number) => claimerHold + 0.15 >= otherHold;
  let winner: 'a' | 'b' | 'none' = 'none';
  let why = '';
  if (claims(actA) && !claims(actB)) {
    if (carries(holdA, holdB)) { winner = 'a'; why = `A ${MEANING[actA]}, B ${MEANING[actB]}`; }
    else { winner = 'b'; why = `A ${MEANING[actA]} but B had too much behind him to be moved by it, so B ${MEANING[actB]}`; }
  } else if (claims(actB) && !claims(actA)) {
    if (carries(holdB, holdA)) { winner = 'b'; why = `B ${MEANING[actB]}, A ${MEANING[actA]}`; }
    else { winner = 'a'; why = `B ${MEANING[actB]} but A had too much behind him to be moved by it, so A ${MEANING[actA]}`; }
  } else if (claims(actA) && claims(actB)) {
    const aThreat = actA === 'warn';
    const bThreat = actB === 'warn';
    if (aThreat !== bThreat) { winner = aThreat ? 'a' : 'b'; why = 'both held to it, the one who threatened carried it'; }
    else if (Math.abs(holdA - holdB) > 0.05) { winner = holdA > holdB ? 'a' : 'b'; why = 'both held to it, the one with more behind him carried it'; }
    else { winner = ((a.id * 7919 + b.id * 104729 + seed + month) % 2 === 0) ? 'a' : 'b'; why = 'both held to it and neither could move the other, so it fell to chance'; }
  } else if (gives(actA) && gives(actB)) { winner = 'none'; why = 'both gave way, so nothing was settled'; }
  else if (gives(actA)) { winner = 'b'; why = `A ${MEANING[actA]}, B ${MEANING[actB]}`; }
  else if (gives(actB)) { winner = 'a'; why = `B ${MEANING[actB]}, A ${MEANING[actA]}`; }
  else { winner = 'none'; why = 'both asked for time, so the thing stayed where it was'; }

  // The loser's events (Quarrel.ts lose(), copied kinds).
  const eventsA: TraitEventLike[] = [];
  const eventsB: TraitEventLike[] = [];
  const lose = (who: 'a' | 'b') => {
    const act = who === 'a' ? actA : actB;
    const loser = who === 'a' ? a : b;
    const other = who === 'a' ? b : a;
    const list = who === 'a' ? eventsA : eventsB;
    if (stake.public && act === 'plead') {
      list.push({ kind: 'humiliated', cause: `begging ${other.id} for the ${stake.what} in front of others` });
    }
    if (act === 'refuse' || act === 'ask') {
      list.push({ kind: 'provoked', cause: `${other.id} took the ${stake.what} he would not give up` });
    }
    if (input.promisedByOtherTo?.(loser.id, other.id)) {
      list.push({ kind: 'betrayed', cause: `${other.id} promised him the ${stake.what} and then took it` });
    }
  };
  if (winner === 'a') lose('b');
  else if (winner === 'b') lose('a');

  // Money + learning, through the lawful paths only.
  let state = input.state;
  let movedGold = 0;
  if (winner !== 'none' && state.citizens) {
    const winnerC = winner === 'a' ? a : b;
    const loserC = winner === 'a' ? b : a;
    const stakeGold = Math.floor(stake.worth / 100);
    // the loser pays what he actually has, up to the stake
    const loserPurse = state.citizens.find((c) => c.id === loserC.id)?.wealth ?? 0;
    const payable = Math.min(stakeGold, Math.max(0, loserPurse));
    if (payable > 0) {
      const txIn = transferGold(state, {
        from: 'citizens', to: 'treasury', amount: payable,
        kind: 'private_purchase', labelAr: 'تسوية نزاع',
        citizenId: loserC.id, exact: true,
      });
      if (txIn.ok) {
        const txOut = transferGold(txIn.state, {
          from: 'treasury', to: 'citizens', amount: payable,
          kind: 'private_sale', labelAr: 'تسوية نزاع',
          citizenId: winnerC.id, exact: true,
        });
        if (txOut.ok) {
          state = txOut.state;
          movedGold = payable;
        }
      }
    }
    const context = `quarrel:${stake.what}`.slice(0, 40);
    const citizens = (state.citizens ?? []).map((c: Citizen) => {
      if (c.id === winnerC.id) return applyPriorEvidence(c, context, 8, month);
      if (c.id === loserC.id) return applyPriorEvidence(c, context, -8, month);
      return c;
    });
    state = { ...state, citizens };
  }

  return {
    state,
    resolution: {
      winner, why, actA, actB, holdA, holdB, movedGold,
      eventsA, eventsB, settled: true,
    },
  };
}
