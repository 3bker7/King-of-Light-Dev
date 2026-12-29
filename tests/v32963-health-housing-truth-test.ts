// V3.2963 — Instinct live defect: public health read 100% over
// 46 patients of 50, satisfaction had no health component, and
// housing read «البيوت تكفي 100%» beside «بلا سكن 2» (capacity
// counted, housed people did not). Health now caps personal and
// kingdom satisfaction, housing counts housed citizens, and the
// satisfaction face carries a health row.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeNeedsAndSatisfaction } from '../src/game/people';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2963',
  Number(GAME_VERSION.replace('V3.', '')) >= 2963, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32963-health-housing-truth-test.ts'"));
const s: any = createFreshGameState(99);
// 46 of 50 sick, 2 homeless despite house capacity.
const citizens = Array.from({ length: 50 }, (_, i) => ({
  ...s.citizens[i % s.citizens.length],
  id: i + 1,
  homeCubeId: i < 2 ? null : s.citizens[i % s.citizens.length].homeCubeId,
  illness: i < 46
    ? { diseaseId: 'flu', stage: 2, contractedMonth: 0, monthsSick: 1, treatedMonths: 0, origin: 'contagion' }
    : null,
}));
const warehouse = { ...s.warehouse, water: 100000 };
const out = computeNeedsAndSatisfaction(
  s.cubes, warehouse, 50, false, 0, citizens, 0);
ok('housing counts housed people not capacity',
  out.needs.housing < 100, `housing=${out.needs.housing}`);
ok('satisfaction capped by sickness',
  out.satisfaction <= 60, `satisfaction=${out.satisfaction}`);
const reasons = satisfactionReasons({
  ...s, citizens, population: 50,
  needs: out.needs,
} as never);
const health = reasons.find((r) => r.id === 'health');
ok('satisfaction face has health row below 100',
  !!health && health.score < 100, JSON.stringify(health));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
