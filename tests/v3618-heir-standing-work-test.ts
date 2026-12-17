// V3.618: heir/manager choice scores read raw jobCubeId — a
// worker seated in a degraded stopped building (produces
// nothing, paid no wage) or a demolished/repurposed workplace
// earned the +10 employed bonus and could be chosen وكيل /
// primary heir over an equal truly-working heir. Employment
// in these scores must read standing workplaces only, like
// V3.611-V3.617.
import { shareManagerScore, rankHeirs } from '../src/game/inheritance';
import { workingCitizenIds } from '../src/game/workerCounts';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.618', parseFloat(GAME_VERSION.slice(1)) >= 3.618, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 15;
const emptyIdx = fresh.cubes.findIndex(
  (x) => x.owner === 'player' && !x.themeId && !x.secondThemeId
);
const cubesWith = (over: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) => (i === emptyIdx ? { ...c, ...over } : c));
const farmId = fresh.cubes[emptyIdx].id;

const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 91, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: farmId, jobSlot: 0, jobThemeId: 'farm', employerId: null,
  homeCubeId: null, householdId: 9091, wealth: 0,
  memories: [], marriedMonth: null, cvFiled: false, cvFiledMonth: null,
  attrs: { ...template.attrs, intelligence: 50, social: 50 },
  opinionOfKing: 0, ...over,
});
const idle = mk({ id: 92, jobCubeId: null, jobSlot: null, jobThemeId: null });

const standing = cubesWith({ themeId: 'farm' });
const degraded = cubesWith({ themeId: 'farm', degraded: true });
const degradedSecond = cubesWith({
  themeId: 'garden', secondThemeId: 'farm', degraded: true,
});
const demolished = cubesWith({ themeId: 'garden' });
const standingSecond = cubesWith({ themeId: 'garden', secondThemeId: 'farm' });

const scoreOf = (citizen: Citizen, cubes: Cube[]) =>
  shareManagerScore(citizen, TM, workingCitizenIds(cubes, [citizen, idle], TM));
const idleScore = scoreOf(idle, standing);

const worker = mk({});
const workerSecond = mk({ jobSlot: 1 });

ok('degraded workplace earns no manager bonus',
  scoreOf(worker, degraded) === idleScore,
  `${scoreOf(worker, degraded)} vs idle ${idleScore}`);
ok('degraded second-slot earns no manager bonus',
  scoreOf(workerSecond, degradedSecond) === idleScore);
ok('demolished workplace earns no manager bonus',
  scoreOf(worker, demolished) === idleScore);
ok('standing workplace still earns manager bonus',
  scoreOf(worker, standing) === idleScore + 10);
ok('standing second-slot still earns manager bonus',
  scoreOf(workerSecond, standingSecond) === idleScore + 10);

// Heir ranking: equal children, the truly working one ranks
// first; a degraded-seat child must not outrank an idle elder
// sibling on phantom employment.
const child = (c: Citizen) => ({ citizen: c, relationAr: 'الزوجة', kind: 'spouse' as const });
const degradedChild = mk({ id: 93, birthMonth: TM - 25 });
const idleElder = mk({
  id: 94, birthMonth: TM - 28,
  jobCubeId: null, jobSlot: null, jobThemeId: null,
});
const rankedDegraded = rankHeirs(
  [child(degradedChild), child(idleElder)], TM,
  workingCitizenIds(degraded, [degradedChild, idleElder], TM)
);
ok('degraded-seat heir does not outrank idle elder',
  rankedDegraded[0].citizen.id === 94,
  JSON.stringify(rankedDegraded.map((h) => h.citizen.id)));
const rankedStanding = rankHeirs(
  [child(degradedChild), child(idleElder)], TM,
  workingCitizenIds(standing, [degradedChild, idleElder], TM)
);
ok('standing worker heir still outranks idle elder',
  rankedStanding[0].citizen.id === 93,
  JSON.stringify(rankedStanding.map((h) => h.citizen.id)));

console.log(fails === 0 ? 'v3618 OK' : `v3618 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
