// V3.1477 — world-market listing buy buttons sit disabled with
// no explanation when the treasury is the limiter: treasury
// covering only 1-9 units disables «شراء 10» silently (mirror of
// the bourse +10 defect V3.1474), and treasury below one unit
// disables «شراء 1» and «الكل (0)» with no shortfall line on the
// card. Name the real affordable count / shortfall then; stay
// silent when ten is reachable and when the embassy lock is the
// limiter (its «للحلفاء فقط» badge already speaks).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as worldMarket from '../src/net/worldMarket';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: unknown) =>
  typeof s === 'string'
    ? s.trim().split(/\s+/).filter(Boolean).length
    : 99;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1477, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31477-market-listing-buy-limit-line-test.ts'"));

const line = (worldMarket as any).marketListingBuyLimitLineAr as
  | ((treasurySilver: number, onePaysSilver: number,
      tenPaysSilver: number | null, lockedByEmbassy: boolean) => string | null)
  | undefined;
ok('listing buy limit line exists', typeof line === 'function');

if (line) {
  // Treasury 40, unit 10, ten 100: affords 4 — name the count.
  const partial = line(40, 10, 100, false);
  console.log('LINE', JSON.stringify(partial));
  ok('partial names exact affordable count',
    typeof partial === 'string' && partial.includes('4'), String(partial));
  ok('partial line under 12 words', words(partial) < 12, String(partial));
  // Treasury 9, unit 10: cannot buy one — name the shortfall 1.
  const none = line(9, 10, 100, false);
  console.log('LINE', JSON.stringify(none));
  ok('zero names exact shortfall',
    typeof none === 'string' && none.includes('1'), String(none));
  ok('zero line under 12 words', words(none) < 12, String(none));
  // Allied rounding: unit pays 2, ten pays 24, treasury 20 —
  // ten batch still out of reach, name its shortfall 4.
  const rounded = line(20, 2, 24, false);
  console.log('LINE', JSON.stringify(rounded));
  ok('rounded ten names exact shortfall',
    typeof rounded === 'string' && rounded.includes('4'), String(rounded));
  ok('rounded line under 12 words', words(rounded) < 12, String(rounded));
  // Ten reachable: silent. No ten button (qty<10) and one
  // affordable: silent. Embassy lock: badge speaks, silent.
  ok('ten reachable stays silent', line(100, 10, 100, false) === null);
  ok('no ten button stays silent', line(40, 10, null, false) === null);
  ok('embassy lock stays silent', line(40, 10, 100, true) === null);
  ok('embassy lock zero stays silent', line(0, 10, 100, true) === null);
}

// The overlay actually renders the line by the buy row.
const panel = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('overlay renders listing buy limit line',
  panel.includes('marketListingBuyLimitLineAr('));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
