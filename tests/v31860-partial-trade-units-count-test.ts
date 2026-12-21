// V3.1860 — Partial-fill trade notice printed traded/requested
// quantities bare («باع 2 من 11 القمح», «اشترى 2 من 11 القمح»)
// while sibling trade faces name the unit on both sides.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { unitsObjectCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1860, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31860-partial-trade-units-count-test.ts'"));

for (const [n, want] of [
  [1, '1 وحدة'], [2, '2 وحدتين'], [3, '3 وحدات'], [11, '11 وحدة'],
] as const) {
  ok(`object units form: ${want}`, unitsObjectCountAr(n) === want,
    unitsObjectCountAr(n));
}

// Behavioural: palace-limited partial sell names units both sides.
const T = Date.UTC(2026, 11, 21, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const st: any = {
  ...fresh,
  level: 2,
  warehouse: { ...fresh.warehouse, wheat: 11 },
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 0, silver: 10 },
};
const out: any = gameReducer(st, {
  type: 'TRADE_RESOURCE', resource: 'wheat', side: 'sell', quantity: 11,
} as never);
const msgs: string[] = (out.toasts ?? []).map((t: any) => t.message ?? '');
const partial = msgs.find((m) => m.includes('صندوق قصر الشعب')) ?? '';
ok('partial sell notice present', partial.length > 0, msgs.join(' | '));
ok('partial sell names units both sides',
  /باع \d+ وحد\S* من \d+ وحد/.test(partial), partial);
ok('partial sell not bare ratio', !/باع \d+ من \d+/.test(partial), partial);
for (const line of partial.split('\n')) {
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

const src = readFileSync('src/game/gameState.ts', 'utf8');
ok('no bare partial sell ratio',
  !src.includes('باع ${result.tradedQty} من ${result.requestedQty}'));
ok('no bare partial buy ratio',
  !src.includes('اشترى ${result.tradedQty} من ${result.requestedQty}'));
ok('partial notices name units',
  src.includes('باع ${unitsObjectCountAr(result.tradedQty)} من ${unitsObjectCountAr(result.requestedQty)}') &&
  src.includes('اشترى ${unitsObjectCountAr(result.tradedQty)} من ${unitsObjectCountAr(result.requestedQty)}'));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound', !!game && typeof game === 'object');

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
