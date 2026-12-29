// V3.2940 — dissimilarity2c fixture healed to the fuller genesis
// board: sea stands directly on the one empty owned plot, culture
// institutions replace three owned themes instead of indexing
// empties that no longer exist.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2940',
  Number(GAME_VERSION.replace('V3.', '')) >= 2940, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32940-dissimilarity2c-fixture-test.ts'"));
const t = readFileSync('tests/dissimilarity2c-test.ts', 'utf8');
ok('sea fixture direct on empty plot', t.includes("empty.themeId = 'sea'"));
ok('culture fixture does not index empties', !t.includes('empties[1]'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
