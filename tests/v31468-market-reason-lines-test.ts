// V3.1468 — listing block reasons carry real line breaks
// (each line under 12 words), but the overlay rendered them
// in a plain <li>, collapsing the breaks into one long block
// on the player's face, against Ahmed's under-12-words law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { validateListingForm } from '../src/net/worldMarket';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1468, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31468-market-reason-lines-test.ts'"));

const base = {
  isOnline: true, busy: false, developerMarketBlocked: false,
  activeListings: 0, resource: 'wheat' as const, qty: 30,
  unitPriceSilver: 5, stock: 100,
};
const cases: Array<[string, string[]]> = [
  ['developer blocked', validateListingForm({ ...base, developerMarketBlocked: true })],
  ['qty over stock', validateListingForm({ ...base, qty: 90, stock: 50 })],
  ['qty under min', validateListingForm({ ...base, qty: 5 })],
  ['no stock', validateListingForm({ ...base, stock: 0 })],
];
let multiLine = 0;
for (const [name, reasons] of cases) {
  for (const reason of reasons) {
    const lines = reason.split('\n').filter(Boolean);
    if (lines.length > 1) multiLine++;
    for (const [i, line] of lines.entries()) {
      const words = line.trim().split(/\s+/).length;
      ok(`${name} line ${i + 1} under 12 words`, words < 12, `${words}: ${line}`);
    }
  }
}
ok('multi-line reasons exist', multiLine >= 2, String(multiLine));

const overlay = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('reason items render line breaks',
  /<li key=\{reason\} className="whitespace-pre-line">/.test(overlay));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31468 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
