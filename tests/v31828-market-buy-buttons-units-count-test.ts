// V3.1828 — Market listing buy buttons printed bare quantities
// («شراء 1», «شراء 10», «الكل (2)») while sibling market lines
// name the unit; name it via the existing unitsObjectCountAr
// (verb object) and unitsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { unitsCountAr, unitsObjectCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1828, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31828-market-buy-buttons-units-count-test.ts'"));

for (const [n, want] of [
  [1, '1 وحدة'], [2, '2 وحدتين'], [3, '3 وحدات'],
  [10, '10 وحدات'], [11, '11 وحدة'],
] as const) {
  ok(`buy object units ${n}`, unitsObjectCountAr(n) === want, unitsObjectCountAr(n));
  ok(`buy line under 12 words ${n}`,
    words(`شراء ${unitsObjectCountAr(n)} (2 ذهب و50.5 فضة)`) < 12);
}
for (const [n, want] of [
  [0, '0 وحدة'], [1, '1 وحدة'], [2, '2 وحدتان'],
  [3, '3 وحدات'], [11, '11 وحدة'],
] as const) {
  ok(`all units ${n}`, unitsCountAr(n) === want, unitsCountAr(n));
  ok(`all line under 12 words ${n}`,
    words(`الكل (${unitsCountAr(n)})`) < 12);
}

const src = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('buy one names unit',
  src.includes('شراء {unitsObjectCountAr(1)} ({formatSilverAr(oneSplit.buyerPaysSilver)})'));
ok('no bare buy one', !src.includes('شراء 1 ({formatSilverAr'));
ok('buy ten names unit',
  src.includes('شراء {unitsObjectCountAr(10)} ({formatSilverAr(tenSplit.buyerPaysSilver)})'));
ok('no bare buy ten', !src.includes('شراء 10 ({formatSilverAr'));
ok('all names unit', src.includes('الكل ({unitsCountAr(maxAffordableQty)})'));
ok('no bare all qty', !src.includes('الكل ({maxAffordableQty})'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
