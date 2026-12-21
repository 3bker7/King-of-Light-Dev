// V3.1917 — the unstaffed-building alert named needed and
// missing workers («يحتاج 2 عاملان», «ينقص 1 عامل») but printed
// the workers actually seated as a bare number in both branches
// («ويعمل فيه 1 الآن», «معيّن فيه 2 ،»). Name them via
// workersCountAr. Display only; no staffing number changed.
import { readFileSync } from 'node:fs';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1917, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31917-alert-staffed-worker-count-test.ts'"));

const base: any = createFreshGameState();
const totalMonths = base.totalMonths;
const cubeId = base.cubes.find((c: any) => c.owner === 'player').id;
const citizen = (id: number, patch: any = {}) => ({
  ...base.citizens[0], id, householdId: id, spouseId: null,
  birthMonth: totalMonths - 30,
  jobCubeId: cubeId, jobSlot: 0, jobThemeId: 'farm', employerId: null,
  ...patch,
});
const alertsFor = (citizens: any[], extra: any = {}) => {
  const cubes = base.cubes.map((c: any) =>
    c.id === cubeId
      ? { ...c, owner: 'player', themeId: 'farm', secondThemeId: null,
          degraded: false, shortage: null, secondShortage: null,
          privateOwnerId: null }
      : c);
  return deriveBuildingAlerts({
    cubes, citizens, landRequests: [], totalMonths,
    population: citizens.length, ...extra,
  } as any).filter((a) => a.cubeId === cubeId);
};
const unstaffed = (citizens: any[], extra: any = {}) =>
  alertsFor(citizens, extra).find((a) => a.kind === 'unstaffed');

// Farm needs 2; one real adult seated -> seated count named.
const partial = unstaffed([citizen(9301)]);
ok('partial alert stands', !!partial, JSON.stringify(alertsFor([citizen(9301)])));
ok('partial seated workers named',
  !!partial && partial.detailAr.includes('ويعمل فيه 1 عامل الآن'),
  partial?.detailAr);
ok('partial no bare seated count',
  !!partial && !/ويعمل فيه \d+ الآن/.test(partial.detailAr),
  partial?.detailAr);

// Nobody seated -> zero named too, never a bare 0.
const empty = unstaffed([]);
ok('empty seated workers named',
  !!empty && empty.detailAr.includes('ويعمل فيه 0 عامل الآن'),
  empty?.detailAr);

// Full crew seated but the staffing pool has not approved the
// slot -> the assigned branch names its workers as well.
const assigned = unstaffed(
  [citizen(9302), citizen(9303)],
  { staffedSlots: new Set<string>() },
);
ok('assigned alert stands', !!assigned);
ok('assigned workers named',
  !!assigned && assigned.detailAr.includes('معيّن فيه 2 عاملان'),
  assigned?.detailAr);
ok('assigned no bare count',
  !!assigned && !/معيّن فيه \d+ ،/.test(assigned.detailAr),
  assigned?.detailAr);

for (const a of [partial, empty, assigned]) {
  if (!a) continue;
  for (const line of a.detailAr.split('\n'))
    ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);
}

const src = readFileSync('src/game/buildingAlerts.ts', 'utf8');
ok('seated count named via workersCountAr',
  src.includes('ويعمل فيه ${workersCountAr(staffed)} الآن')
  && src.includes('معيّن فيه ${workersCountAr(staffed)}'));
ok('no bare seated templates',
  !src.includes('ويعمل فيه ${staffed}')
  && !src.includes('معيّن فيه ${staffed}'));

let t = createFreshGameState();
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31917 OK ${pass}/${pass}` : `v31917 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
