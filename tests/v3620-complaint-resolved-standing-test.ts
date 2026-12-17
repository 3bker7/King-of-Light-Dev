// V3.620: the citizen-card conversation book badged a work
// complaint "resolved" from raw job records — a worker seated in
// a degraded stopped building (produces nothing, paid no wage) or
// a demolished/repurposed workplace saw his job complaint marked
// solved. Employment here must read standing workplaces only,
// like V3.611-V3.619.
import { formatConversationBook } from '../src/game/conversations';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.620', parseFloat(GAME_VERSION.slice(1)) >= 3.620, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 15;
const other: Citizen = {
  ...template, id: 92, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 9002, conversationLog: [],
};
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 91, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 9001, wealth: 100, memories: [],
  preferredVenueCubeId: null,
  conversationLog: [{
    id: 'c1', month: TM, participantIds: [91, 92], topic: 'work',
    lines: [{ speakerId: 91, textAr: 'أحتاج عملًا' }],
    affinityDelta: 0, placeThemeId: null,
  }],
  ...over,
});
const emptyIdx = fresh.cubes.findIndex(
  (x) => x.owner === 'player' && !x.themeId && !x.secondThemeId
);
const cubesWith = (over: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) => (i === emptyIdx ? { ...c, ...over } : c));
const farmId = fresh.cubes[emptyIdx].id;
const resolved = (c: Citizen, cubes: Cube[]) =>
  formatConversationBook(c, [c, other], cubes, TM)[0]?.resolved;

const worker = mk({ jobCubeId: farmId, jobSlot: 0, jobThemeId: 'farm' });
const workerSecond = mk({ jobCubeId: farmId, jobSlot: 1, jobThemeId: 'farm' });
const jobless = mk({});

ok('degraded workplace complaint not resolved',
  resolved(worker, cubesWith({ themeId: 'farm', degraded: true })) === false);
ok('degraded second-slot complaint not resolved',
  resolved(workerSecond,
    cubesWith({ themeId: 'garden', secondThemeId: 'farm', degraded: true })) === false);
ok('demolished workplace complaint not resolved',
  resolved(worker, cubesWith({ themeId: 'garden' })) === false);
ok('jobless complaint not resolved',
  resolved(jobless, cubesWith({ themeId: 'farm' })) === false);
ok('standing workplace complaint resolved',
  resolved(worker, cubesWith({ themeId: 'farm' })) === true);
ok('standing second-slot complaint resolved',
  resolved(workerSecond,
    cubesWith({ themeId: 'garden', secondThemeId: 'farm' })) === true);

console.log(fails === 0 ? 'v3620 OK' : `v3620 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
