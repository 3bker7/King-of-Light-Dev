// V3.310 — diamonds: balance / reward / spending honesty.
//
// What actually exists today, and nothing more:
//  * `adminDiamondCredit` is a recorded grant balance. It is credited
//    only when a diamond goal reward is claimed by pressing
//    «استلم الجائزة» (openGoals -> gameState) or when a recorded
//    admin/promo diamond grant is claimed (adminConsole). It persists
//    in the save and survives reload (V3.281); absence neither mints
//    nor burns it, and a forged save value is cleaned at the trust
//    boundary (cleanDiamondCredit).
//  * There is NO spending path: no wallet deduction anywhere, theme
//    packages are free while TESTING_FREE (claim charge is 0), and
//    diamonds cannot be bought, converted to gold/coins, transferred
//    to another player, or used to pay in the market or bourse.
// This view is the one player-facing derivation of those facts; the
// diamond store card reads it instead of restating fragments.
import { cleanDiamondCredit } from './cleanAmounts';
import { TESTING_FREE } from './themePackages';

export interface DiamondBalanceView {
  /** Recorded balance after trust-boundary cleaning (never forged). */
  balance: number;
  /** Always false today: no deduction mechanism exists. */
  spendable: false;
  /** Packages currently claim for free (TESTING_FREE), charge 0. */
  packagesFreeNow: boolean;
  linesAr: string[];
}

export function diamondBalanceView(rawBalance: unknown): DiamondBalanceView {
  const balance = cleanDiamondCredit(rawBalance);
  const linesAr = [
    balance > 0
      ? `رصيدك المسجّل: ${balance} ماسة. الماس رصيد منحة مسجّل، مش عملة قابلة للصرف دلوقتي.`
      : 'رصيدك المسجّل: صفر ماسة. الماس رصيد منحة مسجّل، مش عملة قابلة للصرف دلوقتي.',
    'بييجي من جوائز نادرة بس، وبيتضاف لما تضغط «استلم الجائزة» بنفسك: جمع 50000 مورد ودخول 18 يوم في الشهر = 2 ماس، تجارة مع 250 لاعب في الشهر = 3 ماس، استثمار 2000 ذهب في شعبك = 1 ماس. ومنحة إدارية أو كود ترويجي بالماس بتتسجل في رصيدك لما تستلمها.',
    'جوائز الدعوة والتحالف لسه مستنية تحقق موثوق، فمش بتتضاف تلقائيًا دلوقتي: كود صديق جديد = 3 ماس بعد تحقق صاحب الكود، صديق يكمل 15 يوم وساعة اللعب = 7 ماس بعد ربط موثوق، وتحالف أكثر من 3 لاعبين = 3 ماس ومش بيتحسب من السفارات الثنائية.',
    'رصيدك بيتحفظ مع مملكتك وبيفضل بعد ما تقفل وتفتح، وغيابك لا بيزوّده ولا بينقصه.',
    TESTING_FREE
      ? 'الصرف: مفيش صرف للماس دلوقتي أصلًا — حزم المظهر في المتجر ده مجانية طول فترة التجربة، وأخذ الحزمة بيخصم صفر ماس من رصيدك.'
      : 'الصرف: مفيش آلية خصم للماس دلوقتي، فأخذ حزمة مظهر مش بيخصم من رصيدك.',
    'ومفيش شراء ماس بفلوس، ولا تحويله لذهب أو عملات ملكية، ولا إرساله للاعب تاني، ولا دفع بيه في السوق أو البورصة. متجر الماس ده بيت حزم المظهر والتصاميم، مش مكان تبديل عملة.',
  ];
  return { balance, spendable: false, packagesFreeNow: TESTING_FREE, linesAr };
}
