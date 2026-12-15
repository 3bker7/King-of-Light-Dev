/**
 * The two new books, checked on their own.
 *
 * 1. The population ledger closes a year and refuses a book that does not.
 * 2. A region conserves people: arrivals must be somebody's departure.
 * 3. Fertility compounds: the same households with room and food produce more births than the same households without,
 *    and the gap widens as the kingdom grows.
 * 4. A household with no room, no reserve or no food produces no birth at all, whatever its wealth.
 * 5. The draw is deterministic: the same seed produces the same births in any order.
 */
import { closeYear, checkYear, checkRegion, type PopulationEntry } from '../src/ai/noor-brain/economy/EconomyPopulationLedger';
import {
  drawBirths,
  fertilityProbability,
  eventKey,
  crudeBirthRate,
  FERTILITY,
  type FertilityHousehold,
} from '../src/ai/noor-brain/economy/EconomyFertility';

let failed = 0;
function ok(cond: boolean, what: string) {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  } else {
    console.log('ok  ', what);
  }
}

// 1. The ledger closes a year, and refuses one that does not.
const entries: PopulationEntry[] = [
  { year: 1, personId: 10, kind: 'birth', householdId: 1, kingdomId: 'A', reason: 'authorised birth' },
  { year: 1, personId: 11, kind: 'death', householdId: 1, kingdomId: 'A', reason: 'old age' },
  { year: 1, personId: 12, kind: 'immigration', householdId: 2, kingdomId: 'A', reason: 'moved for work' },
];
const good = closeYear('A', 1, 40, 41, entries);
ok(checkYear(good).ok, 'a year that closes is accepted');
const bad = closeYear('A', 1, 40, 44, entries);
ok(!checkYear(bad).ok, 'a year that does not close is refused');
ok(checkYear(bad).problems.some((p) => p.includes('does not close')), 'and the refusal names the arithmetic');

// 2. A region conserves people.
const A = closeYear('A', 1, 100, 98, [
  { year: 1, personId: 20, kind: 'emigration', householdId: 5, kingdomId: 'A', reason: 'left for B' },
  { year: 1, personId: 21, kind: 'emigration', householdId: 5, kingdomId: 'A', reason: 'left for B' },
]);
const B = closeYear('B', 1, 60, 62, [
  { year: 1, personId: 20, kind: 'immigration', householdId: 9, kingdomId: 'B', reason: 'arrived from A' },
  { year: 1, personId: 21, kind: 'immigration', householdId: 9, kingdomId: 'B', reason: 'arrived from A' },
]);
ok(checkRegion([A, B]).ok, 'a region where two people moved is conserved');
const invented = closeYear('B', 1, 60, 63, [
  { year: 1, personId: 99, kind: 'immigration', householdId: 9, kingdomId: 'B', reason: 'arrived from nowhere' },
]);
ok(!checkRegion([A, invented]).ok, 'a region where somebody arrives from nowhere is refused');

// 3 and 4. Fertility: room and food make births; the absence of either makes none.
const household = (over: Partial<FertilityHousehold> = {}): FertilityHousehold => ({
  householdId: 1,
  eligible: [{ personId: 100, ageYears: 27 }],
  netAssets: 120,
  annualKeep: 60,
  foodSecurity: 1,
  freeRooms: 1,
  reserveMonths: 12,
  dependencyRatio: 0.5,
  ...over,
});
const rich = household();
ok(fertilityProbability(rich, 27) > 0.1, 'an ordinary household with room and food has a real chance of a birth');
ok(fertilityProbability(household({ freeRooms: 0 }), 27) === 0, 'no free room means no birth, however rich');
ok(fertilityProbability(household({ reserveMonths: 0 }), 27) === 0, 'no reserve means no birth');
ok(fertilityProbability(household({ foodSecurity: 0 }), 27) === 0, 'no food means no birth');
ok(fertilityProbability(household({ dependencyRatio: 7 }), 27) === 0, 'a household carrying seven dependants per hand has no birth');
ok(fertilityProbability(household({ dependencyRatio: 3 }), 27) > 0, 'three dependants per hand is a heavy household, not a barren one');
ok(fertilityProbability(rich, 12) === 0 && fertilityProbability(rich, 60) === 0, 'age outside the years gives no birth');

// Compounding: twenty households of four people, with room and food, over sixty years.
function run(growth: boolean, years = 60): { population: number; births: number } {
  let population = 80;
  let births = 0;
  for (let year = 1; year <= years; year++) {
    const households: FertilityHousehold[] = [];
    const perHouse = 4;
    const count = Math.max(1, Math.floor(population / perHouse));
    for (let i = 0; i < count; i++) {
      households.push(
        household({
          householdId: i,
          eligible: [
            { personId: i * 10 + 1, ageYears: 27 },
            { personId: i * 10 + 2, ageYears: 24 },
          ],
          netAssets: growth ? 120 + population : 40,
          freeRooms: growth ? 1 + Math.floor(population / 50) : 0,
          foodSecurity: growth ? 1 : 0.4,
          reserveMonths: growth ? 12 : 2,
        }),
      );
    }
    const drawn = drawBirths('K', year, households);
    births += drawn.length;
    population += drawn.length;
  }
  return { population, births };
}
const compounding = run(true);
const flat = run(false);
ok(compounding.population > 200, `a kingdom with room and food grows: ${compounding.population} people after sixty years`);
ok(compounding.population > flat.population * 2, `and it grows faster than the same kingdom without room: ${compounding.population} against ${flat.population}`);
ok(crudeBirthRate(compounding.births, compounding.population) > 5, 'the crude birth rate is reported so it can be compared with a real record');

// 5. Determinism: the same seed draws the same births, whatever order the households are in.
const hs = [household({ householdId: 1 }), household({ householdId: 2, eligible: [{ personId: 200, ageYears: 30 }] })];
const forward = drawBirths('K', 7, hs).map((b) => b.personId).sort((a, b) => a - b);
const backward = drawBirths('K', 7, [...hs].reverse()).map((b) => b.personId).sort((a, b) => a - b);
ok(JSON.stringify(forward) === JSON.stringify(backward), 'the draw does not depend on the order households are visited');
ok(eventKey('K', 1, 7, 'birth') === eventKey('K', 1, 7, 'birth'), 'the event key is stable');
ok(eventKey('K', 1, 7, 'birth') !== eventKey('K', 1, 8, 'birth'), 'and it moves with the year');

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
