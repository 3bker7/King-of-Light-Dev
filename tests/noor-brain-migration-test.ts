/**
 * The migration channel, checked on its own.
 *
 * 1. A comfortable household rarely leaves; a miserable one usually does.
 * 2. A household that moves leaves one kingdom and arrives in another: the region's people do not change.
 * 3. A destination with no dwelling, no food or no work refuses the household, and says which.
 * 4. Reservations are real: two households, one free dwelling, one move.
 * 5. A household with no better destination stays, and the refusal says so.
 * 6. The same year produces the same moves whatever order the households arrive in.
 */
import { planMigrations, applyMoves, departureProbability, MIGRATION, type MigrantHousehold, type Destination } from '../src/ai/noor-brain/economy/EconomyMigration';
import { closeYear, checkRegion } from '../src/ai/noor-brain/economy/EconomyPopulationLedger';

let failed = 0;
function ok(cond: boolean, what: string) {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  } else {
    console.log('ok  ', what);
  }
}

const household = (over: Partial<MigrantHousehold> = {}): MigrantHousehold => ({
  householdId: 1,
  kingdomId: 'A',
  members: [
    { personId: 11, ageYears: 34 },
    { personId: 12, ageYears: 30 },
    { personId: 13, ageYears: 6 },
  ],
  trust: 0.5,
  satisfaction: 0.5,
  poverty: 0,
  grievance: 0,
  unemployment: 0,
  ...over,
});

const destination = (over: Partial<Destination> = {}): Destination => ({
  kingdomId: 'B',
  jobs: 4,
  freeDwellings: 4,
  foodSurplus: 40,
  stability: 0.8,
  kin: {},
  ...over,
});

// 1. Who leaves.
const comfortable = household({ trust: 0.85, satisfaction: 0.85 });
const miserable = household({ trust: 0.2, satisfaction: 0.9, poverty: 0.9, grievance: 0.8, unemployment: 0.8 });
ok(departureProbability(comfortable) < 0.15, `a comfortable household rarely leaves: ${departureProbability(comfortable).toFixed(2)}`);
ok(departureProbability(miserable) > 0.85, `a household whose trust has collapsed usually leaves: ${departureProbability(miserable).toFixed(2)}`);
ok(departureProbability(household({ satisfaction: 0.9 })) < departureProbability(household({ satisfaction: 0.2 })), 'satisfaction below trust is what drives departure');

// 2. A move conserves the region.
const plan = planMigrations(1, [miserable], [destination()], MIGRATION);
ok(plan.moves.length === 1, 'a miserable household with a good destination moves');
const entries = applyMoves(plan, [miserable]);
const A = closeYear('A', 1, 3, 3 - miserable.members.length, entries.filter((e) => e.kingdomId === 'A'));
const B = closeYear('B', 1, 10, 10 + miserable.members.length, entries.filter((e) => e.kingdomId === 'B'));
ok(checkRegion([A, B]).ok, 'the region conserves people: every arrival is a departure');
ok(entries.length === miserable.members.length * 2, 'every member of the household has a departure and an arrival');
ok(new Set(entries.map((e) => e.personId)).size === miserable.members.length, 'and no identity is duplicated or invented');

// 3. A destination that cannot take them says which thing is missing.
const noRoom = planMigrations(1, [miserable], [destination({ freeDwellings: 0 })], MIGRATION);
ok(noRoom.moves.length === 0 && noRoom.refused[0].reason.includes('dwelling'), `no dwelling refuses the household: ${noRoom.refused[0]?.reason}`);
const noFood = planMigrations(1, [miserable], [destination({ foodSurplus: 1 })], MIGRATION);
ok(noFood.moves.length === 0, 'a destination that cannot feed them does not take them');

// 4. Reservations are real.
const two = [household({ householdId: 1, trust: 0.2, satisfaction: 0.9, poverty: 0.9 }), household({ householdId: 2, trust: 0.2, satisfaction: 0.9, poverty: 0.9 })];
const scarce = planMigrations(1, two, [destination({ freeDwellings: 1 })], MIGRATION);
ok(scarce.moves.length === 1, `one free dwelling takes one household, not two: ${scarce.moves.length} moved`);

// 5. Staying is allowed to win.
const noBetter = planMigrations(1, [miserable], [destination({ jobs: 0, freeDwellings: 0, foodSurplus: 0, stability: 0 })], MIGRATION);
ok(noBetter.moves.length === 0 && noBetter.refused.length === 1, 'a household with nowhere better stays, and the refusal says so');

// 6. Order does not matter.
const many = [
  household({ householdId: 1, trust: 0.2, satisfaction: 0.9, poverty: 0.9 }),
  household({ householdId: 2, trust: 0.2, satisfaction: 0.9, poverty: 0.9 }),
  household({ householdId: 3, trust: 0.2, satisfaction: 0.9, poverty: 0.9 }),
];
const f = planMigrations(7, many, [destination({ freeDwellings: 2 })], MIGRATION).moves.map((m) => m.householdId).sort();
const b = planMigrations(7, [...many].reverse(), [destination({ freeDwellings: 2 })], MIGRATION).moves.map((m) => m.householdId).sort();
ok(JSON.stringify(f) === JSON.stringify(b), 'the same households move whatever order they are visited in');

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
