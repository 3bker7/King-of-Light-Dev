// V3.674: the personal «شغّل X مواطنًا» goal read registered seats
// (computeEmploymentCounts.registered), so a worker seated in a
// degraded stopped building advanced the goal although he works
// nothing and is paid no wage — the open-goal law (V3.611,
// countWorkingCitizens) already excludes him. The personal work
// goal reads citizens actually working in a standing workplace;
// standing first/second-slot and registered private workers still
// count.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { personalGoalMetric } from '../src/game/personalGoals';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.674', parseFloat(GAME_VERSION.slice(1)) >= 3.674, GAME_VERSION);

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
const metric = (cubes: Cube[], citizens: Citizen[]) =>
  personalGoalMetric({ ...fresh, cubes, citizens }, 'work');
const seated = (id: number, cubeId: number, slot: 0 | 1, extra: Partial<Citizen> = {}) =>
  mkCitizen({ id, jobCubeId: cubeId, jobSlot: slot, jobThemeId: 'farm', ...extra });

// Degraded stopped workplace: registered seat, but nobody works.
ok('degraded first-slot seat does not advance work goal',
  metric([mkCube({ id: 90, themeId: 'farm', degraded: true })],
    [seated(901, 90, 0)]) === 0);
ok('degraded second-slot seat does not advance work goal',
  metric([mkCube({ id: 90, themeId: 'shop', secondThemeId: 'farm', degraded: true })],
    [seated(901, 90, 1)]) === 0);
// Degraded private workplace: same law for a registered employee.
ok('degraded private seat does not advance work goal',
  metric([mkCube({ id: 90, themeId: 'farm', degraded: true, privateOwnerId: 950 })],
    [mkCitizen({ id: 950 }), seated(901, 90, 0, { employerId: 950 })]) === 0);

// Controls: standing seats still count.
ok('standing first-slot worker still counts',
  metric([mkCube({ id: 90, themeId: 'farm' })], [seated(901, 90, 0)]) === 1);
ok('standing second-slot worker still counts',
  metric([mkCube({ id: 90, themeId: 'shop', secondThemeId: 'farm' })],
    [seated(901, 90, 1)]) === 1);
ok('standing registered private worker still counts',
  metric([mkCube({ id: 90, themeId: 'farm', privateOwnerId: 950 })],
    [mkCitizen({ id: 950 }), seated(901, 90, 0, { employerId: 950 })]) === 1);

console.log(fails ? `${fails} FAIL` : 'v3674 ok');
process.exit(fails ? 1 : 0);
