// V3.617: visa means/long-unemployed read raw jobCubeId — a
// worker seated in a degraded stopped building (produces
// nothing, paid no wage) counted as employed with means, and
// never as long-unemployed. Visa employment must read standing
// workplaces only, like V3.611-V3.616.
import { pickVisaApplicants } from '../src/game/visas';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.617', parseFloat(GAME_VERSION.slice(1)) >= 3.617, GAME_VERSION);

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
  lastVisaMonth: null, preferredVenueCubeId: null, ...over,
});
const neighbor: any = {
  uid: 'good', nameAr: 'good', rulerName: 'good', wx: 1, wy: 0,
  reputation: 80, population: 20, provincesCount: 1, goldBand: 'mid',
  updatedAt: 0,
};
const picksOf = (citizen: Citizen, cubes: Cube[], over: any = {}) =>
  pickVisaApplicants(
    {
      ...fresh, citizens: [citizen], cubes, totalMonths: TM,
      satisfaction: 30, reputation: 50, borderOpen: true,
      defection: undefined, ...over,
    } as any,
    [neighbor], { wx: 0, wy: 0 }, 'me'
  );

const worker = mk({});
const workerSecond = mk({ jobSlot: 1 });
const standing = cubesWith({ themeId: 'farm' });
const degraded = cubesWith({ themeId: 'farm', degraded: true });
const degradedSecond = cubesWith({
  themeId: 'garden', secondThemeId: 'farm', degraded: true,
});
const demolished = cubesWith({ themeId: 'garden' });
const standingSecond = cubesWith({ themeId: 'garden', secondThemeId: 'farm' });

// Dissatisfied, wealth 0: only real employment is means.
ok('degraded workplace is no visa means',
  picksOf(worker, degraded).length === 0,
  JSON.stringify(picksOf(worker, degraded)));
ok('degraded second-slot is no visa means',
  picksOf(workerSecond, degradedSecond).length === 0);
ok('demolished workplace is no visa means',
  picksOf(worker, demolished).length === 0);
ok('standing workplace still counts as means',
  picksOf(worker, standing).length === 1);
ok('standing second-slot still counts as means',
  picksOf(workerSecond, standingSecond).length === 1);
ok('degraded worker with wealth still has means',
  picksOf(mk({ wealth: 60 }), degraded).length === 1);

// Content kingdom: only long unemployment motivates.
const seeker = mk({ wealth: 60, cvFiled: true, cvFiledMonth: TM - 3 });
ok('degraded worker waiting on CV is long-unemployed',
  picksOf(seeker, degraded, { satisfaction: 80 }).length === 1 &&
  picksOf(seeker, degraded, { satisfaction: 80 })[0].reasonAr.includes('يبحث عن عمل'),
  JSON.stringify(picksOf(seeker, degraded, { satisfaction: 80 })));
ok('standing worker is not long-unemployed',
  picksOf(seeker, standing, { satisfaction: 80 }).length === 0);

console.log(fails === 0 ? 'v3617 OK' : `v3617 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
