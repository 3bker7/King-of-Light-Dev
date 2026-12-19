// V3.1346 — test maintenance: the v3288 guard check is named
// "version stamp at least V3.292" but only tested the stamp's
// shape (/^V3\.\d+$/), so V3.1 passed a floor it never met.
// The check now compares the number after "V3." against 292.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1346, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31346-v3288-version-floor-test.ts'"));

const v3288 = readFileSync('tests/v3288-first-minute-guidance-test.ts', 'utf8');
ok('v3288 floor check compares numerically against 292',
  /Number\(GAME_VERSION\.split\('\.'\)\[1\]\) >= 292/.test(v3288));
ok('v3288 floor check is not regex-shape only',
  !v3288.includes("check('version stamp at least V3.292', /^V3\\.\\d+$/.test(GAME_VERSION)"));

const atLeast292 = (v: string) => Number(v.split('.')[1]) >= 292;
ok('V3.1 below floor', !atLeast292('V3.1'));
ok('V3.291 below floor', !atLeast292('V3.291'));
ok('V3.292 meets floor', atLeast292('V3.292'));
ok('current stamp meets floor', atLeast292(GAME_VERSION), GAME_VERSION);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31346 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
