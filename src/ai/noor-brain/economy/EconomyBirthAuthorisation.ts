/**
 * A BIRTH IS A DECISION THE KINGDOM HAS TO BE ABLE TO KEEP, NOT ONLY A DICE ROLL.
 *
 * EconomyFertility says how likely a birth is, given the household. This module says whether the kingdom can carry the
 * child that would be born: food to eat, a roof to live under, water to drink, and work waiting when the child grows up.
 * A household with room and a full pantry can still be refused here, and the refusal is written down with its cause, so
 * "the kingdom is too poor" and "the kingdom has no room" never look the same in the record.
 *
 * THE TWO STAGES ARE NOT THE SAME QUESTION
 *
 *   Stage A (EconomyFertility): would this household have a child?
 *   Stage B (here):             can this kingdom carry that child?
 *
 * A rate alone runs away: with room and food assumed to keep up, the fertility rule took a kingdom of eighty to a
 * hundred and fourteen thousand in sixty years. The gate is what stops it, which is why it is a separate, inspectable
 * decision rather than a multiplier buried inside the rate.
 *
 * SCARCE CAPACITY IS HANDED OUT IN A FIXED ORDER. When two households want the last dwelling, the one whose stable key
 * comes first gets it, every run, in any iteration order. A refusal is never silent: it carries the check that refused
 * it and the number that refused it.
 *
 * THE EMPLOYMENT CHECK IS A COHORT QUESTION, NOT A VACANCY QUESTION. A newborn does not need a job today, so demanding
 * a vacant paid seat before a birth is the mistake the old daily counter made. What matters is whether the kingdom,
 * fifteen years from now, will have work for the cohort that would reach working age. The projection is read from the
 * age histogram the kingdom already keeps, and the jobs figure is supplied by the caller with the basis it rests on,
 * because a fifteen-year job forecast is only as honest as what it is built from.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: the coverage floor and the reserve of dwellings are authored and must be swept.
 */

import { eventKey } from './EconomyFertility';

export interface KingdomCapacity {
  /** Food the kingdom will have this year, in mouth-years. */
  foodAvailable: number;
  /** Food one person eats in a year. */
  foodPerPersonYear: number;
  /** People the kingdom is already feeding. */
  population: number;
  /** Dwellings standing empty right now. */
  freeDwellings: number;
  /** People one dwelling holds. */
  peoplePerDwelling: number;
  /** Water the kingdom can draw in a year, and one person's yearly use. */
  waterAvailable: number;
  waterPerPersonYear: number;
  /** Ages 0..90, counts of living people, the histogram the politics layer already builds. */
  ageHistogram: ArrayLike<number>;
  /** Jobs the economy is expected to sustain fifteen years from now. */
  projectedJobs15y: number;
  /** What that jobs figure rests on, in words. Never empty. */
  projectedJobsBasis: string;
}

export interface AuthorisationOptions {
  /** The share of the future working-age cohort that must have work before the cohort is called covered. */
  coverageFloor: number;
  /** Dwellings kept empty as a reserve, never handed to a newborn. */
  dwellingReserve: number;
  /** Working ages. */
  workFrom: number;
  workTo: number;
  /** How far ahead the employment question is asked. */
  horizonYears: number;
}

export const AUTHORISATION: AuthorisationOptions = {
  coverageFloor: 0.9,
  dwellingReserve: 0,
  workFrom: 16,
  workTo: 64,
  horizonYears: 15,
};

export interface BirthCandidate {
  personId: number;
  householdId: number;
}

export interface Check {
  name: 'food' | 'housing' | 'water' | 'employment';
  ok: boolean;
  detail: string;
}

export interface Decision {
  personId: number;
  householdId: number;
  authorised: boolean;
  /** Empty when authorised; the first check that refused it, in words, when not. */
  reason: string;
  checks: Check[];
}

export interface YearAuthorisation {
  kingdomId: string;
  year: number;
  decisions: Decision[];
  authorised: number;
  refused: number;
  /** Refusals counted by cause, so the year says what the kingdom is short of. */
  refusedByCause: Record<string, number>;
}

