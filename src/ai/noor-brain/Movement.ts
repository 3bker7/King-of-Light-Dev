/**
 * Movement.ts - one rule for every kind of movement in a man's life. NEW FILE.
 *
 * The owner's requirement: the movement intelligence applies to everything a man can move between, under the same rules:
 *   village, place, trade, father's house to his own, wealth, standing, work, household.
 * and each move obeys five laws (the written standard is docs/NOOR-BRAIN-MOVEMENT-STANDARD.md):
 *   1. a man moves only for a reason his own life gives him;
 *   2. a move costs him something he has built, and the cost is recorded;
 *   3. most men do not move;
 *   4. the curious few explore (and only they, and only from boredom);
 *   5. nobody moves because his neighbour did.
 *
 * Law 5 is enforced by the shape of the code, not by a promise: `decideMove` takes ONE argument that describes the man himself
 * (`OwnLife`) and nothing about any other man's move. A neighbour's move cannot reach the decision because there is no field to carry it.
 * The village's crowding is allowed in (it is a fact about the place, the same for everyone in it, and it is the mechanism the Life layer
 * already uses: Smith 1776, Book I ch. 9); another man's choice is not.
 *
 * Research: moves are driven by the person's own push and pull factors, not by imitation alone (Lee, "A theory of migration", Demography
 * 3(1), 1966); a move has a cost that rises with what has been built where he stands (Sjaastad, "The costs and returns of human migration",
 * Journal of Political Economy 70(5), 1962); social contagion is real but is routinely confounded with shared circumstance, which is why
 * the test below compares men who know each other with a counterfactual of the same circumstances (Manski, "Identification of endogenous
 * social effects", Review of Economic Studies 60(3), 1993).
 *
 * Every number is a design choice and says so. No gold moves; costs are claims in silver-equivalents, not payments.
 */
export type MoveKind = 'village' | 'place' | 'trade' | 'house' | 'wealth' | 'standing' | 'work' | 'household';
export const MOVE_KINDS: readonly MoveKind[] = ['village', 'place', 'trade', 'house', 'wealth', 'standing', 'work', 'household'];

/** The man himself, and the facts of the place he stands in. Deliberately holds nothing about what any other man has done. */
export interface OwnLife {
  age: number;
  /** is his trade carried where he lives */
  tradeCarriedHere: boolean;
  fitHere: number;
  /** the share of his village in his own trade: a fact about the place, the same for everyone there */
  crowdShareHere: number;
  strength: number;
  skill: number;
  /** a month's livelihood and a month's keep, in silver */
  income: number;
  expenses: number;
  wealth: number;
  standing: number;
  married: boolean;
  inFathersHouse: boolean;
  hasWork: boolean;
  wantReachable: boolean;
  wantPlaceChanged: boolean;
  kinElsewhere: boolean;
  spouseDies: boolean;
  curiosity: number;
  boredom: number;
  /** years since he last made a move of each kind; he does not move the same way twice in five years */
  yearsSince: Record<MoveKind, number>;
  /** his own seeded draw for this kind and year, 0..1 */
  draw: number;
  /**
   * OPTIONAL, added after the Kingdom gate: his own memory (Failure.ts) says he has failed where he stands year after year, past the line at
   * which a man steers clear of a thing. It is read from HIS record only; it carries nothing about any other man. Absent means false.
   */
  failedHereAgain?: boolean;
}

export interface MoveDecision {
  kind: MoveKind;
  moves: boolean;
  /** which of his own reasons, and in words. Null when he stays */
  reason: string | null;
  /** what the move costs him of what he has built, in silver-equivalents; 0 only when he stays */
  cost: number;
  costOf: string;
  /** true when the reason was boredom in a curious man, which is the only exploration there is */
  exploring: boolean;
}

const stay = (kind: MoveKind): MoveDecision => ({ kind, moves: false, reason: null, cost: 0, costOf: '', exploring: false });
const go = (kind: MoveKind, reason: string, cost: number, costOf: string, exploring = false): MoveDecision => ({ kind, moves: true, reason, cost: Math.max(1, Math.round(cost)), costOf, exploring });

export const SUBSISTENCE = 24; // a month's silver below which a man cannot keep a household of two. Same figure as Courtship (3 x 8)
const LOCK_YEARS: Partial<Record<MoveKind, number>> = { village: 5, trade: 5, household: 3 };

