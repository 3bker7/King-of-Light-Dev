/**
 * The townsmen's own political reading. NEW FILE.
 *
 * The great houses' reading (EconomyPoliticsAristocracy) asks whether property is safe, whether the crown keeps to
 * custom, whether the houses are consulted, what is demanded of them beyond custom and whether the crown can pay. A
 * town asks the same kind of question with different weights and, in one place, a different input: what it is charged
 * in money, and what a war demands of it in money and men, matter more to a town than the safety of ground it does not
 * hold. The terms are read from what the kingdom produces; the weights are authored design choices, named here, and
 * every crisis records which grievance was worst so the causes can be counted rather than assumed.
 *
 * Nothing in this file decides anything. It is a reading, and the route in EconomyPoliticsTownsmenRoute decides.
 */

export interface TownsmenInputs {
  /** what the crown actually takes from a town: the base rate times the king's own multiplier */
  charge: number;
  /** the base rate the kingdom would take under a just king - custom, in the towns' eyes */
  baseTax: number;
  /** 0 to 1: how much the crown favours its friends over the open market */
  favouritism: number;
  /** 0 to 1: what a war demands of the towns this year, in money and men */
  warCost: number;
  /** the crown's treasury */
  treasury: number;
  /** adults in the kingdom */
  adults: number;
  /** remembered unrest, 0 to 1, already faded by who is alive to remember it */
  riotsRemembered: number;
}

export interface TownsmenTerms {
  /** the streets are quiet: no remembered riot or disorder */
  security: number;
  /** the crown keeps to custom: it takes no more than the base rate */
  custom: number;
  /** the market is open: the crown is not governing through its friends */
  influence: number;
  /** what a war demands is no more than custom: no levy of men or money */
  obligations: number;
  /** the crown can pay what it promises */
  payment: number;
}

export type TownsmenCause = keyof TownsmenTerms;

const clamp = (v: number, lo = -1, hi = 1): number => Math.min(hi, Math.max(lo, v));
/** A curve, not a clamp: a term that lies flat at its floor always wins the tally, which is how "privileges" became
 *  the recorded cause of every crisis in a thousand years in the houses' first version. */
const soft = (v: number): number => Math.tanh(v);

/** Years of the crown's ordinary spending held in the treasury that counts as fully solvent. */
export const TOWNSMEN_SOLVENT_YEARS = 0.05;

export function townsmenTerms(i: TownsmenInputs): TownsmenTerms {
  const overBase = i.baseTax > 0 && Number.isFinite(i.charge) ? i.charge / i.baseTax - 1 : 0;
  return {
    security: clamp(1 - Math.min(1, i.riotsRemembered)),
    custom: soft(-overBase * 2),
    influence: soft(-i.favouritism * 2),
    // the towns' obligation is the levy itself: a year with no war asks nothing of them, and the term says so instead
    // of restating the tax, which is what made "obligations" the same number as "custom" in the houses' reading
    obligations: soft(-i.warCost * 2),
    payment: soft(Number.isFinite(i.treasury) && i.adults > 0 ? i.treasury / (i.adults * TOWNSMEN_SOLVENT_YEARS) - 1 : 0),
  };
}

/** Authored weights: what a town is charged comes first, then what a war demands, then order, then the market, then
 *  the crown's promises. These are design choices, not measured results. */
export const TOWNSMEN_WEIGHTS: Record<TownsmenCause, number> = {
  custom: 0.35, obligations: 0.25, security: 0.20, influence: 0.10, payment: 0.10,
};

/** Political loyalty: 0.5 is a town that neither trusts nor distrusts the crown. */
export function townsmenLoyalty(terms: TownsmenTerms): number {
  let sum = 0;
  for (const k of Object.keys(TOWNSMEN_WEIGHTS) as TownsmenCause[]) sum += TOWNSMEN_WEIGHTS[k] * terms[k];
  return Math.min(1, Math.max(0, 0.5 + 0.5 * sum));
}

/** Which grievance is doing the damage - recorded with every crisis so the causes can be counted, not assumed. */
export function worstTownsmenTerm(terms: TownsmenTerms): TownsmenCause {
  let worst: TownsmenCause = 'security';
  for (const k of Object.keys(terms) as TownsmenCause[]) if (terms[k] < terms[worst]) worst = k;
  return worst;
}

/** A town that neither trusts nor distrusts the crown; below this it will refuse what the crown asks. */
export const TOWNSMEN_DISLOYALTY = 0.45;

export interface TownsmenReading {
  terms: TownsmenTerms;
  political: number;
  cause: TownsmenCause;
  disloyal: boolean;
  /** how far above custom the crown is charging, as a share of custom */
  overBase: number;
}

export function readTownsmen(i: TownsmenInputs): TownsmenReading {
  const terms = townsmenTerms(i);
  const political = townsmenLoyalty(terms);
  const overBase = i.baseTax > 0 && Number.isFinite(i.charge) ? i.charge / i.baseTax - 1 : 0;
  return { terms, political, cause: worstTownsmenTerm(terms), disloyal: political < TOWNSMEN_DISLOYALTY, overBase };
}
