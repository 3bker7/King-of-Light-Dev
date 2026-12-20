// V3.1797 — my-listings expiry line printed a fixed singular for
// every remaining real-day count («متبقي 2 يوم حقيقي»,
// «متبقي 3 يوم حقيقي»), while 2 takes the dual, 3-10 the plural
// and 11-99 the singular, with adjective agreement. Now via new
// realDaysCountAr. Display only.
import { readFileSync } from 'node:fs';
import { realDaysCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1797, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31797-market-listing-real-days-counted-noun-test.ts'"));

ok('zero singular', realDaysCountAr(0) === '0 يوم حقيقي', realDaysCountAr(0));
ok('one singular', realDaysCountAr(1) === '1 يوم حقيقي', realDaysCountAr(1));
ok('two dual', realDaysCountAr(2) === '2 يومان حقيقيان', realDaysCountAr(2));
ok('three plural', realDaysCountAr(3) === '3 أيام حقيقية', realDaysCountAr(3));
ok('ten plural', realDaysCountAr(10) === '10 أيام حقيقية', realDaysCountAr(10));
ok('eleven singular', realDaysCountAr(11) === '11 يوم حقيقي', realDaysCountAr(11));
ok('thirty singular', realDaysCountAr(30) === '30 يوم حقيقي', realDaysCountAr(30));

for (const n of [0, 2, 3, 30]) {
  const line = `متبقي ${realDaysCountAr(n)}`;
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

const src = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('source counted', src.includes('realDaysCountAr(daysLeft)')
  && !src.includes('{daysLeft} يوم حقيقي'));

const NOW = 1_700_000_000_000;
let state = createFreshGameState(NOW, NOW, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
