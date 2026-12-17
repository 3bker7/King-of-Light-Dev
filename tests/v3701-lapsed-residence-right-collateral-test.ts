// V3.701: a lapsed residence right (no widow, no minors) is no
// right at all — cubeHasResidenceRight says so and demolition
// (V3.699) lets the house fall. But the bank read the raw object:
// `residenceRight != null` blocked collateral and named a
// protected right that no longer exists, until the monthly lapse
// pass happened to clear it. And demolishing the last house left
// the stale object on the empty plot, blocking it too.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { isEligibleCollateralCube, collateralIneligibleReasonAr } from '../src/game/bank';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.701', parseFloat(GAME_VERSION.slice(1)) >= 3.701, GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const plot = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'house'
  && !c.isRocky);
ok('owned house plot present', !!plot);
const widow = fresh.citizens[0];
const lapsed = { deceasedId: 999999, widowId: null, minorIds: [], sinceMonth: 1 };
const standing = { deceasedId: 999999, widowId: widow.id, minorIds: [], sinceMonth: 1 };
const mk = (right: any, themeId: string | null = 'house', secondThemeId: string | null = null) => ({
  ...fresh, toasts: [],
  citizens: fresh.citizens.map((c: any) => c.id === widow.id
    ? { ...c, homeCubeId: plot.id } : c),
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId, secondThemeId, privateOwnerId: null,
        collateralLoanId: null, residenceRight: right } : c),
});
const cubeOf = (st: any) => st.cubes.find((c: any) => c.id === plot.id);
const eligible = (st: any) =>
  isEligibleCollateralCube(st.cubes, cubeOf(st), null);

// 1) Lapsed right on a standing house: pledgeable, no fake reason.
let st: any = mk(lapsed);
ok('lapsed right house is eligible collateral', eligible(st) === true);
ok('lapsed right names no rejection',
  collateralIneligibleReasonAr(st, plot.id) === null,
  String(collateralIneligibleReasonAr(st, plot.id)));

// 2) Demolishing the last house clears the stale lapsed object,
//    so the empty plot is pledgeable at once.
st = gameReducer(mk(lapsed), { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 }) as any;
ok('lapsed house demolishes', cubeOf(st).themeId === null);
ok('stale lapsed right cleared', cubeOf(st).residenceRight == null,
  JSON.stringify(cubeOf(st).residenceRight));
ok('empty plot eligible after demolish', eligible(st) === true);

// 3) Control: standing right still blocks collateral by name.
st = mk(standing);
ok('standing right blocks collateral', eligible(st) === false);
ok('standing right rejection named',
  String(collateralIneligibleReasonAr(st, plot.id) ?? '').includes('حق سكن'),
  String(collateralIneligibleReasonAr(st, plot.id)));

// 4) Control: demolishing a farm beside the protected house keeps
//    the standing right on the remaining house.
st = gameReducer(mk(standing, 'farm', 'house'),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 }) as any;
ok('farm beside protected house demolishes', cubeOf(st).themeId === 'house');
ok('standing right kept', cubeOf(st).residenceRight?.widowId === widow.id);
ok('kept right still blocks collateral', eligible(st) === false);

// 5) Control: no right at all — eligible as before.
st = mk(null);
ok('no right eligible', eligible(st) === true);

console.log(fails ? `${fails} FAIL` : 'v3701 ok');
if (fails) process.exit(1);
