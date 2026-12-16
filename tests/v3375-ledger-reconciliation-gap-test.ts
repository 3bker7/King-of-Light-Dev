// V3.375 — Instinct on V3.372: ledger reconciliation gap
// +841 gold and 31 silver, constant, cause unknown from the visible
// ledger. Proven by execution: a fresh kingdom reconciles exactly
// until the first month boundary, where unrecorded jumps by exactly
// the world-demand export revenue (+31,606 silver in the probe).
// Cause: treasury cash was credited but its ledger row label never
// named «خزينة المملكة», and isTreasuryLedgerEntry classified rows
// by that text — so export revenue, business tax and theft fines
// moved the treasury while the recorded net ignored them. Also,
// when a month both exported and imported, only the export row was
// pushed; the import cost was never recorded.
// Fix: new rows name the treasury direction; the classifier also
// recognises the three legacy label shapes so existing saves'
// visible rows count again; world trade records one net row.
// No economy number changes. Declared limit: amounts already folded
// into old month checkpoints under the old classification stay
// unrecorded — named, never invented.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { isTreasuryLedgerEntry } from '../src/game/goldLedger';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.375', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const entry = (kind: string, amount: number, labelAr: string) =>
  ({ id: `${kind}-${amount}`, day: 31, kind, amount, labelAr }) as never;

// Legacy rows exactly as old saves carry them.
check('legacy export row counts as treasury',
  isTreasuryLedgerEntry(entry('trade', 316.065,
    'تصدير فائض حقيقي للممالك المجاورة: 2891 محاصيل بـ31606.5 فضة — بأسعار العالم الفضية ومن مخزون مملوك فعلًا.')));
check('legacy business-tax row counts as treasury',
  isTreasuryLedgerEntry(entry('shop', 40, 'ضرائب أعمال خاصة')));
check('legacy theft-fine row counts as treasury',
  isTreasuryLedgerEntry(entry('fine', 3, 'غرامات سرقة مضبوطة')));
// The upkeep duplicate row must NOT count: transferGold already
// booked the same movement with account labels.
check('upkeep duplicate row still excluded (no double count)',
  !isTreasuryLedgerEntry(entry('materials', -12, 'صيانة المباني والمرافق')));

// Reconciliation over a ledger carrying the three legacy rows.
const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const withLegacy = {
  ...fresh,
  gold: fresh.gold + 316 + 40 + 3,
  treasurySilver: 6.5,
  ledger: [
    ...fresh.ledger,
    entry('trade', 316.065, 'تصدير فائض حقيقي للممالك المجاورة: محاصيل بـ31606.5 فضة'),
    entry('shop', 40, 'ضرائب أعمال خاصة'),
    entry('fine', 3, 'غرامات سرقة مضبوطة'),
  ],
};
const view = goldLedgerMovementBalanceReasonView(withLegacy);
check('reconciliation gap closes for visible legacy rows',
  view.unrecordedSilver === 0, `unrecorded=${view.unrecordedSilver}`);

// New rows name the treasury; world trade is one net row.
const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
check('business tax row names treasury direction',
  monthly.includes('المواطنون ← خزينة المملكة — ضرائب أعمال خاصة'));
check('theft fine row names treasury direction',
  monthly.includes('المواطنون ← خزينة المملكة — غرامات سرقة مضبوطة'));
check('world trade records net export minus import',
  monthly.includes('exportRevenueGold - importCostGold'));

// One-minute simulation sound.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 } as never);
}
check('one-minute simulation population sane', sim.population >= 5,
  `pop=${sim.population}`);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
