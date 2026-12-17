// V3.698: demolishing the last pasture left cube.pastureAnimal
// (e.g. 'cattle') on empty land, so the next pasture built there
// without a herd choice inherited cattle instead of the sheep
// default — production spec and visible herd read the stale kind.
// Herd kind follows the standing pasture: clearing the last one
// clears it; a remaining pasture keeps its kind.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.698', parseFloat(GAME_VERSION.slice(1)) >= 3.698, GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const plot = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'house');
ok('owned plot present', !!plot);
const mk = (themeId: string, secondThemeId: string | null) => ({
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId, secondThemeId, pastureAnimal: 'cattle', privateOwnerId: null } : c),
});
const cubeOf = (st: any) => st.cubes.find((c: any) => c.id === plot.id);

// 1) Demolish the only pasture: herd kind clears with it.
let st = act(mk('pasture', null),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('empty cube herd cleared', cubeOf(st).pastureAnimal === undefined,
  String(cubeOf(st).pastureAnimal));
ok('cube empty', cubeOf(st).themeId === null && cubeOf(st).secondThemeId === null);

// 2) Demolish slot-0 pasture, second-slot pasture promoted:
//    remaining pasture keeps its cattle.
st = act(mk('pasture', 'pasture'),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('promoted pasture keeps cattle', cubeOf(st).pastureAnimal === 'cattle',
  String(cubeOf(st).pastureAnimal));

// 3) Demolish second-slot pasture, first pasture stands: keeps cattle.
st = act(mk('pasture', 'pasture'),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 1 });
ok('standing pasture keeps cattle', cubeOf(st).pastureAnimal === 'cattle',
  String(cubeOf(st).pastureAnimal));

// 4) Demolish non-pasture beside pasture: herd untouched.
st = act(mk('farm', 'pasture'),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('pasture beside demolished farm keeps cattle',
  cubeOf(st).pastureAnimal === 'cattle', String(cubeOf(st).pastureAnimal));

// 5) Demolish pasture beside non-pasture: no pasture remains, clears.
st = act(mk('pasture', 'farm'),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('no pasture remains herd cleared', cubeOf(st).pastureAnimal === undefined,
  String(cubeOf(st).pastureAnimal));

console.log(fails ? `${fails} FAIL` : 'v3698 ok');
if (fails) process.exit(1);
