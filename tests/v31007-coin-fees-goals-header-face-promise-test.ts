// V3.1007 — diamonds/King's Coin + monthly/login claims
// re-verified by execution: diamonds unspendable; coin has no
// independent movement ledger, no market/bourse payment, no
// conversion to gold in hand; monthly completion only readies,
// the press pays a grant at zero treasury cost; login recorded
// locally. Face defects: the coin intro card advertised
// «رسوم السوق والبورصة صفر» beside the coin, implying coin
// use there; the build coin toggle said coins «تُحرق من
// الاحتياطي»; the goals tab headers named monthly/daily goals
// with no press/grant/local declaration beside them. No
// economy numbers changed.
import { readFileSync } from 'node:fs';
import { diamondBalanceView } from '../src/game/diamondBalance';
import {
  createKingsCoinState,
  kingsCoinFundingView,
} from '../src/game/kingsCoin';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import {
  createOpenGoalsState,
  recordOpenGoalEvent,
  claimOpenGoalReward,
  openGoalPeriodKeys,
  openGoalRewardCostSilver,
  monthlyRewardsView,
  loginDayHourView,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

// Diamonds execution/face: unspendable, declared.
const diamonds = diamondBalanceView(5);
check('diamonds not spendable, declared',
  diamonds.spendable === false &&
    diamonds.linesAr.some((l) => l.includes('مفيش صرف للماس دلوقتي أصلًا')) &&
    diamonds.linesAr.some((l) => l.includes('ولا دفع بيه في السوق أو البورصة')) &&
    diamonds.linesAr.every(segmentsUnder12));

// Coin execution/face: no ledger, no market payment, no gold.
const coin = {
  ...createKingsCoinState(),
  unlocked: true, coinCents: 10000, reserveSilver: 100000,
};
const funding = kingsCoinFundingView(coin);
check('coin face declares no ledger, no market payment, no gold conversion',
  funding.linesAr.includes('مفيش دفتر حركات مستقل للعملة دلوقتي.') &&
    funding.linesAr.includes('مش وسيلة دفع في السوق أو البورصة دلوقتي.') &&
    funding.linesAr.includes('لا ماس ولا زخارف، ولا بتتحول لذهب في إيدك.'),
  funding.linesAr.join(' | '));

// Face defect: coin intro card must not advertise market fees.
const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'kings_coin');
check('coin intro card has no market/bourse fee promise',
  !!card && !card.benefitAr.includes('رسوم السوق') &&
    !card.benefitAr.includes('البورصة') &&
    card.benefitAr.includes('الصرف بالبناء') &&
    card.helpAr.includes('ليست وسيلة دفع في السوق أو البورصة') &&
    segmentsUnder12(card.benefitAr) && segmentsUnder12(card.helpAr),
  card ? `${card.benefitAr} | ${card.helpAr}` : 'missing card');

// Face defect: build toggle names what burns and what pays.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
check('build coin toggle declares coins burn, gold from reserve',
  !dock.includes('تُحرق من الاحتياطي') &&
    dock.includes('تتحرق والذهب من الاحتياطي'));

// Monthly execution: completion readies only, press pays grant.
const now = Date.now();
const keys = openGoalPeriodKeys(now);
const loginDays = Array.from({ length: 22 }, (_, i) =>
  `${keys.monthKey}-${String(i + 1).padStart(2, '0')}`);
if (!loginDays.includes(keys.dayKey)) loginDays[21] = keys.dayKey;
const before = {
  ...createOpenGoalsState(),
  dayKey: keys.dayKey, weekKey: keys.weekKey, monthKey: keys.monthKey,
  collectedMonth: 35000, loginDaysMonth: loginDays,
  lastGoalMs: now, accountCreatedMs: now - 86400000,
};
const recorded = recordOpenGoalEvent(before, { employed: 0 }, now);
check('monthly completion pays nothing, only readies',
  recorded.reward.coins === 0 && recorded.reward.goldPerCitizen === 0 &&
    recorded.goals.ready.includes(`collect-month35:${keys.monthKey}`));
const pressed = claimOpenGoalReward(
  recorded.goals, `collect-month35:${keys.monthKey}`, now);
check('monthly press pays grant at zero treasury cost',
  pressed.status === 'paid' && pressed.reward.coins === 5 &&
    pressed.reward.goldPerCitizen === 45 &&
    openGoalRewardCostSilver(pressed.reward, 36, 1000) === 0);
const monthly = monthlyRewardsView(recorded.goals, 0, now);
check('monthly face declares manual claim, grant, local login',
  monthly.linesAr.includes('الإكمال لوحده مش بيصرف.') &&
    monthly.linesAr.includes('المنحة مش بتتخصم من الخزينة.') &&
    monthly.linesAr.includes('تسجيل أيام الدخول على جهازك بس.') &&
    monthly.linesAr.includes('مش تأكيد رسمي لحضورك.') &&
    monthly.linesAr.every(segmentsUnder12),
  monthly.linesAr.join(' | '));

// Login execution/face: local record, no official proof.
const fresh = recordOpenGoalEvent(undefined, { employed: 0 }, now);
const login = loginDayHourView(fresh.goals, 30 * 60000, now);
check('login recorded locally, declared no official proof',
  fresh.goals.loginDaysMonth.includes(keys.dayKey) &&
    login.linesAr.includes('التسجيل على جهازك بس.') &&
    login.linesAr.includes('مش تأكيد رسمي لحضورك.') &&
    login.linesAr.every(segmentsUnder12),
  login.linesAr.join(' | '));

// Face defect: goals tab headers declare press/grant/local.
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
check('monthly tab header declares press claim and grant',
  objectives.includes('أهداف الشهر — الاستلام بضغطك، منحة.') &&
    !objectives.includes("{tab === 'monthly' && 'أهداف الشهر.'}"));
check('daily tab header declares local login/hour record',
  objectives.includes('أهداف اليوم — الدخول والساعة تسجيل على جهازك.') &&
    !objectives.includes('ساعة اللعب اختيارية.'));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1007', !!ver && Number(ver[1]) >= 1007, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
