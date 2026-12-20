// V3.1278 — owner: too many menus, too much talk, details not
// understood. The diamond store face rendered 20 repetitive lines.
// Shorten to a quick summary: balance, reward-only/no spend, where
// it comes from, claim by press, no buy/convert/pay, packages
// free now, referral details in Settings. No logic/economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { diamondBalanceView } from '../src/game/diamondBalance';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1278, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31278-diamond-face-less-talk-test.ts'"));

const view = diamondBalanceView(5);
const text = view.linesAr.join(' ');
ok('diamond face is a quick summary, at most 8 lines',
  view.linesAr.length <= 8, `${view.linesAr.length} lines`);
ok('balance declared', text.includes('عندك 5 ماسات.'), text);
ok('reward only, no spend now',
  text.includes('الماس جائزة بس') && text.includes('مفيش صرف'));
ok('claim by press only', text.includes('استلم الجائزة'));
ok('no buy convert or pay declared',
  text.includes('مفيش شراء') && text.includes('تحويل') && text.includes('دفع'));
ok('packages free now, zero deduction',
  text.includes('مجانية') && text.includes('صفر'));
ok('every diamond line under 12 words',
  view.linesAr.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  view.linesAr.join(' | '));
ok('spendable stays false', view.spendable === false);

// 60 game ticks: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let state = createFreshGameState(Date.UTC(2026, 11, 19, 12), 7, createSeededRng(7));
const startTick = state.tick ?? 0;
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK', rng: lcg(100 + i) } as never);
}
ok('60 ticks run without crash', (state.tick ?? 0) >= startTick);

console.log(`${fail} FAIL (${pass} pass)`);
process.exit(fail ? 1 : 0);
