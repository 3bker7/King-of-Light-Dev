// V3.1268 — v3931 pre-existing failure (one assertion) diagnosed:
// STALE TEST, not a misleading face. The alliance goal is genuinely
// collective (more than 3 players), not the single bilateral ally,
// and the current face already declares it honestly and separately
// from bilateral embassies: card «تحالف أكثر من 3 — لسه مش محسوب»,
// status «لا يُحسب: مفيش سجل تحالف جماعي مؤكد بعد.», goal lines
// «لا يُحسب من السفارات الثنائية بعد.» + «مفيش سجل تحالف جماعي
// مؤكد.» The v3931 test pinned the pre-shortening wording with the
// technical word «موثوق» («لا يُحسب: لا سجل تحالف جماعي موثوق
// بعد.») that the player-face law removed. v3931 now pins the
// current honest wording by execution (goal lines + goal card),
// which is stronger than the old source-text grep. No alliance
// logic and no economy number changed.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, recordOpenGoalEvent,
  openGoalLines, openGoalCards,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (l: string) =>
  l.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1268, GAME_VERSION);

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31268-alliance-face-current-wording-test.ts'"));

const v3931 = readFileSync(
  'tests/v3931-trade-receipt-login-limits-declared-test.ts', 'utf8');
ok('v3931 no longer pins the removed technical wording',
  !v3931.includes('لا سجل تحالف جماعي موثوق'));
ok('v3931 pins the current bilateral-embassy declaration',
  v3931.includes('لا يُحسب من السفارات الثنائية بعد.'));
ok('v3931 pins the current no-collective-record declaration',
  v3931.includes('مفيش سجل تحالف جماعي مؤكد.'));

const now = Date.UTC(2026, 11, 18, 12, 0, 0);
const g = createOpenGoalsState();

// Face by execution: advisor goal lines declare both limits.
const lines = openGoalLines(g, 10);
ok('goal lines: not counted from bilateral embassies',
  lines.includes('لا يُحسب من السفارات الثنائية بعد.'), lines.join(' | '));
ok('goal lines: no confirmed collective alliance record',
  lines.includes('مفيش سجل تحالف جماعي مؤكد.'));
ok('alliance lines under 12 words, no technical word',
  lines.filter((l) => l.includes('تحالف') || l.includes('سفارات'))
    .every((l) => words(l) < 12 && !l.includes('موثوق')));

// Face by execution: the goal card itself is honest, not ready.
const card = openGoalCards(g, 10, now).find((c) => c.id === 'alliance');
ok('alliance card exists', card !== undefined);
if (card) {
  ok('card title declares not counted yet',
    card.labelAr === 'تحالف أكثر من 3 — لسه مش محسوب', card.labelAr);
  ok('card status declares no confirmed collective record',
    card.statusAr === 'لا يُحسب: مفيش سجل تحالف جماعي مؤكد بعد.', card.statusAr);
  ok('card nature separates bilateral embassies',
    card.natureAr.includes('لا يُحسب من السفارات الثنائية'), card.natureAr);
  ok('card not ready, not claimed, zero percent',
    !card.ready && !card.claimed && card.percent === 0,
    JSON.stringify({ ready: card.ready, claimed: card.claimed, percent: card.percent }));
  ok('card face lines under 12 words',
    [card.labelAr, card.statusAr].every((l) => words(l) < 12));
}

// Logic unchanged: receipt gate still decides readiness.
let a = recordOpenGoalEvent(createOpenGoalsState(),
  { allianceMembers: 5 }, now).goals;
ok('alliance without receipt still not ready', !a.ready.includes('alliance'));
a = recordOpenGoalEvent(a,
  { allianceMembers: 5, receiptId: 'ally1' }, now).goals;
ok('alliance with receipt still ready', a.ready.includes('alliance'));

// 60-tick simulation from the fresh state: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\n==== V31268 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
