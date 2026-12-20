// V3.1568 — wage settlement ledger labels named the raw silver
// count («مستحق 2500 فضة»), hiding the gold part, although the
// due/paid/grant/tax aggregates pass one gold in any real crew.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { settleMonthlyAdvance } from '../src/game/wageSettlement';
import { formatSilverAr } from '../src/game/silver';
import { ledgerMemoSilver } from '../src/game/goldLedger';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1568, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31568-wage-settlement-silver-name-test.ts'"));

const settle = (mode: 'take' | 'grant') => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  return settleMonthlyAdvance({
    citizens: s.citizens,
    cubes: s.cubes,
    population: s.population,
    minimumWageGold: s.minimumWageGold,
    taxPolicy: { mode, percent: 15 },
    treasury: { gold: 100000, silver: 0 },
    palaceGold: 0,
    arrears: { gold: 0, silver: 0 },
    boundaryDay: 30,
    totalMonths: s.totalMonths,
  });
};

for (const mode of ['take', 'grant'] as const) {
  const res = settle(mode);
  const items = res.ledgerItems.filter((i) =>
    ['payroll_due', 'payroll', 'payroll_tax', 'payroll_grant'].includes(i.kind));
  ok(`${mode}: settlement labels present`, items.length >= 3,
    items.map((i) => i.kind).join(','));
  for (const item of items) {
    const silver = Math.abs(item.memoSilver ?? item.amountSilver);
    ok(`${mode} ${item.kind}: aggregate passes one gold`, silver >= 100,
      String(silver));
    ok(`${mode} ${item.kind}: label names gold and silver`,
      item.labelAr.includes(formatSilverAr(silver)), item.labelAr);
    ok(`${mode} ${item.kind}: label not raw silver`,
      !item.labelAr.includes(`${silver} فضة`), item.labelAr);
    ok(`${mode} ${item.kind}: label segments under 12 words`,
      item.labelAr.split(' — ').every((seg) =>
        seg.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12),
      item.labelAr);
    if (item.memoSilver) {
      ok(`${mode} ${item.kind}: memo reads exact silver`,
        ledgerMemoSilver({ ...item, id: 'm', day: 1 } as never) === item.memoSilver,
        item.labelAr);
    }
  }
}

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31568 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
