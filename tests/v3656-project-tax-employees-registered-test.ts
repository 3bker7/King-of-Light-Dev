// V3.656 — the private-project activity tax counted employees from
// raw employer records (employerId + jobCubeId only): a degraded
// stopped project, a child holder, a repurposed-theme record, a
// second-slot record, or the owner seated as his own employee each
// raised the tax due by 2 gold though nobody actually works there.
// Same registered-seat law as workingCitizenIds (V3.611).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { countWorkingPrivateEmployeesAtCube } from '../src/game/workerCounts';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.656', parseFloat(GAME_VERSION.slice(1)) >= 3.656, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const cube0 = fresh.cubes.find((c: any) => c.owner === 'player') ?? fresh.cubes[0];
const owner = { ...template, id: 900, spouseId: null, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null, birthMonth: TM - 40 };
const mk = (over: any): any => ({
  ...template, gender: 'm', spouseId: null, parentIds: null,
  employerId: 900, homeCubeId: null, jobCubeId: cube0.id,
  jobSlot: 0, jobThemeId: 'shop', illness: null,
  affinities: [], skills: {}, birthMonth: TM - 30, ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === cube0.id
    ? { ...c, owner: 'player', themeId: 'shop', secondThemeId: null,
        privateOwnerId: 900, degraded: false, ...patch }
    : { ...c, themeId: null, secondThemeId: null, privateOwnerId: null });
const count = (citizens: any[], cubes: any[]): number =>
  countWorkingPrivateEmployeesAtCube(cubes, citizens, cube0.id, TM);

// Control: a real registered private employee is taxed as activity.
ok('registered employee counts', count([owner, mk({ id: 1 })], cubesWith({})) === 1);

// Defects: phantom records add no tax activity.
ok('degraded project employee does not count',
  count([owner, mk({ id: 1 })], cubesWith({ degraded: true })) === 0);
ok('child holder does not count',
  count([owner, mk({ id: 1, birthMonth: TM - 10 })], cubesWith({})) === 0);
ok('repurposed-theme record does not count',
  count([owner, mk({ id: 1, jobThemeId: 'house' })], cubesWith({})) === 0);
ok('second-slot record does not count',
  count([owner, mk({ id: 1, jobSlot: 1 })], cubesWith({})) === 0);
ok('owner as own employee does not count',
  count([{ ...owner, jobCubeId: cube0.id, jobSlot: 0, jobThemeId: 'shop', employerId: 900 }], cubesWith({})) === 0);

// Wiring: the monthly tax loop reads the registered count, not raw records.
const monthly = readFileSync(new URL('../src/game/monthlyProcessor.ts', import.meta.url), 'utf8');
ok('tax loop uses registered count',
  monthly.includes('countWorkingPrivateEmployeesAtCube(cubes, citizens, cube.id, nextTotalMonths)'));
ok('raw employer tax count gone',
  !monthly.includes('c.employerId === cube.privateOwnerId && c.jobCubeId === cube.id'));

console.log(fails === 0 ? 'RESULT: all passed' : `RESULT: ${fails} failed`);
process.exit(fails === 0 ? 0 : 1);
