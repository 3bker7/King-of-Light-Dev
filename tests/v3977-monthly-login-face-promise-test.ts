// V3.977 — monthly goals + daily login/hour claims re-verified
// by execution: completing a monthly goal only readies it, the
// press pays as a game grant with zero treasury cost; login days
// and play minutes are recorded locally on the device, not
// server presence or interaction proof. Face defects: the
// monthly view called login days «أيام حقيقية» with no local /
// no-server declaration beside them, and the advisor goal lines
// listed monthly/login rewards with no grant / local declaration.
// No economy numbers changed.
import {
  createOpenGoalsState,
  recordOpenGoalEvent,
  claimOpenGoalReward,
  openGoalPeriodKeys,
  openGoalRewardCostSilver,
  monthlyRewardsView,
  loginDayHourView,
  openGoalLines,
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
const now = Date.now();
const keys = openGoalPeriodKeys(now);

// Monthly execution: completion readies only, press pays, grant.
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
check('monthly completion pays nothing by itself',
  recorded.reward.coins === 0 && recorded.reward.goldPerCitizen === 0 &&
    recorded.reward.diamonds === 0);
check('monthly completion only readies the goal',
  recorded.goals.ready.includes(`collect-month35:${keys.monthKey}`) &&
    !recorded.goals.claimed.includes(`collect-month35:${keys.monthKey}`));
const pressed = claimOpenGoalReward(
  recorded.goals, `collect-month35:${keys.monthKey}`, now);
check('monthly press pays the exact grant',
  pressed.status === 'paid' && pressed.reward.coins === 5 &&
    pressed.reward.goldPerCitizen === 45);
check('monthly grant treasury cost is exactly zero',
  openGoalRewardCostSilver(pressed.reward, 36, 1000) === 0);
const monthly = monthlyRewardsView(recorded.goals, 0, now);
check('monthly face declares manual claim and grant',
  monthly.linesAr.includes('الإكمال لوحده مش بيصرف.') &&
    monthly.linesAr.includes('اضغط «استلم الجائزة» بنفسك.') &&
    monthly.linesAr.includes('المنحة مش بتتخصم من الخزينة.'),
  monthly.linesAr.join(' | '));
check('monthly face declares login days local, no server proof',
  monthly.linesAr.includes('تسجيل أيام الدخول على جهازك بس.') &&
    monthly.linesAr.includes('مش تأكيد رسمي لحضورك.'),
  monthly.linesAr.join(' | '));
check('monthly lines under 12 words',
  monthly.linesAr.every(segmentsUnder12),
  monthly.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

// Login/hour execution: recorded locally, minutes from the event.
const fresh = recordOpenGoalEvent(undefined, { employed: 0 }, now);
check('login day recorded locally on the event',
  fresh.goals.loginDaysMonth.includes(keys.dayKey) &&
    fresh.goals.ready.includes(`login:${keys.dayKey}`) &&
    fresh.reward.silverPerCitizen === 0);
const login = loginDayHourView(fresh.goals, 30 * 60000, now);
check('login face declares local, no server or interaction proof',
  login.linesAr.includes('التسجيل على جهازك بس.') &&
    login.linesAr.includes('مش تأكيد رسمي لحضورك.') &&
    login.linesAr.includes('الدقائق واللعبة شغالة بس.') &&
    login.linesAr.includes('مش تأكيد إنك بتتفاعل بنفسك.'),
  login.linesAr.join(' | '));
check('login lines under 12 words',
  login.linesAr.every(segmentsUnder12),
  login.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

// Advisor goal lines: same declarations beside the rewards.
const advisor = openGoalLines(recorded.goals, 0);
check('advisor lines declare manual claim press',
  advisor.includes('الإكمال لوحده مش بيصرف.') &&
    advisor.includes('اضغط «استلم الجائزة» بنفسك.'),
  advisor.join(' | '));
check('advisor lines declare grant without treasury deduction',
  advisor.includes('منحة الهدف مش بتتخصم من الخزينة.'),
  advisor.join(' | '));
check('advisor lines declare login local, no server proof',
  advisor.includes('تسجيل الدخول والساعة على جهازك بس.') &&
    advisor.includes('مش تأكيد رسمي لحضورك أو تفاعلك.'),
  advisor.join(' | '));
check('advisor lines under 12 words',
  advisor.every(segmentsUnder12),
  advisor.filter((l) => !segmentsUnder12(l)).join(' | '));

check('version at least V3.977', /^V3\.(\d+)$/.test(GAME_VERSION) && Number(GAME_VERSION.slice(3)) >= 977, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3977 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
