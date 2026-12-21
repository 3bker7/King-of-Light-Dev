// V3.1823 — Bank pledged-land distance printed the nominative
// dual after the preposition «بعد» («بعد 2 خطوتان عن القصر»);
// the oblique dual is «خطوتين». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { stepsObjectCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1823, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31823-steps-oblique-dual-test.ts'"));

for (const [n, want] of [
  [1, '1 خطوة'], [2, '2 خطوتين'], [3, '3 خطوات'], [11, '11 خطوة'],
] as const) {
  ok(`steps oblique ${n}`, stepsObjectCountAr(n) === want, stepsObjectCountAr(n));
  ok(`after-palace line under 12 words ${n}`,
    words(`بعد ${stepsObjectCountAr(n)} عن القصر`) < 12);
}

const src = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank imports oblique helper', src.includes('stepsObjectCountAr'));
ok('bank distance uses oblique dual',
  src.includes('(بعد {stepsObjectCountAr(dist)} عن القصر)'));
ok('no nominative dual after preposition',
  !src.includes('(بعد {stepsCountAr(dist)} عن القصر)'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
