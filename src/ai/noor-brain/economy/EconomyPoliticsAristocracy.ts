/**
 * Two different things about the great houses, kept apart.
 *
 * Satisfaction is material: does a house earn more than it needs? It is read from the kingdom's own incomes, and in a
 * grown kingdom it is almost always high, which is why the houses never turned. That measure is not loyalty.
 *
 * Political loyalty is a judgement about the crown's government: whether property is safe, whether established
 * privileges are respected, whether the houses still govern their own lands, whether they are consulted, what is
 * demanded of them beyond custom, and whether the crown can pay what it promises. A comfortable house can be disloyal;
 * wealth is what gives it the means.
 *
 * Autonomy - whether the houses still govern their own lands - is NOT one of the terms, because this kingdom cannot
 * measure it yet. The obvious proxy, the share of adults who are schooled, was measured over six hundred years: it
 * reads 0.45 in a village of 232 adults, holds 0.21 to 0.24 for a century, then falls to zero and stays there. That is
 * not the crown's reach; it is the schooling of a young kingdom appearing and then being lost. A term built on it would
 * sit at its floor and drag political loyalty down by a constant, which is the disease of a gate pinned on its own
 * threshold. It waits until the economy can produce something that actually means officials.
 *
 * The terms, each read from something the kingdom actually produces, so that no two of them are the same number
 * wearing two hats. Each is between -1 (the worst it can be) and +1 (the best). The weights below are authored design
 * choices, not measured results; the terms themselves are measured, and every crisis records which term was worst.
 */

export interface AristocracyInputs {
  /** what the crown takes, base rate times the king's multiplier */
  taxRate: number;
  /** the base rate the kingdom would take under a just king - custom, in the houses' eyes */
  baseTax: number;
  /** 0 to 1: how much the crown favours friends over established houses */
  favouritism: number;
  /** 0 to 1: the cost of a war this year */
  warCost: number;
  /** the crown's treasury */
  treasury: number;
  /** adults in the kingdom */
  adults: number;
  /** share of adults who are schooled - the crown's officials and clerks */
  schooledShare: number;
  /** remembered unrest, 0 to 1, already faded by who is alive to remember it */
  riotsRemembered: number;
  /** how many times in living memory the crown has broken a house and taken its ground */
  confiscations: number;
}

export interface AristocracyTerms {
  /** property is safe: the crown has not been taking houses' ground and the country is not in disorder */
  security: number;
  /** the crown keeps to custom: it takes no more than the base rate */
  privileges: number;
  /** the houses are consulted: the crown is not governing through favourites */
  influence: number;
  /** what is demanded of them is no more than custom: no war levies, no tax above the base */
  obligations: number;
  /** the crown can pay what it promises */
  payment: number;
}

export type AristocracyCause = keyof AristocracyTerms;

const clamp = (v: number, lo = -1, hi = 1): number => Math.min(hi, Math.max(lo, v));
/**
 * A term that is clamped sits at its floor the moment it passes it, and then it always wins the grievance tally: with
 * the first version, "privileges" was the recorded cause of every crisis in a thousand years because a tax at 1.4 times
 * the base pinned it at -1. A curve instead of a clamp keeps a term near its floor without ever lying flat, so terms
 * stay comparable and the tally can tell them apart.
 */
const soft = (v: number): number => Math.tanh(v);

/** Years of the crown's ordinary spending held in the treasury that counts as fully solvent. */
export const SOLVENT_YEARS = 0.05;

export function aristocracyTerms(i: AristocracyInputs): AristocracyTerms {
  const taxOverBase = i.baseTax > 0 && Number.isFinite(i.taxRate) ? i.taxRate / i.baseTax - 1 : 0;
  const officials = Number.isFinite(i.schooledShare) ? i.schooledShare : 0;
  return {
    // a house that has been broken, or lives through disorder, cannot feel its property safe
    security: clamp(1 - Math.min(1, i.confiscations) - Math.min(1, i.riotsRemembered)),
    // custom is the base rate; anything above it is the crown taking what was not its to take
    privileges: soft(-taxOverBase * 2),
    // governing through favourites is the same thing as not consulting the established houses
    influence: soft(-i.favouritism * 2),
    // war levies and taxes above custom are demands on the houses' own people and money
    // the levy and nothing else: adding tax above custom here made this term the same number as privileges whenever
    // no war was on (measured: identical values at every crisis in seven kingdoms, and this term never won a year),
    // so the tax grievance was counted twice with 0.30 of the weight. A year with no war now asks nothing of the
    // houses and the term says so, instead of restating the tax.
    obligations: soft(-i.warCost * 2),
    payment: soft(Number.isFinite(i.treasury) && i.adults > 0 ? i.treasury / (i.adults * SOLVENT_YEARS) - 1 : 0),
  };
}

/** Authored weights: property first, then being consulted, then custom and obligation, then payment. */
export const ARISTOCRACY_WEIGHTS: Record<AristocracyCause, number> = {
  security: 0.30, influence: 0.25, privileges: 0.15, obligations: 0.15, payment: 0.15,
};

/** Political loyalty: 0.5 is a house that neither trusts nor distrusts the crown. */
export function politicalLoyalty(terms: AristocracyTerms): number {
  let sum = 0;
  for (const k of Object.keys(ARISTOCRACY_WEIGHTS) as AristocracyCause[]) sum += ARISTOCRACY_WEIGHTS[k] * terms[k];
  return Math.min(1, Math.max(0, 0.5 + 0.5 * sum));
}

/** Which grievance is doing the damage - recorded with every crisis so the causes can be counted, not assumed. */
export function worstTerm(terms: AristocracyTerms): AristocracyCause {
  let worst: AristocracyCause = 'security';
  for (const k of Object.keys(terms) as AristocracyCause[]) if (terms[k] < terms[worst]) worst = k;
  return worst;
}

/** A house that neither trusts nor distrusts the crown; below this it will listen to a rival. */
export const POLITICAL_DISLOYALTY = 0.45;

export interface AristocracyReading {
  terms: AristocracyTerms;
  political: number;
  cause: AristocracyCause;
  disloyal: boolean;
}

export function readAristocracy(i: AristocracyInputs): AristocracyReading {
  const terms = aristocracyTerms(i);
  const political = politicalLoyalty(terms);
  return { terms, political, cause: worstTerm(terms), disloyal: political < POLITICAL_DISLOYALTY };
}
