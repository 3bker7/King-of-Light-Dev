// V3.2933 — dev-console/developer-mode anchors healed to 95.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2933',
  Number(GAME_VERSION.replace('V3.', '')) >= 2933, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32933-dev-anchors-current-law-test.ts'"));
for (const f of ['tests/dev-console-test.ts', 'tests/developer-mode-test.ts']) {
  const s = readFileSync(f, 'utf8');
  ok(`${f} anchor is 95`, s.includes('fresh.satisfaction === 95'));
  ok(`${f} no stale 85 anchor`, !s.includes('satisfaction === 85'));
}
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
