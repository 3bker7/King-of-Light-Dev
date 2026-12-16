// V3.256: monthly ledger summary must sum exact silver (legacy gold
// entries converted), memo payroll entries must stay separate from
// cash flow, and trimming the visible ledger to 80 rows must not
// erase the month total.
import { readFileSync } from 'node:fs';
import { computeMonthLedgerSummary } from '../src/game/advisor';
import { appendGoldLedgerEntry } from '../src/game/goldLedger';
import { goldLedgerSummary } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { LedgerEntry } from '../src/game/types';

let pass = 0;
let fail = 0;
function ok(cond: boolean, label: string, extra = ''): void {
  if (cond) pass += 1;
  else {
    fail += 1;
    console.log(`FAIL ${label}${extra ? ` — ${extra}` : ''}`);
  }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const mixed = [
  { id: 'legacy-in', day: 1, kind: 'gift', amount: 2, labelAr: 'خزينة المملكة ← تأسيس' },
  { id: 'silver-in', day: 2, kind: 'shop', amount: 0.35, amountSilver: 35, labelAr: 'المواطنون ← خزينة المملكة — بيع (35 فضة)' },
  { id: 'silver-out', day: 3, kind: 'payroll', amount: -1.25, amountSilver: -125, labelAr: 'خزينة المملكة ← المواطنون — رواتب (125 فضة)' },
  { id: 'memo-due', day: 3, kind: 'payroll_due', amount: 0, amountSilver: 0, memoSilver: 500, labelAr: 'رواتب — مستحق 500 فضة' },
  { id: 'memo-tax', day: 3, kind: 'payroll_tax', amount: 0, amountSilver: 0, memoSilver: 35, labelAr: 'المواطنون ← خزينة المملكة — ضرائب مرتبات محتجزة (35 فضة)' },
] as LedgerEntry[];

const summary = computeMonthLedgerSummary(mixed, 3) as ReturnType<typeof computeMonthLedgerSummary> & {
  monthInSilver?: number;
  monthOutSilver?: number;
  monthNetSilver?: number;
  memoDueSilver?: number;
  memoTaxSilver?: number;
};
ok(summary.monthInSilver === 235, 'legacy gold + exact silver sum to 235 silver in', String(summary.monthInSilver));
ok(summary.monthOutSilver === 125, 'cash out sums to 125 silver', String(summary.monthOutSilver));
ok(summary.monthNetSilver === 110, 'cash net is exactly 110 silver', String(summary.monthNetSilver));
ok(summary.monthIn === 2.35 && summary.monthOut === 1.25 && summary.monthNet === 1.1,
  'gold display values derive from exact silver totals', JSON.stringify(summary));
ok(summary.memoDueSilver === 500, 'payroll_due memo is reported separately', String(summary.memoDueSilver));
ok(summary.memoTaxSilver === 35, 'payroll_tax memo is reported separately', String(summary.memoTaxSilver));

let ledger: LedgerEntry[] = [];
for (let i = 0; i < 100; i += 1) {
  ledger = appendGoldLedgerEntry(ledger, 1, 'shop', 0.01, 'المواطنون ← خزينة المملكة — بيع (1 فضة)', 1);
}
const capped = computeMonthLedgerSummary(ledger, 1) as typeof summary;
ok(ledger.length <= 80, 'visible ledger stays capped at 80 rows', String(ledger.length));
ok(capped.monthInSilver === 100, 'month total survives the 80-row cap', String(capped.monthInSilver));
ok(ledger.some((e) => e.kind === ('month_total' as LedgerEntry['kind'])),
  'evicted rows fold into a saved month-total checkpoint');

for (let i = 0; i < 10; i += 1) {
  ledger = appendGoldLedgerEntry(ledger, 31, 'shop', 0.01, 'المواطنون ← خزينة المملكة — بيع (1 فضة)', 1);
}
const month2 = computeMonthLedgerSummary(ledger, 31) as typeof summary;
const month1Again = computeMonthLedgerSummary(ledger, 30) as typeof summary;
ok(month2.monthInSilver === 10, 'new month total is separate', String(month2.monthInSilver));
ok(month1Again.monthInSilver === 100, 'previous month total remains saved', String(month1Again.monthInSilver));

const hud = goldLedgerSummary(ledger) as ReturnType<typeof goldLedgerSummary> & {
  inSilver?: number;
  outSilver?: number;
  netSilver?: number;
  memoRecent?: LedgerEntry[];
};
ok(hud.inSilver === 110, 'HUD treasury in-total is exact silver incl. checkpoints', String(hud.inSilver));
ok(hud.outSilver === 0 && hud.netSilver === 110, 'HUD treasury net is exact silver', JSON.stringify(hud));
ok(!hud.recent.some((e) => e.kind === ('month_total' as LedgerEntry['kind'])),
  'month checkpoint is not shown as a new cash movement');

const hudMixed = goldLedgerSummary(mixed) as typeof hud;
ok(hudMixed.inSilver === 235 && hudMixed.outSilver === 125 && hudMixed.netSilver === 110,
  'HUD mixed legacy/silver totals are exact', JSON.stringify(hudMixed));
ok(!hudMixed.recent.some((e) => e.kind === 'payroll_due' || e.kind === 'payroll_tax'),
  'memo entries are not shown as cash movements');
ok((hudMixed.memoRecent ?? []).length === 2, 'memo entries have their own display list');

const wageSrc = readFileSync(new URL('../src/game/wageSettlement.ts', import.meta.url), 'utf8');
ok(wageSrc.includes('memoSilver: dueSilver') && wageSrc.includes('memoSilver: coveredWithheldSilver'),
  'wage settlement records memo silver separately from cash');
const inspectorSrc = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
const advisorSrc = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
ok(inspectorSrc.includes('تفسيري — لا حركة نقدية') && advisorSrc.includes('تفسيري — لا حركة نقدية'),
  'both month displays separate memo from cash');

console.log(`v3256-ledger-silver-month-totals ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
