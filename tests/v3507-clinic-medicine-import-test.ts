// V3.507 — medicine import ran at month start even when the
// clinic had no doctor or was degraded (ChatGPT audit): treasury
// gold spent on stock nobody could use. Import only into a
// staffed, non-degraded clinic; working clinic still restocks.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createEmptyHealthState, runHealthPass, type HealthPassSlice } from '../src/game/health';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import type { Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.507', Number(GAME_VERSION.replace('V3.', '')) >= 507, GAME_VERSION);

const fresh = createFreshGameState(21);
const cubes = (degraded: boolean): Cube[] =>
  Array.from({ length: 10 }, (_, i) => ({
    ...fresh.cubes[0],
    id: i,
    themeId: i === 9 ? 'clinic' : null,
    secondThemeId: null,
    degraded: i === 9 ? degraded : false,
    owner: 'player',
  }) as Cube);
const slice = (degraded: boolean): HealthPassSlice => ({
  citizens: [],
  cubes: cubes(degraded),
  population: 0,
  gold: 500,
  citizenWealth: 0,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 0 },
  peoplesBank: fresh.peoplesBank,
  ledger: [],
  day: 1,
  health: createEmptyHealthState(),
});

const unstaffed = runHealthPass(slice(false), 201, new Set<string>(), () => 0.5);
ok('unstaffed clinic imports nothing', unstaffed.stats.medicineRestocked === 0 && unstaffed.state.gold === 500,
  `${unstaffed.stats.medicineRestocked} gold ${unstaffed.state.gold}`);
const degraded = runHealthPass(slice(true), 201, new Set([makeSlotKey(9, 0)]), () => 0.5);
ok('degraded clinic imports nothing', degraded.stats.medicineRestocked === 0 && degraded.state.gold === 500,
  `${degraded.stats.medicineRestocked} gold ${degraded.state.gold}`);
const working = runHealthPass(slice(false), 201, new Set([makeSlotKey(9, 0)]), () => 0.5);
ok('working clinic restocks', working.stats.medicineRestocked > 0 && working.state.gold < 500,
  `${working.stats.medicineRestocked} gold ${working.state.gold}`);
console.log(fails ? `${fails} FAIL` : 'v3507 ok');
process.exit(fails ? 1 : 0);
