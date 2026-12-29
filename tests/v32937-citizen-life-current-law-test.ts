// V3.2937 — citizen-life healed to current law: classic fresh
// satisfaction anchor is exactly 95 (class-test law), seeded founding
// satisfaction is computed from real needs (bounded, not a fixed 85),
// and the two-garden fixture survives the fuller genesis board.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2937',
  Number(GAME_VERSION.replace('V3.', '')) >= 2937, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32937-citizen-life-current-law-test.ts'"));
const t = readFileSync('tests/citizen-life-test.ts', 'utf8');
ok('no stale satisfaction 85 anchor', !t.includes('satisfaction === 85'));
ok('classic anchor 95 pinned', t.includes('s.satisfaction === 95'));
ok('garden fixture does not index past genesis empties',
  !t.includes('emptyOwned[2]'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
