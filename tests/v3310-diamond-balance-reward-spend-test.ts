// V3.313 — diamond balance / reward / spending honesty: the one
// player view derives from the same cleaning the save boundary uses
// and declares the real reward sources, the waiting invite/alliance
// rewards, persistence, and that no spending path exists today
// (packages free in testing, claim charge 0). No numbers or diamond
// logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { diamondBalanceView } from '../src/game/diamondBalance';
import { cleanDiamondCredit, MAX_DIAMOND_CREDIT } from '../src/game/cleanAmounts';
import {
  TESTING_FREE,
  THEME_PACKAGES,
  claimPackage,
  getClaimChargeDiamonds,
  DEFAULT_VISUAL_SELECTION,
} from '../src/game/themePackages';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.313 (${GAME_VERSION})`);

// Balance: shown even at zero, cleaned exactly like the save boundary.
const zero = diamondBalanceView(undefined);
ok(zero.balance === 0 && zero.linesAr[0].includes('صفر ماسة'), 'zero balance shown, not hidden');
const seven = diamondBalanceView(7);
ok(seven.balance === 7 && seven.linesAr[0].includes('رصيدك المسجّل: 7 ماسة'), 'recorded balance shown');
for (const forged of [-3, 2.5, '9', Number.NaN, Number.POSITIVE_INFINITY]) {
  ok(diamondBalanceView(forged).balance === 0, `forged ${String(forged)} cleans to zero`);
}
ok(diamondBalanceView(MAX_DIAMOND_CREDIT + 5).balance === MAX_DIAMOND_CREDIT, 'absurd balance capped');
ok(cleanDiamondCredit(7) === 7, 'cleaning itself unchanged');

// Reward sources and waiting rewards, exactly as the engine runs them.
const text = seven.linesAr.join(' ').replace(/\s+/g, ' ');
ok(text.includes('الماس رصيد منحة مسجّل، مش عملة قابلة للصرف دلوقتي'), 'recorded, not spendable, declared');
ok(text.includes('بيتضاف لما تضغط «استلم الجائزة» بنفسك'), 'manual claim only declared');
ok(text.includes('جمع 50000 مورد ودخول 18 يوم في الشهر = 2 ماس'), 'monthly diamond reward declared');
ok(text.includes('تجارة مع 250 لاعب في الشهر = 3 ماس'), 'trade diamond reward declared');
ok(text.includes('استثمار 2000 ذهب في شعبك = 1 ماس'), 'invest diamond reward declared');
ok(text.includes('منحة إدارية أو كود ترويجي بالماس'), 'recorded grant source declared');
ok(text.includes('كود صديق جديد = 3 ماس بعد تحقق صاحب الكود'), 'invite code waits for verification');
ok(text.includes('صديق يكمل 15 يوم وساعة اللعب = 7 ماس بعد ربط موثوق'), 'invite friend waits for trusted link');
ok(text.includes('تحالف أكثر من 3 لاعبين = 3 ماس ومش بيتحسب من السفارات الثنائية'), 'alliance reward not counted from embassies');
ok(text.includes('بيتحفظ مع مملكتك وبيفضل بعد ما تقفل وتفتح'), 'persistence declared');
ok(text.includes('غيابك لا بيزوّده ولا بينقصه'), 'absence neither mints nor burns');

// Spending: none exists; packages are free and claim charges 0.
ok(seven.spendable === false, 'not spendable');
ok(seven.packagesFreeNow === TESTING_FREE, 'free-testing state derived, not restated');
ok(text.includes('حزم المظهر في المتجر ده مجانية طول فترة التجربة'), 'free packages declared');
ok(text.includes('بيخصم صفر ماس من رصيدك'), 'zero charge declared');
ok(text.includes('مفيش شراء ماس بفلوس'), 'no buying diamonds declared');
ok(text.includes('ولا تحويله لذهب أو عملات ملكية'), 'no conversion declared');
ok(text.includes('ولا دفع بيه في السوق أو البورصة'), 'no market/bourse payment declared');
ok(getClaimChargeDiamonds(THEME_PACKAGES.pharaonic) === 0, 'claim charge really 0');
const claimed = claimPackage(DEFAULT_VISUAL_SELECTION, 'pharaonic');
ok(claimed.ownedPackages.includes('pharaonic'), 'package claim records ownership without diamonds');

// Engine facts behind the view are unchanged.
const openGoals = readFileSync(new URL('../src/game/openGoals.ts', import.meta.url), 'utf8');
ok(openGoals.includes('reward.diamonds += 2') && openGoals.includes('reward.diamonds += 3')
  && openGoals.includes('reward.diamonds += 1'), 'goal diamond amounts unchanged in engine');
const gameState = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
ok(gameState.includes('adminDiamondCredit: (next.adminDiamondCredit ?? 0) + reward.diamonds'),
  'claim credits the recorded balance');
ok(!/adminDiamondCredit[^\n]*-/.test(gameState), 'no diamond deduction path in gameState');
const admin = readFileSync(new URL('../src/game/adminConsole.ts', import.meta.url), 'utf8');
ok(admin.includes("if ((rw.kind === 'diamonds' || rw.kind === 'referral') && rw.diamonds) diamondCredit += rw.diamonds;"),
  'recorded grant credits the balance');

// The one view is what the player actually reads, balance always visible.
const store = readFileSync(new URL('../src/components/DesignsStoreOverlay.tsx', import.meta.url), 'utf8');
ok(store.includes('diamondBalanceView(state.adminDiamondCredit).linesAr'), 'store card reads the one view');
ok(store.includes('الماس — رصيد وجائزة وصرف'), 'card titled balance/reward/spending');
ok(!store.includes('(state.adminDiamondCredit ?? 0) > 0'), 'balance no longer hidden at zero');

console.log(`v3310 diamond balance reward spend: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
