// V3.2946 — food-channel healed: anchor 95, anti-forgery ceiling
// 100000 (physical capacity gates inflow), genesis shops isolated
// in restock fixtures, placeBuildings claims empty cubes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2946',
  Number(GAME_VERSION.replace('V3.', '')) >= 2946, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32946-food-channel-current-law-test.ts'"));
const t = readFileSync('tests/food-channel-test.ts', 'utf8');
ok('anchor 95', t.includes('fresh.satisfaction === 95'));
ok('anti-forgery ceiling', t.includes('store.crops === 100000'));
ok('placeBuildings claims empty cubes', t.includes("cube.owner = 'player'"));
ok('restock fixture isolates placed shop', t.includes('isolateShop'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
