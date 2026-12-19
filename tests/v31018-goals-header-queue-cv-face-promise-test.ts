// V3.1018 — monthly/login + registry/housing/skill face
// promises re-verified by execution. Completing a monthly
// goal only readies it; the press pays a game grant at zero
// treasury cost; login recording is on the device, not
// official presence confirmation. Deceased monthsWorked is
// always written 0 and never displayed; housing and jobs
// have no guaranteed date; practice skill does not change
// the hiring score. Face defects: the weekly and challenge
// goal tab headers were bare with no press/grant declaration
// beside them (daily/monthly already declare), and the
// housing-queue and active-CV cards in the palace offices
// showed waiting months with no no-guaranteed-date
// declaration beside the lists themselves.
// No economy numbers changed, no Firebase.
import { readFileSync, readdirSync } from 'node:fs';
import {
  createOpenGoalsState, recordOpenGoalEvent, claimOpenGoalReward,
  openGoalPeriodKeys, openGoalRewardCostSilver,
  monthlyRewardsView, loginDayHourView,
} from '../src/game/openGoals';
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

// Goal tab headers: every tab declares press/grant or device.
const objectives = src('src/components/Objectives.tsx');
check('weekly header declares press and grant',
  objectives.includes('هدف الأسبوع — الاستلام بضغطك، منحة.') &&
    !objectives.includes('هدف الأسبوع: اجمع موارد حقيقية.'));
check('challenge header declares press and grant',
  objectives.includes('تحديات وهدفك — الاستلام بضغطك، منحة.') &&
    !objectives.includes("'تحديات وهدفك الشخصي.'"));
check('daily/monthly headers still declare',
  objectives.includes('أهداف اليوم — الدخول والساعة تسجيل على جهازك.') &&
    objectives.includes('أهداف الشهر — الاستلام بضغطك، منحة.'));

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
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));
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
const citizenCard = src('src/components/CitizenCard.tsx');
check('citizen card declares skill limit beside level',
  citizenCard.includes('المهارة تسرّع الإنتاج بس؛ مش ترقية ولا أولوية تعيين.'));

// Queue/CV cards declare no guaranteed date beside the lists.
check('housing queue card declares no guaranteed date',
  offices.includes('قائمة انتظار الإسكان') &&
    offices.includes('الترتيب بالأولوية، ومفيش معاد مضمون للسكن.'));
check('active CV card declares no guaranteed date',
  offices.includes('السير الذاتية النشطة') &&
    offices.includes('الانتظار بالأشهر، ومفيش معاد مضمون لشغل.'));

check('version stamp at least V3.1018',
  Number(GAME_VERSION.replace('V3.', '')) >= 1018, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
