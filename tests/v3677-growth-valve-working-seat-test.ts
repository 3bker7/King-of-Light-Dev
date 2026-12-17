// V3.677: the population-growth valve counted standing job seats
// only (V3.561) but subtracted every registered seat, including a
// seat in a degraded stopped workplace. That stopped holder filled
// a standing vacancy on paper, so newcomers never came despite a
// real vacant seat, and the satisfaction panel compared standing
// seats against registered holders. Working seats only, V3.611 law.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { processDayRolloverPeople } from '../src/game/people';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.677', parseFloat(GAME_VERSION.slice(1)) >= 3.677, GAME_VERSION);

const base = createFreshGameState(21);
// Standing seats: farm 2 + shop 1 + wheat_farm 2 = 5. Working
// holders: farm x2 + wheat_farm x2 = 4 (shop seat vacant). The mill
// holder is registered in a degraded stopped workplace.
const cubes = base.cubes.map((c) => ({
  ...c, secondThemeId: undefined,
  ...(c.themeId === 'palace' ? { themeId: undefined } : {}),
  ...(c.themeId === 'mill' ? { degraded: true } : {}),
}));
cubes.push({ ...base.cubes[0], id: 9999, owner: 'player' as const, themeId: 'house' as never, secondThemeId: undefined, degraded: false });

// Explicit seats (fresh-state job shuffle is not seeded): farm x2,
// wheat_farm x2 working, mill holder stopped, shop seat vacant.
const seated = base.citizens.map((c) => {
  const job = { 1: [117, 'farm'], 2: [117, 'farm'], 5: [140, 'wheat_farm'],
    6: [140, 'wheat_farm'], 7: [128, 'mill'] }[c.id];
  return job
    ? { ...c, jobCubeId: job[0] as number, jobSlot: 0 as const, jobThemeId: job[1] as never, employerId: null }
    : { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null };
});
const view = satisfactionMigrationView(
  { ...base, cubes: cubes as never, citizens: seated } as never,
);
ok('panel standing seats', view.jobSeats === 5, String(view.jobSeats));
ok('panel seated workers are working only', view.seatedWorkers === 4,
  String(view.seatedWorkers));
ok('panel line names working holders',
  view.linesAr.some((l) => l.includes('الشغالين فعلًا 4')),
  view.linesAr.join(' | '));

const warehouse = { ...base.warehouse, bread: 500, water: 500, crops: 500, fish: 500 };
const grow = (citizens: typeof base.citizens) => processDayRolloverPeople(
  cubes as never, warehouse as never, 10, 50, 1, 0, citizens, base.totalMonths,
);
ok('stopped holder does not block growth into vacant seat',
  grow(seated).popEvent === 'grow',
  JSON.stringify({ e: grow(seated).popEvent, p: grow(seated).population }));

// Control: fill the shop seat with a real working holder (citizen 10)
// — every standing seat is then working-filled, so no growth.
const full = seated.map((c) => c.id === 10
  ? { ...c, jobCubeId: 129, jobSlot: 0 as const, jobThemeId: 'shop' as never, employerId: null }
  : c);
ok('full standing crew still blocks growth', grow(full).popEvent !== 'grow',
  JSON.stringify({ e: grow(full).popEvent, p: grow(full).population }));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3677 growth valve working seat: all ok');
