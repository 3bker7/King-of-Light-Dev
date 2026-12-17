// V3.614: the citizen-card drive line counted raw job records —
// a worker seated in a degraded stopped building (produces
// nothing, paid no wage) or a demolished/repurposed workplace
// read as comfortably employed, so his work drive stayed low and
// the card praised his job instead of naming his search for work.
// Drive employment must read standing workplaces only, like
// V3.611 goals, V3.612 defection and V3.613 class.
import { explainCitizenDrive } from '../src/game/decisions';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.614', parseFloat(GAME_VERSION.slice(1)) >= 3.614, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 15;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 91, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 9001, wealth: 100, memories: [],
  preferredVenueCubeId: null, ...over,
});
const emptyIdx = fresh.cubes.findIndex(
  (x) => x.owner === 'player' && !x.themeId && !x.secondThemeId
);
const cubesWith = (over: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) => (i === emptyIdx ? { ...c, ...over } : c));
const farmId = fresh.cubes[emptyIdx].id;
const drive = (c: Citizen, cubes: Cube[]) =>
  explainCitizenDrive(c, {
    ...fresh, totalMonths: TM, cubes, citizens: [c], population: 1,
    warehouse: { ...fresh.warehouse, crops: 500, fish: 500, meat: 500, wheat: 500, bread: 500, fruit: 500, water: 500 },
  } as GameState);

const worker = mk({ jobCubeId: farmId, jobSlot: 0, jobThemeId: 'farm' });
const workerSecond = mk({ jobCubeId: farmId, jobSlot: 1, jobThemeId: 'farm' });
const jobless = mk({});

const standing = drive(worker, cubesWith({ themeId: 'farm' }));
const degraded = drive(worker, cubesWith({ themeId: 'farm', degraded: true }));
const degradedSecond = drive(workerSecond,
  cubesWith({ themeId: 'garden', secondThemeId: 'farm', degraded: true }));
const demolished = drive(worker, cubesWith({ themeId: 'garden' }));
const none = drive(jobless, cubesWith({ themeId: 'farm' }));
const standingSecond = drive(workerSecond,
  cubesWith({ themeId: 'garden', secondThemeId: 'farm' }));

ok('degraded workplace drives like jobless', degraded.weights.work === none.weights.work,
  `degraded=${degraded.weights.work} jobless=${none.weights.work} standing=${standing.weights.work}`);
ok('degraded second-slot drives like jobless', degradedSecond.weights.work === none.weights.work,
  `degraded2=${degradedSecond.weights.work} jobless=${none.weights.work}`);
ok('demolished workplace drives like jobless', demolished.weights.work === none.weights.work,
  `demolished=${demolished.weights.work} jobless=${none.weights.work}`);
ok('degraded worker line matches jobless line',
  degraded.lineAr === none.lineAr && !degraded.lineAr.includes('عمله في'),
  `${degraded.topFactor} ${degraded.lineAr}`);
ok('standing workplace still employed drive', standing.weights.work < none.weights.work,
  `standing=${standing.weights.work} jobless=${none.weights.work}`);
ok('standing second-slot still employed drive', standingSecond.weights.work === standing.weights.work,
  `standing2=${standingSecond.weights.work} standing=${standing.weights.work}`);

console.log(fails === 0 ? 'v3614 OK' : `v3614 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
