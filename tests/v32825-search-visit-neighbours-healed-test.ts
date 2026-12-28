// V3.2825 — six stale neighbours healed: exact version pins
// -> integer floors; resource-without-producer hint now
// «مورد — يفتح المخزون» (V3.2809); unpublished visit movement
// notice suppressed (V3.2820); invest goal nature wording
// «تراكمي — لا يتصفّر، مرة واحدة بس» (V3.2761 plain face).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2825',
  Number(GAME_VERSION.replace('V3.', '')) >= 2825, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32825-search-visit-neighbours-healed-test.ts'"));
const files = [
  'tests/v31033-entry-guest-absence-ledger-advice-face-test.ts',
  'tests/v31039-designs-store-static-open-test.ts',
  'tests/v31041-search-resource-producer-bakery-duplicate-test.ts',
  'tests/v31044-claim-capacity-advisor-visit-face-test.ts',
  'tests/v31045-return-pill-panel-names-test.ts',
  'tests/v31046-entry-guest-absence-ledger-advice-face-test.ts',
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  ok(`${f} no exact version pin`, !/GAME_VERSION\s*===/.test(s));
}
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