/** Working-age people expected fifteen years from now, read off the age histogram as it stands. */
export function projectedWorkingAge(ageHistogram: ArrayLike<number>, o: AuthorisationOptions = AUTHORISATION): number {
  let n = 0;
  for (let age = 0; age < ageHistogram.length; age++) {
    const futureAge = age + o.horizonYears;
    if (futureAge >= o.workFrom && futureAge <= o.workTo) n += ageHistogram[age] ?? 0;
  }
  return n;
}

/** The share of the future working-age cohort the kingdom expects to have work for. */
export function employmentCoverage(capacity: KingdomCapacity, o: AuthorisationOptions = AUTHORISATION): number {
  const cohort = projectedWorkingAge(capacity.ageHistogram, o);
  if (cohort <= 0) return 1;
  return capacity.projectedJobs15y / cohort;
}

/**
 * Authorise the year's births against the kingdom's capacity. Food, dwellings and water are spent as births are
 * authorised, so the last dwelling goes to exactly one child; the employment check scales how many of the year's
 * candidates may pass at all.
 */
export function authoriseBirths(
  kingdomId: string,
  year: number,
  candidates: BirthCandidate[],
  capacity: KingdomCapacity,
  o: AuthorisationOptions = AUTHORISATION,
): YearAuthorisation {
  const foodLeft = capacity.foodAvailable - capacity.population * capacity.foodPerPersonYear;
  let foodMouthYears = foodLeft / (capacity.foodPerPersonYear || 1);
  let dwellings = Math.max(0, capacity.freeDwellings - o.dwellingReserve);
  let waterLeft = capacity.waterAvailable - capacity.population * capacity.waterPerPersonYear;

  const coverage = employmentCoverage(capacity, o);
  const employmentOk = coverage >= o.coverageFloor;
  const employmentDetail =
    `${coverage.toFixed(2)} of the cohort expected in ${o.horizonYears} years has work ` +
    `(${capacity.projectedJobs15y} jobs against ${projectedWorkingAge(capacity.ageHistogram, o)} people, ` +
    `basis: ${capacity.projectedJobsBasis || 'none given'}), floor ${o.coverageFloor}`;

  // The employment gate is a gate, not a dial: a kingdom that cannot promise work for the cohort a child would join
  // does not add children, exactly as it does not add them without food or without a roof. In the harness, a kingdom
  // whose work is fixed at forty jobs settled at about sixty people instead of growing to two hundred and seventy.

  const ordered = [...candidates].sort(
    (a, b) => eventKey(kingdomId, a.personId, year, 'authorise') - eventKey(kingdomId, b.personId, year, 'authorise'),
  );

  const decisions: Decision[] = [];
  const refusedByCause: Record<string, number> = {};
  let authorised = 0;

  for (const c of ordered) {
    const checks: Check[] = [];
    checks.push({
      name: 'food',
      ok: foodMouthYears >= 1,
      detail: `${foodMouthYears.toFixed(1)} mouth-years of food beyond what the kingdom already eats`,
    });
    checks.push({
      name: 'housing',
      ok: dwellings >= 1,
      detail: `${dwellings} dwellings free, ${capacity.peoplePerDwelling} people to a dwelling`,
    });
    checks.push({
      name: 'water',
      ok: waterLeft >= capacity.waterPerPersonYear,
      detail: `${(waterLeft / (capacity.waterPerPersonYear || 1)).toFixed(1)} person-years of water beyond what is drawn`,
    });
    checks.push({ name: 'employment', ok: employmentOk, detail: employmentDetail });

    const firstRefusal = checks.find((c) => !c.ok);
    if (firstRefusal) {
      decisions.push({
        personId: c.personId,
        householdId: c.householdId,
        authorised: false,
        reason: `${firstRefusal.name}: ${firstRefusal.detail}`,
        checks,
      });
      refusedByCause[firstRefusal.name] = (refusedByCause[firstRefusal.name] ?? 0) + 1;
      continue;
    }
    foodMouthYears -= 1;
    dwellings -= 1;
    waterLeft -= capacity.waterPerPersonYear;
    authorised++;
    decisions.push({ personId: c.personId, householdId: c.householdId, authorised: true, reason: '', checks });
  }

  return {
    kingdomId,
    year,
    decisions,
    authorised,
    refused: decisions.length - authorised,
    refusedByCause,
  };
}
