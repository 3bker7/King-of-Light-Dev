/**
 * EconomyReliefLadder.ts - relief as a ladder rather than a floor. NEW FILE.
 *
 * THE FAULT THIS ANSWERS. The crown's relief in the economy pays a poor household a share of its gap, and the share is the
 * same whether the household is a tenth of a basket short or three baskets short. Measured on the economy layer in the
 * pre-industrial band it works on ten seeds of twelve and spends the whole treasury doing it. A floor that pays the same
 * rate to everyone is a floor: it stops a household going under and gives it no reason to climb, and the year it is
 * withdrawn the household is where it was.
 *
 * WHAT A LADDER DOES DIFFERENTLY, in one sentence: it pays the whole gap while a household is under the line, and then
 * pays less and less of what remains as the household climbs past it, so that a household earning its own keep earns its
 * own relief away.
 *
 * WHAT THIS FILE IS NOT. It is not wired into the year loop, and it does not touch the crown's own relief setting. It is the
 * rule and its arithmetic, proved on real households read out of a run (tests/noor-brain-relief-ladder-test.ts), so that
 * the wiring can be done against a measured cost rather than a guess. The measured numbers are in
 * docs/NOOR-BRAIN-RELIEF-LADDER-2026-12-16.md.
 */

export interface LadderTerms {
  /** under this many baskets of income the household is paid its whole gap */
  fullBelow: number;
  /** at this many baskets the household is paid nothing; between the two the payment tapers */
  nothingAbove: number;
}

export const LADDER: LadderTerms = { fullBelow: 1.0, nothingAbove: 1.5 };

export interface HouseholdNeed { ae: number; income: number }
export interface LadderResult {
  /** households under the line before the ladder is paid */
  poorBefore: number;
  /** households still under the line after it */
  poorAfter: number;
  /** what the ladder costs, in the same silver the incomes are in */
  cost: number;
  /** the mean payment to a household that was under the line */
  perHousehold: number;
  /** of those lifted, how many were within a fifth of the line: the ones that can fall back next year */
  fragile: number;
}

/**
 * The share of its gap a household at this many baskets is paid. One at and below the line, falling in a straight line to
 * zero at `nothingAbove`, and nothing above it. No cliff: a household a hair under the line and one a hair over differ by
 * a hair's worth of relief, not by all of it.
 */
export function shareOfGapAt(baskets: number, terms: LadderTerms = LADDER): number {
  if (!(baskets > 0)) return 1;
  if (baskets <= terms.fullBelow) return 1;
  if (baskets >= terms.nothingAbove) return 0;
  return (terms.nothingAbove - baskets) / (terms.nothingAbove - terms.fullBelow);
}

/** One year of the ladder over a list of households. Money out is the sum of what is paid; nothing else moves. */
export function payLadder(households: HouseholdNeed[], basket: number, terms: LadderTerms = LADDER): LadderResult {
  let poorBefore = 0, poorAfter = 0, cost = 0, lifted = 0, fragile = 0;
  for (const h of households) {
    if (!(h.ae > 0)) continue; // an empty house is neither counted nor paid
    const need = h.ae * basket;
    const gap = need - h.income;
    if (gap <= 0) continue;
    poorBefore++;
    const baskets = h.income / need;
    const paid = gap * shareOfGapAt(baskets, terms);
    cost += paid;
    if (paid >= gap - 1e-9) { lifted++; if (baskets > 0.8) fragile++; }
    if (gap - paid > 1e-9) poorAfter++;
  }
  return { poorBefore, poorAfter, cost, perHousehold: lifted > 0 ? cost / lifted : 0, fragile };
}
