// V3.2930 — close-visual healed to current genesis anchors.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2930',
  Number(GAME_VERSION.replace('V3.', '')) >= 2930, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32930-close-visual-current-law-test.ts'"));
const s = readFileSync('tests/close-visual-test.ts', 'utf8');
ok('satisfaction anchor is 95', s.includes('satisfaction === 95'));
ok('no stale 85 anchor', !s.includes('satisfaction === 85'));
ok('treasury band is 1200-1800', s.includes('e.treasuryGold < 1200 || e.treasuryGold > 1800'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
