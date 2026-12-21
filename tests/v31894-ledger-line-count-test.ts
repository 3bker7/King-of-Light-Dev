// V3.1894 — gold-ledger visible-row count printed bare
// («الظاهر دلوقتي: 2») and its cap used a fixed singular
// («آخر 80 سطر») while sibling counted faces name the noun.
// Name both via linesCountAr. Display only; no ledger cap,
// reward or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, LedgerEntry } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1894, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31894-ledger-line-count-test.ts'"));

const fresh = createFreshGameState(1767225600000, 11, createSeededRng(11));
const viewWithRows = (n: number) => goldLedgerMovementBalanceReasonView({
  ...fresh,
  ledger: Array.from({ length: n }, (_, i) => ({
    id: `row-${i}`, day: fresh.day, kind: 'shop', amount: 0.01,
    amountSilver: 1, labelAr: 'المواطنون ← خزينة المملكة — بيع (1 فضة)',
  })) as LedgerEntry[],
} as GameState);
const lineStarting = (n: number, prefix: string) =>
  viewWithRows(n).linesAr.find((l) => l.startsWith(prefix)) ?? '';

ok('cap names its lines', lineStarting(2, 'حد السجل') === 'حد السجل: آخر 80 سطرًا.',
  lineStarting(2, 'حد السجل'));
ok('two visible rows named dual', lineStarting(2, 'الظاهر') === 'الظاهر دلوقتي: 2 سطران.',
  lineStarting(2, 'الظاهر'));
ok('three visible rows named plural', lineStarting(3, 'الظاهر') === 'الظاهر دلوقتي: 3 أسطر.',
  lineStarting(3, 'الظاهر'));
ok('eleven visible rows named accusative',
  lineStarting(11, 'الظاهر') === 'الظاهر دلوقتي: 11 سطرًا.',
  lineStarting(11, 'الظاهر'));
ok('count lines under 12 words',
  [lineStarting(2, 'حد السجل'), lineStarting(2, 'الظاهر'),
    lineStarting(3, 'الظاهر'), lineStarting(11, 'الظاهر')]
    .every((l) => words(l) < 12));

const source = readFileSync('src/game/goldLedgerView.ts', 'utf8');
ok('source has no bare visible count',
  !source.includes('الظاهر دلوقتي: ${ledger.length}.'), 'bare count remains');
ok('source names cap and visible lines',
  source.includes('آخر ${linesCountAr(MAX_LEDGER_ENTRIES)}') &&
  source.includes('الظاهر دلوقتي: ${linesCountAr(ledger.length)}'),
  'named lines missing');

// 60 ticks stay sound.
let t = fresh;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31894 OK ${pass}/${pass}` : `v31894 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
