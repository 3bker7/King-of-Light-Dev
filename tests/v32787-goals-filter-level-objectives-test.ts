// V3.2787 — goals filter covers level objectives (dev only).
// Instinct: «مكتمل» and «محتاج استلام» produced identical
// output because the level/XP sections sat fixed outside
// the filter. General law: one filter, every goal section
// in the tab — level objectives obey the same done /
// pending / ready meaning as goal cards.
import { readFileSync } from 'node:fs';
import * as openGoals from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2787',
  Number(GAME_VERSION.replace('V3.', '')) >= 2787, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32787-goals-filter-level-objectives-test.ts'"));

const match = (openGoals as any).objectiveMatchesGoalFilter as
  ((o: unknown, f: string) => boolean) | undefined;
ok('objective filter law exists', typeof match === 'function');

const pending = { completed: false };
const ready = { completed: true, rewardReady: true };
const claimed = { completed: true, rewardReady: false };
if (match) {
  ok('all shows every objective',
    [pending, ready, claimed].every((o) => match(o, 'all')));
  ok('done shows ready and claimed only',
    !match(pending, 'done') && match(ready, 'done') &&
    match(claimed, 'done'));
  ok('ready shows waiting claim only',
    !match(pending, 'ready') && match(ready, 'ready') &&
    !match(claimed, 'ready'));
  ok('pending shows unfinished only',
    match(pending, 'pending') && !match(ready, 'pending') &&
    !match(claimed, 'pending'));
  // The reported identity: done and ready must differ when
  // a claimed objective exists beside a ready one.
  const set = [pending, ready, claimed];
  ok('done and ready outputs differ',
    set.filter((o) => match(o, 'done')).length !==
    set.filter((o) => match(o, 'ready')).length);
}

const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('level list uses filtered objectives',
  objectives.includes('visibleObjectives') &&
  objectives.includes('objectiveMatchesGoalFilter'));
ok('unfiltered level list no longer rendered',
  !objectives.includes('{currentObjectives.map((obj) => {'));
ok('empty filtered level section stated plainly',
  objectives.includes('مفيش أهداف مستوى هنا دلوقتي'));
ok('filter buttons touch at least 44',
  objectives.includes("min-h-11 flex-1 rounded-2xl"));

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