/** Whether he moves in this way this year, and why. A pure function of his own life. */
export function decideMove(kind: MoveKind, L: OwnLife): MoveDecision {
  const lock = LOCK_YEARS[kind] ?? 0;
  if (L.yearsSince[kind] < lock) return stay(kind);
  const roots = Math.min(10, L.yearsSince.village);
  switch (kind) {
    case 'village': {
      if (L.age < 14) return stay(kind);
      const cost = 40 + 25 * roots + L.skill * 60; // what he built where he stands: roots and a name for his work
      if (!L.tradeCarriedHere) return go(kind, 'there is no work for his trade where he stands', cost, 'roots and a name for his work');
      if (L.standing < 0.12) return go(kind, 'he has no face left where he lives', cost, 'roots and a name for his work');
      if (L.failedHereAgain) return go(kind, 'he has failed here year after year and remembers it', cost, 'roots and a name for his work');
      if (L.kinElsewhere && !L.married && L.draw < 0.5) return go(kind, 'his people are elsewhere and nothing holds him', cost, 'roots');
      if (!L.wantReachable && L.curiosity >= 0.6 && L.boredom >= 0.6) return go(kind, 'what he wants cannot be had here and he is a man who goes to look', cost, 'roots', true);
      return stay(kind);
    }
    case 'place':
      return L.wantPlaceChanged ? go(kind, 'what he wants now is found somewhere else in the town', Math.max(1, L.income / 30), 'a day of work') : stay(kind);
    case 'trade': {
      if (L.age < 15 || L.age > 55) return stay(kind);
      const cost = L.skill * L.income * 12 * 0.8; // the skill he has built is mostly lost
      if (L.income < SUBSISTENCE && L.fitHere < 0.6 && L.crowdShareHere > 0.3) return go(kind, 'his trade no longer keeps him and the place is full of it', cost, 'the skill he built');
      if (L.strength < 0.45 && L.skill > 0.3 && L.draw < 0.5) return go(kind, 'his body is going and the work is hard on it', cost, 'the skill he built');
      return stay(kind);
    }
    case 'house':
      if (!L.inFathersHouse || L.age < 22) return stay(kind);
      return L.income >= SUBSISTENCE && L.hasWork ? go(kind, 'he earns enough to keep a house of his own', 96, 'his father\'s table (a year of keep at 8 a month)') : stay(kind);
    case 'work': {
      if (!L.hasWork) return L.age >= 14 && L.age < 62 && L.strength >= 0.4 && L.crowdShareHere < 0.45 ? go(kind, 'a man of working years with a trade finds work', 12, 'the month spent looking') : stay(kind);
      if (L.strength < 0.4 || L.age >= 65) return go(kind, 'his body gives out and he stops working', L.income * 12, 'a year of what the work paid');
      if (L.crowdShareHere > 0.45 && L.income < SUBSISTENCE) return go(kind, 'the trade is so full here it stopped paying', L.income * 12, 'a year of what the work paid');
      return stay(kind);
    }
    case 'household': {
      if (L.married) return L.spouseDies ? go(kind, 'his wife died', L.income * 6, 'half a year of the shared income', false) : stay(kind);
      if (L.age < 18 || L.age > 55 || L.inFathersHouse || !L.hasWork || L.income < SUBSISTENCE) return stay(kind);
      return L.draw < 0.2 ? go(kind, 'he can carry a household and went to ask', 120, 'the bridewealth he is bound to') : stay(kind);
    }
    case 'wealth': {
      const net = (L.income - L.expenses) * 12;
      const band = (w: number) => Math.min(4, Math.floor(w / 1500));
      const next = Math.max(0, L.wealth + net);
      if (band(next) > band(L.wealth)) return go(kind, 'he earns more than he spends', 60 + L.income * (1 - L.strength), 'the labour it took');
      if (band(next) < band(L.wealth)) return go(kind, 'he spends more than he earns', Math.abs(net), 'the savings he had built');
      return stay(kind);
    }
    case 'standing': {
      const d = 0.02 * (L.skill - 0.3) + (L.income >= 40 ? 0.01 : -0.01);
      const band = (s: number) => Math.min(4, Math.floor(s * 5));
      const next = Math.max(0, Math.min(1, L.standing + d));
      if (band(next) > band(L.standing)) return go(kind, 'his work has made his name', 40, 'years of work that earned the name');
      if (band(next) < band(L.standing)) return go(kind, 'his name has slipped', 40, 'the name he had built');
      return stay(kind);
    }
  }
}

/** How his wealth and standing actually move in a year; kept next to the decision so the band crossing and the drift cannot disagree. */
export function driftOf(L: OwnLife): { wealth: number; standing: number } {
  return {
    wealth: Math.max(0, L.wealth + (L.income - L.expenses) * 12) - L.wealth,
    standing: Math.max(0, Math.min(1, L.standing + 0.02 * (L.skill - 0.3) + (L.income >= 40 ? 0.01 : -0.01))) - L.standing,
  };
}
