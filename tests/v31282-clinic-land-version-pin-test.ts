// V3.1282 — v31002 failed only its exact-version pin
// (GAME_VERSION === 'V3.1002'); all 18 face/logic checks passed.
// Pin is now numeric >=, same family as V3.1271.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1282, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31282-clinic-land-version-pin-test.ts'"));
const old = readFileSync('tests/v31002-clinic-land-inbound-face-promise-test.ts', 'utf8');
ok('v31002 version pin numeric, not exact',
  old.includes("Number(GAME_VERSION.split('.')[1]) >= 1002")
  && !old.includes("GAME_VERSION === 'V3.1002'"));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0);

console.log(`${fail} FAIL (${pass} pass)`);
process.exit(fail ? 1 : 0);
