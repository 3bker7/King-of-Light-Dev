// V3.1317 — trade office discount / grand market bonus read merely
// standing buildings: an unstaffed office/market that serves nobody
// still moved bourse prices. Staffed or silent, same law as
// entertainment (V3.1316) and leisure spending (V3.1315).
import { readFileSync } from 'node:fs';
import { getEffectiveBuyPrice, getSellPrice } from '../src/game/economy';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1317, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31317-trade-bonus-needs-staff-test.ts'"));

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
  !['trade_office', 'grand_market'].includes(c.themeId) &&
  !['trade_office', 'grand_market'].includes(c.secondThemeId));
const venue = (themeId: string): any => ({
  id: 906, owner: 'player', themeId, secondThemeId: null,
  degraded: false, builtAt: 0,
});

const buyNone = getEffectiveBuyPrice(100, baseCubes, children);
const buyUnstaffed = getEffectiveBuyPrice(100, [...baseCubes, venue('trade_office')], children);
ok('unstaffed trade office gives no discount', buyUnstaffed === buyNone,
  `unstaffed=${buyUnstaffed} none=${buyNone}`);
const buyStaffed = getEffectiveBuyPrice(100, [...baseCubes, venue('trade_office')], adults);
ok('staffed trade office discounts', buyStaffed < buyNone,
  `staffed=${buyStaffed} none=${buyNone}`);

const sellNone = getSellPrice(100, baseCubes, children);
const sellUnstaffed = getSellPrice(100, [...baseCubes, venue('grand_market')], children);
ok('unstaffed grand market gives no bonus', sellUnstaffed === sellNone,
  `unstaffed=${sellUnstaffed} none=${sellNone}`);
const sellStaffed = getSellPrice(100, [...baseCubes, venue('grand_market')], adults);
ok('staffed grand market raises sell', sellStaffed > sellNone,
  `staffed=${sellStaffed} none=${sellNone}`);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31317 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
