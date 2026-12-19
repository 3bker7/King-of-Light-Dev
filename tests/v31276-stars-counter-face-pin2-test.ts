// V3.1276 — v3934 failed 1/10: 'stars deal counter declares
// simulation receipts included'. Root: stale test pin, not a
// misleading face — same family as v3912 (V3.1275). The stars
// panel today says, by execution: the deal counter is the bourse
// receipt counter, production-chain and shop deals are recorded
// in it too, not only manual buy/sell, so it can rise without
// pressing buy or sell. The old pin demanded the pre-shortening
// wording with the technical word 'في المحاكاة', which the
// under-12-words face law removed. Fix: re-pin v3934 to the
// current honest lines with the same declaration, no
// face/logic/economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { starsTrustInfluenceView } from '../src/game/hudDetails';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1276, GAME_VERSION);

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31276-stars-counter-face-pin2-test.ts'"));

const v3934 = readFileSync(
  'tests/v3934-absence-shield-distinct-count-stars-pin-test.ts', 'utf8');
ok('v3934 pins the current counter line, not the technical old one',
  v3934.includes('وصفقات سلاسل الإنتاج والمحلات بتتسجل فيه كمان') &&
  !v3934.includes('في المحاكاة بتتسجل'));

// Face by execution: counter is the receipt sequence and the
// declaration is complete and honest.
const base = createFreshGameState(Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));
const starred = {
  ...base,
  bourseReceipts: { seq: 37, headHash: 'x', lastByResource: {}, volumeToday: {} },
} as unknown as GameState;
const stars = starsTrustInfluenceView(starred);
const text = stars.linesAr.join(' ');
ok('trade counter = receipt sequence', stars.tradeDeals === 37, `${stars.tradeDeals}`);
ok('face declares chain/shop deals recorded, not manual only',
  text.includes('عدّاد إيصالات البورصة') &&
  text.includes('وصفقات سلاسل الإنتاج والمحلات بتتسجل فيه كمان') &&
  text.includes('مش صفقات شرائك وبيعك اليدوية بس'), text);
ok('face declares it can rise without pressing buy/sell',
  text.includes('ممكن يزيد من غير ما تضغط شراء أو بيع'));
ok('face carries no technical simulation word', !text.includes('المحاكاة'));
ok('every stars line under 12 words',
  stars.linesAr.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  stars.linesAr.join(' | '));

// 60 game ticks: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\n==== V31276 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
