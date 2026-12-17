// V3.561: a degraded (stopped, unpaid upkeep) workplace still
// counted its job seats — newcomers were attracted by seats in a
// building that produces nothing, and the satisfaction panel
// promised those seats. Same class as V3.552-V3.560.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { processDayRolloverPeople } from '../src/game/people';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.561', parseFloat(GAME_VERSION.slice(1)) >= 3.561, GAME_VERSION);

const base = createFreshGameState(21);
// Panel: one house, one well, one bakery as the only workplace.
const panelCubes = (degraded: boolean) => base.cubes.map((c, i) => {
  if (i === 0) return { ...c, owner: 'player' as const, themeId: 'house' as never, secondThemeId: undefined, degraded: false };
  if (i === 1) return { ...c, owner: 'player' as const, themeId: 'well' as never, secondThemeId: undefined, degraded: false };
  if (i === 2) return { ...c, owner: 'player' as const, themeId: 'bakery' as never, secondThemeId: undefined, degraded };
  return { ...c, themeId: undefined, secondThemeId: undefined, degraded: false };
});
const view = (degraded: boolean) => satisfactionMigrationView(
  { ...base, cubes: panelCubes(degraded) as never, citizens: [], population: 2 } as never,
);
ok('degraded bakery seats not promised', view(true).jobSeats === 0, String(view(true).jobSeats));
ok('standing bakery seats still counted', view(false).jobSeats === 1, String(view(false).jobSeats));

// Growth: seeded kingdom — palace seats and second slots removed,
// mill stopped, and explicit seats fill farm/shop/wheat_farm, so
// the 5 working holders exactly fill the
// standing seats (V3.677: the stopped mill holder fills nothing);
// one extra bakery seat is the only vacancy. Degraded, it must
// attract nobody.
const grow = (degraded: boolean) => {
  const cubes = base.cubes.map((c) => ({ ...c, secondThemeId: undefined, ...(c.themeId === 'palace' ? { themeId: undefined } : {}), ...(c.themeId === 'mill' ? { degraded: true } : {}) }));
  cubes.push({ ...base.cubes[0], id: 9999, owner: 'player' as const, themeId: 'house' as never, secondThemeId: undefined, degraded: false });
  cubes.push({ ...base.cubes[0], id: 9998, owner: 'player' as const, themeId: 'bakery' as never, secondThemeId: undefined, degraded });
  const warehouse = { ...base.warehouse, bread: 500, water: 500, crops: 500, fish: 500 };
  const citizens = base.citizens.map((c) => {
    const job = { 1: [117, 'farm'], 2: [117, 'farm'], 5: [140, 'wheat_farm'],
      6: [140, 'wheat_farm'], 7: [128, 'mill'], 10: [129, 'shop'] }[c.id];
    return job
      ? { ...c, jobCubeId: job[0] as number, jobSlot: 0 as const, jobThemeId: job[1] as never, employerId: null }
      : { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null };
  });
  return processDayRolloverPeople(
    cubes as never, warehouse as never, 10, 50, 1, 0, citizens, base.totalMonths,
  );
};
ok('degraded bakery seat attracts no newcomers', grow(true).popEvent !== 'grow',
  JSON.stringify({ e: grow(true).popEvent, p: grow(true).population }));
ok('standing bakery seat still attracts', grow(false).popEvent === 'grow',
  JSON.stringify({ e: grow(false).popEvent, p: grow(false).population }));

console.log(fails ? `${fails} FAIL` : 'v3561 ok');
process.exit(fails ? 1 : 0);
