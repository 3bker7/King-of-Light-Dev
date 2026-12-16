// V3.387 — birth capacity is judged on the land, not the household.
// Proven by execution before fix: two households sharing ONE house
// (capacity 5: couple+child=3, couple=2) each passed the
// household-only gate, and births alone carried the house to 10
// residents. Fix: reconcile reads real house units per land unit
// (units x HOUSE_CAPACITY, every sharing household counted); the
// documented one-over newborn exception stays, bounded at +1 per
// land unit, and the housing view announces the over-capacity.
// No numbers changed; no family is thrown out for a child.
import { countHouseUnitsByCube, reconcileCitizens } from '../src/game/citizens';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { housingCapacityView } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.387 (${GAME_VERSION})`);

const fresh = createFreshGameState(99);
const template: any = fresh.citizens[0];
const house = fresh.cubes.find((c) => c.themeId === 'house')!;
const TM = 12;
function mk(over: any): any {
  return {
    ...template, spouseId: null, parentIds: null, jobCubeId: null,
    homeCubeId: house.id, wealth: 0, memories: [],
    housingRequestMonth: null, marriedMonth: null, ...over,
  };
}
let seed = 7;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const shared = [
  mk({ id: 1, gender: 'm', birthMonth: TM - 30, householdId: 1, spouseId: 2, marriedMonth: TM - 6 }),
  mk({ id: 2, gender: 'f', birthMonth: TM - 28, householdId: 1, spouseId: 1, marriedMonth: TM - 6 }),
  mk({ id: 3, gender: 'm', birthMonth: TM - 5, householdId: 1, parentIds: [1, 2] }),
  mk({ id: 4, gender: 'm', birthMonth: TM - 31, householdId: 2, spouseId: 5, marriedMonth: TM - 5 }),
  mk({ id: 5, gender: 'f', birthMonth: TM - 27, householdId: 2, spouseId: 4, marriedMonth: TM - 5 }),
];
const base = { nextCitizenId: 100, totalMonths: TM, citizenWealth: 0, policeRecords: [] as never[] };

// One house, already full at 5: exactly the one-over newborn, then
// growth is arrivals — never 7, 8, 9, 10 residents by births.
{
  const oneUnit = new Map([[house.id, 1]]);
  const r = reconcileCitizens({
    ...base, citizens: shared.map((c) => ({ ...c })), population: 10, rng,
    houseUnitsByCube: oneUnit,
  });
  const atHouse = r.citizens.filter((c) => c.homeCubeId === house.id).length;
  ok(r.birthsCount === 1 && atHouse === 6,
    'shared full house: one-over newborn only, bounded at 6', { births: r.birthsCount, atHouse });
  ok(r.arrivalsCount === 4, 'further growth named arrivals, not births into a full house', r.arrivalsCount);
  const oneUnitCubes = fresh.cubes.map((c) =>
    c.id === house.id ? { ...c, secondThemeId: null } : c);
  const view = housingCapacityView(r.citizens, oneUnitCubes as never, TM);
  ok(view.overCapacity >= 1 && view.linesAr.some((l) => l.includes('فوق السعة')),
    'housing view announces over-capacity honestly', view.overCapacity);
}

// Two house units on the land (capacity 10): births fit up to the
// same one-over bound at 11, judged by real units passed in.
{
  const cubes = fresh.cubes.map((c) => c.id === house.id ? { ...c, secondThemeId: 'house' as const } : c);
  const units = countHouseUnitsByCube(cubes as never);
  ok(units.get(house.id) === 2, 'two units counted on the land', units.get(house.id));
  const many = [...shared];
  for (let i = 0; i < 5; i++) {
    many.push(mk({ id: 10 + i, gender: i % 2 ? 'f' : 'm', birthMonth: TM - (22 + i), householdId: 10 + i }));
  }
  const r = reconcileCitizens({
    ...base, citizens: many.map((c) => ({ ...c })), population: 15, rng,
    houseUnitsByCube: new Map([[house.id, 2]]),
  });
  const atHouse = r.citizens.filter((c) => c.homeCubeId === house.id).length;
  ok(r.birthsCount === 1 && atHouse === 11,
    'two-unit land at 10: one-over newborn to 11, then bounded', { births: r.birthsCount, atHouse });
}

// A free house elsewhere: birth still happens instead of a
// homeless arrival beside an empty house (founding day one).
{
  const units = new Map([[house.id, 1], [house.id + 1000, 1]]);
  const r = reconcileCitizens({
    ...base, citizens: shared.map((c) => ({ ...c })), population: 7, rng,
    houseUnitsByCube: units,
  });
  ok(r.birthsCount === 2 && r.arrivalsCount === 0,
    'free housing in kingdom: births continue, no homeless arrival', r.birthsCount);
}

// A house with room still has real births (no over-blocking).
{
  const couple = shared.slice(0, 2);
  const r = reconcileCitizens({ ...base, citizens: couple.map((c) => ({ ...c })), population: 3, rng });
  ok(r.birthsCount === 1 && r.arrivalsCount === 0, 'room in the house: birth still happens', r.birthsCount);
}

// One-minute simulation sanity.
{
  let s = createFreshGameState(7);
  for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
  ok(s.citizens.length > 0, 'one-minute simulation alive', s.citizens.length);
}
console.log(failures ? `\n${failures} FAIL` : '\nall pass');
if (failures) process.exit(1);
