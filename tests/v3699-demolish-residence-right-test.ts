// V3.699: demolishing the last house unit on a cube carrying a
// protected residence right (widow/minors, Halal Committee file 3:
// residents may not be evicted) succeeded and evicted them via the
// V3.690 path. Demolition must refuse by name while the right
// stands; a remaining house unit or a non-house demolition is fine.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.699', parseFloat(GAME_VERSION.slice(1)) >= 3.699, GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const plot = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'house');
ok('owned plot present', !!plot);
const widow = fresh.citizens[0];
const right = { deceasedId: 999999, widowId: widow.id, minorIds: [], sinceMonth: 1 };
const mk = (themeId: string, secondThemeId: string | null, withRight = true) => ({
  ...fresh, toasts: [],
  citizens: fresh.citizens.map((c: any) => c.id === widow.id
    ? { ...c, homeCubeId: plot.id } : c),
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId, secondThemeId, privateOwnerId: null,
        residenceRight: withRight ? right : null } : c),
});
const cubeOf = (st: any) => st.cubes.find((c: any) => c.id === plot.id);
const widowOf = (st: any) => st.citizens.find((c: any) => c.id === widow.id);

// 1) Demolish the only house under a residence right: refused,
//    house stands, widow not evicted, reason named.
let st = act(mk('house', null),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('protected house stands', cubeOf(st).themeId === 'house', String(cubeOf(st).themeId));
ok('widow not evicted', widowOf(st).homeCubeId === plot.id, String(widowOf(st).homeCubeId));
ok('refusal names residence right',
  st.toasts.some((t: any) => String(t.message ?? t.text ?? '').includes('حق سكن')),
  JSON.stringify(st.toasts).slice(0, 200));

// 2) Same from slot 1 (only house in second slot).
st = act(mk('farm', 'house'),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 1 });
ok('slot1 protected house stands', cubeOf(st).secondThemeId === 'house',
  String(cubeOf(st).secondThemeId));
ok('slot1 widow not evicted', widowOf(st).homeCubeId === plot.id);

// 3) Control: one of two house units demolishes, right stands on
//    the remaining house, widow stays housed.
st = act(mk('house', 'house'),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('one of two houses demolishes', cubeOf(st).themeId === 'house'
  && cubeOf(st).secondThemeId === null,
  `${cubeOf(st).themeId}/${cubeOf(st).secondThemeId}`);
ok('widow stays housed', widowOf(st).homeCubeId === plot.id);

// 4) Control: non-house beside the protected house demolishes.
st = act(mk('farm', 'house'),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('farm beside protected house demolishes', cubeOf(st).themeId === 'house'
  && cubeOf(st).secondThemeId === null);

// 5) Control: no right — last house demolishes and evicts (V3.690).
st = act(mk('house', null, false),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('unprotected house demolishes', cubeOf(st).themeId === null);
ok('unprotected widow evicted', widowOf(st).homeCubeId === null);

// 6) Control: lapsed right (no holders) does not block.
const lapsed = mk('house', null);
lapsed.cubes = lapsed.cubes.map((c: any) => c.id === plot.id
  ? { ...c, residenceRight: { deceasedId: 999999, widowId: null, minorIds: [], sinceMonth: 1 } } : c);
st = act(lapsed, { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('lapsed right house demolishes', cubeOf(st).themeId === null);

console.log(fails ? `${fails} FAIL` : 'v3699 ok');
if (fails) process.exit(1);
