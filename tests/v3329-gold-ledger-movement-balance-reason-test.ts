// V3.329 — gold ledger movement/balance/reason honesty: one view
// over the same treasury ledger the panels render. Treasury balance
// is gold+silver, totals are exact silver shown as gold+silver (never
// bare decimal gold), non-treasury movements never inflate the
// treasury month, memo rows stay explanatory, and an unexplained
// reconciliation difference is named unknown. No numbers changed.
import { readFileSync } from 'node:fs';
import { computeMonthLedgerSummary } from '../src/game/advisor';
import { appendGoldLedgerEntry, transferGold } from '../src/game/goldLedger';
import {
  formatExactSilverAr,
  goldLedgerMovementBalanceReasonView,
} from '../src/game/goldLedgerView';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, LedgerEntry } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(GAME_VERSION === 'V3.393', `version stamped V3.329 (${GAME_VERSION})`);
ok(formatExactSilverAr(1234.5) === '12 ذهب و34.5 فضة' &&
  formatExactSilverAr(1200) === '12 ذهب' &&
  formatExactSilverAr(34.5) === '34.5 فضة' &&
  formatExactSilverAr(0) === '0 فضة',
  'exact gold+silver text keeps copper half-steps, never bare decimal gold');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const freshView = goldLedgerMovementBalanceReasonView(fresh);
ok(freshView.titleAr === 'سجل الذهب — حركة ورصيد وسبب' &&
  freshView.treasurySilverNow === fresh.gold * 100 + (fresh.treasurySilver ?? 0),
  'view title and treasury gold+silver balance derived from state', freshView);
ok(freshView.linesAr.join(' ').includes('رصيد الخزينة بس، مش كل فلوس المملكة') &&
  freshView.linesAr.join(' ').includes('ثروة المواطنين') &&
  freshView.linesAr.join(' ').includes('قصر الشعب') &&
  freshView.linesAr.join(' ').includes('بنك الشعب'),
  'treasury balance distinguished from citizens/palace/bank');
ok(freshView.linesAr.join(' ').includes('فتح السجل نفسه ما بيحركش فلوس'),
  'opening the ledger declared as moving nothing');

// Engine proof: a real treasury transfer moves balance and ledger together.
const moved = transferGold(fresh, {
  from: 'treasury', to: 'citizens', amount: 10, kind: 'gift',
  labelAr: 'منحة اختبار', day: fresh.day,
});
ok(moved.ok && moved.moved === 10, 'engine treasury transfer moves 10 gold');
const movedView = goldLedgerMovementBalanceReasonView(moved.state as GameState);
ok(movedView.treasurySilverNow === freshView.treasurySilverNow - 1000 &&
  movedView.outSilver === freshView.outSilver + 1000 &&
  movedView.recentAr[0].signedSilver === -1000 &&
  movedView.recentAr[0].amountAr === '−10 ذهب',
  'transfer reflected in balance, out-total and newest reason row', movedView.recentAr[0]);

// Defect: non-treasury cash inflated the treasury month summary.
const mixed = [
  { id: 't-in', day: 2, kind: 'shop', amount: 0.35, amountSilver: 35, labelAr: 'المواطنون ← خزينة المملكة — بيع (35 فضة)' },
  { id: 'palace-in', day: 2, kind: 'gift', amount: 5, amountSilver: 500, labelAr: 'تأسيس ← قصر الشعب — وقف' },
  { id: 'bank-out', day: 3, kind: 'gift', amount: -2, amountSilver: -200, labelAr: 'بنك الشعب ← المواطنون — منحة' },
  { id: 'memo', day: 3, kind: 'payroll_due', amount: 0, amountSilver: 0, memoSilver: 500, labelAr: 'رواتب — مستحق 500 فضة' },
] as LedgerEntry[];
const month = computeMonthLedgerSummary(mixed, 3);
ok(month.monthInSilver === 35 && month.monthOutSilver === 0 && month.memoDueSilver === 500,
  'month summary counts treasury cash only, memo separate', month);
const mixedState = { ...fresh, ledger: mixed, day: 3 } as GameState;
const mixedView = goldLedgerMovementBalanceReasonView(mixedState);
ok(mixedView.monthInSilver === month.monthInSilver &&
  mixedView.monthOutSilver === month.monthOutSilver &&
  mixedView.inSilver === 35 && mixedView.outSilver === 0,
  'view month and totals agree with the shared month summary', mixedView);
ok(mixedView.recentAr.length === 1 && mixedView.memoRecentAr.length === 1 &&
  mixedView.memoRecentAr[0].signedSilver === 0,
  'non-treasury and memo rows are not treasury cash rows');

// Cap: folded month totals survive, visible detail is bounded.
let ledger: LedgerEntry[] = [];
for (let i = 0; i < 100; i += 1) {
  ledger = appendGoldLedgerEntry(ledger, 1, 'shop', 0.01, 'المواطنون ← خزينة المملكة — بيع (1 فضة)', 1);
}
const cappedView = goldLedgerMovementBalanceReasonView(
  { ...fresh, ledger, day: 1 } as GameState);
ok(cappedView.visibleRows <= 80 && cappedView.inSilver === 100 &&
  cappedView.checkpointMonths >= 1 &&
  cappedView.linesAr.join(' ').includes('تفاصيله سطر بسطر مش معروضة'),
  '80-row cap folds into month totals, detail limit declared', cappedView);

// Unexplained difference: named unknown, never invented.
const forgedView = goldLedgerMovementBalanceReasonView(
  { ...fresh, gold: fresh.gold + 7, ledger: [] } as GameState);
ok(forgedView.unrecordedSilver === (fresh.gold + 7) * 100 + (fresh.treasurySilver ?? 0) &&
  forgedView.linesAr.join(' ').includes('سببه غير معروف من السجل المرئي وحده') &&
  forgedView.linesAr.join(' ').includes('مش هنخترع له سبب'),
  'reconciliation difference named unknown, never explained away', forgedView.unrecordedSilver);

// Wiring: all three gold displays read exact silver, no bare decimals.
const hud = readFileSync(new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
ok(hud.includes('goldLedgerMovementBalanceReasonView(state)') &&
  hud.includes('formatExactSilverAr(view.inSilver)') &&
  hud.includes('formatExactSilverAr(view.treasurySilverNow)') &&
  !hud.includes('summary.inTotal') && !hud.includes('Math.abs(e.amount)'),
  'HUD gold panel reads the one view with exact silver');
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(inspector.includes('goldLedgerMovementBalanceReasonView(state)') &&
  inspector.includes('goldLedgerView.linesAr.map') &&
  inspector.includes('formatExactSilverAr(monthInSilver)') &&
  !inspector.includes('+{monthIn}') && !inspector.includes('entry.amount > 0'),
  'inspector treasury reads the view, month exact, rows treasury-only');
const advisor = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
ok(advisor.includes('formatExactSilverAr(monthSummary.monthInSilver)') &&
  !advisor.includes('+{monthSummary.monthIn}'),
  'advisor month balance exact gold+silver, no bare decimal');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3329 gold ledger movement/balance/reason: all ok');
