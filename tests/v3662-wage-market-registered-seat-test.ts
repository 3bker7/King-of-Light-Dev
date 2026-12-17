// V3.662: wage-market seated count read a validated triple but
// not the registered-seat law — a child holder, the private
// owner's spouse, or a record naming a dead employer filled a
// standing seat and hid the real vacancy from the wage signal.
// Seated now reads registered working seats only.
import { GAME_VERSION } from '../src/game/updateGuard';
import { THEMES } from '../src/game/constants';
import { createFreshGameState } from '../src/game/gameState';
import { computeWageMarket } from '../src/game/wagePressure';
import type { Citizen, Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.662', parseFloat(GAME_VERSION.slice(1)) >= 3.662, GAME_VERSION);

const state = createFreshGameState();
const TM = 12;
function citizen(id: number, patch: Partial<Citizen>): Citizen {
  return {
    ...state.citizens[0],
    id, spouseId: null, parentIds: null, birthMonth: TM - 30,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    jobSinceMonth: null, cvFiled: false, cvFiledMonth: null, wealth: 500,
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
const seated = (cs: Citizen[], cubes: Cube[]) =>
  computeWageMarket(cs, cubes, TM)[theme]?.seated ?? -1;

// Child holder on a standing crown seat fills nothing.
{
  const standing = cube({ id: 11, themeId: theme });
  const child = citizen(2, { birthMonth: TM - 10, jobCubeId: 11, jobSlot: 0, jobThemeId: theme });
  ok('child seated 0', seated([child], [standing]) === 0, String(seated([child], [standing])));
}
// Owner's spouse as private employee fills nothing.
{
  const priv = cube({ id: 12, themeId: theme, privateOwnerId: 50 });
  const owner = citizen(50, { spouseId: 51 });
  const spouse = citizen(51, { spouseId: 50, jobCubeId: 12, jobSlot: 0, jobThemeId: theme, employerId: 50 });
  ok('spouse seated 0', seated([owner, spouse], [priv]) === 0, String(seated([owner, spouse], [priv])));
}
// Record naming a dead/absent employer fills nothing.
{
  const priv = cube({ id: 12, themeId: theme, privateOwnerId: 99 });
  const worker = citizen(52, { jobCubeId: 12, jobSlot: 0, jobThemeId: theme, employerId: 99 });
  ok('dead employer seated 0', seated([worker], [priv]) === 0, String(seated([worker], [priv])));
}
// Controls: adult crown first/second slot and registered private
// employee still fill their seats.
{
  const standing = cube({ id: 11, themeId: theme });
  const worker = citizen(2, { jobCubeId: 11, jobSlot: 0, jobThemeId: theme });
  ok('crown seated 1', seated([worker], [standing]) === 1);
  const second = cube({ id: 13, secondThemeId: theme });
  const worker2 = citizen(3, { jobCubeId: 13, jobSlot: 1, jobThemeId: theme });
  ok('second slot seated 1', seated([worker2], [second]) === 1);
  const priv = cube({ id: 12, themeId: theme, privateOwnerId: 50 });
  const owner = citizen(50, {});
  const emp = citizen(53, { jobCubeId: 12, jobSlot: 0, jobThemeId: theme, employerId: 50 });
  ok('private seated 1', seated([owner, emp], [priv]) === 1);
  const market = computeWageMarket([worker], [standing], TM);
  ok('vacant crew-1', market[theme]?.vacant === crew - 1, JSON.stringify(market[theme]));
}

console.log(fails ? `${fails} FAIL` : 'v3662 ok');
if (fails) process.exit(1);
