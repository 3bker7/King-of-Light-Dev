// V3.332 — bank request/source/repayment honesty: one view over the
// palace qard hasan, the People's Bank istisna' and the People's
// Bank itself. The loan's source is the palace's actual gold; the
// monthly installment is taken whole from treasury gold or missed
// whole; three misses sell pledged land at its bare-land price, not
// the land-plus-building collateral value; absence defers with no
// miss and no sale; the bank's bourse trades are its own acts.
// No numbers changed.
import { readFileSync } from 'node:fs';
import {
  executeTakeLoan,
  getCollateralCubeValue,
  isEligibleCollateralCube,
  processBankMonth,
} from '../src/game/bank';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { findPalaceCube } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(GAME_VERSION === 'V3.345', `version stamped V3.333 (${GAME_VERSION})`);

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const view = bankRequestSourceRepaymentView(fresh);
ok(view.titleAr === 'البنك — طلب ومصدر وسداد' &&
  view.trust === fresh.bankTrust && view.maxLoan === 100 + view.trust * 19 &&
  view.palaceGold === Math.floor(fresh.palaceOfPeople.gold) &&
  view.bankGold === Math.floor(fresh.peoplesBank.gold),
  'fresh kingdom: trust, max and both sources read live', view);
ok(view.linesAr.join(' ').includes('مش بنك الشعب ومش ذهب من العدم') &&
  view.linesAr.join(' ').includes('قرض حسن واحد قائم بس في المرة'),
  'palace source and one-loan limit declared');
ok(view.linesAr.join(' ').includes('كامل أو يفوت كله، مفيش دفع جزئي') &&
  view.linesAr.join(' ').includes('بسعر الأرض الفاضية بس') &&
  view.linesAr.join(' ').includes('مش بقيمة المبنى اللي اتحسبت في الرهن'),
  'whole-or-missed installment and bare-land default price declared');
ok(view.linesAr.join(' ').includes('في غيابك القسط يتأجل بس من غير فوتة ولا بيع') &&
  view.linesAr.join(' ').includes('انت ما بتأمرش صفقاته') &&
  view.linesAr.join(' ').includes('تمويل بناء بس'),
  'absence deferral, bank autonomy and istisna limit declared');

// Real engine: take a qard hasan, the palace pays and the treasury
// receives exactly the principal; the view then names the remaining
// debt and the next due from the same loan.
const palace = findPalaceCube(fresh.cubes);
const eligible = fresh.cubes.filter((c) =>
  isEligibleCollateralCube(fresh.cubes, c, palace?.id ?? null, fresh.camp?.cubeId ?? null)
);
const collateral = eligible.slice(0, 2).map((c) => c.id);
const collateralValue = eligible
  .slice(0, 2)
  .reduce((sum, c) => sum + getCollateralCubeValue(fresh.cubes, c, fresh.prices), 0);
ok(collateralValue >= 200, 'two eligible plots cover a 200 loan', collateralValue);
const taken = executeTakeLoan(fresh, {
  principal: 200,
  termMonths: 3,
  collateralCubeIds: collateral,
});
ok(taken.success &&
  taken.state.gold === fresh.gold + 200 &&
  taken.state.palaceOfPeople.gold === fresh.palaceOfPeople.gold - 200,
  'palace gold funds the loan exactly, nothing minted', taken.errorAr);
const loanView = bankRequestSourceRepaymentView(taken.state);
ok(loanView.activeLoanRemaining === 200 && loanView.activeLoanNextDue === 67 &&
  loanView.activeLoanCollateral === 2 &&
  loanView.linesAr.join(' ').includes('مفيش قرض تاني قبل ما ده يخلص'),
  'active loan remaining, next due and collateral named', loanView);

// A second loan while one stands is refused with the remaining debt.
const second = executeTakeLoan(taken.state, {
  principal: 100,
  termMonths: 3,
  collateralCubeIds: collateral,
});
ok(!second.success && (second.errorAr ?? '').includes('باقي منه 200 ذهب'),
  'second loan refused while one stands', second.errorAr);

