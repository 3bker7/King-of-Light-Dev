// V3.2788 — goals filter covers the personal goal (dev only).
// After V3.2787 the level section obeyed the filter, but
// the personal-goal section still rendered under every
// filter: «محتاج استلام» still showed fresh choices to
// pick, and «اللي لسه» still showed a waiting claim.
// General law: one filter, every goal section in the tab.
import { readFileSync } from 'node:fs';
import * as openGoals from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2788',
  Number(GAME_VERSION.replace('V3.', '')) >= 2788, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32788-goals-filter-personal-goal-test.ts'"));

const match = (openGoals as any).personalGoalMatchesGoalFilter as
  ((pg: unknown, f: string) => boolean) | undefined;
ok('personal goal filter law exists', typeof match === 'function');

const none = { chosen: null, readyClaim: false };
const pending = { chosen: { category: 'food' }, readyClaim: false };
const ready = { chosen: { category: 'food' }, readyClaim: true };
if (match) {
  ok('no chosen goal is pending only',
    match(none, 'all') && match(none, 'pending') &&
    !match(none, 'done') && !match(none, 'ready'));
  ok('chosen unfinished goal is pending only',
    match(pending, 'all') && match(pending, 'pending') &&
    !match(pending, 'done') && !match(pending, 'ready'));
  ok('waiting claim is done and ready, never pending',
    match(ready, 'all') && match(ready, 'done') &&
    match(ready, 'ready') && !match(ready, 'pending'));
  ok('missing personal goal treated as pending choices',
    match(null, 'pending') && !match(null, 'ready'));
}

const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('personal section uses the filter law',
  objectives.includes('personalGoalMatchesGoalFilter(pg, goalFilter)'));
ok('empty filtered personal section stated plainly',
  objectives.includes('مفيش هدف شخصي هنا دلوقتي'));
ok('personal claim stays manual press only',
  objectives.includes('onClaimPersonalGoal?.()') &&
  objectives.includes('min-h-[44px]'));

// 60 ticks bounded; one-minute simulation runs separately.
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100,
  `gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
