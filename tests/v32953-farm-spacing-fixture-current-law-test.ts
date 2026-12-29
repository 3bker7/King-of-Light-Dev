// V3.2953 — farm-spacing fixture rebuilt on cleared board, seam law 2.1
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2953',
  Number(GAME_VERSION.replace('V3.', '')) >= 2953, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32953-farm-spacing-fixture-current-law-test.ts'"));
const fixture = readFileSync('tests/farm-spacing-vision-test.ts', 'utf8');
ok('fixture derives cleared genesis board', fixture.includes('clearedGenesis'));
const street = readFileSync('src/world3d/streetPathing.ts', 'utf8');
ok('WIDE_BUILDING_SEAM is 2.1', street.includes('WIDE_BUILDING_SEAM = 2.1'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
