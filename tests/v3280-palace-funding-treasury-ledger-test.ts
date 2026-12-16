// V3.281: palace_funding (People's Palace covering a treasury wage
// shortfall) is real money INTO the treasury. Its label does not
// contain 'خزينة المملكة', so text-based classification hid it from
// treasury in-totals, recent rows, and folded month checkpoints.
// Classification must follow the entry kind, not the label text.
import { appendGoldLedgerEntry, isTreasuryLedgerEntry } from '../src/game/goldLedger';
import { goldLedgerSummary } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { LedgerEntry } from '../src/game/types';

let pass = 0;
let fail = 0;
function ok(cond: boolean, label: string, extra = ''): void {
  if (cond) pass += 1;
  else { fail += 1; console.log(`FAIL ${label}${extra ? ` — ${extra}` : ''}`); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const valve = {
  id: 'valve', day: 5, kind: 'palace_funding', amount: 7, amountSilver: 700,
  labelAr: 'تغطية قصر الشعب لعجز الخزينة (رواتب)',
} as LedgerEntry;
const shopIn = {
  id: 'shop', day: 5, kind: 'shop', amount: 0.35, amountSilver: 35,
  labelAr: 'المواطنون ← خزينة المملكة — بيع (35 فضة)',
} as LedgerEntry;
const palaceOnly = {
  id: 'palace-only', day: 5, kind: 'gift', amount: 3, amountSilver: 300,
  labelAr: 'قصر الشعب ← المواطنون — هبة',
} as LedgerEntry;

ok(isTreasuryLedgerEntry(valve), 'palace_funding classified as treasury by kind');
ok(isTreasuryLedgerEntry(shopIn), 'treasury-labelled entry still classified');
ok(!isTreasuryLedgerEntry(palaceOnly), 'non-treasury transfer stays out');

const summary = goldLedgerSummary([shopIn, valve, palaceOnly]);
ok(summary.inSilver === 735, 'treasury in includes palace cover 700 + shop 35', String(summary.inSilver));
ok(summary.recent.some((e) => e.kind === 'palace_funding'), 'palace cover appears in recent treasury rows');

// Folded checkpoint: evict the valve row past the 80-row cap; the
// retained treasury total must still carry its 700 silver.
let ledger: LedgerEntry[] = [valve];
for (let i = 0; i < 100; i += 1) {
  ledger = appendGoldLedgerEntry(ledger, 6, 'shop', 0.01, 'المواطنون ← خزينة المملكة — بيع (1 فضة)', 1);
}
const capped = goldLedgerSummary(ledger);
ok(capped.inSilver === 800, 'folded checkpoint keeps palace cover in treasury total', String(capped.inSilver));

console.log(`v3280 palace-funding treasury ledger: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
