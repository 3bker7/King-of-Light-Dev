// V3.1543 — the treasury purse settles in half-silver steps to
// 99.5, but the open-goals block that runs on every live tick
// floored treasurySilver at whole silver: a live tick destroyed
// the treasury's half silver even with no goal claimed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1543, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31543-goal-tick-half-silver-test.ts'"));

const NOW = 1_700_000_000_000;
const tickWith = (silver: number) => {
  const fresh: any = createFreshGameState(NOW, 11);
  return gameReducer(
    { ...fresh, treasurySilver: silver },
    { type: 'TICK', now: NOW } as any);
};

const half = tickWith(99.5);
ok('treasury half silver survives live tick',
  half.treasurySilver === 99.5, String(half.treasurySilver));

const halfAlone = tickWith(0.5);
ok('treasury half silver alone survives live tick',
  halfAlone.treasurySilver === 0.5, String(halfAlone.treasurySilver));

const forged = tickWith(150);
ok('forged treasury remainder clamped at 99.5',
  forged.treasurySilver === 99.5, String(forged.treasurySilver));

const whole = tickWith(99);
ok('whole silver unchanged', whole.treasurySilver === 99,
  String(whole.treasurySilver));

let s: any = createFreshGameState(NOW, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n==== V31543 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
