// V3.2962 — Instinct live defect: 12 citizens vanished mid-walk and
// returned (one gone 10s). At the 36-body cap a roster rebuild could
// evict a currently visible walking citizen to seat a newly claimed
// spec. A visible walking body now keeps his seat; the swap takes a
// spec whose citizen is not visibly walking.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2962',
  Number(GAME_VERSION.replace('V3.', '')) >= 2962, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32962-walking-body-not-evicted-test.ts'"));
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('walking-body seat protection present',
  src.includes('V3.2962') && src.includes('visibleWalking'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
