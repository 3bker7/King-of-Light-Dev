// V3.2949 — alphabetical sample promoted: audit/bank/building/
// business/capacity/causes suites, all passing before promotion.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2949',
  Number(GAME_VERSION.replace('V3.', '')) >= 2949, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
for (const f of ['audit-v381-test.ts', 'bank-test.ts',
  'building-design-test.ts', 'building-info-cards-test.ts',
  'business-signals-test.ts', 'capacity-ledger-test.ts',
  'causes-ui-test.ts', 'v32949-curated-audit-bank-test.ts'])
  ok(`curated ${f}`, runner.includes(`'tests/${f}'`));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
