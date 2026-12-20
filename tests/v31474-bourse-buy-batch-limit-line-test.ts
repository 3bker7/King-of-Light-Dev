// V3.1474 — the bourse buy row is +1 / +10 / max. When the
// king's gold+silver affords only 1-9 units, +10 sits disabled
// with no explanation on the player's face (the zero-buy and
// storage-full cases already explain themselves; the money-
// limited partial case did not). The panel must name the real
// affordable count while +10 is out of reach for money.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as bourseView from '../src/game/bourseView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1474, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31474-bourse-buy-batch-limit-line-test.ts'"));

const line = (bourseView as any).bourseBuyBatchLimitLineAr as
  | ((maxBuy: number, affordableBuy: number, storageRoom: number) => string | null)
  | undefined;
ok('buy batch limit line exists', typeof line === 'function');

if (line) {
  // Money affords 5, storage has room: +10 disabled, line names 5.
  const five = line(5, 5, 40);
  console.log('LINE', JSON.stringify(five));
  ok('money-limited 1-9 names the count',
    typeof five === 'string' && five.includes('5'), String(five));
  ok('line under 12 words',
    typeof five === 'string' &&
      five.trim().split(/\s+/).filter(Boolean).length < 12,
    String(five));
  ok('one unit named too', (line(1, 1, 40) ?? '').includes('1'));
  ok('nine units named too', (line(9, 9, 40) ?? '').includes('9'));
  // +10 reachable: no line.
  ok('ten reachable stays silent', line(10, 10, 40) === null);
  ok('more than ten stays silent', line(25, 25, 40) === null);
  // Zero buy already explained by the existing line: silent here.
  ok('zero buy stays silent', line(0, 0, 40) === null);
  // Storage is the limiter: the existing storage line covers it.
  ok('storage-limited stays silent', line(5, 30, 5) === null);
  // Money and storage tie at 5: storage line needs storage <
  // affordable, so this line must speak or nothing explains +10.
  ok('tie still explains', (line(5, 5, 5) ?? '').includes('5'));
}

// The panel actually renders the line for each resource card.
const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('panel renders buy batch limit line',
  panel.includes('bourseBuyBatchLimitLineAr(maxBuy, affordableBuy, storageRoom)'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31474 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
