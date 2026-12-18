// V3.967 — ledger + population/satisfaction claims verified by
// execution. The gold ledger is the treasury book only: balance,
// in/out/net and recent rows exclude non-treasury movements, and
// the face declares that scope. Population/satisfaction presses
// only route to the place; in particular wage arrears are not
// paid from the gold ledger (they settle with payroll), and
// istisna arrears must route to the bank their advice names.
// No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { transferGold } from '../src/game/goldLedger';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { populationDashboard, satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Ledger by execution: a treasury move is recorded and counted; a
// logged non-treasury move exists in the raw ledger but never in
// the treasury balance, totals or recent rows.
const base: any = {
  ...fresh,
  gold: 100,
  treasurySilver: 50,
  citizenWealth: 999,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 777, silver: 0 },
  peoplesBank: { ...fresh.peoplesBank, gold: 555, silver: 0 },
  ledger: [],
};
const treasuryMove = transferGold(base, {
  from: 'treasury', to: 'palace', amount: 5, kind: 'build',
  labelAr: 'بناء اختبار',
} as never);
const withNonTreasury = transferGold(treasuryMove.state as never, {
  from: 'palace', to: 'bank', amount: 10, kind: 'trade',
  labelAr: 'تحويل اختبار', logNonTreasury: true,
} as never);
check('raw ledger holds treasury and logged non-treasury rows',
  treasuryMove.ok && withNonTreasury.ok &&
  (withNonTreasury.state.ledger as unknown[]).length === 2,
  JSON.stringify(withNonTreasury.state.ledger));
const ledger = goldLedgerMovementBalanceReasonView(withNonTreasury.state as never);
check('ledger balance is treasury only by execution',
  ledger.treasurySilverNow === 9550, String(ledger.treasurySilverNow));
check('ledger totals exclude non-treasury movement by execution',
  ledger.inSilver === 0 && ledger.outSilver === 500 &&
  ledger.netSilver === -500,
  `${ledger.inSilver}/${ledger.outSilver}/${ledger.netSilver}`);
check('ledger recent rows are treasury rows only',
  ledger.recentAr.length === 1 &&
  ledger.recentAr[0].labelAr.includes('خزينة المملكة'),
  JSON.stringify(ledger.recentAr));
const ledgerText = ledger.linesAr.join('\n');
check('ledger declares treasury-only, not all kingdom money',
  ledgerText.includes('ده رصيد الخزينة بس.') &&
  ledgerText.includes('مش كل فلوس المملكة.') &&
  ledgerText.includes('حركات غير الخزينة مش محسوبة هنا.') &&
  ledgerText.includes('كل حساب لوحده تمامًا.'), ledgerText);
check('ledger declares opening it moves no money',
  ledgerText.includes('فتح السجل ما بيحركش فلوس.') &&
  ledgerText.includes('ولا بيصلح رصيد لوحده.'), ledgerText);
check('ledger lines under 12 words per segment',
  ledger.linesAr.every(segmentsUnder12),
  ledger.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

// Population cards: every advice card carries a route target, and
// the panel press label declares routing, never repair.
const dashboard = populationDashboard(fresh);
check('population advice cards all carry a route target',
  dashboard.stats.filter((s) => s.adviceAr).every((s) => Boolean(s.fix)),
  JSON.stringify(dashboard.stats));
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('population/satisfaction press labels promise no repair',
  !panel.includes('اضغط للإصلاح') && !panel.includes('اضغط عشان تصلح'));
check('population/satisfaction press labels declare routing',
  (panel.match(/اضغط يوديك لمكانها/g) ?? []).length >= 2 &&
  panel.includes('اضغط السبب عشان تروح لمكانها.'));

// Satisfaction arrears: wage arrears settle with payroll, so the
// advice must not tell the player to pay them from the ledger
// the press opens; the press only routes there to review.
const wageOnly = satisfactionReasons({ ...fresh, arrears: 12 })
  .find((r) => r.id === 'arrears');
check('wage arrears advice promises no payment from the ledger',
  Boolean(wageOnly) &&
  !wageOnly!.adviceAr.includes('ادفع الأجور المتأخرة من سجل الذهب'),
  wageOnly?.adviceAr);
check('wage arrears advice declares payroll settlement, not the ledger',
  Boolean(wageOnly) &&
  wageOnly!.adviceAr.includes('راجعها في سجل ذهب الخزينة') &&
  wageOnly!.adviceAr.includes('تتسوى مع الرواتب') &&
  wageOnly!.adviceAr.includes('مش من السجل'),
  wageOnly?.adviceAr);
check('wage arrears press routes to the gold ledger to review',
  wageOnly?.fix.kind === 'gold', JSON.stringify(wageOnly?.fix));

// Istisna arrears: the advice names the bank, so the press must
// route to the bank, not the gold ledger.
const istisnaState = {
  ...fresh,
  arrears: 0,
  constructionIstisna: {
    ...fresh.constructionIstisna,
    status: 'active',
    deferredDue: 20,
  },
};
const istisnaOnly = satisfactionReasons(istisnaState as never)
  .find((r) => r.id === 'arrears');
check('istisna arrears advice names the bank',
  Boolean(istisnaOnly) && istisnaOnly!.adviceAr.includes('البنك'),
  istisnaOnly?.adviceAr);
check('istisna arrears press routes to the bank it names',
  istisnaOnly?.fix.kind === 'bank', JSON.stringify(istisnaOnly?.fix));

// Both together: wage arrears settle automatically with payroll;
// the actionable place is the bank for the istisna part.
const both = satisfactionReasons({ ...istisnaState, arrears: 12 } as never)
  .find((r) => r.id === 'arrears');
check('mixed arrears advice separates payroll from bank repayment',
  Boolean(both) &&
  both!.adviceAr.includes('الأجور تتسوى مع الرواتب') &&
  both!.adviceAr.includes('الاستصناع') &&
  both!.adviceAr.includes('البنك') &&
  !both!.adviceAr.includes('ادفع الأجور المتأخرة من سجل الذهب'),
  both?.adviceAr);
check('mixed arrears press routes to the actionable bank',
  both?.fix.kind === 'bank', JSON.stringify(both?.fix));
check('arrears advice segments under 12 words',
  [wageOnly, istisnaOnly, both].every(
    (r) => Boolean(r) && segmentsUnder12(r!.adviceAr)),
  [wageOnly?.adviceAr, istisnaOnly?.adviceAr, both?.adviceAr].join(' | '));

// Wiring: the App routes a bank fix target to the bank overlay.
const app = readFileSync('src/App.tsx', 'utf8');
check('app routes bank fix target to the bank overlay',
  app.includes("} else if (target.kind === 'bank') {") &&
  app.includes('setBankOverlayOpen(true);'));

// Version stamp for this slice.
const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.967', !!ver && Number(ver[1]) >= 967, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
