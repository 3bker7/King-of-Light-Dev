// V3.619: the conversation snapshot's work need counted raw job
// records — a worker seated in a degraded stopped building
// (produces nothing, paid no wage) or a demolished/repurposed
// workplace read as comfortably employed, so his conversation
// understated his need for work. The snapshot claims the game's
// own drive law (V3.614); employment here must read standing
// workplaces only, like V3.611-V3.618.
import { speakerSnapshotOf } from '../src/game/modelWiring';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.619', parseFloat(GAME_VERSION.slice(1)) >= 3.619, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 15;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 91, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 9001, wealth: 100, memories: [],
  preferredVenueCubeId: null, ...over,
});
const listener = mk({ id: 92, householdId: 9002 });
const emptyIdx = fresh.cubes.findIndex(
  (x) => x.owner === 'player' && !x.themeId && !x.secondThemeId
);
const cubesWith = (over: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) => (i === emptyIdx ? { ...c, ...over } : c));
const farmId = fresh.cubes[emptyIdx].id;
const workNeed = (c: Citizen, cubes: Cube[]) =>
  speakerSnapshotOf(c, listener, {
    citizens: [c, listener], cubes, totalMonths: TM, eternalRecord: [],
  }).needs.find((n) => n.key === 'work')?.level;

const worker = mk({ jobCubeId: farmId, jobSlot: 0, jobThemeId: 'farm' });
const workerSecond = mk({ jobCubeId: farmId, jobSlot: 1, jobThemeId: 'farm' });
const jobless = mk({});

const standing = workNeed(worker, cubesWith({ themeId: 'farm' }));
const degraded = workNeed(worker, cubesWith({ themeId: 'farm', degraded: true }));
const degradedSecond = workNeed(workerSecond,
  cubesWith({ themeId: 'garden', secondThemeId: 'farm', degraded: true }));
const demolished = workNeed(worker, cubesWith({ themeId: 'garden' }));
const none = workNeed(jobless, cubesWith({ themeId: 'farm' }));
const standingSecond = workNeed(workerSecond,
  cubesWith({ themeId: 'garden', secondThemeId: 'farm' }));

ok('degraded workplace work-need like jobless', degraded === none,
  `degraded=${degraded} jobless=${none} standing=${standing}`);
ok('degraded second-slot work-need like jobless', degradedSecond === none,
  `degraded2=${degradedSecond} jobless=${none}`);
ok('demolished workplace work-need like jobless', demolished === none,
  `demolished=${demolished} jobless=${none}`);
ok('standing workplace still employed work-need',
  standing !== undefined && none !== undefined && standing < none,
  `standing=${standing} jobless=${none}`);
ok('standing second-slot still employed work-need', standingSecond === standing,
  `standing2=${standingSecond} standing=${standing}`);

console.log(fails === 0 ? 'v3619 OK' : `v3619 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
