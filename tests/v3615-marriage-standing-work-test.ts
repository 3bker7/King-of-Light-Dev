// V3.615: the marriage responsibility gate counted raw job
// records — a worker seated in a degraded stopped building
// (produces nothing, paid no wage) or a demolished/repurposed
// workplace read as employed, so a couple with no real income
// and no active CVs could marry, and the office view promised
// possible pairs that rest on a stopped job. Marriage employment
// must read standing workplaces only, like V3.611-V3.614.
import {
  canMarry,
  countMarriageEligibleSingles,
  marriageFormationView,
  runMarriageOffice,
} from '../src/game/marriageOffice';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.615', parseFloat(GAME_VERSION.slice(1)) >= 3.615, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 15;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 91, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 9001, wealth: 100, memories: [],
  cvFiled: false, preferredVenueCubeId: null, ...over,
});
const emptyIdx = fresh.cubes.findIndex(
  (x) => x.owner === 'player' && !x.themeId && !x.secondThemeId
);
const cubesWith = (over: Partial<Cube>): Cube[] =>
  fresh.cubes.map((c, i) => (i === emptyIdx ? { ...c, ...over } : c));
const farmId = fresh.cubes[emptyIdx].id;

const groom = mk({
  id: 91, gender: 'm', jobCubeId: farmId, jobSlot: 0, jobThemeId: 'farm',
});
const groomSecond = mk({
  id: 91, gender: 'm', jobCubeId: farmId, jobSlot: 1, jobThemeId: 'farm',
});
const bride = mk({ id: 92, gender: 'f', householdId: 9002 });
const pair = (g: Citizen) => [g, bride];

const standing = cubesWith({ themeId: 'farm' });
const degraded = cubesWith({ themeId: 'farm', degraded: true });
const degradedSecond = cubesWith({
  themeId: 'garden', secondThemeId: 'farm', degraded: true,
});
const demolished = cubesWith({ themeId: 'garden' });
const standingSecond = cubesWith({ themeId: 'garden', secondThemeId: 'farm' });

ok('degraded workplace does not pass marriage gate',
  !canMarry(groom, bride, pair(groom), TM, undefined, degraded).ok);
ok('degraded second-slot does not pass marriage gate',
  !canMarry(groomSecond, bride, pair(groomSecond), TM, undefined, degradedSecond).ok);
ok('demolished workplace does not pass marriage gate',
  !canMarry(groom, bride, pair(groom), TM, undefined, demolished).ok);
ok('standing workplace still passes marriage gate',
  canMarry(groom, bride, pair(groom), TM, undefined, standing).ok);
ok('standing second-slot still passes marriage gate',
  canMarry(groomSecond, bride, pair(groomSecond), TM, undefined, standingSecond).ok);

ok('degraded worker not counted eligible single',
  countMarriageEligibleSingles(pair(groom), TM, degraded) === 0,
  `${countMarriageEligibleSingles(pair(groom), TM, degraded)}`);
ok('standing worker counted eligible single',
  countMarriageEligibleSingles(pair(groom), TM, standing) === 1);

const degradedView = marriageFormationView(pair(groom), TM, degraded);
ok('view promises no pair on a stopped job',
  degradedView.possiblePairs === 0 && degradedView.responsibilityBlocked === 2,
  `pairs=${degradedView.possiblePairs} blocked=${degradedView.responsibilityBlocked}`);
const standingView = marriageFormationView(pair(groom), TM, standing);
ok('view still promises pair on standing job',
  standingView.possiblePairs === 1, `pairs=${standingView.possiblePairs}`);

const officeDegraded = runMarriageOffice(pair(groom), TM, [], undefined, degraded);
ok('office marries nobody on a stopped job',
  officeDegraded.marriagesCount === 0, `${officeDegraded.marriagesCount}`);
const officeStanding = runMarriageOffice(pair(groom), TM, [], undefined, standing);
ok('office still marries on standing job',
  officeStanding.marriagesCount === 1, `${officeStanding.marriagesCount}`);

console.log(fails === 0 ? 'v3615 OK' : `v3615 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