// Monthly settlement: treasury short of the whole due pays nothing
// (no partial), the miss is counted and the due is deferred whole;
// offline the same shortfall defers with no miss.
const monthInput = (gold: number, isOffline: boolean) => ({
  cubes: taken.state.cubes,
  gold,
  treasurySilver: taken.state.treasurySilver ?? 0,
  palaceOfPeople: taken.state.palaceOfPeople,
  bankTrust: taken.state.bankTrust,
  bankLoans: taken.state.bankLoans,
  peoplesBank: taken.state.peoplesBank,
  prices: taken.state.prices,
  dailyBought: {},
  dailySold: {},
  totalMonths: taken.state.totalMonths + 1,
  day: taken.state.day,
  lastBankNetWorthWarnMonth: 0,
  isOffline,
});
const missed = processBankMonth(monthInput(50, false));
const missedLoan = missed.bankLoans.find((l) => l.status === 'active');
ok(missed.gold === 50 && missedLoan?.paidSoFar === 0 &&
  missedLoan?.missedCount === 1 && missedLoan?.deferredDue === 67 &&
  missed.bankTrust === taken.state.bankTrust - 5,
  'short treasury misses whole: no partial payment, trust -5', missedLoan);
const deferred = processBankMonth(monthInput(50, true));
const deferredLoan = deferred.bankLoans.find((l) => l.status === 'active');
ok(deferred.gold === 50 && deferredLoan?.missedCount === 0 &&
  deferredLoan?.deferredDue === 67 &&
  deferred.bankTrust === taken.state.bankTrust,
  'absence defers whole with no miss and no trust loss', deferredLoan);
const paid = processBankMonth(monthInput(500, false));
const paidLoan = paid.bankLoans.find((l) => l.status === 'active');
ok(paid.gold === 500 - 67 && paidLoan?.paidSoFar === 67 &&
  paid.palaceOfPeople.gold === taken.state.palaceOfPeople.gold + 67,
  'funded month pays the installment back to the palace exactly', paidLoan);

// Istisna' active contract is named with its owed and next due.
const withIstisna = {
  ...fresh,
  constructionIstisna: {
    ...fresh.constructionIstisna,
    status: 'active',
    principal: 400,
    margin: 16,
    repayable: 416,
    paidSoFar: 100,
    deferredDue: 0,
    monthsElapsed: 1,
  },
} as unknown as GameState;
const istView = bankRequestSourceRepaymentView(withIstisna);
ok(istView.istisnaStatus === 'active' && istView.istisnaOwed === 316 &&
  istView.istisnaNextDue === 70 &&
  istView.linesAr.join(' ').includes('ثمنه ثابت ما يزيدش بالتأخير أبدًا'),
  'istisna owed, next due and fixed price named', istView);

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = bankRequestSourceRepaymentView(sim);
ok(sim.population === sim.citizens.length && simView.linesAr.length === 6 &&
  simView.palaceGold === Math.floor(sim.palaceOfPeople.gold),
  '60 ticks keep population === citizens and the view truthful',
  { population: sim.population, citizens: sim.citizens.length });

// Wiring: overlay reads the one view; net worth is floored like the
// view declares; the missed count is numeric past the 3 pips.
const overlay = readFileSync(new URL('../src/components/BankOverlay.tsx', import.meta.url), 'utf8');
ok(overlay.includes('bankRequestSourceRepaymentView(state)') &&
  overlay.includes('bankView.titleAr') && overlay.includes('bankView.linesAr.map'),
  'bank overlay reads the one view');
ok(overlay.includes('{Math.floor(bankNetWorth)} ذهب') &&
  overlay.includes('أقساط فاتت ({activeLoan.missedCount})'),
  'net worth floored and missed count numeric');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3332 bank request/source/repayment: all ok');
