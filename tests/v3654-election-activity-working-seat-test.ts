// V3.654 — election activity read the raw jobThemeId: a candidate
// seated in a degraded stopped workplace, a demolished/repurposed
// workplace, or holding a phantom/null-slot record gained +6
// activity (and could top the candidate list / win) though no wage,
// shift or production reaches him. Same working-seat law (V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { deriveIngobiaElection } from '../src/game/ingobiaLore';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.654', parseFloat(GAME_VERSION.slice(1)) >= 3.654, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const cube0 = fresh.cubes.find((c: any) => c.owner === 'player') ?? fresh.cubes[0];
const mk = (over: any): any => ({
  ...template, gender: 'm', spouseId: null, parentIds: null,
  employerId: null, homeCubeId: null, jobCubeId: cube0.id,
  jobSlot: 0, jobThemeId: 'shop', opinionOfKing: 0, illness: null,
  affinities: [], skills: {}, birthMonth: TM - 30, ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === cube0.id
    ? { ...c, owner: 'player', themeId: 'shop', secondThemeId: null,
        privateOwnerId: null, degraded: false, ...patch }
    : { ...c, themeId: null, secondThemeId: null, privateOwnerId: null });
const activityOf = (citizens: any[], cubes: any[]): number => {
  const e = deriveIngobiaElection({
    ...fresh, cubes, citizens, totalMonths: TM, supplyContracts: [],
  });
  return e.candidates.find((c: any) => c.citizenId === 1)?.activity ?? -1;
};

// Controls: standing registered worker (slot 0 and slot 1) keeps +6.
ok('standing worker activity 6',
  activityOf([mk({ id: 1 }), mk({ id: 2, jobCubeId: null, jobThemeId: null, jobSlot: null })], cubesWith({})) === 6);
ok('second-slot worker activity 6',
  activityOf([mk({ id: 1, jobSlot: 1 }), mk({ id: 2, jobCubeId: null, jobThemeId: null, jobSlot: null })],
    cubesWith({ themeId: 'house', secondThemeId: 'shop' })) === 6);

// Defects: phantom records gain no activity.
const voter = mk({ id: 2, jobCubeId: null, jobThemeId: null, jobSlot: null });
ok('degraded worker activity 0',
  activityOf([mk({ id: 1 }), voter], cubesWith({ degraded: true })) === 0);
ok('demolished workplace activity 0',
  activityOf([mk({ id: 1, jobCubeId: 999999 }), voter], cubesWith({})) === 0);
ok('repurposed workplace activity 0',
  activityOf([mk({ id: 1 }), voter], cubesWith({ themeId: 'house' })) === 0);
ok('phantom employer activity 0',
  activityOf([mk({ id: 1, employerId: 99999 }), voter], cubesWith({})) === 0);
ok('null slot activity 0',
  activityOf([mk({ id: 1, jobSlot: null }), voter], cubesWith({})) === 0);

console.log(fails === 0 ? 'RESULT: all passed' : `RESULT: ${fails} failed`);
process.exit(fails === 0 ? 0 : 1);
