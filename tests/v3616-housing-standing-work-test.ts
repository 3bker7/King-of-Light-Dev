// V3.616: the housing queue employed bonus (+25 and the «يعمل»
// label) read registeredIds — a worker seated in a degraded
// stopped building (produces nothing, paid no wage) still
// outranked an unemployed applicant as if working. Housing
// employment must read standing workplaces only, like
// V3.611-V3.615.
import { getHousingQueue } from '../src/game/housingOffice';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.616', parseFloat(GAME_VERSION.slice(1)) >= 3.616, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 15;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 91, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 9000 + (over.id ?? 0), wealth: 0,
  memories: [], housingRequestMonth: TM - 2, marriedMonth: null,
  cvFiled: false, preferredVenueCubeId: null, ...over,
});
const emptyIdx = fresh.cubes.findIndex(
  (x) => x.owner === 'player' && !x.themeId && !x.secondThemeId
);
const cubesWith = (over: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) => (i === emptyIdx ? { ...c, ...over } : c));
const farmId = fresh.cubes[emptyIdx].id;

// Waiting 2 months, single, no children: base priority 20.
const worker = mk({
  id: 91, jobCubeId: farmId, jobSlot: 0, jobThemeId: 'farm',
});
const workerSecond = mk({
  id: 91, jobCubeId: farmId, jobSlot: 1, jobThemeId: 'farm',
});
const unemployed = mk({ id: 92 });
const queueOf = (w: Citizen, cubes: Cube[]) =>
  getHousingQueue([w, unemployed], TM, cubes);
const itemOf = (w: Citizen, cubes: Cube[]) =>
  queueOf(w, cubes).find((q) => q.applicantId === 91);

const standing = cubesWith({ themeId: 'farm' });
const degraded = cubesWith({ themeId: 'farm', degraded: true });
const degradedSecond = cubesWith({
  themeId: 'garden', secondThemeId: 'farm', degraded: true,
});
const demolished = cubesWith({ themeId: 'garden' });
const standingSecond = cubesWith({ themeId: 'garden', secondThemeId: 'farm' });

ok('degraded workplace earns no employed bonus',
  itemOf(worker, degraded)?.employed === false &&
  itemOf(worker, degraded)?.priority === 20,
  JSON.stringify(itemOf(worker, degraded)));
ok('degraded second-slot earns no employed bonus',
  itemOf(workerSecond, degradedSecond)?.employed === false &&
  itemOf(workerSecond, degradedSecond)?.priority === 20,
  JSON.stringify(itemOf(workerSecond, degradedSecond)));
ok('demolished workplace earns no employed bonus',
  itemOf(worker, demolished)?.employed === false &&
  itemOf(worker, demolished)?.priority === 20);
ok('standing workplace still earns +25',
  itemOf(worker, standing)?.employed === true &&
  itemOf(worker, standing)?.priority === 45,
  JSON.stringify(itemOf(worker, standing)));
ok('standing second-slot still earns +25',
  itemOf(workerSecond, standingSecond)?.employed === true &&
  itemOf(workerSecond, standingSecond)?.priority === 45);
ok('degraded worker does not outrank unemployed',
  queueOf(worker, degraded)[0].priority === 20 &&
  queueOf(worker, degraded).every((q) => !q.employed));
ok('standing worker still first in queue',
  queueOf(worker, standing)[0].applicantId === 91);

console.log(fails === 0 ? 'v3616 OK' : `v3616 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
