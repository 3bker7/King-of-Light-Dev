// V3.1833 — Daily open-goal progress lines printed action/kind/
// collected/trade-player counts bare («أفعال إدارة (2) · أنواع
// (2/5)», «اجمع موارد (2/50)»); name the counted noun via
// actionsCountAr/typesCountAr/resourcesCountAr/playersCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createOpenGoalsState, openGoalLines } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1833, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31833-open-goal-daily-count-nouns-test.ts'"));

const lines = (actions: number, kinds: number, collected: number, players: number) =>
  openGoalLines({
    ...createOpenGoalsState(),
    dailyActions: actions,
    dailyKinds: Array.from({ length: kinds }, (_, i) => `k${i}`),
    collectedDay: collected,
    tradePlayersDay: Array.from({ length: players }, (_, i) => `p${i}`),
  }, 0).join('\n');

const dual = lines(2, 2, 2, 2);
ok('actions dual names noun',
  dual.includes('أفعال إدارة: 2 فعلان · أنواع: 2 نوعان من 5 أنواع.'), dual);
ok('collected dual names noun',
  dual.includes('اجمع موارد: 2 موردان من 50 موردًا.'), dual);
ok('trade dual names noun',
  dual.includes('تجارة بمملكتك ولاعبين: 2 لاعبان من 5 لاعبين.'), dual);

const few = lines(3, 3, 3, 3);
ok('actions few names noun',
  few.includes('أفعال إدارة: 3 أفعال · أنواع: 3 أنواع من 5 أنواع.'), few);
ok('collected few names noun',
  few.includes('اجمع موارد: 3 موارد من 50 موردًا.'), few);
ok('trade few names noun',
  few.includes('تجارة بمملكتك ولاعبين: 3 لاعبين من 5 لاعبين.'), few);

const many = lines(11, 11, 11, 11);
ok('actions eleven names noun',
  many.includes('أفعال إدارة: 11 فعلًا · أنواع: 11 نوعًا من 5 أنواع.'), many);
ok('collected eleven names noun',
  many.includes('اجمع موارد: 11 موردًا من 50 موردًا.'), many);
ok('trade eleven names noun',
  many.includes('تجارة بمملكتك ولاعبين: 11 لاعبًا من 5 لاعبين.'), many);

for (const line of dual.split('\n')) {
  ok('line under 12 words', words(line) < 12, line);
}

const src = readFileSync('src/game/openGoals.ts', 'utf8');
ok('no bare actions count', !src.includes('أفعال إدارة (${s.dailyActions})'));
ok('no bare kinds count', !src.includes('أنواع (${s.dailyKinds.length}/5)'));
ok('no bare collected count',
  !src.includes('اجمع موارد (${Math.floor(s.collectedDay)}/50)'));
ok('no bare trade count',
  !src.includes('تجارة بمملكتك ولاعبين (${s.tradePlayersDay.length}/5)'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
