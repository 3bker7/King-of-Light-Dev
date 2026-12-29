// V3.2938 — dissimilarity healed to current law: classic endowment
// 750 gold, classic satisfaction anchor 95, seeded satisfaction
// computed 90-100, arrears hydrate 95-29=66, S5 fixture isolated
// from genesis vacancies.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2938',
  Number(GAME_VERSION.replace('V3.', '')) >= 2938, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32938-dissimilarity-current-law-test.ts'"));
const t = readFileSync('tests/dissimilarity-test.ts', 'utf8');
ok('no stale 85 anchor assertions', !t.includes('satisfaction === 85')
  && !t.includes('satisfaction !== 85'));
ok('classic endowment 750 pinned', t.includes('classic.gold === 750'));
ok('S5 fixture isolated from genesis vacancies', t.includes('Isolate the contest'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
