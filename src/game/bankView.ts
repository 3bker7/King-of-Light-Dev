import {
  BANK_RESERVE_FLOOR,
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
  const bankNetWorth = Math.floor(
    computePeoplesBankNetWorth(
      state.peoplesBank,
      state.cubes,
      state.prices,
      state.totalMonths
    )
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
    loan
      ? `الطلب: عندك قرض حسن قائم واحد من قصر الشعب، باقي منه ${loanRemaining} ذهب ومرهون له ${loan.collateralCubeIds.length} أرض — مفيش قرض تاني قبل ما ده يخلص. أكبر قرض بثقتك ${trust}٪ هو ${maxLoan} ذهب، وأقل قرض ${MIN_LOAN} ذهب، والمدة ${LOAN_TERMS.join(' أو ')} شهر.`
      : `الطلب: قرض حسن واحد قائم بس في المرة، من ${MIN_LOAN} لـ${maxLoan} ذهب بثقة قصر الشعب ${trust}٪، على ${LOAN_TERMS.join(' أو ')} شهر، ولازم ترهن أرض ملكك قيمتها قد القرض على الأقل — قيمتها في الاختيار أرض ومبنى مع بعض.`,
    `المصدر: ذهب قصر الشعب نفسه، وعنده دلوقتي ${palaceGold} ذهب — مش بنك الشعب ومش ذهب من العدم، فلو ذهب القصر أقل من القرض الطلب بيترفض أو يتقلّل. الاستصناع مصدره بنك الشعب فوق احتياطيه ${BANK_RESERVE_FLOOR} ذهب، وعنده ${bankGold} ذهب.`,
    loan
      ? `السداد: ترد أصل القرض بس من غير أي زيادة أبدًا، والقسط القادم ${loanNextDue} ذهب بيُخصم لوحده كل شهر من ذهب الخزينة بس — كامل أو يفوت كله، مفيش دفع جزئي، والمؤجل بيتراكم على القسط اللي بعده. دفع الكل بدري بيرجّع الرهن ويرفع الثقة ${TRUST_DELTA_REPAID}.`
      : `السداد: ترد أصل القرض بس من غير أي زيادة أبدًا، والقسط بيُخصم لوحده كل شهر من ذهب الخزينة بس — كامل أو يفوت كله، مفيش دفع جزئي، والمؤجل بيتراكم على القسط اللي بعده. دفع الكل بدري بيرجّع الرهن ويرفع الثقة ${TRUST_DELTA_REPAID}.`,
    `التعثر: فوتة واحدة تنقّص الثقة ${Math.abs(TRUST_DELTA_MISSED)}، و${MISSES_TO_DEFAULT} فوتات تبيع الأرض المرهونة لبنك الشعب بنفس قيمة الأرض والمبنى اللي اتحسبت في الرهن — بسعر يوم البيع، فلو قيمة المبنى نزلت ممكن يفضل عجز — وبقدر الدين بس، والفائض يفضل في خزنتك وأي عجز يتحمله قصر الشعب، والثقة تنقص ${Math.abs(TRUST_DELTA_DEFAULT)} مرة واحدة. لو ذهب البنك ما كفاش قيمة أرض ومبناها، العقد يفضل قائم ويعيد المحاولة الشهر اللي بعده، وفي غيابك القسط يتأجل بس من غير فوتة ولا بيع.`,
    ist.status === 'active' || ist.status === 'frozen'
      ? `الاستصناع: ${istStatusAr} من بنك الشعب، باقي ${istOwed} ذهب وقسطه القادم ${istNextDue} ذهب، وثمنه ثابت ما يزيدش بالتأخير أبدًا. هو تمويل بناء بس — مش أرض ومش نقد في إيدك — وبتدفع ${ISTISNA_SELF_CONTRIBUTION_PERCENT}٪ من التكلفة من مالك الأول، وأي تمويل أصله فوق ${ISTISNA_COLLATERAL_THRESHOLD_GOLD} ذهب يرهن أصل قائم.`
      : `الاستصناع: ${istStatusAr}، وأكتر ما البنك يقدر يستصنعه دلوقتي ${istPotential} ذهب والمتاح فعلًا ${istCapacity} ذهب، وربحه المعلن ${marginPct}٪ من تكلفة البناء وثمنه ثابت ما يزيدش بالتأخير أبدًا. هو تمويل بناء بس — مش أرض ومش نقد في إيدك — وبتدفع ${ISTISNA_SELF_CONTRIBUTION_PERCENT}٪ من التكلفة من مالك الأول، وأي تمويل أصله فوق ${ISTISNA_COLLATERAL_THRESHOLD_GOLD} ذهب يرهن أصل قائم.`,
    `بنك الشعب لوحده: ثروته ${bankNetWorth} ذهب، وبيتداول في البورصة كل شهر من نفسه قصاد قصر الشعب — يشتري الرخيص ويبيع الغالي — وانت ما بتأمرش صفقاته. عنده ${bankCubes.length} أرض بسعر استرداد ${bankLandsAsk} ذهب، وسعر الاسترداد بينزل من ١٫٢ ضعف قيمة الأرض والمبنى لقيمتها خلال 12 شهر، والاسترداد من بطاقة الأرض نفسها.`,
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
