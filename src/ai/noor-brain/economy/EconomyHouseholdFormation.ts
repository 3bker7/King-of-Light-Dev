/**
 * HOW MANY HOUSEHOLDS ARE THERE TO HAVE A CHILD IN?
 *
 * The birth rule was corrected and the kingdom's gate refused none of the births offered to it, and the kingdom still
 * shrank. The measurement in this file is the next question down: a birth needs a married couple of child-bearing age,
 * and a kingdom can be full of people while holding almost no such couple. On the model's own town, forty years in, one
 * seed stood at thirty-one people with three households and one wife of child-bearing age; the other at sixty people
 * with twelve households and four.
 *
 * So this module reads the funnel rather than the total: who is of marriage age, who is married, which households have a
 * wife of child-bearing age, and how long those households have stood. It pays nobody, marries nobody and changes no
 * rule. It exists so that "the kingdom does not grow" can be answered with which step is missing - people, marriages, or
 * years in the marriage.
 *
 * DESIGN CHOICES, NOT MEASURED RESULTS: the marriage ages and the child-bearing years are the model's own bands, restated
 * here so a reading can be taken without importing the whole town.
 */

export interface PersonFacts {
  personId: number;
  ageYears: number;
  female: boolean;
  married: boolean;
  /** True when the person lives inside a formed household (as head, wife or child). */
  inHousehold: boolean;
}

export interface HouseholdFacts {
  householdId: number;
  headId: number;
  wifeId: number | null;
  children: number;
  /** The wife's age, where there is a wife. */
  wifeAgeYears: number | null;
  /** The year the household was formed. */
  formedYear: number;
}

export interface FormationOptions {
  marriageFrom: number;
  marriageTo: number;
  childFrom: number;
  childTo: number;
}

export const FORMATION: FormationOptions = { marriageFrom: 18, marriageTo: 55, childFrom: 16, childTo: 45 };

export interface FormationReading {
  year: number;
  people: number;
  adults: number;
  menOfMarriageAge: number;
  womenOfMarriageAge: number;
  marriedMen: number;
  unmarriedMen: number;
  marriedWomen: number;
  unmarriedWomen: number;
  /** People living outside any household. */
  outsideHouseholds: number;
  households: number;
  householdsWithWife: number;
  /** Households whose wife is of child-bearing age: the only place a birth can happen. */
  householdsWithEligibleWife: number;
  /** Child-bearing couples per hundred people: the figure the birth rate is really made of. */
  couplesPerHundred: number;
  /** Median years since the households with an eligible wife were formed. */
  medianYearsStanding: number;
  because: string;
}

export function readFormation(
  year: number,
  people: PersonFacts[],
  households: HouseholdFacts[],
  o: FormationOptions = FORMATION,
): FormationReading {
  const ofAge = (p: PersonFacts, from: number, to: number) => p.ageYears >= from && p.ageYears <= to;
  const men = people.filter((p) => !p.female && ofAge(p, o.marriageFrom, o.marriageTo));
  const women = people.filter((p) => p.female && ofAge(p, o.marriageFrom, o.marriageTo));
  const withWife = households.filter((h) => h.wifeId !== null);
  const eligible = withWife.filter((h) => h.wifeAgeYears !== null && h.wifeAgeYears >= o.childFrom && h.wifeAgeYears <= o.childTo);
  const standings = eligible.map((h) => year - h.formedYear).sort((a, b) => a - b);
  const median = standings.length ? standings[Math.floor(standings.length / 2)] : 0;
  const outside = people.filter((p) => !p.inHousehold).length;
  const couplesPerHundred = people.length > 0 ? (eligible.length / people.length) * 100 : 0;

  return {
    year,
    people: people.length,
    adults: people.filter((p) => p.ageYears >= 16).length,
    menOfMarriageAge: men.length,
    womenOfMarriageAge: women.length,
    marriedMen: men.filter((p) => p.married).length,
    unmarriedMen: men.filter((p) => !p.married).length,
    marriedWomen: women.filter((p) => p.married).length,
    unmarriedWomen: women.filter((p) => !p.married).length,
    outsideHouseholds: outside,
    households: households.length,
    householdsWithWife: withWife.length,
    householdsWithEligibleWife: eligible.length,
    couplesPerHundred,
    medianYearsStanding: median,
    because:
      `${people.length} people, ${men.length} men of marriage age of whom ${men.filter((p) => p.married).length} married, ` +
      `${women.length} women of marriage age of whom ${women.filter((p) => p.married).length} married; ` +
      `${eligible.length} households hold a wife of child-bearing age (${couplesPerHundred.toFixed(1)} couples per hundred ` +
      `people), standing a median of ${median} years; ${outside} people live in no household at all`,
  };
}
