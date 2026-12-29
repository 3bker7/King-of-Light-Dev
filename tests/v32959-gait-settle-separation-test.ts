// V3.2959 — gait cause fix: separation slide must not double-advance
// walk phase for an agent already walking his path (feet churned at
// up to ~1.9x clip cadence), and gaitBlend must settle in WORKING
// pose branches and not be re-raised by separation after arrival.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2959',
  Number(GAME_VERSION.replace('V3.', '')) >= 2959, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32959-gait-settle-separation-test.ts'"));
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('separation phase only for non-walking bodies',
  src.includes('if (sepDelta > 0 && !me.moving)'));
ok('separation does not re-raise blend on break',
  src.includes("a.state !== 'ON_BREAK'"));
ok('working pose decays gaitBlend',
  (src.match(/a\.gaitBlend = Math\.max\(0, a\.gaitBlend - dt \* 5\)/g) ?? []).length >= 2);
const life = readFileSync('tests/citizen-life-test.ts', 'utf8');
ok('gait band derived from clip cadence law',
  life.includes('[3.1, 4.05]'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
