// V3.645 — «حرس القصر» counts in Inspector + PalaceOfficesOverlay
// read raw jobThemeId === 'palace': a guard seated in a degraded
// stopped palace, a demolished/repurposed workplace, or a child
// holding a record inflated the guard count though nobody stands
// guard duty. Same registered-seat law as workingCitizenIds (V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import * as workerCounts from '../src/game/workerCounts';
import { readFileSync } from 'node:fs';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.645', parseFloat(GAME_VERSION.slice(1)) >= 3.645, GAME_VERSION);

const count = (workerCounts as any).countWorkingPalaceGuards;
ok('countWorkingPalaceGuards exists', typeof count === 'function');

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const cube = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'farm');
const mk = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, jobCubeId: null, jobSlot: null, jobThemeId: null,
  birthMonth: TM - 30, ...over,
});
const guard = (over: any = {}): any => mk({
  id: 1, householdId: 901, jobCubeId: cube.id, jobSlot: 0,
  jobThemeId: 'palace', ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === cube.id
    ? { ...c, themeId: 'palace', secondThemeId: null, privateOwnerId: null, degraded: false, ...patch }
    : c);
const n = (citizens: any[], cubes: any[]) =>
  typeof count === 'function' ? count(cubes, citizens, TM) : -1;

ok('standing palace guard counts', n([guard()], cubesWith({})) === 1,
  String(n([guard()], cubesWith({}))));
ok('second-slot palace guard counts',
  n([guard({ jobSlot: 1 })], cubesWith({ themeId: 'farm', secondThemeId: 'palace' })) === 1);
ok('degraded palace guard does not count',
  n([guard()], cubesWith({ degraded: true })) === 0,
  String(n([guard()], cubesWith({ degraded: true }))));
ok('demolished palace guard does not count',
  n([guard({ jobCubeId: 99999 })], cubesWith({})) === 0);
ok('repurposed palace guard does not count',
  n([guard()], cubesWith({ themeId: 'farm' })) === 0);
ok('child palace record does not count',
  n([guard({ birthMonth: TM - 10 })], cubesWith({})) === 0);
ok('farm worker is not a palace guard',
  n([guard({ jobThemeId: 'farm' })], cubesWith({ themeId: 'farm' })) === 0);

const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
const offices = readFileSync(new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url), 'utf8');
ok('inspector guard count reads standing count',
  inspector.includes('countWorkingPalaceGuards(state.cubes, state.citizens, state.totalMonths)'));
ok('offices guard count reads standing count',
  offices.includes('countWorkingPalaceGuards(state.cubes, citizens, totalMonths)'));
ok('raw palace count gone from inspector',
  !inspector.includes("c.jobThemeId === 'palace'"));
ok('raw palace count gone from offices',
  !offices.includes("c.jobThemeId === 'palace'"));

console.log(fails ? `${fails} FAIL` : 'v3645 ok');
process.exit(fails ? 1 : 0);
