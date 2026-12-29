// V3.2928 — chains-test healed to current genesis law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2928',
  Number(GAME_VERSION.replace('V3.', '')) >= 2928, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32928-chains-current-law-test.ts'"));
const s = readFileSync('tests/chains-test.ts', 'utf8');
ok('fresh satisfaction anchor is 95', s.includes('fresh.satisfaction === 95'));
ok('no stale 85 anchor', !s.includes('satisfaction === 85'));
ok('fixture grants bought land block', s.includes("owner: 'player' as const"));
ok('fixture neutralises genesis chain buildings', s.includes('GENESIS_CHAIN_THEMES'));
ok('fs fence scans repo src', s.includes("join(process.cwd(), 'src')"));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
