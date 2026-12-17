// V3.641 — kingdom-path privateEmployees read raw employerId:
// a private worker seated in a degraded stopped building, a
// demolished/repurposed workplace, or a child holding a record
// inflated private-sector strength though nobody works there.
// Same registered-seat law as workingCitizenIds (V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import * as workerCounts from '../src/game/workerCounts';
import { readFileSync } from 'node:fs';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.641', parseFloat(GAME_VERSION.slice(1)) >= 3.641, GAME_VERSION);

const count = (workerCounts as any).countWorkingPrivateEmployees;
ok('countWorkingPrivateEmployees exists', typeof count === 'function');

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const cube = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'farm');
const mk = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, jobCubeId: null, jobSlot: null, jobThemeId: null,
  birthMonth: TM - 30, ...over,
});
const owner = mk({ id: 99, householdId: 999 });
const worker = (over: any = {}): any => mk({
  id: 1, householdId: 901, jobCubeId: cube.id, jobSlot: 0,
  jobThemeId: 'shop', employerId: 99, ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === cube.id
    ? { ...c, themeId: 'shop', secondThemeId: null, privateOwnerId: 99, degraded: false, ...patch }
    : c);
const n = (citizens: any[], cubes: any[]) =>
  typeof count === 'function' ? count(cubes, citizens, TM) : -1;

ok('standing private worker counts', n([owner, worker()], cubesWith({})) === 1,
  String(n([owner, worker()], cubesWith({}))));
ok('degraded private worker does not count',
  n([owner, worker()], cubesWith({ degraded: true })) === 0,
  String(n([owner, worker()], cubesWith({ degraded: true }))));
ok('demolished private worker does not count',
  n([owner, worker({ jobCubeId: 99999 })], cubesWith({})) === 0);
ok('repurposed private worker does not count',
  n([owner, worker()], cubesWith({ themeId: 'farm' })) === 0);
ok('child private record does not count',
  n([owner, worker({ birthMonth: TM - 10 })], cubesWith({})) === 0);
ok('crown worker does not count as private',
  n([owner, worker({ employerId: null })],
    cubesWith({ privateOwnerId: null })) === 0);

const monthly = readFileSync(new URL('../src/game/monthlyProcessor.ts', import.meta.url), 'utf8');
ok('monthly path evidence reads standing private count',
  monthly.includes('countWorkingPrivateEmployees(cubes, citizens, nextTotalMonths)'));
ok('monthly raw employerId count gone',
  !monthly.includes('citizens.filter((c) => c.employerId != null).length'));

console.log(fails ? `${fails} FAIL` : 'v3641 ok');
process.exit(fails ? 1 : 0);
