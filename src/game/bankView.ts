import {
  BANK_RESERVE_FLOOR,
  BUYBACK_START_MULT,
  computePeoplesBankNetWorth,
  getBankCubeAskPrice,
  getMaxLoan,
  getScheduledInstallment,
  LOAN_TERMS,
  MIN_LOAN,
  MISSES_TO_DEFAULT,
  TRUST_DELTA_DEFAULT,
  TRUST_DELTA_MISSED,
  TRUST_DELTA_REPAID,
  type LoanTermMonths,
} from './bank';
import {
  computeIstisnaCapacity,
  computeIstisnaMarginRate,
  computeIstisnaPotentialCapacity,
  istisnaOutstanding,
} from './construction';
import {
  ISTISNA_COLLATERAL_THRESHOLD_GOLD,
  ISTISNA_SELF_CONTRIBUTION_PERCENT,
  ISTISNA_TERM_MONTHS,
} from './constants';
import {
  formatGoldAmountAr,
  formatSilverAr,
  roundToCopperStep,
  treasuryExactGold,
} from './silver';
import { countedVerbAr, landsCountAr, monthsCountAr } from './countNounAr';
import type { GameState } from './types';

// ── V3.332 bank request/source/repayment honesty ───────────────────
// One view over the same sources the bank overlay reads: the palace
// qard hasan (trust, max, the one active loan, its next due), the
// People's Bank istisna' (status, capacity, owed, next due), and the
// People's Bank itself (net worth, bank-held land and its buyback
// ask). It declares the limits the numbers alone hide: the loan's
// source is the palace's actual gold, never the bank and never
// minted; the monthly installment is taken whole from treasury gold
// or missed whole (no partial payment); three misses sell pledged
// land at the same land-plus-building value the collateral picker
// counted (V3.357; sale-day prices, so a fallen value can still
// leave a shortfall) — only as much as the debt needs, the surplus
// stays with the king and any shortfall is the palace's;
// absence defers with no miss and no sale. The bank's bourse trades
// are its own monthly acts against the palace; the player cannot
// order them. No numbers changed.
export interface BankRequestSourceRepaymentView {
  titleAr: string;
  linesAr: string[];
  trust: number;
  maxLoan: number;
  palaceGold: number;
  bankGold: number;
  activeLoanRemaining: number;
  activeLoanNextDue: number;
  activeLoanMissed: number;
  activeLoanCollateral: number;
  istisnaStatus: GameState['constructionIstisna']['status'];
  istisnaOwed: number;
  istisnaNextDue: number;
  istisnaCapacity: number;
  istisnaPotential: number;
  bankNetWorth: number;
  bankLands: number;
  bankLandsAsk: number;
}

