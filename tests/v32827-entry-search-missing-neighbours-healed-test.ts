// V3.2827 — five stale neighbours healed: exact version pins
// -> integer floors; entered only via proof-gated onEntered;
// same-name hint counted-noun; search citizen resolves in the
// grown handler; daily missing cap declares the rest.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2827',
  Number(GAME_VERSION.replace('V3.', '')) >= 2827, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32827-entry-search-missing-neighbours-healed-test.ts'"));
const files = [
  'tests/v31066-update-guard-entered-busy-test.ts',
  'tests/v31067-respond-king-taboo-test.ts',
  'tests/v31068-search-same-name-identity-test.ts',
  'tests/v31069-citizen-conversation-integration-test.ts',
  'tests/v31070-missing-lines-integrity-test.ts',
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  ok(`${f} no exact version pin`, !/GAME_VERSION\s*===/.test(s));
}
const app = readFileSync('src/App.tsx', 'utf8');
ok('entered only via proof-gated onEntered',
  app.includes('enteredRef.current = true; if (proof) setEnteredProof(proof); setEntered(true);'));
const at = app.indexOf('onSearchCitizen=');
ok('search citizen resolves registry id',
  at >= 0 && app.slice(at, at + 900).includes('handleSelectCitizenByRegistryId(id, true)'));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
