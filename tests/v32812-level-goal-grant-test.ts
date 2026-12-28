// V3.2812 — level-objective reward was palace-funded and
// refused when palace short; owner law: game grant, never
// deducted, claimable even at zero balances.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2812',
  Number(GAME_VERSION.replace('V3.', '')) >= 2812, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32812-level-goal-grant-test.ts'"));
const T = Date.UTC(2026, 11, 28, 12);
const base = createFreshGameState(T, 11, createSeededRng(11));
const ready: any = {
  ...base, gold: 0,
  palaceOfPeople: { ...base.palaceOfPeople, gold: 0 },
  objectives: base.objectives.map((o) =>
    o.id === 'build_sea' ? { ...o, completed: true, rewardReady: true } : o),
};
const reward = ready.objectives.find((o: any) => o.id === 'build_sea').rewardGold;
ok('fixture reward positive', reward > 0);
const paid: any = gameReducer(ready,
  { type: 'CLAIM_OBJECTIVE_REWARD', objectiveId: 'build_sea' } as never);
ok('grant pays at zero palace and treasury', paid.gold === reward,
  `gold=${paid.gold} reward=${reward}`);
ok('palace not debited', paid.palaceOfPeople.gold === 0);
ok('ready closes after press',
  paid.objectives.find((o: any) => o.id === 'build_sea').rewardReady === false);
const again: any = gameReducer(paid,
  { type: 'CLAIM_OBJECTIVE_REWARD', objectiveId: 'build_sea' } as never);
ok('second press pays nothing', again.gold === paid.gold);
ok('toast names game grant',
  paid.toasts.some((t: any) => t.message.includes('منحة من اللعبة')));
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('card no short-palace refusal', !ui.includes('مش مكفي الجائزة'));
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
