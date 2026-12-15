/**
 * The birth gate, checked on its own.
 *
 * 1. A kingdom with food, room, water and work authorises the birth and says so.
 * 2. Each shortage refuses it, and the refusal names the shortage, not a generic failure.
 * 3. The last dwelling goes to exactly one child: the second birth of the year is refused for housing.
 * 4. A kingdom with no work for the coming cohort takes no children, and the refusal says employment.
 * 5. The same year authorises the same people whatever order the candidates arrive in.
 * 6. The employment question is asked fifteen years ahead, off the age histogram, not at today's vacancies.
 */
import {
  authoriseBirths,
  employmentCoverage,
  projectedWorkingAge,
  AUTHORISATION,
  type KingdomCapacity,
} from '../src/ai/noor-brain/economy/EconomyBirthAuthorisation';

let failed = 0;
function ok(cond: boolean, what: string) {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  } else {
    console.log('ok  ', what);
  }
}

const histogram = (): number[] => {
  const h = new Array(91).fill(0);
  for (let age = 0; age <= 60; age++) h[age] = 2;
  return h;
};

const capacity = (over: Partial<KingdomCapacity> = {}): KingdomCapacity => ({
  foodAvailable: 1000,
  foodPerPersonYear: 1,
  population: 100,
  freeDwellings: 10,
  peoplePerDwelling: 5,
  waterAvailable: 1000,
  waterPerPersonYear: 1,
  ageHistogram: histogram(),
  projectedJobs15y: 100,
  projectedJobsBasis: 'today\u2019s firms, unchanged',
  ...over,
});

// 1. Everything in place.
const good = authoriseBirths('K', 5, [{ personId: 1, householdId: 10 }], capacity());
ok(good.authorised === 1 && good.refused === 0, 'a kingdom with food, room, water and work authorises the birth');
ok(good.decisions[0].checks.every((c) => c.ok), 'and every check reads ok');

// 2. Each shortage refuses it, by name.
const noFood = authoriseBirths('K', 5, [{ personId: 1, householdId: 10 }], capacity({ foodAvailable: 100 }));
ok(noFood.authorised === 0 && noFood.decisions[0].reason.startsWith('food'), `no spare food refuses it: ${noFood.decisions[0].reason}`);
const noRoom = authoriseBirths('K', 5, [{ personId: 1, householdId: 10 }], capacity({ freeDwellings: 0 }));
ok(noRoom.authorised === 0 && noRoom.decisions[0].reason.startsWith('housing'), `no dwelling refuses it: ${noRoom.decisions[0].reason}`);
const noWater = authoriseBirths('K', 5, [{ personId: 1, householdId: 10 }], capacity({ waterAvailable: 100 }));
ok(noWater.authorised === 0 && noWater.decisions[0].reason.startsWith('water'), `no spare water refuses it: ${noWater.decisions[0].reason}`);

// 3. One dwelling, two children.
const scarce = authoriseBirths(
  'K',
  5,
  [
    { personId: 1, householdId: 10 },
    { personId: 2, householdId: 11 },
  ],
  capacity({ freeDwellings: 1 }),
);
ok(scarce.authorised === 1 && scarce.refused === 1, 'with one dwelling free exactly one of two children is authorised');
ok(scarce.refusedByCause.housing === 1, 'and the year says the shortage was housing');

// 4. No work for the coming cohort: fewer children, in proportion.
const noWork = authoriseBirths(
  'K',
  5,
  [
    { personId: 1, householdId: 10 },
    { personId: 2, householdId: 11 },
    { personId: 3, householdId: 12 },
    { personId: 4, householdId: 13 },
  ],
  capacity({ projectedJobs15y: 49, ageHistogram: histogram() }),
);
ok(noWork.authorised === 0, `a kingdom with work for half the cohort takes no children and says why: ${noWork.authorised} of four`);
ok(noWork.refusedByCause.employment !== undefined, 'and the refusal is counted as employment');

// 5. Order does not matter.
const candidates = [
  { personId: 11, householdId: 1 },
  { personId: 22, householdId: 2 },
  { personId: 33, householdId: 3 },
];
const forward = authoriseBirths('K', 9, candidates, capacity({ freeDwellings: 2 })).decisions
  .filter((d) => d.authorised)
  .map((d) => d.personId)
  .sort();
const backward = authoriseBirths('K', 9, [...candidates].reverse(), capacity({ freeDwellings: 2 })).decisions
  .filter((d) => d.authorised)
  .map((d) => d.personId)
  .sort();
ok(JSON.stringify(forward) === JSON.stringify(backward), 'the same people are authorised whatever order the candidates arrive in');

// 6. Fifteen years ahead, off the histogram.
const h = new Array(91).fill(0);
h[0] = 10; // ten newborn, who will be fifteen in fifteen years: too young to work
h[5] = 4; // four five-year-olds, who will be twenty in fifteen years: working age
const o = AUTHORISATION;
ok(projectedWorkingAge(h, o) === 4, `the cohort is read fifteen years ahead: ${projectedWorkingAge(h, o)} people`);
const cover = employmentCoverage(capacity({ ageHistogram: h, projectedJobs15y: 4 }), o);
ok(Math.abs(cover - 1) < 1e-9, 'and coverage is jobs against that cohort, not against today\u2019s population');

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
