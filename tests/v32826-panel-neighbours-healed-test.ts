// V3.2826 — six stale neighbours healed: exact version pins
// -> integer floors; search citizen/land doors close search
// (window/signature grew with phone panel parity, behaviour
// stands).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2826',
  Number(GAME_VERSION.replace('V3.', '')) >= 2826, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32826-panel-neighbours-healed-test.ts'"));
const files = [
  'tests/v31054-citizen-file-nonvisible-test.ts',
  'tests/v31061-unified-panel-close-return-test.ts',
  'tests/v31062-full-panel-owner-order-test.ts',
  'tests/v31063-entry-transition-save-integration-test.ts',
  'tests/v31064-palace-panel-owner-test.ts',
  'tests/v31065-escape-visible-layer-order-test.ts',
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  ok(`${f} no exact version pin`, !/GAME_VERSION\s*===/.test(s));
}
const app = readFileSync('src/App.tsx', 'utf8');
const citizen = app.slice(app.indexOf('onSearchCitizen='), app.indexOf('onSearchCitizen=') + 700);
ok('search citizen closes search, opens file',
  citizen.includes('setSearchPanelOpen(false)') &&
  citizen.includes('handleSelectCitizenByRegistryId'));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
