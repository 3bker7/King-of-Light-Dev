// V3.697: demolishing the last building on a degraded cube left
// cube.degraded set on empty land, so the next building placed
// there was born stopped for maintenance it never owed until the
// monthly upkeep pass. Degraded follows the standing building:
// clearing the last one clears the flag; a remaining building
// keeps its own unpaid-upkeep state.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.697', parseFloat(GAME_VERSION.slice(1)) >= 3.697, GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const plot = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'house');
ok('owned plot present', !!plot);
const mk = (themeId: string, secondThemeId: string | null, degraded: boolean) => ({
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId, secondThemeId, degraded, privateOwnerId: null } : c),
});
const cubeOf = (st: any) => st.cubes.find((c: any) => c.id === plot.id);

// 1) Demolish the only (degraded) building: flag clears with it.
let st = act(mk('farm', null, true),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('empty cube not degraded', cubeOf(st).degraded === false,
  String(cubeOf(st).degraded));
ok('cube empty', cubeOf(st).themeId === null && cubeOf(st).secondThemeId === null);

// 2) Demolish slot 0, degraded second building promoted: the
//    remaining building keeps its unpaid-upkeep state.
st = act(mk('farm', 'bakery', true),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('promoted building keeps degraded', cubeOf(st).degraded === true,
  String(cubeOf(st).degraded));
ok('promoted theme stands', cubeOf(st).themeId === 'bakery');

// 3) Demolish degraded second slot, first stands: flag stays
//    with the standing building (cube-level upkeep state).
st = act(mk('bakery', 'farm', true),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 1 });
ok('standing building keeps degraded', cubeOf(st).degraded === true,
  String(cubeOf(st).degraded));

// Control: demolishing a healthy only building stays healthy.
st = act(mk('farm', null, false),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('healthy stays healthy', cubeOf(st).degraded === false,
  String(cubeOf(st).degraded));

console.log(fails ? `${fails} FAIL` : 'v3697 ok');
if (fails) process.exit(1);
