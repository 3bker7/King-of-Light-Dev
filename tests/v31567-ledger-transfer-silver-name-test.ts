// V3.1567 — a silver-exact ledger transfer can pass one gold, but
// its ledger label named the raw silver count («250.5 فضة»),
// hiding the gold part from the player reading the gold ledger.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { ledgerMemoSilver, transferSilverExact } from '../src/game/goldLedger';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1567, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31567-ledger-transfer-silver-name-test.ts'"));

const labelFor = (amountSilver: number, logNonTreasury = false) => {
  const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
  fresh.gold = 100;
  fresh.treasurySilver = 0;
  const tx = transferSilverExact(fresh, {
    from: logNonTreasury ? 'palace' : 'treasury',
    to: logNonTreasury ? 'bank' : 'palace',
    amountSilver, kind: 'trade', labelAr: 'بيع خامة', logNonTreasury,
  });
  const entry = tx.state.ledger[tx.state.ledger.length - 1];
  return { tx, label: entry?.labelAr ?? '' };
};

const mixed = labelFor(250.5);
ok('mixed transfer label named gold and silver',
  mixed.label.includes('(2 ذهب و50.5 فضة)'), mixed.label);
ok('mixed transfer label not raw silver',
  !mixed.label.includes('250.5 فضة'), mixed.label);
ok('mixed transfer moved exact', mixed.tx.movedSilver === 250.5,
  String(mixed.tx.movedSilver));
const whole = labelFor(300);
ok('whole-gold transfer label named gold',
  whole.label.includes('(3 ذهب)'), whole.label);
const under = labelFor(99.5);
ok('under-gold transfer label keeps half named',
  under.label.includes('(99.5 فضة)'), under.label);
const nonTreasury = labelFor(250.5, true);
ok('non-treasury transfer label named gold and silver',
  nonTreasury.label.includes('(2 ذهب و50.5 فضة)'), nonTreasury.label);
for (const { label } of [mixed, whole, under, nonTreasury]) {
  ok('label under 12 words',
    label.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12,
    label);
}

// Legacy memo rows naming gold and silver still read exact silver.
ok('memo gold-and-silver label reads exact',
  ledgerMemoSilver({ id: 'm1', day: 1, kind: 'payroll_tax', amount: 0,
    labelAr: 'ضرائب مرتبات محتجزة (2 ذهب و50.5 فضة)' } as never) === 250.5);
ok('memo whole-gold label reads exact',
  ledgerMemoSilver({ id: 'm2', day: 1, kind: 'payroll_due', amount: 0,
    labelAr: 'مستحق (3 ذهب)' } as never) === 300);
ok('memo raw-silver legacy label still reads',
  ledgerMemoSilver({ id: 'm3', day: 1, kind: 'payroll_tax', amount: 0,
    labelAr: 'ضرائب مرتبات محتجزة (35 فضة)' } as never) === 35);

const T0 = 1_700_000_000_000;
let sim: any = createFreshGameState(T0, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31567 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
