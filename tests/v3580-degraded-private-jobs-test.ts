// V3.580: a degraded stopped private workplace was still a "live"
// private workplace — syncPrivateAds posted its job ads, kept its
// employees seated and runPrivateLaborMatching hired into it,
// although a stopped building produces nothing (same class as
// V3.552-V3.579). Its workers must be released to the CV pool, no
// ad posted or filled, and no current wage paid; an ad carrying an
// unpaid wage debt survives unfilled so the creditor still settles.
import { GAME_VERSION } from '../src/game/updateGuard';
import { THEMES } from '../src/game/constants';
import { createFreshGameState } from '../src/game/gameState';
import {
  runPrivateLaborMatching,
  runPrivatePayroll,
  syncPrivateAds,
} from '../src/game/privateJobs';
import type { Citizen, Cube, PrivateAd, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.580', parseFloat(GAME_VERSION.slice(1)) >= 3.58, GAME_VERSION);

const state = createFreshGameState();
const TM = 12;
function citizen(id: number, patch: Partial<Citizen>): Citizen {
  return {
    ...state.citizens[0],
    id, spouseId: null, parentIds: null, birthMonth: -360,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    jobSinceMonth: null, cvFiled: true, cvFiledMonth: TM, wealth: 500,
    ...patch,
  } as Citizen;
}
function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}
const theme = 'bakery' as ThemeId;
const crew = THEMES[theme].workers;

// Degraded private bakery: no ads posted, nobody hired into it.
{
  const owner = citizen(1, { cvFiled: false });
  const seeker = citizen(2, {});
  const stopped = cube({ id: 10, themeId: theme, degraded: true, privateOwnerId: 1 });
  const synced = syncPrivateAds({ cubes: [stopped], citizens: [owner, seeker], privateAds: [], totalMonths: TM });
  ok('degraded private posts no ads', synced.privateAds.length === 0, JSON.stringify(synced.privateAds));
  const matched = runPrivateLaborMatching({ cubes: [stopped], citizens: [owner, seeker], privateAds: [], totalMonths: TM });
  ok('degraded private hires nobody', matched.filledCount === 0, String(matched.filledCount));
  ok('seeker stays unemployed', matched.citizens.find((c) => c.id === 2)?.jobCubeId === null);
}

// Employee seated in a now-degraded private bakery is released.
{
  const owner = citizen(1, { cvFiled: false });
  const worker = citizen(2, {
    jobCubeId: 10, jobSlot: 0, jobThemeId: theme, employerId: 1,
    jobSinceMonth: 3, cvFiled: false, cvFiledMonth: null,
  });
  const stopped = cube({ id: 10, themeId: theme, degraded: true, privateOwnerId: 1 });
  const ad: PrivateAd = { id: 'pad-10-0-1', ownerId: 1, cubeId: 10, themeId: theme, wage: 14, filledBy: 2 };
  const synced = syncPrivateAds({ cubes: [stopped], citizens: [owner, worker], privateAds: [ad], totalMonths: TM });
  const w = synced.citizens.find((c) => c.id === 2);
  ok('degraded private releases worker', w?.jobCubeId === null && w?.employerId === null, JSON.stringify(w?.jobCubeId));
  ok('released worker CV refiled', w?.cvFiled === true);
  ok('degraded private ad dropped', synced.privateAds.length === 0, JSON.stringify(synced.privateAds));
}

// Unpaid wage debt on a degraded workplace's ad survives unfilled
// and still settles to the creditor; no current wage is paid.
{
  const owner = citizen(1, { cvFiled: false, wealth: 500 });
  const creditor = citizen(2, { wealth: 10 });
  const stopped = cube({ id: 10, themeId: theme, degraded: true, privateOwnerId: 1 });
  const ad: PrivateAd = {
    id: 'pad-10-0-1', ownerId: 1, cubeId: 10, themeId: theme, wage: 14,
    filledBy: 2, unpaidWage: 5, unpaidWageSilver: 0, unpaidWorkerId: 2,
  };
  const synced = syncPrivateAds({ cubes: [stopped], citizens: [owner, creditor], privateAds: [ad], totalMonths: TM });
  ok('debt ad survives', synced.privateAds.length === 1, JSON.stringify(synced.privateAds));
  ok('debt ad unfilled', synced.privateAds[0]?.filledBy === null);
  ok('debt kept', synced.privateAds[0]?.unpaidWage === 5);
  const paid = runPrivatePayroll({ citizens: synced.citizens, privateAds: synced.privateAds, totalMonths: TM });
  const cred = paid.citizens.find((c) => c.id === 2);
  ok('creditor settled 5', (cred?.wealth ?? 0) === 15, String(cred?.wealth));
  ok('no current wage on stopped ad', paid.privateWagesPaid === 5, String(paid.privateWagesPaid));
}

// Control: standing private bakery posts ads and hires as before.
{
  const owner = citizen(1, { cvFiled: false });
  const seeker = citizen(2, {});
  const standing = cube({ id: 11, themeId: theme, privateOwnerId: 1 });
  const matched = runPrivateLaborMatching({ cubes: [standing], citizens: [owner, seeker], privateAds: [], totalMonths: TM });
  ok('control ads posted', matched.privateAds.length === crew, String(matched.privateAds.length));
  ok('control hires seeker', matched.filledCount >= 1 && matched.citizens.find((c) => c.id === 2)?.jobCubeId === 11);
}

console.log(fails ? `${fails} FAIL` : 'v3580 ok');
if (fails) process.exit(1);
