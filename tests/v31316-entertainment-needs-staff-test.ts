// V3.1316 — entertainment bonuses read merely standing theater /
// cafe / restaurant / shop: an unstaffed venue that serves nobody
// still raised the kingdom entertainment score. Staffed or silent,
// same law as leisure spending (V3.1315).
import { readFileSync } from 'node:fs';
import { createEmptyWarehouse } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getEntertainmentBreakdown } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1316, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31316-entertainment-needs-staff-test.ts'"));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
const child: any = {
  ...fresh.citizens[0],
  birthMonth: (fresh.totalMonths ?? 0) - 120,
  cvFiled: false, jobCubeId: null, jobThemeId: null, jobSlot: null,
  employerId: null,
};
const children = Array.from({ length: 20 }, (_, i) => ({
  ...child, id: 5000 + i, homeCubeId: 131,
  householdId: 7000 + i, foodPantry: { bread: 20 },
}));
const adults = Array.from({ length: 20 }, (_, i) => ({
  ...fresh.citizens[i % fresh.citizens.length],
  id: 6000 + i, cvFiled: true, homeCubeId: 131,
}));
const baseCubes = fresh.cubes.filter((c: any) =>
  !['theater', 'cafe', 'restaurant', 'shop', 'grand_market', 'mosque']
    .includes(c.themeId) &&
  !['theater', 'cafe', 'restaurant', 'shop', 'grand_market', 'mosque']
    .includes(c.secondThemeId));
const venue = (themeId: string): any => ({
  id: 906, owner: 'player', themeId, secondThemeId: null,
  degraded: false, builtAt: 0,
});
const wh = createEmptyWarehouse();
const ent = (citizens: any[], cubes: any[]) =>
  getEntertainmentBreakdown(cubes, wh, citizens, fresh.totalMonths ?? 0);

for (const theme of ['theater', 'cafe', 'restaurant', 'shop']) {
  const none = ent(children, baseCubes);
  const unstaffed = ent(children, [...baseCubes, venue(theme)]);
  ok(`unstaffed ${theme} adds no entertainment`,
    unstaffed.score === none.score,
    `unstaffed=${unstaffed.score} none=${none.score}`);
  const staffed = ent(adults, [...baseCubes, venue(theme)]);
  const degraded = ent(adults, [...baseCubes, { ...venue(theme), degraded: true }]);
  ok(`staffed ${theme} adds entertainment`,
    staffed.score > degraded.score,
    `staffed=${staffed.score} degraded=${degraded.score}`);
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31316 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
