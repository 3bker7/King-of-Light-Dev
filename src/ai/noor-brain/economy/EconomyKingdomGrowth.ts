/**
 * THE MODEL'S OWN KINGDOM, ASKED THE TWO NEW QUESTIONS.
 *
 * `Kingdom.ts` grows its households with `mayHaveChildIn`: six months of keep in the purse, one and a third times the
 * household's living cost, at most three children. On the model's own kingdom that rule is close to a stop - forty
 * people over a hundred years produced fourteen births and the kingdom ended empty - because it is a purse test, not a
 * population rule, and because a household that is merely surviving never qualifies.
 *
 * This adapter puts the two new stages in its place for one household: a per-person fertility rate shaped by the
 * household (EconomyFertility), then the kingdom's authorisation (EconomyBirthAuthorisation). It is deliberately thin:
 * it takes the facts the kingdom already holds and says what it can and cannot answer.
 *
 * WHAT THIS KINGDOM CANNOT ANSWER, STATED RATHER THAN INVENTED. This simulation has no granary and no housing stock, so
 * the food check is the household's own purse against its own keep, housing is the dwellings standing free if the caller
 * knows them and is otherwise reported as not modelled, and water is not modelled at all. The employment question is
 * asked against the village's work, which this simulation gives every adult a livelihood from, so it does not bind here.
 * The checks that matter in this kingdom are food and the household's own capacity, and the record says so.
 */

import { drawBirths, type FertilityHousehold } from './EconomyFertility';
import { authoriseBirths, type KingdomCapacity } from './EconomyBirthAuthorisation';

export interface KingdomHouseholdFacts {
  householdId: number;
  /** The wife's id and age, or null where there is no wife to bear a child. */
  wife: { personId: number; ageYears: number } | null;
  /** What the household holds. */
  purse: number;
  /** What the household costs a month. */
  monthlyCost: number;
  /** What the household earns in a year, so the food check is a year's capacity and not the coin in hand today. */
  annualIncome: number;
  /** People in it. */
  mouths: number;
  /** Working adults in it. */
  workers: number;
  /** Dwellings standing free in the village, or null where this simulation does not model housing. */
  freeDwellings: number | null;
  /** Paid work standing open in the village. */
  openJobs: number;
  /** Ages of everyone living in the kingdom, for the fifteen-year employment question. */
  ageHistogram: ArrayLike<number>;
  population: number;
}

export interface GrowthDecision {
  take: boolean;
  why: string;
}

/** Would this household have a child, and can the kingdom carry it? */
export function householdWantsChild(kingdomId: string, year: number, f: KingdomHouseholdFacts): GrowthDecision {
  if (!f.wife) return { take: false, why: 'no wife in the household' };

  const annualKeep = f.monthlyCost * 12;
  const foodSecurity = annualKeep > 0 ? Math.max(0, Math.min(1, f.purse / annualKeep)) : 1;
  const household: FertilityHousehold = {
    householdId: f.householdId,
    eligible: [{ personId: f.wife.personId, ageYears: f.wife.ageYears }],
    netAssets: f.purse,
    annualKeep,
    foodSecurity,
    freeRooms: f.freeDwellings === null ? 1 : f.freeDwellings,
    reserveMonths: f.monthlyCost > 0 ? Math.max(0, f.purse / f.monthlyCost) : 12,
    dependencyRatio: f.mouths / Math.max(1, f.workers),
  };

  const drawn = drawBirths(kingdomId, year, [household]);
  if (!drawn.length) return { take: false, why: 'the household\u2019s own circumstances produced no birth this year' };

  const capacity: KingdomCapacity = {
    foodAvailable: f.purse + f.annualIncome,
    foodPerPersonYear: annualKeep / Math.max(1, f.mouths),
    population: 0,
    freeDwellings: f.freeDwellings === null ? 1 : f.freeDwellings,
    peoplePerDwelling: 5,
    waterAvailable: Number.MAX_SAFE_INTEGER,
    waterPerPersonYear: 1,
    ageHistogram: f.ageHistogram,
    projectedJobs15y: f.openJobs,
    projectedJobsBasis: 'the work the village stands open, held as it is',
  };

  const year_ = authoriseBirths(kingdomId, year, drawn, capacity);
  const decision = year_.decisions[0];
  return { take: decision.authorised, why: decision.authorised ? drawn[0].because : decision.reason };
}
