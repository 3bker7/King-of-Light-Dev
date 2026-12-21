// V3.1901 — istisna coverage faces printed a raw decimal
// multiplier («قسط 1667 ذهب ×1.5 أمانًا.», bank row «أمان ×1.5»)
// while sibling percent faces name the ratio plainly. Name the
// income-to-installment ratio as a percent, derived from the
// same constant. Display only; no coverage or frozen-economy
// number changed.
import { readFileSync } from 'node:fs';
import {
  createConstructionIstisna,
  evaluateIstisnaEligibility,
} from '../src/game/construction';
import { ISTISNA_COVERAGE_MULTIPLE } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1901, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31901-istisna-coverage-plain-percent-test.ts'"));

// Behavioural: coverage refusal with outstanding swallowing ceiling.
const s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const state = {
  ...s,
  arrears: 0,
  constructionIstisna: {
    ...createConstructionIstisna(),
    status: 'active',
    settledContracts: 4,
    principal: 10000,
    repayable: 10000,
    paidSoFar: 0,
    deferredDue: 0,
  },
  lastMonthStats: { ...s.lastMonthStats, foodRevenue: 90 },
} as GameState;
const ref = evaluateIstisnaEligibility(state, {
  cost: 400, ownFunds: 100, remaining: 300, themeId: 'farm',
});
const detail = ref.block?.detailAr ?? '';
const pct = Math.round(ISTISNA_COVERAGE_MULTIPLE * 100);
ok('coverage refusal reached', ref.block?.reason === 'coverage',
  `${ref.block?.reason} ${detail}`);
ok('ratio named as percent', detail.includes(`${pct}٪`), detail);
ok('no raw decimal multiplier', !/×\d/.test(detail), detail);
ok('income and installment gold kept',
  detail.includes('دخل 90 ذهب') && /قسط \d+ ذهب/.test(detail), detail);
for (const line of detail.split('\n'))
  ok(`line under 12 words: ${line.slice(0, 24)}`, words(line) < 12, line);

// Source: bank conditions row names the same plain ratio.
const bankSrc = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('no raw multiplier in bank row',
  !bankSrc.includes('أمان ×${ISTISNA_COVERAGE_MULTIPLE}'));
ok('bank row names ratio percent',
  bankSrc.includes('الدخل ${Math.round(ISTISNA_COVERAGE_MULTIPLE * 100)}٪ من القسط'));
const constructionSrc = readFileSync('src/game/construction.ts', 'utf8');
ok('no raw multiplier in construction source',
  !constructionSrc.includes('×${ISTISNA_COVERAGE_MULTIPLE}'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31901 OK ${pass}/${pass}` : `v31901 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
