// V3.571: the personal housing/work goals counted stale records —
// a homeCubeId pointing at a demolished/non-house cube advanced
// «أسكن مواطنًا» although the housing office counts that citizen
// not housed (staleHomeRecords), and a jobCubeId on a demolished/
// repurposed building advanced «شغّل مواطنًا» although the one
// employment source (workerCounts) counts that seat stale. The
// metrics now read the same live truths as the offices.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { personalGoalMetric } from '../src/game/personalGoals';
import type { Citizen, Cube } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.571', parseFloat(GAME_VERSION.slice(1)) >= 3.571, GAME_VERSION);

const fresh = createFreshGameState(21);
const cubeTemplate = fresh.cubes[0];
const citizenTemplate = fresh.citizens[0];
const mkCube = (over: Partial<Cube>): Cube => ({
  ...cubeTemplate, themeId: null, secondThemeId: null,
  privateOwnerId: null, privateIntendedTheme: null,
  collateralLoanId: null, residenceRight: null, owner: 'player',
  degraded: false, ...over,
});
const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...citizenTemplate,
  birthMonth: fresh.totalMonths - 30,
  homeCubeId: null, hotelCubeId: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  spouseId: null, ...over,
});
const metric = (category: 'housing' | 'work', cubes: Cube[], citizens: Citizen[]) =>
  personalGoalMetric({ ...fresh, cubes, citizens }, category);

// Housing: stale home record (cube gone) is not housed.
ok('stale home record does not advance housing goal',
  metric('housing', [], [mkCitizen({ id: 901, homeCubeId: 999 })]) === 0);
// Housing: home record on a non-house cube is not housed.
ok('home record on shop does not advance housing goal',
  metric('housing',
    [mkCube({ id: 90, themeId: 'shop' })],
    [mkCitizen({ id: 901, homeCubeId: 90 })]) === 0);
// Housing: real house resident still counts (incl. second slot).
ok('real house resident still counts',
  metric('housing',
    [mkCube({ id: 90, themeId: 'house' })],
    [mkCitizen({ id: 901, homeCubeId: 90 })]) === 1);
ok('second-slot house resident still counts',
  metric('housing',
    [mkCube({ id: 90, themeId: 'shop', secondThemeId: 'house' })],
    [mkCitizen({ id: 901, homeCubeId: 90 })]) === 1);

// Work: stale job record (cube gone) is not employed.
ok('stale job record does not advance work goal',
  metric('work', [], [mkCitizen({
    id: 901, jobCubeId: 999, jobSlot: 0, jobThemeId: 'farm',
  })]) === 0);
// Work: job record on a repurposed building is not employed.
ok('job record on repurposed cube does not advance work goal',
  metric('work',
    [mkCube({ id: 90, themeId: 'shop' })],
    [mkCitizen({ id: 901, jobCubeId: 90, jobSlot: 0, jobThemeId: 'farm' })]) === 0);
// Work: real seated adult still counts.
ok('real seated worker still counts',
  metric('work',
    [mkCube({ id: 90, themeId: 'farm' })],
    [mkCitizen({ id: 901, jobCubeId: 90, jobSlot: 0, jobThemeId: 'farm' })]) === 1);
// Work: a child job record is not employment.
ok('child job record does not advance work goal',
  metric('work',
    [mkCube({ id: 90, themeId: 'farm' })],
    [mkCitizen({
      id: 901, birthMonth: fresh.totalMonths - 10,
      jobCubeId: 90, jobSlot: 0, jobThemeId: 'farm',
    })]) === 0);

console.log(fails ? `${fails} FAIL` : 'v3571 ok');
process.exit(fails ? 1 : 0);
