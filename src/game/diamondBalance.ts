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
import { diamondsCountAr } from './countNounAr';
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
  // V3.1278 owner: too much talk. Quick summary only; reward
  // amounts live in goals, referral details in Settings.
  const linesAr = [
    balance > 0 ? `عندك ${diamondsCountAr(balance)}.` : 'عندك صفر ماسة.',
    'الماس جائزة بس، مفيش صرف دلوقتي.',
    'بييجي من جوائز نادرة ومنح عند الاستلام.',
    'بيتضاف بضغط «استلم الجائزة» بس.',
    'مفيش شراء أو تحويل أو دفع بالماس.',
    TESTING_FREE
      ? 'حزم المظهر مجانية طول التجربة، صفر خصم.'
      : 'أخذ حزمة مش بيخصم من رصيدك.',
    'تفاصيل الدعوة في الإعدادات.',
  ];
  return { balance, spendable: false, packagesFreeNow: TESTING_FREE, linesAr };
}
