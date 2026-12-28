// V3.2810 — citizen search opened file, camera stayed;
// search must lead straight to the person.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2810',
  Number(GAME_VERSION.replace('V3.', '')) >= 2810, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32810-search-citizen-camera-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('search door asks camera follow',
  app.includes('handleSelectCitizenByRegistryId(id, true)'));
ok('follow set to live agent',
  app.includes('followCamera && selection.kind') && app.includes('selection.agentId : null'));
ok('registry-only citizen no fake follow',
  app.includes("selection.kind === 'agent'"));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
