// V3.570: the personal welfare goal counted degraded
// (maintenance-stopped) service buildings as standing services —
// a stopped clinic advanced «ابنِ مبنى خدمة» although it treats
// nobody and raises no health or satisfaction (same class as
// V3.552-V3.569). Standing services unchanged.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { personalGoalMetric } from '../src/game/personalGoals';
import type { Cube } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.570', parseFloat(GAME_VERSION.slice(1)) >= 3.570, GAME_VERSION);

const fresh = createFreshGameState(21);
const cubeTemplate = fresh.cubes[0];
const mkCube = (over: Partial<Cube>): Cube => ({
  ...cubeTemplate, themeId: null, secondThemeId: null,
  privateOwnerId: null, privateIntendedTheme: null,
  collateralLoanId: null, residenceRight: null, owner: 'player', ...over,
});
const welfare = (cubes: Cube[]) =>
  personalGoalMetric({ ...fresh, cubes }, 'welfare');

// Stopped clinic alone is no standing service.
ok('degraded clinic does not advance welfare goal',
  welfare([mkCube({ id: 90, themeId: 'clinic', degraded: true })]) === 0);
ok('standing clinic still counts',
  welfare([mkCube({ id: 90, themeId: 'clinic', degraded: false })]) === 1);
// Stopped second-slot service on a standing cube counts nothing.
ok('degraded cube second-slot school does not count',
  welfare([mkCube({ id: 91, themeId: 'house', secondThemeId: 'school', degraded: true })]) === 0);
ok('standing second-slot school still counts',
  welfare([mkCube({ id: 91, themeId: 'house', secondThemeId: 'school', degraded: false })]) === 1);
// Mixed: only the standing service advances the goal.
ok('mixed stopped and standing counts standing only',
  welfare([
    mkCube({ id: 92, themeId: 'theater', degraded: true }),
    mkCube({ id: 93, themeId: 'garden', degraded: false }),
  ]) === 1);

console.log(fails ? `${fails} FAIL` : 'v3570 ok');
process.exit(fails ? 1 : 0);
