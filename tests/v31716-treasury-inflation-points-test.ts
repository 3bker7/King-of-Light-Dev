// Treasury inflation toast printed one fixed counted form
// for every index («203 نقطة»), while Arabic 3-10 tail takes
// the plural («203 نقاط») and 11-99 / 100+ keep the singular
// («133 نقطة», «211 نقطة») via pointsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1716, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31716-treasury-inflation-points-test.ts'"));

const base = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
// Scale every price so the basket index lands on the target,
// park the clock at the day edge, and roll one tick with the
// local bourse roll skipped so prices (and the index) hold.
const toastFor = (target: number): string => {
  const prices = Object.fromEntries(
    Object.entries(base.prices).map(([k, v]) => [k, (v as number) * target / 100]));
  const staged: GameState = {
    ...base,
    prices: prices as GameState['prices'],
    lastInflationWarnMonth: 0,
    // 08:00 start offset: (28800 + 57590) % 86400 = 86390,
    // one tick (24 game seconds) wraps the day.
    clock: { secondsOfDay: 86_390, totalGameSeconds: 57_590 },
  };
  const next = gameReducer(staged, { type: 'TICK', skipLocalBourseRoll: true });
  return next.toasts.map((t) => t.message).join('\n');
};

for (const [index, phrase] of [
  [133, '(133 نقطة)'],
  [203, '(203 نقاط)'],
  [210, '(210 نقاط)'],
  [211, '(211 نقطة)'],
] as const) {
  const toasts = toastFor(index);
  ok(`treasury toast ${index} counted form`,
    toasts.includes(`تحذير الخزنة: الغلاء مرتفع ${phrase}`), toasts);
}

const line = toastFor(203).split('\n')
  .find((l) => l.includes('تحذير الخزنة')) ?? '';
ok('touched line under 12 words', line !== '' && words(line) < 12, line);

const src = readFileSync('src/game/gameState.ts', 'utf8');
ok('no raw inflation point count in treasury toast',
  !src.includes('${nextInflationIndex} نقطة'), 'raw form remains');

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