export function bankRequestSourceRepaymentView(
  state: GameState
): BankRequestSourceRepaymentView {
  const trust = Math.max(0, Math.min(100, Math.floor(state.bankTrust)));
  const maxLoan = getMaxLoan(trust);
  const palaceGold = Math.max(0, Math.floor(state.palaceOfPeople.gold));
  const bankGold = Math.max(0, Math.floor(state.peoplesBank.gold));
  const loan = state.bankLoans.find((l) => l.status === 'active') ?? null;
  const loanRemaining = loan
    ? Math.max(0, loan.repayable - loan.paidSoFar)
    : 0;
  const loanNextDue = loan
    ? Math.min(
        loanRemaining,
        loan.deferredDue +
          getScheduledInstallment(
            loan.repayable,
            loan.termMonths as LoanTermMonths,
            loan.monthsElapsed,
            loan.paidSoFar
          )
      )
    : 0;
  const ist = state.constructionIstisna;
  const istOwed = istisnaOutstanding(ist);
  const istNextDue =
    ist.status === 'active' || ist.status === 'frozen'
      ? Math.min(
          istOwed,
          ist.deferredDue +
            getScheduledInstallment(
              ist.repayable,
              ISTISNA_TERM_MONTHS as LoanTermMonths,
              ist.monthsElapsed,
              ist.paidSoFar
            )
        )
      : 0;
  const istCapacity = computeIstisnaCapacity(state);
  const istPotential = computeIstisnaPotentialCapacity(
    state.peoplesBank.gold,
    state.lastMonthStats
  );
  const marginPct = (computeIstisnaMarginRate(state.inflationIndex) * 100)
    .toFixed(1)
    .replace(/\.0$/, '');
  const bankCubes = state.cubes.filter((c) => c.owner === 'bank');
  const bankLandsAsk = bankCubes.reduce(
    (sum, c) => sum + getBankCubeAskPrice(state.cubes, c, state.totalMonths, state.prices),
    0
  );
  const bankNetWorth = computePeoplesBankNetWorth(
    state.peoplesBank,
    state.cubes,
    state.prices,
    state.totalMonths
  );
  const istStatusAr =
    ist.status === 'none'
      ? 'مش مفعّل'
      : ist.status === 'ready'
        ? 'جاهز'
        : ist.status === 'active'
          ? 'عقد قائم'
          : ist.status === 'frozen'
            ? 'موقوف لتعثر الدفع'
            : 'اتدفع كله';
  const linesAr: string[] = [
    ...(loan
      ? [
          `قرض قائم: باقي ${loanRemaining} ذهب`,
          `${countedVerbAr(loan.collateralCubeIds.length, 'مرهونة', 'مرهونتان', 'مرهونة')} له ${landsCountAr(loan.collateralCubeIds.length)}`,
          'مفيش قرض تاني قبل ما يخلص',
        ]
      : ['قرض حسن واحد بس في المرة']),
    `من ${MIN_LOAN} ذهب لـ${maxLoan} ذهب`,
    `ثقة قصر الشعب ${trust}٪`,
    // V3.1869: each term names its months.
    `المدة ${LOAN_TERMS.map(monthsCountAr).join(' أو ')}`,
    'الرهن أرض ومبنى مع بعض',
    `ذهب قصر الشعب ${formatGoldAmountAr(treasuryExactGold(state.palaceOfPeople.gold, state.palaceOfPeople.silver))}`,
    'القرض من القصر، مش البنك',
    'مش بنك الشعب ومش ذهب من العدم',
    'ذهب القصر أقل؟ يترفض أو يتقلّل',
    `احتياطي بنك الشعب ${BANK_RESERVE_FLOOR} ذهب`,
    `ذهب بنك الشعب ${formatGoldAmountAr(treasuryExactGold(state.peoplesBank.gold, state.peoplesBank.silver))}`,
    'السداد أصل بس، من غير زيادة',
    ...(loan ? [`القسط القادم ${loanNextDue} ذهب`] : []),
    'يُخصم شهريًا من الخزينة',
    'كامل أو يفوت كله، مفيش دفع جزئي',
    'المؤجل يتراكم على اللي بعده',
    `الدفع بدري يرفع الثقة ${TRUST_DELTA_REPAID}٪`,
    `فوتة تنقّص الثقة ${Math.abs(TRUST_DELTA_MISSED)}٪`,
    `${MISSES_TO_DEFAULT} فوتات: بيع الرهن للبنك`,
    'بنفس قيمة الأرض والمبنى اللي اتحسبت في الرهن',
    'البيع بقدر الدين بس',
    'الفائض لك، العجز على القصر',
    `الثقة تنقص ${Math.abs(TRUST_DELTA_DEFAULT)}٪`,
    'ذهب البنك ناقص؟ يعيد المحاولة',
    'في غيابك القسط يتأجل بس من غير فوتة ولا بيع',
    `الاستصناع: ${istStatusAr}`,
    ...(ist.status === 'active' || ist.status === 'frozen'
      ? [`باقي ${formatGoldAmountAr(istOwed)}`, `القسط القادم ${formatGoldAmountAr(istNextDue)}`]
      : [`يقدر يستصنع ${istPotential} ذهب`, `المتاح فعلًا ${istCapacity} ذهب`, `ربحه المعلن ${marginPct}٪`]),
    'ثمنه ثابت، ما يزيدش بالتأخير',
    'تمويل بناء بس، مش نقد',
    `تدفع ${ISTISNA_SELF_CONTRIBUTION_PERCENT}٪ من مالك الأول`,
    `فوق ${ISTISNA_COLLATERAL_THRESHOLD_GOLD} ذهب يرهن أصل`,
    `ثروة بنك الشعب ${formatGoldAmountAr(bankNetWorth)}`,
    'بيتداول شهريًا من نفسه',
    'انت ما بتأمرش صفقاته',
    'يشتري الرخيص ويبيع الغالي',
    `عنده ${landsCountAr(bankCubes.length)} للاسترداد`,
    `سعر الاسترداد ${bankLandsAsk} ذهب`,
    `بينزل من ${Math.round(BUYBACK_START_MULT * 100)}٪ من قيمتها لقيمتها`,
    `خلال ${monthsCountAr(12)}، من بطاقة الأرض`,
  ];
  return {
    titleAr: 'البنك — طلب ومصدر وسداد',
    linesAr,
    trust,
    maxLoan,
    palaceGold,
    bankGold,
    activeLoanRemaining: loanRemaining,
    activeLoanNextDue: loanNextDue,
    activeLoanMissed: loan?.missedCount ?? 0,
    activeLoanCollateral: loan?.collateralCubeIds.length ?? 0,
    istisnaStatus: ist.status,
    istisnaOwed: istOwed,
    istisnaNextDue: istNextDue,
    istisnaCapacity: istCapacity,
    istisnaPotential: istPotential,
    bankNetWorth,
    bankLands: bankCubes.length,
    bankLandsAsk,
  };
}

// ── V3.843 bank overlay short lines ────────────────────────────────
// احمد law 2026-12-17: details in full must not reach 12 words.
// The loan-clamp note and the istisna-blocked reason each joined
// their facts into one visual line past 12 words; each fact now
// gets its own short line. No loan/reserve numbers changed.
export function bankLoanClampLinesAr(
  effectivePrincipal: number,
  minLoan: number,
  maxLoan: number,
  bankTrust: number
): string[] {
  return [
    `المبلغ اتظبط لـ${effectivePrincipal} ذهب`,
    `أقل قرض ${minLoan} ذهب`,
    `أكتر قرض دلوقتي ${maxLoan} ذهب`,
    `بثقة قصر الشعب ${bankTrust}٪`,
  ];
}

export function bankIstisnaBlockedLinesAr(
  bankGold: number,
  reserveFloor: number,
  bankSilver = 0
): string[] {
  const gold = Math.max(0, Math.floor(bankGold));
  // V3.1522: bank purse settles in half-silver steps; keep the half.
  const silver = Math.min(99.5, roundToCopperStep(Math.max(0, bankSilver || 0)));
  const neededSilver = (reserveFloor + 1) * 100 - (gold * 100 + silver);
  if (neededSilver <= 0) return [];
  return [
    `ذهب بنك الشعب ${formatSilverAr(gold * 100 + silver)}`,
    `احتياطي البنك ${reserveFloor} ذهب`,
    `محتاج يزيد ${formatSilverAr(neededSilver)} على الأقل`,
    'عشان الاستصناع يتفعّل',
  ];
}
