// V3.583: provinceCarriesTrade counted a degraded stopped
// workplace as carrying a trade (and ignored the second slot), so
// a citizen whose only local school/workplace was stopped read as
// served and never proposed moving, while a standing second-slot
// building read as absent. A province carries a trade only through
// a standing building, either slot.
import { GAME_VERSION } from '../src/game/updateGuard';
import { provinceCarriesTrade } from '../src/game/movementDecisions';
import type { Cube, Province, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.583', parseFloat(GAME_VERSION.slice(1)) >= 3.583, GAME_VERSION);

function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}
const province = { id: 'p1', cubeIds: [10, 11] } as Province;
const school = 'school' as ThemeId;

// Degraded school alone: stopped, carries nothing.
{
  const cubes = [cube({ id: 10, themeId: school, degraded: true })];
  ok('degraded carries no trade', provinceCarriesTrade(province, school, cubes) === false);
}
// Degraded second slot likewise.
{
  const cubes = [cube({ id: 10, themeId: 'house' as ThemeId, secondThemeId: school, degraded: true })];
  ok('degraded second slot carries no trade', provinceCarriesTrade(province, school, cubes) === false);
}
// Standing second slot carries it.
{
  const cubes = [cube({ id: 10, themeId: 'house' as ThemeId, secondThemeId: school })];
  ok('standing second slot carries trade', provinceCarriesTrade(province, school, cubes) === true);
}
// Standing first slot unchanged (control).
{
  const cubes = [cube({ id: 11, themeId: school })];
  ok('standing first slot carries trade', provinceCarriesTrade(province, school, cubes) === true);
}
// Mixed: degraded + standing second slot still carries.
{
  const cubes = [
    cube({ id: 10, themeId: school, degraded: true }),
    cube({ id: 11, themeId: 'house' as ThemeId, secondThemeId: school }),
  ];
  ok('mixed carries via standing', provinceCarriesTrade(province, school, cubes) === true);
}
// No such building: false.
{
  const cubes = [cube({ id: 10, themeId: 'house' as ThemeId })];
  ok('absent carries nothing', provinceCarriesTrade(province, school, cubes) === false);
}

console.log(fails ? `${fails} FAIL` : 'v3583 ok');
if (fails) process.exit(1);
