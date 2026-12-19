// V3.1321 — an empty citizen list is a known truth, not an
// unknown: with nobody alive, no venue or trade house can be
// staffed. people.ts/economy.ts treated [] like a missing list
// (legacy standing reading), so entertainment and trade bonuses
// fired with zero people. Undefined stays legacy; [] is nobody.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getEntertainmentBreakdown } from '../src/game/people';
import { getEffectiveBuyPrice, getSellPrice } from '../src/game/economy';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1321, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31321-empty-people-no-staff-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const withTheme = (themeId: string) =>
  base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', degraded: false, themeId, secondThemeId: undefined }
    : { ...c, themeId: undefined, secondThemeId: undefined });

const theater = getEntertainmentBreakdown(withTheme('theater'), base.warehouse, []);
ok('empty people: theater bonus silent', theater.theater === false,
  JSON.stringify(theater));
const cafe = getEntertainmentBreakdown(withTheme('cafe'), base.warehouse, []);
ok('empty people: cafe bonus silent', cafe.cafe === false, JSON.stringify(cafe));
const legacy = getEntertainmentBreakdown(withTheme('theater'), base.warehouse);
ok('missing list: legacy standing reading kept', legacy.theater === true);

ok('empty people: no trade-office discount',
  getEffectiveBuyPrice(100, withTheme('trade_office'), []) === 100,
  String(getEffectiveBuyPrice(100, withTheme('trade_office'), [])));
ok('empty people: no grand-market sell bonus',
  getSellPrice(100, withTheme('grand_market'), []) === getSellPrice(100),
  `${getSellPrice(100, withTheme('grand_market'), [])} vs ${getSellPrice(100)}`);
ok('missing list: legacy trade reading kept',
  getEffectiveBuyPrice(100, withTheme('trade_office')) < 100);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31321 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
