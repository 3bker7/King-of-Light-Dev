// V3.1042 — monthly/login + registry/housing/skill face
// promises re-verified by execution. Completing a monthly
// goal only readies it; the press pays a game grant at zero
// treasury cost; login recording is on the device, not
// official presence confirmation. Deceased monthsWorked is
// always written 0 and never displayed; housing has no
// guaranteed date; practice skill does not change the
// hiring score. Face defects: the advisor goals list
// (openGoalLines) showed monthly prizes and a bare
// «دخول وساعة لعب = عملة ملكية» equation with no
// claim-press declaration anywhere in the list, and the
// arrival-camp intro card promised housing allocation to
// the first suitable queue request with no
// no-guaranteed-date limit beside it. No economy numbers
// changed, no Firebase publishing.
import { readFileSync, readdirSync } from 'node:fs';
import {
  createOpenGoalsState, recordOpenGoalEvent, claimOpenGoalReward,
  openGoalPeriodKeys, openGoalRewardCostSilver,
  monthlyRewardsView, loginDayHourView, openGoalLines,
} from '../src/game/openGoals';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { housingCapacityView } from '../src/game/housingOffice';
import { jobsSkillUnemploymentView, scoreCitizenForTheme } from '../src/game/laborOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);
const now = Date.now();
const keys = openGoalPeriodKeys(now);

// Monthly execution: completion readies only, press pays grant.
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
  recorded.goals.ready.includes(`collect-month35:${keys.monthKey}`));
const pressed = claimOpenGoalReward(
  recorded.goals, `collect-month35:${keys.monthKey}`, now);
check('monthly press pays grant at zero treasury cost',
  pressed.status === 'paid' && pressed.reward.coins === 5 &&
    pressed.reward.goldPerCitizen === 45 &&
    openGoalRewardCostSilver(pressed.reward, 36, 1000) === 0);

// Monthly/login faces declare press, grant, device recording.
const monthly = monthlyRewardsView(recorded.goals, 0, now);
check('monthly face declares press and grant',
  monthly.linesAr.includes('الإكمال لوحده مش بيصرف.') &&
    monthly.linesAr.includes('اضغط «استلم الجائزة» بنفسك.') &&
    monthly.linesAr.includes('المنحة مش بتتخصم من الخزينة.') &&
    monthly.linesAr.every(segmentsUnder12));
check('monthly face declares login on device, not official',
  monthly.linesAr.includes('تسجيل أيام الدخول على جهازك بس.') &&
    monthly.linesAr.includes('مش تأكيد رسمي لحضورك.'));
const login = loginDayHourView(recorded.goals, 0, now);
check('login face declares device recording, not official',
  login.linesAr.includes('التسجيل على جهازك بس.') &&
    login.linesAr.includes('مش تأكيد رسمي لحضورك.') &&
    login.linesAr.every(segmentsUnder12));

// Advisor goals list declares the claim press beside prizes.
const advisorGoals = openGoalLines(recorded.goals, 0);
check('advisor goals list declares completion pays nothing',
  advisorGoals.includes('الإكمال لوحده مش بيصرف.') &&
    advisorGoals.includes('اضغط «استلم الجائزة» بنفسك.'));
check('advisor login-hour line names claim press, no bare equation',
  advisorGoals.includes('دخول وساعة: عملة عند الاستلام.') &&
    !advisorGoals.some((l) => l.includes('= عملة ملكية')));
check('advisor goals list keeps grant and device declarations',
  advisorGoals.includes('منحة الهدف مش بتتخصم من الخزينة.') &&
    advisorGoals.includes('تسجيل الدخول والساعة على جهازك بس.') &&
    advisorGoals.includes('مش تأكيد رسمي لحضورك أو تفاعلك.') &&
    advisorGoals.every(segmentsUnder12));

// Registry execution: monthsWorked zero, undisplayed anywhere.
const mortality = src('src/game/mortality.ts');
check('deceased monthsWorked always written zero',
  mortality.includes('monthsWorked: 0'));
const displayedIn = readdirSync(new URL('../src/components', import.meta.url))
  .filter((f) => f.endsWith('.tsx'))
  .filter((f) => src(`src/components/${f}`).includes('monthsWorked'));
check('monthsWorked not displayed in any component',
  displayedIn.length === 0, displayedIn.join(','));
const offices = src('src/components/PalaceOfficesOverlay.tsx');
check('registers declare lifetime work unrecorded',
  offices.includes('مدة عمل العمر كلها مش مسجلة عندنا.') &&
    offices.includes('آخر عمل معروف بس، مش مدة عمل.'));

// Housing/jobs/skill execution pins.
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 19, 12), 11, createSeededRng(11));
const housing = housingCapacityView(
  fresh.citizens, fresh.cubes, fresh.totalMonths);
check('housing view declares no guaranteed date',
  housing.linesAr.includes('مفيش معاد مضمون للسكن.') &&
    housing.linesAr.every(segmentsUnder12));
const jobs = jobsSkillUnemploymentView(
  fresh.citizens, fresh.cubes, fresh.citizens.length, fresh.totalMonths);
check('jobs view declares skill limit and no guaranteed date',
  jobs.linesAr.includes('المهارة تسرّع الإنتاج؛ مش ترقية ولا أولوية تعيين.') &&
    jobs.linesAr.includes('مفيش معاد مضمون لشغل.') &&
    jobs.linesAr.every(segmentsUnder12));
const base = fresh.citizens[0];
const noSkill = { ...base, jobCubeId: null, employerId: null,
  cvFiled: true, cvFiledMonth: fresh.totalMonths, skills: {} };
const skilled = { ...noSkill, skills: { farm: 25 } };
check('practice skill does not change hiring score',
  scoreCitizenForTheme(noSkill, 'farm', fresh.totalMonths) ===
    scoreCitizenForTheme(skilled, 'farm', fresh.totalMonths));

// Arrival-camp intro card declares no guaranteed housing date.
const camp = CHAIN_INTRO_CARDS.find((c) => c.id === 'arrival_camp');
check('arrival camp card declares no guaranteed date',
  !!camp && camp.helpAr.includes('ومفيش معاد مضمون للسكن') &&
    segmentsUnder12(camp.benefitAr) && segmentsUnder12(camp.helpAr),
  camp ? `${camp.benefitAr} / ${camp.helpAr}` : 'card missing');

check('version stamp at least V3.1042',
  Number(GAME_VERSION.replace('V3.', '')) >= 1042, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
