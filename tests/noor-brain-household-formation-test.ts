/**
 * The marriage funnel, checked on its own.
 *
 * 1. People of marriage age are counted by sex, and married is told apart from unmarried.
 * 2. Only a household with a wife of child-bearing age can produce a birth, and only those are counted as couples.
 * 3. People living outside any household are counted, because a kingdom can hold many people and few couples.
 * 4. The reading names the step that is missing.
 */
import { readFormation, FORMATION, type PersonFacts, type HouseholdFacts } from '../src/ai/noor-brain/economy/EconomyHouseholdFormation';

let failed = 0;
function ok(cond: boolean, what: string) {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  } else {
    console.log('ok  ', what);
  }
}

const person = (over: Partial<PersonFacts>): PersonFacts => ({
  personId: 1,
  ageYears: 30,
  female: false,
  married: false,
  inHousehold: true,
  ...over,
});

const people: PersonFacts[] = [
  person({ personId: 1, ageYears: 34, married: true }),
  person({ personId: 2, ageYears: 30, female: true, married: true }),
  person({ personId: 3, ageYears: 28 }),
  person({ personId: 4, ageYears: 26, female: true }),
  person({ personId: 5, ageYears: 50, female: true, married: true }),
  person({ personId: 6, ageYears: 8, female: true, inHousehold: true }),
  person({ personId: 7, ageYears: 22, inHousehold: false }),
];
const households: HouseholdFacts[] = [
  { householdId: 1, headId: 1, wifeId: 2, children: 1, wifeAgeYears: 30, formedYear: 90 },
  { householdId: 2, headId: 5, wifeId: null, children: 0, wifeAgeYears: null, formedYear: 70 },
];
const r = readFormation(100, people, households);
ok(r.menOfMarriageAge === 3, `men of marriage age counted: ${r.menOfMarriageAge}`);
ok(r.womenOfMarriageAge === 3, `women of marriage age counted: ${r.womenOfMarriageAge}`);
ok(r.marriedMen === 1 && r.unmarriedMen === 2, `married and unmarried men told apart: ${r.marriedMen}/${r.unmarriedMen}`);
ok(r.householdsWithEligibleWife === 1, `only the household with a wife of child-bearing age counts: ${r.householdsWithEligibleWife}`);
ok(r.outsideHouseholds === 1, `people in no household are counted: ${r.outsideHouseholds}`);
ok(r.medianYearsStanding === 10, `years standing are read: ${r.medianYearsStanding}`);
ok(r.couplesPerHundred > 0 && r.couplesPerHundred < 20, `couples per hundred people is reported: ${r.couplesPerHundred.toFixed(1)}`);

const oldWife = readFormation(100, people, [{ householdId: 3, headId: 1, wifeId: 5, children: 0, wifeAgeYears: 50, formedYear: 60 }]);
ok(oldWife.householdsWithEligibleWife === 0, 'a wife past the child-bearing years makes no couple');
ok(FORMATION.childTo < FORMATION.marriageTo, 'the child-bearing years end before the marriage years, as the model has them');
console.log('   ' + r.because);

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
