// V3.556 — a degraded (stopped, unpaid upkeep) school still sent
// children aged 6-13 on a SCHOOL shift, although school gains
// (institutions/people via hasThemeBuilt, V3.552) already exclude a
// degraded school: children walked to a stopped school that taught
// them nothing.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { hasStaffedSchool, getCitizenShift } from '../src/game/schedules';
import { makeSlotKey } from '../src/game/production';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.556', parseFloat(GAME_VERSION.slice(1)) >= 3.556, GAME_VERSION);

const base = createFreshGameState();
// One school cube (id of first cube), everything else unbuilt.
const schoolCubeId = base.cubes[0].id;
const withSchool = (degraded: boolean) => ({
  ...base,
  cubes: base.cubes.map((c, i) => i === 0
    ? { ...c, owner: 'player' as const, themeId: 'school' as never, secondThemeId: undefined, degraded }
    : { ...c, themeId: undefined, secondThemeId: undefined }),
});
const staffed = new Set([makeSlotKey(schoolCubeId, 0)]);

ok('degraded school is not staffed-operating',
  hasStaffedSchool(withSchool(true), staffed) === false);
ok('standing school still counts',
  hasStaffedSchool(withSchool(false), staffed) === true);

// A child aged 6-13: birthMonth chosen against totalMonths.
const child = {
  ...base.citizens[0],
  birthMonth: base.totalMonths - 8,
  jobCubeId: null,
  jobThemeId: null,
};
ok('child gets no SCHOOL shift from degraded school',
  getCitizenShift(child as never, withSchool(true) as never, staffed) === null);
const standingShift = getCitizenShift(child as never, withSchool(false) as never, staffed);
ok('child still gets SCHOOL shift from standing school',
  standingShift?.template === 'SCHOOL', JSON.stringify(standingShift));

console.log(fails ? `${fails} FAIL` : 'v3556 ok');
process.exit(fails ? 1 : 0);
