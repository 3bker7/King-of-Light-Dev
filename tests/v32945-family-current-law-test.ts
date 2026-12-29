// V3.2945 — family suite healed to current law: trait one-step
// shift (V3.495), full retail price to seller (V3.121), genesis
// has one empty owned cube so cafe/shop fixture claims a second.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2945',
  Number(GAME_VERSION.replace('V3.', '')) >= 2945, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32945-family-current-law-test.ts'"));
const t = readFileSync('tests/family-test.ts', 'utf8');
ok('trait axis within one step of a parent', t.includes('within one step'));
ok('pooling treasury gain is full price', t.includes('treasuryFoodGain - 10.8'));
ok('shop fixture claims second cube', t.includes("owner: 'player' as const, themeId: 'shop'"));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
