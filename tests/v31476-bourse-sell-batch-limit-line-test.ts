// V3.1476 — mirror of V3.1474 on the sell side: the sell row is
// -1 / -10 / max, and when the player's stock is only 1-9 units
// the -10 button sits disabled with no explanation: the no-sell
// line covers maxSell<=0 (or zero price) and the palace line
// covers palaceMaxSell<maxSell, but stock-limited partial said
// nothing. Name the real stock count then; stay silent when -10
// is reachable, when nothing can sell (already explained), and
// when the palace fund is the limiter (its line already speaks).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as bourseView from '../src/game/bourseView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1476, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31476-bourse-sell-batch-limit-line-test.ts'"));

const line = (bourseView as any).bourseSellBatchLimitLineAr as
  | ((maxSell: number, palaceMaxSell: number) => string | null)
  | undefined;
ok('sell batch limit line exists', typeof line === 'function');

if (line) {
  // Stock 4, palace can buy plenty: name the stock count.
  const stock = line(4, 50);
  console.log('LINE', JSON.stringify(stock));
  ok('stock limit names exact count',
    typeof stock === 'string' && stock.includes('4'), String(stock));
  ok('stock line under 12 words',
    typeof stock === 'string' &&
      stock.trim().split(/\s+/).filter(Boolean).length < 12,
    String(stock));
  // Stock 9, palace exactly covers it: stock still binding, speaks.
  ok('palace tie still speaks',
    typeof line(9, 9) === 'string' && String(line(9, 9)).includes('9'));
  // Palace is the limiter: its own line speaks, stay silent.
  ok('palace-limited stays silent', line(4, 2) === null);
  // -10 reachable: silent. Nothing to sell: silent (explained).
  ok('batch reachable stays silent', line(10, 50) === null);
  ok('nothing to sell stays silent', line(0, 50) === null);
}

// The panel actually renders the line by the sell row.
const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('panel renders sell batch limit line',
  panel.includes('bourseSellBatchLimitLineAr(maxSell, palaceMaxSell)'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31476 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
