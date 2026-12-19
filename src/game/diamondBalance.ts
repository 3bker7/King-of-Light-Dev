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
    balance > 0 ? `عندك ${balance} ماسة.` : 'عندك صفر ماسة.',
    'الماس جائزة بس، مش عملة صرف دلوقتي.',
    'بييجي من جوائز نادرة بس.',
    'بيتضاف لما تضغط «استلم الجائزة» بنفسك.',
    'جمع 50000 ودخول 18 يوم: 2 ماس عند الاستلام.',
    'تجارة 250 لاعب بالشهر: 3 ماس عند الاستلام.',
    'استثمار 2000 ذهب: ماسة عند الاستلام.',
    'منحة أو كود بالماس بيوصلك لما تستلمه.',
    'جوائز الدعوة لسه مش شغالة دلوقتي.',
    'مش بتتضاف لوحدها أبدًا.',
    'كود صديق جديد = 3 ماس بعد التأكد.',
    'صديق يكمل 15 يوم وساعة لعب = 7 ماس.',
    'تحالف أكثر من 3 لاعبين = 3 ماس.',
    'مش بيتحسب من السفارات الثنائية.',
    'رصيدك محفوظ مع مملكتك بعد القفل والفتح.',
    'غيابك لا بيزوّده ولا بينقصه.',
    ...(TESTING_FREE
      ? [
          'مفيش صرف للماس دلوقتي أصلًا.',
          'حزم المظهر في المتجر ده مجانية طول فترة التجربة.',
          'أخذ الحزمة بيخصم صفر ماس من رصيدك.',
        ]
      : [
          'مفيش طريقة خصم للماس دلوقتي.',
          'أخذ حزمة مش بيخصم من رصيدك.',
        ]),
    'مفيش شراء ماس بفلوس.',
    'ولا تحويله لذهب أو عملات ملكية.',
    'ولا إرساله للاعب تاني.',
    'ولا دفع بيه في السوق أو البورصة.',
    'المتجر ده بيت حزم المظهر بس.',
  ];
  return { balance, spendable: false, packagesFreeNow: TESTING_FREE, linesAr };
}
