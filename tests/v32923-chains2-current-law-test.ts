// V3.2923 — chains2 anchors: satisfaction 95, spaced clothing fixture,
// cafe water conservation counts every chain's water.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2923',
  Number(GAME_VERSION.replace('V3.', '')) >= 2923, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32923-chains2-current-law-test.ts'"));
ok('fresh satisfaction is 95', createFreshGameState().satisfaction === 95);
const legacy = readFileSync('tests/chains2-test.ts', 'utf8');
ok('legacy anchor healed to 95', legacy.includes('fresh satisfaction === 95'));
ok('clothing fixture spaced, door-law measured',
  legacy.includes('own-door-unreachable'));
ok('cafe water counts total waterConsumed',
  legacy.includes('500 - t.waterConsumed'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
