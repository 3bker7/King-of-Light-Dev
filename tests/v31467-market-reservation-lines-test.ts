// V3.1467 — market reservation explanation was one long
// paragraph (~35 words, newline collapsed in the overlay),
// breaking Ahmed's under-12-words law on the publish face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { MARKET_LISTING_TTL_DAYS, MARKET_RESERVATION_EXPLANATION_AR } from '../src/net/worldMarket';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1467, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31467-market-reservation-lines-test.ts'"));

const lines = MARKET_RESERVATION_EXPLANATION_AR.split('\n').filter(Boolean);
ok('explanation is separate lines', lines.length >= 3, String(lines.length));
for (const [i, line] of lines.entries()) {
  const words = line.trim().split(/\s+/).length;
  ok(`line ${i + 1} under 12 words`, words < 12, `${words}: ${line}`);
}
ok('hold named', MARKET_RESERVATION_EXPLANATION_AR.includes('تُحجز'));
ok('real TTL named',
  MARKET_RESERVATION_EXPLANATION_AR.includes(String(MARKET_LISTING_TTL_DAYS)));
ok('no auto-sale named', MARKET_RESERVATION_EXPLANATION_AR.includes('لا بيع تلقائي'));
ok('proceeds to claims named', MARKET_RESERVATION_EXPLANATION_AR.includes('مستحقاتك'));
ok('return on cancel/expire named',
  MARKET_RESERVATION_EXPLANATION_AR.includes('يعيد') &&
  MARKET_RESERVATION_EXPLANATION_AR.includes('مخزنك'));

const overlay = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('overlay renders line breaks',
  /whitespace-pre-line[^>]*>\s*\{MARKET_RESERVATION_EXPLANATION_AR\}/.test(overlay));
ok('appended hold line starts new line',
  overlay.includes('`\\nستحجز الآن'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31467 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
