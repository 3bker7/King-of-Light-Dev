// V3.2965 — farm-spacing fixture healed to current slot law:
// worker binding is cube+theme+slot (V3.2683); the fixture set
// cube+theme only, so no farmer body was ever bound to his field.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2965',
  Number(GAME_VERSION.replace('V3.', '')) >= 2965, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32965-farm-fixture-jobslot-test.ts'"));
ok('fixture job holders are adults',
  readFileSync('tests/farm-spacing-vision-test.ts', 'utf8')
    .includes('Math.max(rawAge, 25)'));
const t = readFileSync('tests/farm-spacing-vision-test.ts', 'utf8');
ok('fixture sets jobSlot', t.includes('jobSlot: job ? 0 : null'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
