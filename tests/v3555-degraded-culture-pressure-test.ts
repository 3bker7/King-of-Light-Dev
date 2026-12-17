// V3.555 — a degraded (stopped) mosque/school/theater still
// pressed culture on newborn traits although a stopped building
// grants no standing benefit (V3.552 rule; mosque entertainment
// V3.273 and prayer already exclude degraded).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeKingdomCulturePressure } from '../src/game/personality';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.555', parseFloat(GAME_VERSION.slice(1)) >= 3.555, GAME_VERSION);

const base = createFreshGameState();
const withTheme = (themeId: string, degraded: boolean) =>
  base.cubes.map((c, i) => i === 0
    ? { ...c, owner: 'player' as const, themeId: themeId as never, secondThemeId: undefined, degraded }
    : { ...c, themeId: undefined, secondThemeId: undefined });

const degradedMosque = computeKingdomCulturePressure(base.citizens, withTheme('mosque', true));
ok('degraded mosque presses no piety', degradedMosque.piety === 0, String(degradedMosque.piety));
const degradedSchool = computeKingdomCulturePressure(base.citizens, withTheme('school', true));
ok('degraded school presses no ambition', degradedSchool.ambition === 0, String(degradedSchool.ambition));
const degradedTheater = computeKingdomCulturePressure(base.citizens, withTheme('theater', true));
ok('degraded theater presses no sociability', degradedTheater.sociability === 0, String(degradedTheater.sociability));

const standingMosque = computeKingdomCulturePressure(base.citizens, withTheme('mosque', false));
ok('standing mosque still presses piety', standingMosque.piety > 0, String(standingMosque.piety));
const standingSchool = computeKingdomCulturePressure(base.citizens, withTheme('school', false));
ok('standing school still presses ambition', standingSchool.ambition > 0, String(standingSchool.ambition));
const standingTheater = computeKingdomCulturePressure(base.citizens, withTheme('theater', false));
ok('standing theater still presses sociability', standingTheater.sociability > 0, String(standingTheater.sociability));

console.log(fails ? `${fails} FAIL` : 'v3555 ok');
process.exit(fails ? 1 : 0);
