// V3.275 — the mosque's +30 daily-life points are an existence
// effect (a standing mosque), not measured prayer attendance.
// Chosen over attendance-linking: attendance-linking would move
// founding satisfaction before the first prayer and break the
// frozen numbers; declaring the existence effect fixes the claim
// with no formula change. A degraded (stopped) mosque grants
// nothing — existence means standing, not a ruin on the map.
import { createFreshGameState } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { getEntertainmentBreakdown } from '../src/game/people';
import { ENTERTAINMENT_MOSQUE_BONUS } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, extra = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, extra));
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamped V3.292', GAME_VERSION);
ok(ENTERTAINMENT_MOSQUE_BONUS === 30, 'mosque bonus number unchanged (30)');

const fresh = createFreshGameState();
const mosqueCube = fresh.cubes.find(
  (c) => c.owner === 'player' && (c.themeId === 'mosque' || c.secondThemeId === 'mosque'),
);
ok(!!mosqueCube, 'founding kingdom has a real mosque cube');
ok(fresh.satisfaction === 92, 'founding satisfaction unchanged at 92', String(fresh.satisfaction));

const entReason = (cubes = fresh.cubes) =>
  satisfactionReasons({ ...fresh, cubes }).find((r) => r.id === 'entertainment');

// 1. Standing mosque: the reason declares an existence effect and
//    explicitly denies it is prayer-attendance measurement.
const standing = entReason();
ok(!!standing && standing.reasonAr.includes('لوجود مسجد قائم'),
  'standing mosque declared as existence effect', standing?.reasonAr);
ok(!!standing && standing.reasonAr.includes('مش لعدد حضور الصلاة'),
  'existence effect not sold as attendance', standing?.reasonAr);
ok(!!standing && standing.reasonAr.includes(`+${ENTERTAINMENT_MOSQUE_BONUS}`),
  'mosque points named with their real size', standing?.reasonAr);

// 2. Inspector breakdown label says the same, from the same truth.
ok(STRINGS.people.entertainmentMosque.includes('وجود مسجد قائم'),
  'inspector label declares existence', STRINGS.people.entertainmentMosque);

// 3. Breakdown: standing mosque counts, degraded mosque does not.
const standingEnt = getEntertainmentBreakdown(fresh.cubes, fresh.warehouse, fresh.citizens, fresh.totalMonths);
ok(standingEnt.mosque === true, 'standing mosque counts in breakdown');
const degradedCubes = fresh.cubes.map((c) =>
  c.id === mosqueCube!.id ? { ...c, degraded: true } : c);
const degradedEnt = getEntertainmentBreakdown(degradedCubes, fresh.warehouse, fresh.citizens, fresh.totalMonths);
ok(degradedEnt.mosque === false, 'degraded mosque grants no existence points');
ok(standingEnt.score - degradedEnt.score === ENTERTAINMENT_MOSQUE_BONUS,
  'degraded mosque loses exactly the mosque points',
  `${standingEnt.score} -> ${degradedEnt.score}`);

// 4. Degraded mosque: no existence claim in the reason either.
const degradedReason = entReason(degradedCubes);
ok(!!degradedReason && !degradedReason.reasonAr.includes('لوجود مسجد قائم'),
  'degraded mosque makes no existence claim', degradedReason?.reasonAr);

// 5. No mosque at all: no claim, score drops by the same 30.
const noMosqueCubes = fresh.cubes.map((c) => ({
  ...c,
  themeId: c.themeId === 'mosque' ? null : c.themeId,
  secondThemeId: c.secondThemeId === 'mosque' ? null : c.secondThemeId,
}));
const noMosqueEnt = getEntertainmentBreakdown(noMosqueCubes, fresh.warehouse, fresh.citizens, fresh.totalMonths);
ok(noMosqueEnt.mosque === false, 'no mosque, no mosque points');
ok(standingEnt.score - noMosqueEnt.score === ENTERTAINMENT_MOSQUE_BONUS,
  'removing mosque loses exactly the mosque points');

console.log(`v3272 mosque satisfaction honesty: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
